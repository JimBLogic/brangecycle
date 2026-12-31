import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LocalD1} from './d1-adapter.mjs';
import {referenceCalculation} from '../vendor/abcm/model.ts';
import {SOURCE_POLICY_VERSION} from '../lib/macro-core/lib/snapshot-policy.mjs';

const env=globalThis.__brangeTestEnv={};
const {readPersistedEdition,recoverPartialEdition}=await import('../lib/macro-core/app/api/data/route.ts');
const {inspectNativeMacro,checkNativeMacro}=await import('../lib/native-macro-job.ts');
const {readLatestMacroSnapshot}=await import('../lib/macro-core/db/runtime.ts');
const {readRefreshEvidence}=await import('../lib/macro-core/db/refresh.ts');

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

for(const complete of [true,false])test(`exact proof read failure must not trigger recovery of ${complete?'complete':'partial'} saved edition`,async t=>{
 const f=fixture(t,complete);
 const before=await inspectNativeMacro(f.deps);
 assert.equal(before.currentEditionVerified,true);assert.equal(before.editionProofUnavailable,false);
 assert.equal(before.recoveryEligible,!complete);
 f.failExactProofRead();
 const read=await f.readEdition();assert.equal(read.provenance.modelWithheldReason,'edition-unverified');
 const state=await checkNativeMacro(f.deps);
 assert.equal(state.dayClosed,true);assert.equal(state.currentEditionVerified,true);
 assert.equal(state.verified,false);assert.equal(state.editionProofUnavailable,true);
 assert.equal(state.recoveryEligible,false);assert.equal(state.status,'UNVERIFIED');assert.equal(state.errorCode,'persistence_unconfirmed');
 const direct=await f.direct();assert.equal(direct.status,503);assert.equal((await direct.json()).errorCode,'persistence_unconfirmed');
 assert.deepEqual(f.calls(),{recoveryCalls:0,dailyCalls:0,directCalls:0});
});

test('valid exact proof prevents recovery of complete model and still permits genuine partial recovery',async t=>{
 const f=fixture(t,true);
 const complete=await checkNativeMacro(f.deps);assert.equal(complete.status,'ALREADY_VERIFIED');
 const blocked=await f.direct();assert.equal(blocked.status,409);assert.equal((await blocked.json()).errorCode,'recovery_not_needed');
 assert.deepEqual(f.calls(),{recoveryCalls:0,dailyCalls:0,directCalls:0});
});

test('valid partial model may recover; missing or changed readback proof cannot',async t=>{
 const f=fixture(t,false);
 const read=await f.readEdition();assert.ok(read.updateEvidence.currentEditionVerified);
 for(const evidence of [undefined,{...read.updateEvidence,lastValidProviderQueryAt:'2026-10-26T18:46:20.477Z'},
  {...read.updateEvidence,latestValidDaily:{id:'other-attempt'}},{...read.updateEvidence,currentEditionVerified:false}]){
  const blocked=await f.direct({readPersistedEdition:async()=>Response.json({...read,updateEvidence:evidence})});
  assert.equal(blocked.status,503);assert.equal((await blocked.json()).errorCode,'persistence_unconfirmed');
 }
 assert.deepEqual(f.calls(),{recoveryCalls:0,dailyCalls:0,directCalls:0});
 for(const evidence of [undefined,{...read.updateEvidence,lastValidProviderQueryAt:'2026-10-26T18:46:20.477Z'},
  {...read.updateEvidence,latestValidDaily:{...read.updateEvidence.latestValidDaily,id:'other-attempt'}},
  {...read.updateEvidence,currentEditionVerified:false}]){
  const checked=await checkNativeMacro({...f.deps,readEdition:async()=>({...read,updateEvidence:evidence})});
  assert.equal(checked.status,'UNVERIFIED');assert.equal(checked.recoveryEligible,false);assert.equal(checked.editionProofUnavailable,true);
 }
 assert.deepEqual(f.calls(),{recoveryCalls:0,dailyCalls:0,directCalls:0});
 const state=await inspectNativeMacro(f.deps);assert.equal(state.recoveryEligible,true);
 await checkNativeMacro(f.deps);assert.equal((await f.direct()).status,200);
 assert.deepEqual(f.calls(),{recoveryCalls:1,dailyCalls:0,directCalls:1});
});
