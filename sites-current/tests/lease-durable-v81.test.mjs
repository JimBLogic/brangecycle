import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {LocalD1} from './d1-adapter.mjs';
import {SOURCE_POLICY_VERSION} from '../lib/macro-core/lib/snapshot-policy.mjs';

// Real SQL and migrations against a new in-memory database for each test.
const env=globalThis.__brangeTestEnv={};
const {claimRefresh,finishRefresh,readRefreshEvidence,REFRESH_LEASE_MS}=await import('../lib/macro-core/db/refresh.ts');
const {recordMacroSnapshot,readLatestMacroSnapshot}=await import('../lib/macro-core/db/runtime.ts');
after(()=>{delete globalThis.__brangeTestEnv;});

const hour=3600000, start=Date.parse('2026-03-29T03:00:00Z');
const iso=t=>new Date(t).toISOString();
function fixture(t,now=start){
 const db=env.DB=new LocalD1();
 t.after(()=>{db.close();delete env.DB;});
 t.mock.timers.enable({apis:['Date'],now});
 return db.db;
}
const sample=at=>({requestedAt:iso(at),refreshMode:'daily',regime:'fixture',
 scores:{composite:null},metrics:{series:{m2:[{date:'2026-02-01',value:100}]}},
 provenance:{sourcePolicyVersion:SOURCE_POLICY_VERSION,modelStatus:'withheld',availableWeight:.14}});
const snapshotCount=db=>db.prepare('SELECT count(*) n FROM macro_snapshots').get().n;
const attempts=db=>db.prepare('SELECT outcome FROM macro_refresh_attempts ORDER BY started_at').all().map(row=>row.outcome);

test('one daily lease winner, fenced expiry and deduplicated write under the successor',async t=>{
 const db=fixture(t);
 const claims=await Promise.all(Array.from({length:6},()=>claimRefresh('daily')));
 assert.equal(claims.filter(Boolean).length,1);
 const first=claims.find(Boolean);
 t.mock.timers.tick(REFRESH_LEASE_MS-1);
 assert.equal(await claimRefresh('daily'),null);
 t.mock.timers.tick(1);
 const owner=await claimRefresh('daily');
 assert.ok(owner);
 const clock=Date.now();
 assert.equal(await recordMacroSnapshot(sample(clock),false,iso(start),first),false);
 await assert.rejects(finishRefresh(first,'failed',null,null,'fixture'),/persistence_unconfirmed/);
 assert.equal(await recordMacroSnapshot(sample(clock),false,iso(start),owner),true);
 assert.equal(await recordMacroSnapshot(sample(clock),false,iso(start),owner),false);
 await finishRefresh(owner,'published',iso(clock),iso(clock),null);
 await assert.rejects(finishRefresh(owner,'failed',null,null,'fixture'),/persistence_unconfirmed/);
 assert.deepEqual(attempts(db),['expired','published']);
 assert.equal(snapshotCount(db),1);
 assert.equal((await readLatestMacroSnapshot()).requestedAt,iso(clock));
 assert.equal((await readRefreshEvidence()).latestValidDaily.snapshot_at,iso(clock));
});

test('lease cooldown and failure at 06:00 leave the prior withheld edition intact',async t=>{
 const db=fixture(t);
 const owner=await claimRefresh('daily');
 const stamp=iso(start);
 assert.equal(await recordMacroSnapshot(sample(start),false,stamp,owner),true);
 await finishRefresh(owner,'published',stamp,stamp,null,hour);
 t.mock.timers.tick(hour-1);
 assert.equal(await claimRefresh('recovery'),null);
 t.mock.timers.tick(1);
 const rescue=await claimRefresh('recovery');
 assert.ok(rescue);
 await finishRefresh(rescue,'failed',null,null,'fixture');
 t.mock.timers.tick(16*60000);
 assert.equal(await claimRefresh('recovery'),null);
 const evidence=await readRefreshEvidence();
 assert.equal(evidence.active,false);
 assert.equal(evidence.lastAttempt.outcome,'failed');
 assert.equal(evidence.latestValidDaily.snapshot_at,stamp);
 assert.equal((await readLatestMacroSnapshot()).scores.composite,null);
 assert.deepEqual(attempts(db),['published','failed']);
 assert.equal(snapshotCount(db),1);
});

for(const [date,length] of [['2026-03-28T04:00:00Z',23],['2026-10-24T03:00:00Z',25]]){
 test('recovery lease resets across a '+length+' hour Madrid day, unchanged readback creates no edition',async t=>{
  const boundary=Date.parse(date);
  const db=fixture(t,boundary);
  const daily=await claimRefresh('daily');
  const stamp=iso(boundary);
  assert.equal(await recordMacroSnapshot(sample(boundary),false,stamp,daily),true);
  await finishRefresh(daily,'published',stamp,stamp,null);
  t.mock.timers.tick(hour);
  const rescue=await claimRefresh('recovery');
  assert.ok(rescue);
  await finishRefresh(rescue,'unchanged',stamp,iso(Date.now()),null);
  const evidence=await readRefreshEvidence();
  assert.equal(evidence.latestValidDaily.snapshot_at,stamp);
  assert.equal(evidence.latestValidDaily.provider_checked_at,iso(boundary+hour));
  t.mock.timers.tick((length-1)*hour-1);
  assert.equal(await claimRefresh('recovery'),null);
  // Only test the database's per-window cap. The operator layer checks the 06:00 hour.
  t.mock.timers.tick(1);
  const next=await claimRefresh('recovery');
  assert.ok(next);
  await finishRefresh(next,'failed',null,null,'fixture');
  assert.deepEqual(attempts(db),['published','unchanged','failed']);
  assert.equal(snapshotCount(db),1);
  assert.equal((await readRefreshEvidence()).latestValidDaily,null);
 });
}
