import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {
  SNAPSHOT_ROW_FIELDS,sealSnapshot,snapshotMatchesReceipt,
  readExactSnapshotRow,readSnapshotProofContext,verifyMacroSnapshotProof,readExactAttemptBundle,
  MAX_SNAPSHOT_RAW_UTF8_BYTES,snapshotRawUtf8Size,
} from '../lib/prospective-snapshot-proof.ts';

const row = Object.freeze({
  id:'s-1',requested_at:'2027-01-02T04:05:00.000Z',refresh_mode:'daily',regime:'expansión',
  scores_json:'{"test":0}',metrics_json:'{"example": 3,"parts":["%","🟠"]}',
  provenance_json:'{"k":"uno","n":null}',created_at:'2027-01-02T04:05:01.000Z',
});
const sha = await sealSnapshot(row);
const start = '2027-01-02T04:00:00.000Z';
const legacyAttempt = {id:'old',started_at:'2027-01-02T03:59:59.999Z',snapshot_at:row.requested_at};
const markedAttempt = {id:'valid',started_at:start,snapshot_at:row.requested_at};
const receipt = Object.freeze({
  attempt_id:markedAttempt.id,version:1,snapshot_id:row.id,snapshot_at:row.requested_at,sha256:sha,
  previous_attempt_id:null,previous_sha256:null,state:'committed',
});

function database(t) {
  const d = new DatabaseSync(':memory:');
  t.after(() => d.close());
  d.exec(`CREATE TABLE macro_snapshots (${SNAPSHOT_ROW_FIELDS.map(k=>k+' TEXT NOT NULL').join(',')}, PRIMARY KEY(id));
    CREATE TABLE macro_refresh_attempts(id TEXT PRIMARY KEY NOT NULL,started_at TEXT NOT NULL,finished_at TEXT,
      outcome TEXT NOT NULL,mode TEXT NOT NULL,snapshot_at TEXT,provider_checked_at TEXT,error_code TEXT);
    CREATE INDEX test_attempt_edition ON macro_refresh_attempts(snapshot_at);
    CREATE TABLE macro_refresh_integrity_activation(id INTEGER PRIMARY KEY CHECK(id=1),activated_at TEXT NOT NULL);
    CREATE TABLE macro_refresh_integrity_receipts(attempt_id TEXT PRIMARY KEY,version INTEGER NOT NULL,
     snapshot_id TEXT NOT NULL,snapshot_at TEXT NOT NULL,sha256 TEXT NOT NULL,previous_attempt_id TEXT,
     previous_sha256 TEXT,state TEXT NOT NULL);
    CREATE INDEX test_integrity_receipt_edition ON macro_refresh_integrity_receipts(snapshot_at)`);
  const reads = [];
  const db = {prepare(sql) {
    reads.push(sql);
    assert.match(sql,/^SELECT /);
    return {bind(...args){return {async all(){return {success:true,results:d.prepare(sql).all(...args)};}};}};
  }};
  const writeRow = v => d.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)')
    .run(...SNAPSHOT_ROW_FIELDS.map(k=>v[k]));
  const writeReceipt = v => d.prepare('INSERT INTO macro_refresh_integrity_receipts VALUES(?,?,?,?,?,?,?,?)')
    .run(v.attempt_id,v.version,v.snapshot_id,v.snapshot_at,v.sha256,v.previous_attempt_id,v.previous_sha256,v.state);
  const activate = (at=start)=>d.prepare('INSERT INTO macro_refresh_integrity_activation VALUES (1,?)').run(at);
  return {d,db,reads,writeRow,writeReceipt,activate};
}
async function classify(db,attempt,referenceVerified=true){
  return verifyMacroSnapshotProof({context:await readSnapshotProofContext(db,attempt),attempt,
    referenceVerified,exact:await readExactSnapshotRow(db,attempt.snapshot_at)});
}

test('independent UTF-8 digest vector and opaque blob bytes',async()=>{
  assert.equal(sha,'042dd72e3482a4cbec952c4624007a761bd6e0e52bf8a511b9664ce5f6460fbf');
  assert.equal(await sealSnapshot(Object.fromEntries(Object.entries(row).reverse())),sha);
  assert.notEqual(await sealSnapshot({...row,metrics_json:JSON.stringify(JSON.parse(row.metrics_json))}),sha);
  assert.notEqual(await sealSnapshot({...row,regime:row.regime.normalize('NFD')}),sha);
  for (const [k,v] of Object.entries(row)) {
    assert.notEqual(await sealSnapshot({...row,[k]:k.endsWith('_at') ? v.replace('00.000','00.002').replace('01.000','01.002') : v+' '}),sha,k);
  }
  assert.equal(await sealSnapshot({...row,metrics_json:'broken \ud800'}),null);
  assert.equal(await sealSnapshot({...row,metrics_json:'broken \udc00'}),null);
  assert.equal(await sealSnapshot({...row,created_at:'2027-02-31T04:05:01.000Z'}),null);
  assert.equal(await sealSnapshot({...row,metrics_json:'x'.repeat(2*1024*1024)}),null);
  assert.equal(await sealSnapshot({...row,metrics_json:'\u0000'.repeat(800_000)}),null);
});

test('bounded JSON rejects escaped lone-surrogate keys and values, malformed grammar and duplicate decoded keys',async()=>{
  for(const blob of [
    String.raw`{"\ud800":1}`, String.raw`{"nested":[{"\udc00":0}]}`,
    String.raw`{"nested":{"key":"\ud800"}}`, String.raw`["\udc00"]`,
    '{"key":}', '{"key":1,}', '[1 2]', '1 2',
    String.raw`{"a":1,"\u0061":2}`, String.raw`{"a":{"x":1,"x":2}}`,
    '['.repeat(65)+'0'+']'.repeat(65), '['+'0,'.repeat(300_000)+'0]',
  ]) {
    assert.equal(await sealSnapshot({...row,metrics_json:blob}),null,blob.slice(0,100));
  }
  for(const blob of [
    '{"🟠":"naïve"}', String.raw`{"\ud83d\udfe0":"\ud83d\udfe0"}`, String.raw`{"a":{"x":1},"b":{"x":2}}`,
    String.raw`{"slashes":"\\","braces":"{\"[]","nested":[true,null,-4.2e2]}`,
  ]) {
    assert.notEqual(await sealSnapshot({...row,metrics_json:blob}),null,blob);
  }
  assert.notEqual(
    await sealSnapshot({...row,metrics_json:'{"🟠":1}'}),
    await sealSnapshot({...row,metrics_json:String.raw`{"\ud83d\udfe0":1}`}),
  );
});

test('same-clock substitution, wrong receipt fields and non-commit are not content bound',async()=>{
  assert.equal(await snapshotMatchesReceipt(row,receipt),true);
  assert.equal(await snapshotMatchesReceipt({...row,metrics_json:row.metrics_json+' '},receipt),false);
  assert.equal(await snapshotMatchesReceipt({...row,id:'s-2'},receipt),false);
  for (const change of [{version:2},{state:'reserved'},{sha256:sha+'\n'},{sha256:sha.toUpperCase()},
    {previous_attempt_id:'other'},{previous_attempt_id:receipt.attempt_id,previous_sha256:sha},
    {snapshot_at:'2027-01-02T04:05:00.001Z'}]) {
    assert.equal(await snapshotMatchesReceipt(row,{...receipt,...change}),false,JSON.stringify(change));
  }
  assert.equal(await snapshotMatchesReceipt(row,{...receipt,previous_attempt_id:'prev',previous_sha256:sha}),true);
});

test('real SQLite: after cutover, missing or reserved proof fails closed, including older legacy on same edition',async t=>{
  const q = database(t);
  q.writeRow(row);
  assert.equal(await classify(q.db,legacyAttempt),'legacy-temporal');
  q.activate();
  assert.equal(await classify(q.db,legacyAttempt),'legacy-temporal');
  assert.equal(await classify(q.db,markedAttempt),'unverified');
  q.writeReceipt({...receipt,state:'reserved'});
  assert.equal(await classify(q.db,legacyAttempt),'unverified');
  assert.equal(await classify(q.db,markedAttempt),'unverified');
  q.d.exec("UPDATE macro_refresh_integrity_receipts SET state='committed'");
  assert.equal(await classify(q.db,markedAttempt),'prospective-content-bound');
  assert.equal(await classify(q.db,markedAttempt,false),'unverified');
  assert.equal(await classify(q.db,legacyAttempt),'unverified');
  const unrelated = {...row,id:'old-edition',requested_at:'2027-01-01T04:05:00.000Z',created_at:'2027-01-01T04:05:01.000Z'};
  q.writeRow(unrelated);
  assert.equal(await classify(q.db,{...legacyAttempt,snapshot_at:unrelated.requested_at}),'legacy-temporal');
  q.d.exec("UPDATE macro_snapshots SET metrics_json='{}' WHERE id='s-1'");
  assert.equal(await classify(q.db,markedAttempt),'unverified');
  assert.equal(await classify(q.db,legacyAttempt),'unverified');
  assert.ok(q.reads.every(x=>x.startsWith('SELECT ')));
});

test('real SQLite: exact reader refuses duplicate timestamps and storage errors',async t=>{
  const q=database(t);
  assert.equal((await readExactSnapshotRow(q.db,row.requested_at)).state,'missing');
  q.writeRow(row);
  assert.equal((await readExactSnapshotRow(q.db,row.requested_at)).state,'unique');
  q.writeRow({...row,id:'dup'});
  assert.equal((await readExactSnapshotRow(q.db,row.requested_at)).state,'ambiguous');
  q.d.exec('DROP TABLE macro_refresh_integrity_receipts');
  const context = await readSnapshotProofContext(q.db,legacyAttempt);
  assert.deepEqual(context,{activation:{state:'unavailable'},receipt:null,editionMarked:null,editionConflicted:null});
  const noAck={prepare:()=>({bind:()=>({all:async()=>({results:[row]})})})};
  assert.equal((await readExactSnapshotRow(noAck,row.requested_at)).state,'unavailable');
  assert.equal(await classify(noAck,legacyAttempt),'unverified');
});

test('real SQLite: conflicting committed fingerprints for the same edition are withheld',async t=>{
  const q=database(t);
  q.writeRow(row);
  q.activate();
  q.writeReceipt(receipt);
  q.writeReceipt({...receipt,attempt_id:'conflict',sha256:'f'.repeat(64)});
  assert.equal((await readSnapshotProofContext(q.db,markedAttempt)).editionConflicted,true);
  assert.equal(await classify(q.db,markedAttempt),'unverified');
  assert.equal(await classify(q.db,legacyAttempt),'unverified');
});

test('real SQLite: losing a committed receipt cannot revive same-edition legacy if durable attempt remains',async t=>{
  const q=database(t);
  q.writeRow(row);
  q.activate();
  q.d.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)')
    .run(markedAttempt.id,markedAttempt.started_at,row.created_at,'published','daily',
      row.requested_at,row.requested_at,null);
  q.writeReceipt(receipt);
  assert.equal(await classify(q.db,markedAttempt),'prospective-content-bound');
  assert.equal(await classify(q.db,legacyAttempt),'unverified');
  q.d.exec('DELETE FROM macro_refresh_integrity_receipts');
  const absentReceipt = await readSnapshotProofContext(q.db,legacyAttempt);
  assert.equal(absentReceipt.receipt,null);
  assert.equal(absentReceipt.editionMarked,true);
  assert.equal(await classify(q.db,legacyAttempt),'unverified');
  assert.equal(await classify(q.db,markedAttempt),'unverified');
  q.writeReceipt(receipt);
  q.d.exec('DELETE FROM macro_refresh_integrity_activation');
  assert.equal(await classify(q.db,legacyAttempt),'unverified');
  assert.equal(await classify(q.db,markedAttempt),'unverified');
});

test('real SQLite: a preactivation attempt that finishes at cutover cannot certify legacy or prospective',async t=>{
  const q=database(t);
  const old = {...row,requested_at:'2027-01-02T03:59:49.000Z',created_at:'2027-01-02T03:59:49.100Z'};
  const crossing = {...legacyAttempt,snapshot_at:old.requested_at};
  q.writeRow(old);
  q.activate();
  q.d.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)')
    .run(crossing.id,crossing.started_at,start,'unchanged','daily',old.requested_at,crossing.started_at,null);
  assert.equal((await readSnapshotProofContext(q.db,crossing)).editionMarked,true);
  assert.equal(await classify(q.db,crossing),'unverified');
});

test('oversized exponent is not accepted as a finite decoded JSON number',async()=>{
 for(const value of ['{"n":1e309}','{"n":NaN}','{"n":Infinity}'])assert.equal(await sealSnapshot({...row,metrics_json:value}),null);
 assert.notEqual(await sealSnapshot({...row,metrics_json:'{"n":1e308}'}),null);
});


function writeAttempt(q,{id,started_at,snapshot_at},options={}){
  const done=options.finished_at??row.created_at;
  const checked=options.provider_checked_at??snapshot_at;
  q.d.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)')
    .run(id,started_at,done,options.outcome??'published','daily',snapshot_at,checked,null);
}
async function classifyBundle(bundle){
  if(bundle.state!=='captured')return 'unverified';
  return verifyMacroSnapshotProof({...bundle,referenceVerified:true});
}
test('real SQLite: exactly one statement captures matching attempt, exact bytes and proof context',async t=>{
  const q=database(t);
  q.writeRow(row);
  q.activate();
  writeAttempt(q,markedAttempt);
  q.writeReceipt(receipt);
  const before=q.reads.length;
  const bundle=await readExactAttemptBundle(q.db,markedAttempt.id);
  assert.equal(q.reads.length-before,1);
  assert.match(q.reads.at(-1),/WHERE run\.id=\?\s+LIMIT 2$/);
  assert.equal(bundle.state,'captured');
  assert.deepEqual(bundle.attempt,{id:markedAttempt.id,started_at:start,finished_at:row.created_at,
    provider_checked_at:row.requested_at,snapshot_at:row.requested_at,mode:'daily',outcome:'published',error_code:null});
  assert.deepEqual(bundle.exact,{state:'unique',row});
  assert.deepEqual(bundle.context,{activation:{state:'active',activatedAt:start},receipt,
    editionMarked:true,editionConflicted:false});
  assert.equal(await classifyBundle(bundle),'prospective-content-bound');
  // Captured snapshot stays associated with when it was read; a fresh query
  // sees different bytes and cannot reuse the previous verdict.
  q.d.prepare('UPDATE macro_snapshots SET metrics_json=? WHERE id=?').run('{}',row.id);
  assert.equal(bundle.exact.row.metrics_json,row.metrics_json);
  assert.equal(await classifyBundle(bundle),'prospective-content-bound');
  assert.equal(await classifyBundle(await readExactAttemptBundle(q.db,markedAttempt.id)),'unverified');
});

test('real SQLite: atomic bundle rejects duplicate rows; missing joins are known missing',async t=>{
  const q=database(t);
  assert.deepEqual(await readExactAttemptBundle(q.db,markedAttempt.id),{state:'missing'});
  writeAttempt(q,markedAttempt);
  const noRow=await readExactAttemptBundle(q.db,markedAttempt.id);
  assert.equal(noRow.state,'captured');
  assert.deepEqual(noRow.exact,{state:'missing'});
  assert.equal(await classifyBundle(noRow),'unverified');
  q.writeRow(row);
  q.writeRow({...row,id:'duplicate'});
  assert.deepEqual(await readExactAttemptBundle(q.db,markedAttempt.id),{state:'ambiguous'});
  assert.deepEqual(await readExactAttemptBundle(q.db,''),{state:'invalid'});
});

test('one statement refuses sparse, malformed, contradictory and substituted SQL responses',async t=>{
  const q=database(t);
  q.writeRow(row);q.activate();writeAttempt(q,markedAttempt);q.writeReceipt(receipt);
  const transformed = mutate=>({prepare:sql=>({bind:(...args)=>({
    all:async()=>({success:true,results:[mutate({...q.d.prepare(sql).get(...args)})]})
  })})});
  for(const [name,mutate] of [
    ['foreign candidate',o=>({...o,run_id:'foreign'})],
    ['noncanonical captured start',o=>({...o,run_started_at:'2027-01-02T04:00:00Z'})],
    ['unknown captured mode',o=>({...o,run_mode:'bad'})],
    ['unknown captured outcome',o=>({...o,run_outcome:'bad'})],
    ['malformed finished stamp',o=>({...o,run_finished_at:'bad'})],
    ['wrong snapshot identity',o=>({...o,raw_requested_at:start})],
    ['wrong receipt attempt',o=>({...o,attempt_id:'wrong'})],
    ['unknown receipt version',o=>({...o,version:2})],
    ['wrong receipt snapshot',o=>({...o,snapshot_at:start})],
    ['wrong marker',o=>({...o,edition_marked:0})],
    ['unknown activation',o=>({...o,activation_id:2})],
    ['receipt left join contradictory',o=>({...o,attempt_id:null})],
    ['sparse raw row',o=>{delete o.raw_id;return o;}],
    ['sparse attempt',o=>{delete o.run_error_code;return o;}],
    ['sparse proof',o=>{delete o.previous_attempt_id;return o;}],
    ['sparse activation',o=>{delete o.activation_id;return o;}],
  ]) assert.deepEqual(await readExactAttemptBundle(transformed(mutate),markedAttempt.id),{state:'invalid'},name);
  for(const result of [{success:false,results:[]},{results:[]},{success:true,results:null}]){
    const db={prepare:()=>({bind:()=>({all:async()=>result})})};
    assert.deepEqual(await readExactAttemptBundle(db,markedAttempt.id),{state:'unavailable'});
  }
  q.d.exec('DROP TABLE macro_refresh_integrity_receipts');
  assert.deepEqual(await readExactAttemptBundle(q.db,markedAttempt.id),{state:'unavailable'});
});

test('real SQLite: atomic legacy marker survives deleting receipt and refuses unknown activation rows',async t=>{
  const q=database(t);
  const retained={...row,requested_at:'2027-01-01T04:05:00.000Z',created_at:'2027-01-01T04:05:01.000Z'};
  const previous={id:'legacy',started_at:'2027-01-01T04:00:00.000Z',snapshot_at:retained.requested_at};
  const renewed={...markedAttempt,snapshot_at:retained.requested_at};
  q.writeRow(retained);
  writeAttempt(q,previous,{finished_at:retained.created_at});
  q.activate();
  assert.equal(await classifyBundle(await readExactAttemptBundle(q.db,previous.id)),'legacy-temporal');
  writeAttempt(q,renewed,{outcome:'unchanged',provider_checked_at:row.requested_at});
  q.writeReceipt({...receipt,snapshot_at:retained.requested_at,sha256:await sealSnapshot(retained)});
  assert.equal(await classifyBundle(await readExactAttemptBundle(q.db,renewed.id)),'prospective-content-bound');
  q.d.exec('DELETE FROM macro_refresh_integrity_receipts');
  const old=await readExactAttemptBundle(q.db,previous.id);
  assert.equal(old.context.editionMarked,true);
  assert.equal(await classifyBundle(old),'unverified');
  q.d.exec('DROP TABLE macro_refresh_integrity_activation;CREATE TABLE macro_refresh_integrity_activation(id INTEGER,activated_at TEXT);');
  q.d.prepare('INSERT INTO macro_refresh_integrity_activation VALUES (2,?)').run(start);
  assert.deepEqual(await readExactAttemptBundle(q.db,previous.id),{state:'invalid'});
  q.d.prepare('INSERT INTO macro_refresh_integrity_activation VALUES (1,?)').run(start);
  assert.deepEqual(await readExactAttemptBundle(q.db,previous.id),{state:'ambiguous'});
});

test('raw UTF-8 budget binds sealing and both exact-read entry points',async t=>{
  const empty={...row,metrics_json:'""'};
  const overhead=snapshotRawUtf8Size(empty);
  assert.equal(overhead,SNAPSHOT_ROW_FIELDS.reduce((size,k)=>size+Buffer.byteLength(empty[k],'utf8'),0));
  const free=MAX_SNAPSHOT_RAW_UTF8_BYTES-overhead;
  const atLimit={...empty,metrics_json:JSON.stringify('a'.repeat(free))};
  const overAscii={...empty,metrics_json:JSON.stringify('a'.repeat(free+1))};
  const overAstral={...empty,metrics_json:JSON.stringify('🟠'.repeat(Math.floor(free/4)+1))};
  assert.equal(snapshotRawUtf8Size(atLimit),MAX_SNAPSHOT_RAW_UTF8_BYTES);
  assert.notEqual(await sealSnapshot(atLimit),null);
  for(const tooBig of [overAscii,overAstral]){
    assert.equal(snapshotRawUtf8Size(tooBig),null);
    assert.equal(await sealSnapshot(tooBig),null);
  }
  const q=database(t);
  q.writeRow(overAstral);writeAttempt(q,markedAttempt);
  assert.deepEqual(await readExactSnapshotRow(q.db,row.requested_at),{state:'invalid'});
  assert.deepEqual(await readExactAttemptBundle(q.db,markedAttempt.id),{state:'invalid'});
});
