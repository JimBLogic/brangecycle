import {test} from 'node:test';
import assert from 'node:assert/strict';
globalThis.__brangeTestEnv??={};
const {publicFreshnessFromRow,readPublicFreshness}=await import('../lib/public-freshness.ts');
import {ageStatus} from '../lib/economics/integrity.ts';
const t='2026-12-10T04:02:17.654Z',y='2026-12-09T04:04:00.000Z',now=Date.parse('2026-12-10T10:00:00Z');
const complete={outcome:'published',started_at:t,finished_at:t,last_checked:t,last_success:t,last_daily:t,running:0};
test('real last check is independent from reading time and day-boundary status',()=>{
 assert.deepEqual(publicFreshnessFromRow(complete,now),{lastCheckedAt:t,lastAttemptAt:t,checkedToday:true,state:'checked'});
 const old={...complete,started_at:y,finished_at:y,last_checked:y,last_success:y,last_daily:y};
 assert.equal(publicFreshnessFromRow(old,now).state,'overdue');
 assert.equal(publicFreshnessFromRow(old,now).checkedToday,false);
 assert.equal(publicFreshnessFromRow(null,now).state,'unverified');
});
test('failed retry does not disguise failure or replace successful check with its start',()=>{
 const attempt='2026-12-10T05:10:00.000Z';
 const failed={...complete,started_at:attempt,outcome:'failed'};
 assert.deepEqual(publicFreshnessFromRow(failed,now),{lastCheckedAt:t,lastAttemptAt:attempt,checkedToday:true,state:'partial'});
 const running={...failed,outcome:'running',running:1};
 assert.equal(publicFreshnessFromRow(running,now).state,'checking');
 assert.equal(publicFreshnessFromRow({...running,running:0},now).state,'partial');
});
test('quarterly FRED freshness uses the end of the datum’s period, like the native engine',()=>{
 const row={seriesId:'realGdpGrowth',value:1,observationDate:'2026-07-01',errorCode:null};
 assert.equal(ageStatus(row,now),'CURRENT');
 assert.equal(ageStatus({...row,observationDate:'2026-04-01'},now),'STALE');
 assert.equal(ageStatus({...row,observationDate:'2026-10-01'},now),'STALE');
 assert.equal(ageStatus({...row,errorCode:'SOURCE_ERROR'},now),'OLD');
});

test('public health uses actual durable attempt evidence, not manual attempts or private metadata',async()=>{
 const {DatabaseSync}=await import('node:sqlite');const {readFileSync}=await import('node:fs');
 const d=new DatabaseSync(':memory:');
 try{
  d.exec(readFileSync('drizzle/0000_complete_loki.sql','utf8')); d.exec(readFileSync('drizzle/0001_cute_trauma.sql','utf8'));
  const wrap=(query,bindings=[])=>({bind:(...args)=>wrap(query,args),first:async()=>d.prepare(query).get(...bindings)??null});
  globalThis.__brangeTestEnv.DB={prepare:q=>wrap(q)};
  assert.equal((await readPublicFreshness(now)).state,'unverified');
  const insert=d.prepare('INSERT INTO macro_refresh_attempts (id,started_at,finished_at,outcome,mode,provider_checked_at,error_code) VALUES (?,?,?,?,?,?,?)');
  insert.run('daily-secret',t,t,'published','daily',t,null);
  insert.run('manual-secret','2026-12-10T09:00:00.000Z','2026-12-10T09:00:00.000Z','published','manual','2026-12-10T09:00:00.000Z',null);
  const retry='2026-12-10T05:10:00.000Z';
  insert.run('recovery-secret',retry,retry,'failed','recovery',null,'private_error');
  const data=await readPublicFreshness(now);
  assert.deepEqual(data,{lastCheckedAt:t,lastAttemptAt:retry,checkedToday:true,state:'partial'});
  assert.doesNotMatch(JSON.stringify(data),/secret|private_error/);
 }finally{delete globalThis.__brangeTestEnv.DB;d.close();}
});
