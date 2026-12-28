import {test} from 'node:test';
import assert from 'node:assert/strict';
globalThis.__brangeTestEnv??={};
const {publicFreshnessFromRow,readPublicFreshness}=await import('../lib/public-freshness.ts');
import {ageStatus} from '../lib/economics/integrity.ts';
const t='2026-12-10T04:02:17.654Z',y='2026-12-09T04:04:00.000Z',now=Date.parse('2026-12-10T10:00:00Z');
const complete={outcome:'published',started_at:t,finished_at:t,last_checked:t,last_success:t,last_daily:t,running:0};
test('real last check is independent from reading time and day-boundary status',()=>{
 assert.deepEqual(publicFreshnessFromRow(complete,now),{lastCheckedAt:t,lastVerifiedAt:t,lastAttemptAt:t,checkedToday:true,state:'checked'});
 const old={...complete,started_at:y,finished_at:y,last_checked:y,last_success:y,last_daily:y};
 assert.equal(publicFreshnessFromRow(old,now).state,'overdue');
 assert.equal(publicFreshnessFromRow(old,now).checkedToday,false);
 assert.equal(publicFreshnessFromRow(null,now).state,'unverified');
});
test('failed retry does not disguise failure or replace successful check with its start',()=>{
 const attempt='2026-12-10T05:10:00.000Z';
 const failed={...complete,started_at:attempt,outcome:'failed'};
 assert.deepEqual(publicFreshnessFromRow(failed,now),{lastCheckedAt:t,lastVerifiedAt:t,lastAttemptAt:attempt,checkedToday:true,state:'partial'});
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
  const wrap=(query,bindings=[])=>({bind:(...args)=>wrap(query,args),first:async()=>d.prepare(query).get(...bindings)??null,all:async()=>({success:true,results:d.prepare(query).all(...bindings)})});
  globalThis.__brangeTestEnv.DB={prepare:q=>wrap(q)};
  assert.equal((await readPublicFreshness(now)).state,'unverified');
  const insert=d.prepare('INSERT INTO macro_refresh_attempts (id,started_at,finished_at,outcome,mode,provider_checked_at,error_code,snapshot_at) VALUES (?,?,?,?,?,?,?,?)');
  d.prepare('INSERT INTO macro_snapshots VALUES (?,?,?,?,?,?,?,?)').run('secret-snapshot',t,'daily','mixed','{}','{}','{}',t);
  insert.run('daily-secret',t,t,'published','daily',t,null,t);
  insert.run('manual-secret','2026-12-10T09:00:00.000Z','2026-12-10T09:00:00.000Z','published','manual','2026-12-10T09:00:00.000Z',null,'2026-12-10T09:00:00.000Z');
  const retry='2026-12-10T05:10:00.000Z';
  insert.run('recovery-secret',retry,retry,'failed','recovery',null,'private_error',null);
  const data=await readPublicFreshness(now);
  assert.deepEqual(data,{lastCheckedAt:t,lastVerifiedAt:t,lastAttemptAt:retry,checkedToday:true,state:'partial'});
  assert.doesNotMatch(JSON.stringify(data),/secret|private_error/);
  const fake='2026-12-10T09:30:00.000Z';
  insert.run('not-persisted',fake,fake,'published','daily',fake,null,fake);
  // A label without a referenced snapshot cannot renew the verification clock.
  const unbacked=await readPublicFreshness(now);
  assert.equal(unbacked.checkedToday,true);
  assert.equal(unbacked.lastCheckedAt,fake);
  assert.equal(unbacked.lastVerifiedAt,t);
  assert.equal(unbacked.state,'partial');
  const crossStart='2026-12-10T03:59:59.000Z',crossCheck='2026-12-10T04:00:02.000Z',crossEnd='2026-12-10T04:00:03.000Z';
  d.prepare('INSERT INTO macro_snapshots VALUES (?,?,?,?,?,?,?,?)').run('cross',crossCheck,'daily','mixed','{}','{}','{}',crossCheck);
  insert.run('cross',crossStart,crossEnd,'published','daily',crossCheck,null,crossCheck);
  // Remove the later valid close: a cross-window success cannot renew the clock.
  d.prepare("DELETE FROM macro_refresh_attempts WHERE id='daily-secret'").run();
  const cross=await readPublicFreshness(now);
  assert.equal(cross.checkedToday,false);assert.equal(cross.lastVerifiedAt,null);
  assert.equal((await readPublicFreshness(Date.parse('2026-12-11T04:30:00.000Z'))).checkedToday,false);
  globalThis.__brangeTestEnv.DB={prepare:()=>{throw new Error('offline')}};
  assert.equal((await readPublicFreshness(now)).state,'unavailable');
 }finally{delete globalThis.__brangeTestEnv.DB;d.close();}
});

test('completion across the 05:00 boundary never proves the current daily window',()=>{
 const check='2026-12-10T04:00:02.000Z';
 const cross={...complete,last_success_start:'2026-12-10T03:59:59.000Z',last_success:check,last_daily:'2026-12-10T04:00:03.000Z'};
 assert.equal(publicFreshnessFromRow(cross,now).checkedToday,false);
});

test('old snapshot health is refreshed only by a matching valid unchanged check; stale observations stay stale',async()=>{
 const {snapshotHealth}=await import('../lib/macro-core/app/data/snapshot-health.ts');
 const at='2026-12-25T04:02:00.000Z',checkedAt='2026-12-28T04:02:00.000Z',now=Date.parse('2026-12-28T10:00:00Z');
 const snapshot={requestedAt:at,metrics:{series:{m2:[{date:'2026-11-01',value:100}],
  cpi:[{date:'2026-09-01',value:100}],oil:[{date:'2026-12-23',value:90}],
  manufacturingSurvey:[{date:'2026-12-01',value:24.3902435303}]},
  freshness:[{key:'m2',source:'api',status:'live'},{key:'cpi',source:'api',status:'live'},
   {key:'oil',source:'api',status:'last-known-good'},{key:'manufacturingSurvey',source:'api',status:'stale'}]},provenance:{}};
 const health=(proof,key)=>snapshotHealth(snapshot,now,proof).indicators.find(x=>x.indicator===key);
 assert.equal(health(null,'m2').status,'STALE');
 assert.equal(health({editionAt:'2026-12-24T04:02:00.000Z',checkedAt},'m2').status,'STALE');
 const proof={editionAt:at,checkedAt};
 assert.equal(health(proof,'m2').status,'HEALTHY');
 assert.equal(health(proof,'cpi').status,'STALE');
 assert.equal(health(proof,'oil').status,'STALE');
 assert.equal(health(proof,'manufacturingSurvey').status,'HEALTHY');
 assert.equal(health(proof,'manufacturingSurvey').freshness.age_basis,'survey_month_label');
});
