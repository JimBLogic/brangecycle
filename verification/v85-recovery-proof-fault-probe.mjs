/**
 * BrangeCycle v85: DIAGNOSTIC reproduction of the pre-fix recovery decision.
 * Source commit: 3c495cfa58cf6001ee5541ad5c8b6c47ba42c5c0.
 * Save this at verification/v85-recovery-proof-fault-probe.mjs in a disposable
 * checkout of that exact commit, with pinned dependencies already installed.
 * From repository root:
 *   cd sites-current
 *   node --import ./tests/loader.mjs --test --test-reporter=spec ../verification/v85-recovery-proof-fault-probe.mjs
 * PASS means the defect was reproduced, NOT that the product behaved safely.
 * Only in-memory SQLite, test-controlled clock, existing public fixture and
 * stub recovery collectors; every real fetch is forbidden. No live jobs.
 * The corresponding v86 regression tests should show zero stub recovery calls
 * in the fault case; this intentionally demonstrates the opposite on v85.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LocalD1} from '../sites-current/tests/d1-adapter.mjs';
import {referenceCalculation} from '../sites-current/vendor/abcm/model.ts';
import {SOURCE_POLICY_VERSION} from '../sites-current/lib/macro-core/lib/snapshot-policy.mjs';

const env=globalThis.__brangeTestEnv={};
const {readPersistedEdition,recoverPartialEdition}=await import('../sites-current/lib/macro-core/app/api/data/route.ts');
const {inspectNativeMacro,checkNativeMacro}=await import('../sites-current/lib/native-macro-job.ts');
const {readLatestMacroSnapshot}=await import('../sites-current/lib/macro-core/db/runtime.ts');
const {readRefreshEvidence}=await import('../sites-current/lib/macro-core/db/refresh.ts');

function fixture(t,complete){
 // Extend the public fixture with deterministic synthetic observations only
 // to exercise a complete model. The real provider inputs are not queried.
 const raw=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8'));
 const series=raw.series;
 if(complete){
  for(const key of ['dollar','oil'])series[key].unshift({date:'2026-07-26',value:series[key][0].value});
  for(const [key,date] of [['dollar','2026-10-26'],['oil','2026-10-26'],['debtToGdp','2026-07-01']])
   series[key].push({date,value:series[key].at(-1).value});
 }
 const saved=raw.requestedAt,clock=Date.parse(saved),now=clock+3600000,stamp=ms=>new Date(clock+ms).toISOString();
 const native=referenceCalculation(series,[],[],null,clock).model;
 assert.equal(native.modelStatus,complete?'complete':'provisional');
 const db=env.DB=new LocalD1();
 env.MACRO_COMMISSION_AT_UTC=new Date(now).toISOString();
 t.mock.timers.enable({apis:['Date'],now});
 const fetch=t.mock.method(globalThis,'fetch',async()=>assert.fail('provider forbidden'));
 t.after(()=>{db.close();delete env.DB;delete env.MACRO_COMMISSION_AT_UTC;assert.equal(fetch.mock.callCount(),0);assert.equal(db.writes,0);});
 const freshness=raw.freshness.map(f=>({...f,observedAt:series[f.key].at(-1).date}));
 db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run('edition',saved,'daily',native.regime,JSON.stringify(native.scores),JSON.stringify({series,latest:Object.fromEntries(Object.entries(series).map(([k,p])=>[k,p.at(-1)])),freshness,bitcoin:{}}),JSON.stringify({...native,sourcePolicyVersion:SOURCE_POLICY_VERSION,persistence:'ready'}),saved);
 db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('valid',stamp(-60000),stamp(60000),'published','daily',saved,saved,null);
 const request=new Request('https://fixture.invalid/api/macro/data');
 const readEdition=async()=>await (await readPersistedEdition(request)).json();
 let recoveryCalls=0,dailyCalls=0,directCalls=0;
 const deps={now:Date.now,readRefreshEvidence,readLatestMacroSnapshot,readEdition,
  recover:async()=>{recoveryCalls++;return Response.json({})},collect:async()=>{dailyCalls++;return Response.json({})}};
 const direct=dependencies=>recoverPartialEdition(request,{now:Date.now,readRefreshEvidence,readLatestMacroSnapshot,readPersistedEdition,
  collectWithLease:async(_req,recovery)=>{assert.equal(recovery,true);directCalls++;return Response.json({})},...dependencies});
 const failExactProofRead=()=>{
  const originalPrepare=db.prepare.bind(db);
  db.prepare=sql=>{
   const stmt=originalPrepare(sql);
   // Only the exact-edition query fails, not the independently verified
   // current-window evidence query or the actual snapshot read.
   if(sql.includes('WHERE a.snapshot_at=?'))stmt.all=async()=>{throw Error('synthetic isolated proof query failure')};
   return stmt;
  };
 };
 return {deps,direct,readEdition,failExactProofRead,calls:()=>({recoveryCalls,dailyCalls,directCalls})};
}

for(const complete of [true,false])test(`DIAGNOSTIC: v85 proof query failure reproduced for ${complete?'complete':'partial'} saved edition`,async t=>{
 const f=fixture(t,complete);
 const before=await inspectNativeMacro(f.deps);
 assert.equal(before.currentEditionVerified,true);assert.equal(before.dayClosed,true);
 assert.equal(before.recoveryEligible,!complete);
 assert.equal(before.modelStatus,complete?'complete':'provisional');
 const normal=await f.readEdition();assert.notEqual(normal.provenance.modelWithheldReason,'edition-unverified');
 const initial=f.calls();assert.deepEqual(initial,{recoveryCalls:0,dailyCalls:0,directCalls:0});
 f.failExactProofRead();
 const read=await f.readEdition();assert.equal(read.provenance.modelWithheldReason,'edition-unverified');
 const failure=await inspectNativeMacro(f.deps);
 assert.equal(failure.dayClosed,true);assert.equal(failure.currentEditionVerified,true);
 assert.equal(failure.recoveryEligible,true);assert.equal(failure.modelStatus,'withheld');
 const state=await checkNativeMacro(f.deps);
 const direct=await f.direct();assert.equal(direct.status,200);
 const calls=f.calls();assert.deepEqual(calls,{recoveryCalls:1,dailyCalls:0,directCalls:1});
 console.log(JSON.stringify({fixture:complete?'complete':'partial',modelBefore:before.modelStatus,
  usableBefore:before.coverageSufficient,recoveryEligibleBefore:before.recoveryEligible,
  readbackReason:read.provenance.modelWithheldReason,dayClosed:failure.dayClosed,
  currentEditionVerified:failure.currentEditionVerified,recoveryEligibleAfterFault:failure.recoveryEligible,
  modelAfterFault:failure.modelStatus,operatorStatus:state.status,directResponseStatus:direct.status,
  stubCalls:calls,providerCalls:0}));
});
