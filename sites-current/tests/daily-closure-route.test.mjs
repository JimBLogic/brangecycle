import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LocalD1} from './d1-adapter.mjs';
import {SOURCE_POLICY_VERSION} from '../lib/macro-core/lib/snapshot-policy.mjs';

const env=globalThis.__brangeTestEnv={};
const {GET,POST,readPersistedEdition,recoverPartialEdition}=await import('../lib/macro-core/app/api/data/route.ts');
const {readLatestMacroSnapshot}=await import('../lib/macro-core/db/runtime.ts');
const {readRefreshEvidence,completedDaily}=await import('../lib/macro-core/db/refresh.ts');
const {inspectNativeMacro,checkNativeMacro}=await import('../lib/native-macro-job.ts');
const at=t=>'2026-12-28T'+t+':00.000Z';
const old='2026-12-27T04:02:00.000Z',daily=at('04:04'),manual=at('04:30');
const boundary=at('04:00'),next='2026-12-29T04:00:00.000Z';
const request=()=>new Request('https://fixture.invalid/api/macro/data');
const job=()=>new Request(request(),{method:'POST',headers:{'X-ABCM-Update-Mode':'daily'}});
function fixture(t,clock=at('05:30')) {
 const db=env.DB=new LocalD1();
 t.mock.timers.enable({apis:['Date'],now:Date.parse(clock)});
 const fetch=t.mock.method(globalThis,'fetch',async()=>{throw Error('real source disabled');});
 t.after(()=>{
  db.close();delete env.DB;
  assert.equal(fetch.mock.callCount(),0,'no upstream requests');
  assert.equal(db.writes,0,'no writes on reads, holds or closed-day retries');
 });
 const snapshot=(date,mode='daily')=>db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run(
  date,date,mode,'mixed-transition','{"composite":null}',JSON.stringify({series:{m2:[{date:'2026-11-01',value:100}]}}),
  JSON.stringify({sourcePolicyVersion:SOURCE_POLICY_VERSION,modelStatus:'withheld',availableWeight:.14}),date);
 let id=0;
 const attempt=({start=at('04:01'),finish=at('04:05'),outcome='published',mode='daily',edition=daily,check=daily}={})=>
  db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run(String(++id),start,finish,outcome,mode,edition,check,null);
 const addManual=()=>{snapshot(manual,'manual');attempt({start:at('04:29'),finish:at('04:31'),mode:'manual',edition:manual,check:manual});};
 return {db,snapshot,attempt,addManual};
}
async function status(closed,verified) {
 const proof=await readRefreshEvidence();
 assert.equal(completedDaily(proof),closed);
 const native=await inspectNativeMacro();
 assert.equal(native.dayClosed,closed);
 assert.equal(native.checkedToday,verified);
 assert.equal(native.currentEditionVerified,verified);
 const response=await GET(request());
 assert.equal(response.status,200);
 const data=await response.json();
 assert.equal(data.updateEvidence.dayClosed,closed);
 assert.equal(data.updateEvidence.currentEditionVerified,verified);
 assert.equal(data.cache.nextDailyAt,closed?next:boundary);
 assert.equal(response.headers.get('X-ABCM-Next-Daily-Edition'),data.cache.nextDailyAt);
 return data;
}

test('manual before daily does not postpone the deadline or consume a daily slot',async t=>{
 const {addManual}=fixture(t);addManual();
 assert.equal((await status(false,false)).requestedAt,manual);
 // A null fast path leaves the normal lease path eligible. Do not fetch.
 assert.equal(await readPersistedEdition(job()),null);
 assert.equal((await recoverPartialEdition(job())).status,409);
});

test('manual after a closed day does not inherit proof or reopen POST',async t=>{
 const {snapshot,attempt,addManual}=fixture(t);snapshot(daily);attempt();addManual();
 const data=await status(true,false);
 assert.equal(data.requestedAt,manual);
 assert.equal(data.updateEvidence.lastValidProviderQueryAt,null);
 assert.equal((await checkNativeMacro()).status,'UNVERIFIED');
 assert.equal((await recoverPartialEdition(job())).status,409);
 for(const result of await Promise.all([POST(job()),POST(job())])){
  assert.equal(result.status,200);
  assert.equal((await result.json()).cache.nextDailyAt,next);
 }
});

test('unchanged can close on an older snapshot, failed recovery does not erase it',async t=>{
 const {snapshot,attempt}=fixture(t);snapshot(old);
 attempt({outcome:'unchanged',edition:old});
 attempt({start:at('05:01'),finish:at('05:02'),mode:'recovery',outcome:'failed',edition:null,check:null});
 const data=await status(true,true);
 assert.equal(data.requestedAt,old);assert.equal(data.updateEvidence.lastValidProviderQueryAt,daily);
 assert.equal((await checkNativeMacro()).status,'ALREADY_VERIFIED');
 assert.equal((await POST(job())).status,200);
});

for(const [name,fields] of Object.entries({
 'missing snapshot':{},'noncanonical finish':{finish:'2026-12-28T04:05:00Z',edition:old,outcome:'unchanged'},
 'cross-window':{start:at('03:59'),edition:old,outcome:'unchanged'},
 'check before start':{check:at('04:00'),edition:old,outcome:'unchanged'},
 'published timestamp mismatch':{edition:old},
 'future finish':{finish:at('06:00'),edition:old,outcome:'unchanged'},
})){
 test('invalid evidence leaves the deadline open and cannot authorize recovery: '+name,async t=>{
  const {snapshot,attempt}=fixture(t);snapshot(old);attempt(fields);
  const data=await status(false,false);
  assert.equal(data.updateEvidence.dailyCompletedAt,null);
  assert.equal((await recoverPartialEdition(job())).status,409);
  assert.equal(await readPersistedEdition(job()),null);
 });
}

test('future maximum cannot obscure an earlier valid proof, nor authorize recovery',async t=>{
 const {snapshot,attempt}=fixture(t);snapshot(daily);attempt();
 attempt({start:at('04:20'),finish:at('08:00'),check:at('04:21'),outcome:'unchanged'});
 const data=await status(true,true);
 assert.equal(data.updateEvidence.dailyCompletedAt,at('04:05'));
 assert.equal((await recoverPartialEdition(job())).status,409);
 assert.equal((await POST(job())).status,200);
});

test('incomplete proof search fails closed even when last attempt looks good',async t=>{
 const {snapshot,attempt}=fixture(t);snapshot(daily);
 for(let i=0;i<33;i++)attempt();
 const result=await inspectNativeMacro();
 assert.equal(result.dayClosed,false);assert.equal(result.dailyEvidenceUnavailable,true);
 const data=await status(false,false);
 assert.equal(data.updateEvidence.lastValidProviderQueryAt,null);
 assert.equal((await checkNativeMacro()).status,'UNVERIFIED');
 assert.equal((await POST(job())).status,503);
 assert.equal((await recoverPartialEdition(job())).status,409);
});

test('partial recovery requires exactly the completed attempt for that persisted edition',async t=>{
 const {snapshot,attempt}=fixture(t);snapshot(daily);attempt();
 const ev=await readRefreshEvidence();
 let calls=0;
 const deps={now:Date.now,readRefreshEvidence:async()=>ev,readLatestMacroSnapshot,readPersistedEdition,
  collectWithLease:async(_req,recovery)=>{assert.equal(recovery,true);calls++;return Response.json({});}};
 assert.equal((await recoverPartialEdition(job(),deps)).status,200);
 ev.lastAttempt={...ev.lastAttempt,id:'unrelated'};
 assert.equal((await recoverPartialEdition(job(),deps)).status,409);
 assert.equal(calls,1);
});

test('manual cooldown can defer work without marking a successful day',async t=>{
 const {addManual}=fixture(t,at('04:39'));addManual();
 const data=await (await POST(job())).json();
 assert.equal(data.cache.nextDailyAt,boundary);
 assert.equal(data.updateEvidence.dayClosed,false);
 t.mock.timers.tick(6*60000);
 assert.equal(await readPersistedEdition(job()),null);
});

test('a proved day with unreadable snapshot content cannot initiate another collection',async t=>{
 const {db,snapshot,attempt}=fixture(t);snapshot(daily);attempt();
 db.db.prepare("UPDATE macro_snapshots SET metrics_json='{}'").run();
 const state=await checkNativeMacro();
 assert.equal(state.dayClosed,true);assert.equal(state.currentEditionVerified,false);
 assert.equal(state.status,'UNVERIFIED');
 assert.equal((await POST(job())).status,503);
});

const {refreshScheduledMacro}=await import('../lib/macro-core/brange-scheduled.ts');
const scheduled=run=>refreshScheduledMacro(Date.parse(boundary),request().url,run);
const never=async()=>assert.fail('the scheduler must not re-enter collection');

test('scheduled manual cooldown does not verify a day on matching timestamps',async t=>{
 const {addManual}=fixture(t,at('04:39'));addManual();
 const result=await scheduled(POST);
 assert.equal(result.status,'UNVERIFIED');
 assert.equal(result.dayClosed,false);assert.equal(result.currentEditionVerified,false);
});

test('scheduled delayed run skips a closed day even after manual replacement',async t=>{
 const {snapshot,attempt,addManual}=fixture(t);snapshot(daily);attempt();
 assert.equal((await scheduled(never)).status,'VERIFIED');
 addManual();
 const result=await scheduled(never);
 assert.equal(result.dayClosed,true);assert.equal(result.currentEditionVerified,false);
 assert.equal(result.status,'UNVERIFIED');
});

test('scheduled unchanged proof can validate yesterday without issuing another daily request',async t=>{
 const {snapshot,attempt}=fixture(t);snapshot(old);
 let calls=0;
 const run=async req=>{
  calls++;assert.equal(req.headers.get('X-ABCM-Update-Mode'),'daily');
  attempt({edition:old,outcome:'unchanged'});
  return Response.json({requestedAt:old});
 };
 for(let i=0;i<2;i++){
  const result=await scheduled(run);
  assert.equal(result.status,'VERIFIED');assert.equal(result.outcome,'unchanged');
  assert.equal(result.requestedAt,old);
 }
 assert.equal(calls,1);
});

test('future recovery does not consume an ordinary slot or weaken the recovery lock',async t=>{
 const {snapshot,attempt}=fixture(t);snapshot(old);
 attempt({start:at('06:20'),finish:at('06:21'),edition:null,check:null,outcome:'failed',mode:'recovery'});
 const before=await inspectNativeMacro();
 assert.equal(before.futureRecovery,true);assert.equal(before.recoveryUsed,false);
 assert.equal(before.dayClosed,false);assert.equal(before.recoveryEligible,false);
 const deps={now:Date.now,readRefreshEvidence,readLatestMacroSnapshot,
  readEdition:async()=>await (await readPersistedEdition(request())).json(),recover:never,collect:async()=>{
   attempt({edition:old,outcome:'unchanged'});
   return Response.json({requestedAt:old,providerCheckedAt:daily,refreshResult:'unchanged'});
  }};
 const state=await checkNativeMacro(deps);
 assert.equal(state.dayClosed,true);assert.equal(state.currentEditionVerified,true);
 assert.equal(state.recoveryEligible,false);
 assert.equal((await recoverPartialEdition(job())).status,409);
});
