import test from 'node:test';import assert from 'node:assert/strict';
import {parseChangeQuery} from '../lib/change-query.ts';import {Store} from '../db/store.ts';import {LocalD1} from './d1-adapter.mjs';
const q=s=>parseChangeQuery(new URL('https://example.test/api/changes?'+s));
test('change history rejects injection, duplicate keys, bad calendar dates and unsupported filters',()=>{
 for(const s of ['series=unknown','series=m2%27%20OR%201%3D1','kind=FAKE_EVENT','limit=0','offset=10001','from=2026-02-30','from=2026-10-14&to=2026-10-13','proxy=https://evil.test','kind=NEW_OBSERVATION&kind=OFFICIAL_REVISION','since=bc-invalid'])assert.throws(()=>q(s));
 assert.equal(q('from=2024-02-29&to=2024-02-29').from,'2024-02-29');
});
test('change history filters intersect, dates include timestamped same-day events and paging is stable',async()=>{
 const d=new LocalD1(),s=new Store(d);
 const rows=[['a','m2','NEW_OBSERVATION','2026-10-01'],['b','cpi','OFFICIAL_REVISION','2026-10-01'],['c','m2','NEW_OBSERVATION','2026-10-02T10:00:00.000Z'],['d','m2','NEW_OBSERVATION','2026-10-03']];
 for(const [id,seriesId,kind,date] of rows){const e={id,seriesId,kind,date,snapshotId:'fixture-only',before:1,after:2};d.db.prepare('INSERT INTO change_events VALUES (?,?,?,?,?)').run(id,'fixture-only',seriesId,kind,JSON.stringify(e));}
 const all=await s.listEvents(20,0,'NEW_OBSERVATION',null,{seriesId:'m2',from:'2026-10-01',to:'2026-10-02'});assert.deepEqual(all.map(e=>e.id),['c','a']);
 assert.deepEqual((await s.listEvents(1,1,'NEW_OBSERVATION',null,{seriesId:'m2',from:'2026-10-01',to:'2026-10-02'})).map(e=>e.id),['a']);
 assert.deepEqual(await s.listEvents(10,0,null,null,{seriesId:'oil'}),[]);d.close();
});
