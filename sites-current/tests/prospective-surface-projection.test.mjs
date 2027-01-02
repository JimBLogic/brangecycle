import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LocalD1} from './d1-adapter.mjs';
import {sealSnapshot} from '../../research/prospective-integrity/reader/lib/prospective-snapshot-proof.ts';
import {captureProspectiveSurfaces} from '../research/prospective-integrity/projection.ts';

const dates={legacyStart:'2027-01-01T04:01:00.000Z',edition:'2027-01-01T04:02:00.000Z',legacyFinish:'2027-01-01T04:03:00.000Z',activation:'2027-01-02T03:59:00.000Z',start:'2027-01-02T04:00:00.000Z',check:'2027-01-02T04:01:00.000Z',finish:'2027-01-02T04:02:00.000Z'};
const now=Date.parse('2027-01-02T04:03:00.000Z');
const fixture={id:'synthetic-row-1',requested_at:dates.edition,refresh_mode:'daily',regime:'fixture',scores_json:'{"composite":51}',metrics_json:'{"scope":"synthetic"}',provenance_json:'{"fixture":true}',created_at:dates.edition};
const values=Object.values(fixture),hash=await sealSnapshot(fixture);
function local(t,mode='legacy'){
 const db=new LocalD1();t.after(()=>db.close());
 db.db.exec(`CREATE TABLE macro_refresh_integrity_activation(id INTEGER PRIMARY KEY, activated_at TEXT NOT NULL);
  CREATE TABLE macro_refresh_integrity_receipts(attempt_id TEXT PRIMARY KEY,version INTEGER NOT NULL,snapshot_id TEXT NOT NULL,snapshot_at TEXT NOT NULL,sha256 TEXT NOT NULL,previous_attempt_id TEXT,previous_sha256 TEXT,state TEXT NOT NULL);
  CREATE INDEX test_receipt_at ON macro_refresh_integrity_receipts(snapshot_at)`);
 db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run(...values);
 db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('legacy',dates.legacyStart,dates.legacyFinish,'published','daily',dates.edition,dates.edition,null);
 if(mode!=='legacy'){
  db.db.prepare('INSERT INTO macro_refresh_integrity_activation VALUES(1,?)').run(dates.activation);
  db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('current',dates.start,dates.finish,'unchanged','daily',dates.edition,dates.check,null);
  if(mode==='valid'||mode==='reserved')db.db.prepare('INSERT INTO macro_refresh_integrity_receipts VALUES(?,?,?,?,?,?,?,?)').run('current',1,fixture.id,dates.edition,hash,null,null,mode==='valid'?'committed':'reserved');
 }
 return db;
}
async function project(db,at=dates.edition,clock=now,projection='exact'){
 const before=db.writes;
 const result=await captureProspectiveSurfaces(db,at,clock,projection);
 assert.equal(db.writes,before);
 assert.doesNotMatch(JSON.stringify(result),/synthetic-row-1|sha256|provenance_json|metrics_json/);
 return result;
}
test('legacy proof preserved and labelled as temporal, before cutover',async t=>{
 const db=local(t);
 const r=await project(db);
 assert.equal(r.edition.level,'legacy-temporal');assert.equal(r.edition.status,'legacy-temporal');
 assert.equal(r.calendar.verified,1);assert.equal(r.monitor.current,true);
 assert.equal(r.recovery.eligibleByProof,false,'previous-window proof cannot authorize recovery');
});
test('same captured content proof projects unchanged into four consumers, no new data',async t=>{
 const db=local(t,'valid');
 const r=await project(db);
 assert.equal(r.edition.status,'content-bound');assert.equal(r.edition.outcome,'unchanged');assert.equal(r.edition.checkAt,dates.check);
 assert.equal(r.monitor.current,true);assert.equal(r.recovery.eligibleByProof,true);
 assert.equal(r.calendar.windows.at(-1).state,'unchanged');
 assert.equal(r.historicalTemporalReceipts,1,'legacy timing retained as separate evidence');
 assert.equal(r.calendar.verified,1,'not a retrospective content claim');
 assert.equal(r.sourceRowsRead,2,'each attempt captured atomically');
 assert.equal(r.distinctSourceRows,1,'two checks of same exact row');
});
for(const mode of ['missing','reserved','altered','deleted','duplicate','no-activation','unavailable'])test('prospective '+mode+' cannot recover legacy claim',async t=>{
 const db=local(t,['missing','reserved'].includes(mode)?mode:'valid');
 if(mode==='altered')db.db.exec("UPDATE macro_snapshots SET metrics_json=metrics_json||' '");
 if(mode==='deleted')db.db.exec("DELETE FROM macro_refresh_integrity_receipts WHERE attempt_id='current'");
 if(mode==='duplicate')db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run('duplicate',...values.slice(1));
 if(mode==='no-activation')db.db.exec("DELETE FROM macro_refresh_integrity_activation");
 if(mode==='unavailable')db.db.exec("DROP TABLE macro_refresh_integrity_receipts");
 const r=await project(db);
 assert.equal(r.edition.status,'unverified');assert.equal(r.edition.outcome,null);
 assert.equal(r.monitor.current,false);assert.equal(r.recovery.eligibleByProof,false);
 if(mode==="unavailable"){assert.equal(r.complete,false);assert.equal(r.calendar,null);}else assert.equal(r.calendar.verified,0);
});
test('derived recovery, older check and unknown raw receipt remain separate',async t=>{
 const db=local(t,'valid');
 const reconstructed=await project(db,dates.edition,now,'derived');
 assert.equal(reconstructed.edition.status,'derived-recovered');assert.equal(reconstructed.monitor.current,false);
 assert.equal(reconstructed.recovery.eligibleByProof,false);
 assert.equal(reconstructed.edition.sourceLevel,'prospective-content-bound');
 assert.equal(reconstructed.edition.level,'unverified');assert.equal(reconstructed.monitor.level,'unverified');assert.equal(reconstructed.recovery.level,'unverified');
 const expired=await project(db,dates.edition,Date.parse(dates.check)+36*3600000+1);
 assert.equal(expired.edition.status,'expired');assert.equal(expired.monitor.current,false);
 assert.equal(expired.recovery.eligibleByProof,false);
});
test('bounded attempt count does not claim incomplete history',async t=>{
 const db=local(t,'valid');
 const q=db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)');
 for(let i=0;i<65;i++)q.run('failed'+i,dates.start,dates.finish,'failed','daily',null,null,'synthetic');
 const r=await project(db);
 assert.equal(r.complete,false);assert.equal(r.calendar,null);assert.equal(r.monitor.current,false);assert.equal(r.recovery.eligibleByProof,false);
});
test('attempt metadata changed between discovery and exact bundle refuses selective verification',async t=>{
 const db=local(t,'valid'),prepare=db.prepare.bind(db);
 let changed=false;
 db.prepare=sql=>{
  if(sql.includes('WHERE run.id=?')&&!changed){
   changed=true;
   db.db.prepare("UPDATE macro_refresh_attempts SET finished_at=? WHERE id='current'").run('2027-01-02T04:02:01.000Z');
  }
  return prepare(sql);
 };
 const r=await project(db);
 assert.ok(changed);assert.equal(r.complete,false);assert.equal(r.monitor.current,false);assert.equal(r.recovery.eligibleByProof,false);
});
test('same-row bytes changing between separately captured attempts cannot mix proof states',async t=>{
 const db=local(t,'valid'),prepare=db.prepare.bind(db);let joins=0;
 db.prepare=sql=>{
  if(sql.includes('WHERE run.id=?')&&++joins===2)db.db.exec("UPDATE macro_snapshots SET metrics_json=metrics_json||' '");
  return prepare(sql);
 };
 const r=await project(db);
 assert.equal(joins,2);assert.equal(r.complete,false);assert.equal(r.calendar,null);assert.equal(r.recovery.eligibleByProof,false);
});
test('8MB aggregate raw read budget stops repeated oversized calendar reads without success',async t=>{
 const db=local(t);
 db.db.prepare("UPDATE macro_snapshots SET metrics_json=?").run(JSON.stringify({data:'x'.repeat(1_500_000)}));
 const append=db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)');
 for(let i=0;i<8;i++){
   const first=new Date(Date.parse(dates.legacyFinish)+(i+1)*60000).toISOString();
   const finish=new Date(Date.parse(first)+1000).toISOString();
   append.run('repeat-'+i,first,finish,'unchanged','daily',dates.edition,first,null);
 }
 const r=await project(db);
 assert.equal(r.complete,false);assert.equal(r.calendar,null);assert.equal(r.monitor.current,false);assert.ok(r.rawBytesRead>8_000_000);
 assert.ok(r.sourceRowsRead<9);assert.equal(r.distinctSourceRows,1);
});

test('newer manual attempt keeps native-style recovery proof gate closed',async t=>{
 const db=local(t,'valid');
 db.db.prepare("INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)").run('manual-new','2027-01-02T04:02:30.000Z',null,'running','manual',null,null,null);
 const r=await project(db);
 assert.equal(r.edition.status,'content-bound');assert.equal(r.monitor.current,true);
 assert.equal(r.recovery.eligibleByProof,false,'current proof is not recovery authorization');
});
