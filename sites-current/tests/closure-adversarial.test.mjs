import {test} from 'node:test';
import assert from 'node:assert/strict';
globalThis.__brangeTestEnv??={};
const {inspectNativeMacro,checkNativeMacro}=await import('../lib/native-macro-job.ts');

const at=time=>'2026-12-28T'+time+':00.000Z';
const publication=(id,time,mode='daily')=>({
 id,mode,outcome:'published',started_at:at(time),finished_at:at(time),
 snapshot_at:at(time),provider_checked_at:at(time),snapshot_exists:1,
});
const daily=publication('daily','04:05');
const manual=publication('manual','04:25','manual');
const retained={...daily,id:'unchanged',outcome:'unchanged',started_at:at('04:44'),
 snapshot_at:manual.snapshot_at,provider_checked_at:at('04:45'),finished_at:at('04:46')};

// Use the Madrid recovery hour and a deliberately incomplete edition. Accidental
// permission to recover would therefore make a provider call in these scenarios.
function scenario({latest=daily,proof=daily,current=latest?.snapshot_at,readback=current,extra={}}={}){
 const evidence={lastAttempt:latest,latestValidDaily:proof,dailyCompletedAt:proof?.finished_at??null,
  dailyEvidenceUnavailable:false,active:false,lastRecoveryAt:null,nextAllowedAt:null,...extra};
 const deps={
  now:()=>Date.parse(at('05:15')),
  readRefreshEvidence:async()=>evidence,
  readLatestMacroSnapshot:async()=>current?{requestedAt:current}:null,
  readEdition:async()=>{
   if(!readback)return null;
   // Match the native response: a current proof is bound to the exact
   // readback edition, even when the most recent attempt has failed.
   const exact=!evidence.dailyEvidenceUnavailable&&evidence.latestValidDaily?.snapshot_at===readback;
   return {requestedAt:readback,provenance:{modelStatus:'provisional',availableWeight:.87},
    updateEvidence:{currentEditionVerified:exact,lastValidProviderQueryAt:exact?evidence.latestValidDaily.provider_checked_at:null,
     latestValidDaily:evidence.latestValidDaily},derived:{scores:{composite:51}},series:{m2:[{}]}};
  },
  collect:async()=>assert.fail('unexpected daily collection'),
  recover:async()=>assert.fail('unexpected partial recovery'),
 };
 return {deps,evidence};
}

function flags(state,closed,verified){
 assert.equal(state.dayClosed,closed);
 assert.equal(state.currentEditionVerified,verified);
 assert.equal(state.checkedToday,verified);
}

test('manual before daily does not close the day, a later unchanged proof closes it exactly once',async()=>{
 const {deps,evidence}=scenario({latest:manual,proof:null});
 deps.now=()=>Date.parse(at('04:50'));
 let calls=0;
 deps.collect=async req=>{
  calls++;
  assert.equal(req.method,'POST');
  assert.equal(req.headers.get('X-ABCM-Update-Mode'),'daily');
  Object.assign(evidence,{lastAttempt:retained,latestValidDaily:retained,dailyCompletedAt:retained.finished_at});
  return Response.json({requestedAt:retained.snapshot_at,providerCheckedAt:retained.provider_checked_at,refreshResult:'unchanged'});
 };
 flags(await inspectNativeMacro(deps),false,false);
 const first=await checkNativeMacro(deps);
 flags(first,true,true);
 assert.equal(first.status,'VERIFIED');
 assert.equal(first.editionAt,manual.snapshot_at);
 assert.equal(first.providerCheckedAt,retained.provider_checked_at);
 assert.equal((await checkNativeMacro(deps)).status,'ALREADY_VERIFIED');
 assert.equal(calls,1);
});

test('manual after daily preserves scheduler closure but cannot borrow a check or trigger recovery',async()=>{
 const {deps}=scenario({latest:manual});
 for(const state of [await inspectNativeMacro(deps),await checkNativeMacro(deps)]){
  flags(state,true,false);
  assert.equal(state.recoveryEligible,false);
  assert.equal(state.providerCheckedAt,null);
  assert.equal(state.editionAt,manual.snapshot_at);
 }
 assert.equal((await checkNativeMacro(deps)).status,'UNVERIFIED');
});

test('a divergent, absent or noncanonical edition read never reopens a proven day',async()=>{
 for(const [current,readback] of [
  [daily.snapshot_at,manual.snapshot_at],[daily.snapshot_at,null],[null,daily.snapshot_at],
  [daily.snapshot_at.replace('Z','+00:00'),daily.snapshot_at.replace('Z','+00:00')],
 ]){
  const {deps}=scenario({current,readback});
  const state=await checkNativeMacro(deps);
  flags(state,true,false);
  assert.equal(state.status,'UNVERIFIED');
  assert.equal(state.providerCheckedAt,null);
  assert.equal(state.recoveryEligible,false);
 }
});

test('failed recovery preserves an earlier unchanged proof of the retained edition, never a different edition',async()=>{
 const failed={id:'failed',mode:'recovery',started_at:at('05:01'),finished_at:at('05:02'),outcome:'failed'};
 for(const current of [retained.snapshot_at,daily.snapshot_at]){
  const {deps}=scenario({latest:failed,proof:retained,current,extra:{lastRecoveryAt:failed.started_at}});
  const state=await checkNativeMacro(deps);
  const same=current===retained.snapshot_at;
  flags(state,true,same);
  assert.equal(state.verified,false);
  assert.equal(state.recoveryEligible,false);
  assert.equal(state.providerCheckedAt,same?retained.provider_checked_at:null);
  assert.equal(state.status,same?'ALREADY_VERIFIED':'UNVERIFIED');
 }
});

test('a corrupt last row cannot authorize recovery using a previous valid daily proof',async()=>{
 const broken={...retained,id:'broken',snapshot_at:daily.snapshot_at,provider_checked_at:at('04:39')};
 const {deps}=scenario({latest:broken});
 const result=await checkNativeMacro(deps);
 flags(result,true,true);
 assert.equal(result.verified,false);
 assert.equal(result.recoveryEligible,false);
 assert.equal(result.providerCheckedAt,daily.provider_checked_at);
});

test('failed or overflowing proof query cannot fall back to lastAttempt or initiate a write',async()=>{
 const {deps}=scenario({proof:null,extra:{dailyEvidenceUnavailable:true,dailyCompletedAt:daily.finished_at}});
 const result=await checkNativeMacro(deps);
 flags(result,false,false);
 assert.equal(result.status,'UNVERIFIED');
 assert.equal(result.recoveryEligible,false);
 deps.readRefreshEvidence=async()=>{throw Error('proof read failed');};
 await assert.rejects(checkNativeMacro(deps),/proof read failed/);
});
