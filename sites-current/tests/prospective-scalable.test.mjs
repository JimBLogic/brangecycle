import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LocalD1} from './d1-adapter.mjs';
import {sealSnapshot} from '../../research/prospective-integrity/reader/lib/prospective-snapshot-proof.ts';
import {captureCurrentEdition,captureHistoricalPage,visibleRowMatchesCapture} from '../research/prospective-integrity/scalable.ts';
const now=Date.parse('2027-01-02T04:30:00.000Z');
function empty(t){
 const db=new LocalD1();t.after(()=>db.close());
 db.db.exec(`CREATE TABLE macro_refresh_integrity_activation(id INTEGER PRIMARY KEY, activated_at TEXT NOT NULL);
 CREATE TABLE macro_refresh_integrity_receipts(attempt_id TEXT PRIMARY KEY,version INTEGER NOT NULL,snapshot_id TEXT NOT NULL,snapshot_at TEXT NOT NULL,sha256 TEXT NOT NULL,previous_attempt_id TEXT,previous_sha256 TEXT,state TEXT NOT NULL);
 CREATE INDEX test_receipt_at ON macro_refresh_integrity_receipts(snapshot_at);
 INSERT INTO macro_refresh_integrity_activation VALUES(1,'2026-11-01T04:00:00.000Z');`);
 return db;
}
async function add(db,n,bytes=10){
 const day=new Date(now-n*86400000).toISOString().slice(0,10);
 const at=day+'T04:02:00.000Z',start=day+'T04:01:00.000Z',finish=day+'T04:03:00.000Z';
 const row={id:'row'+n,requested_at:at,refresh_mode:'daily',regime:'fixture',scores_json:'{"composite":51}',metrics_json:JSON.stringify({blob:'x'.repeat(bytes)}),provenance_json:'{}',created_at:at};
 db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run(...Object.values(row));
 db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('attempt'+n,start,finish,'published','daily',at,at,null);
 db.db.prepare('INSERT INTO macro_refresh_integrity_receipts VALUES(?,?,?,?,?,?,?,?)').run('attempt'+n,1,row.id,at,await sealSnapshot(row),null,null,'committed');
 return at;
}
test('realistic 28 editions ×582KB +65 failed attempts, current independent; bounded page walk',async t=>{
 const db=empty(t);let current;
 for(let i=0;i<28;i++){const at=await add(db,i,582000);if(!i)current=at;}
 const insert=db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)');
 for(let i=0;i<65;i++)insert.run('failed'+String(i).padStart(3,'0'),'2027-01-02T04:04:00.000Z','2027-01-02T04:05:00.000Z','failed','daily',null,null,'fixture');
 const before=db.reads;const r=await captureCurrentEdition(db,current,now);
 assert.equal(r.state,'content-verified');assert.equal(r.current,true);assert.equal(r.recoveryEligibleByProof,false);
 assert.equal(await visibleRowMatchesCapture(r,db.db.prepare('SELECT * FROM macro_snapshots WHERE requested_at=?').get(current)),true);assert.equal(await visibleRowMatchesCapture(r,{}),false);
 assert.equal(r.rawReads,1);assert.equal(db.reads-before,4);assert.ok(r.admittedBytes<583000);
 let cursor=null,count=0,content=0,failed=0,pages=0,sum=0;
 do{const page=await captureHistoricalPage(db,now,cursor);assert.equal(page.complete,true);assert.ok(page.rawReads<=4);
 assert.ok(page.admittedBytes<=7600000);pages++;count+=page.entries.length;sum+=page.admittedBytes;
 for(const e of page.entries){if(e.state==='content-verified')content++;if(e.reason==='no-completion')failed++;}
 cursor=page.next;if(pages<=16)assert.equal(cursor.afterId,'failed'+String(65-pages*4).padStart(3,'0'));assert.ok(pages<=24);}while(cursor);
 assert.equal(count,93);assert.equal(content,28);assert.equal(failed,65);assert.ok(sum>16000000);assert.equal(pages,24);assert.equal(db.writes,0);
});
test('newest successful match missing receipt does not fall back, derived never current',async t=>{
 const db=empty(t),at=await add(db,0);
 db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('newer','2027-01-02T04:10:00.000Z','2027-01-02T04:12:00.000Z','unchanged','daily',at,'2027-01-02T04:11:00.000Z',null);
 const r=await captureCurrentEdition(db,at,now);assert.equal(r.current,false);assert.equal(r.state,'withheld');
 db.db.exec("DELETE FROM macro_refresh_attempts WHERE id='newer'");
 assert.equal((await captureCurrentEdition(db,at,now,'derived')).current,false);
});
test('oversize SQL row withheld, walk progresses and does not transfer it as admitted bytes',async t=>{
 const db=empty(t),at=await add(db,0);await add(db,1);
 db.db.prepare('UPDATE macro_snapshots SET metrics_json=? WHERE requested_at=?').run(JSON.stringify({x:'y'.repeat(1900000)}),at);
 const r=await captureCurrentEdition(db,at,now);assert.equal(r.reason,'row-byte-limit');assert.equal(r.admittedBytes,0);
 const p=await captureHistoricalPage(db,now);assert.deepEqual(p.entries.map(e=>e.state),['withheld','content-verified']);
 assert.ok(p.admittedBytes<1000);
});
test('reject invalid cursor and page mutation; no partial false totals',async t=>{
 const db=empty(t);for(let n=0;n<5;n++)await add(db,n);
 const first=await captureHistoricalPage(db,now);assert.ok(first.next);
 assert.equal((await captureHistoricalPage(db,now,{...first.next,until:'2027-01-02T04:31:00.000Z'})).complete,false);
 const prep=db.prepare.bind(db);let n=0;db.prepare=sql=>{if(sql.includes('ORDER BY started_at DESC,id DESC LIMIT')&&++n===2)db.db.exec("DELETE FROM macro_refresh_attempts WHERE id='attempt0'");return prep(sql)};
 assert.equal((await captureHistoricalPage(db,now)).complete,false);
 assert.equal((await captureCurrentEdition(db,'bad',NaN)).complete,false);
});

test('stable metadata with unavailable bundle reports unknown, not proof completeness',async t=>{
 const db=empty(t);await add(db,0);const prep=db.prepare.bind(db);
 db.prepare=sql=>sql.includes('WHERE run.id=?')?{bind(){return {async all(){return {success:false,results:[]}}}}}:prep(sql);
 const p=await captureHistoricalPage(db,now);assert.equal(p.complete,false);assert.equal(p.enumerationComplete,true);
 assert.equal(p.counts.unknown,1);assert.equal(p.entries[0].state,'unknown');
});
test('repeat edition across pages, fixed as-of, fresh unchanged receipt',async t=>{
 const db=empty(t),at=await add(db,0);
 const old=db.db.prepare('SELECT sha256 FROM macro_refresh_integrity_receipts WHERE attempt_id=?').get('attempt0').sha256;
 for(let i=0;i<5;i++){
 const start='2027-01-02T04:'+String(6+i*3).padStart(2,'0')+':00.000Z',check='2027-01-02T04:'+String(7+i*3).padStart(2,'0')+':00.000Z',finish='2027-01-02T04:'+String(8+i*3).padStart(2,'0')+':00.000Z';
 db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('repeat'+i,start,finish,'unchanged','daily',at,check,null);
 db.db.prepare('INSERT INTO macro_refresh_integrity_receipts VALUES(?,?,?,?,?,?,?,?)').run('repeat'+i,1,'row0',at,old,i?'repeat'+(i-1):'attempt0',old,'committed');
 }
 const head=await captureCurrentEdition(db,at,now);assert.equal(head.state,'content-verified');assert.equal(head.recoveryEligibleByProof,true);
 const p1=await captureHistoricalPage(db,now);assert.equal(p1.counts.contentVerified,4);
 assert.equal((await captureHistoricalPage(db,now+1,p1.next)).complete,false);
 const p2=await captureHistoricalPage(db,now,p1.next);assert.equal(p2.counts.contentVerified,2);assert.equal(p2.next,null);
});
test('28 Madrid calendar start walks daylight-saving boundaries',async t=>{
 const db=empty(t),clock=Date.parse('2026-11-02T05:30:00.000Z');
 const insert=db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)');
 for(let i=0;i<5;i++)insert.run('fall'+i,'2026-11-02T05:00:00.000Z',null,'running','daily',null,null,null);
 const p=await captureHistoricalPage(db,clock);assert.equal(p.next.from,'2026-10-06T03:00:00.000Z');
 assert.equal(p.next.until,'2026-11-02T05:30:00.000Z');
});
