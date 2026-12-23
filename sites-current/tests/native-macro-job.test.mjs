import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkNativeMacro,inspectNativeMacro,isMacroOwner} from '../lib/native-macro-job.ts';

test('the external native writer needs a configured owner and Sites-provided identity',()=>{
 const make=(email,id='user-verified')=>new Headers({'oai-authenticated-user-id':id,'oai-authenticated-user-email':email});
 const owner='owner@example.invalid';
 assert.equal(isMacroOwner(make('Owner@EXAMPLE.INVALID'),owner),true);
 assert.equal(isMacroOwner(make('viewer@example.invalid'),owner),false);
 assert.equal(isMacroOwner(make(owner,''),owner),false);
 assert.equal(isMacroOwner(make(owner),undefined),false);
});
function fake(persist=true,changed=true){
 let calls=0,attempt=null,edition=null;
 const stamp=new Date().toISOString();
 const deps={
  now:()=>Date.now(),
  readRefreshEvidence:async()=>({lastAttempt:attempt,dailyCompletedAt:attempt?.finished_at??null}),
  readLatestMacroSnapshot:async()=>edition,
  readEdition:async()=>edition,
  collect:async(request)=>{
   calls++;assert.equal(request.method,'POST');assert.equal(request.headers.get('X-ABCM-Update-Mode'),'daily');
   if(persist){edition={requestedAt:stamp,provenance:{modelStatus:'provisional'},series:{m2:[{}]}};attempt={id:'a',outcome:changed?'published':'unchanged',mode:'daily',provider_checked_at:stamp,snapshot_at:stamp,finished_at:stamp};}
   return Response.json({requestedAt:stamp,providerCheckedAt:stamp,refreshResult:changed?'published':'unchanged'});
  }
 };
 return {deps,calls:()=>calls};
}
test('checks new and unchanged only after native durable readback; HTTP 200 without matching storage is unverified',async()=>{
 for(const changed of [true,false]){
  const f=fake(true,changed);
  const a=await checkNativeMacro(f.deps);
  assert.equal(a.status,'VERIFIED');assert.equal(a.outcome,changed?'published':'unchanged');
  assert.equal(a.series,1);
 }
 const f=fake(false);const noStorage=await checkNativeMacro(f.deps);
 assert.equal(noStorage.status,'UNVERIFIED');assert.equal(noStorage.providerCheckedAt,null);
});

test('partial recovery runs once in the Madrid recovery hour and respects cooldown',async()=>{
 const now=Date.parse('2026-12-05T05:30:00Z'),stamp='2026-12-05T04:01:00Z',replacement='2026-12-05T05:30:00Z';
 let check=stamp,attempt={id:'daily',outcome:'published',mode:'daily',provider_checked_at:stamp,snapshot_at:stamp,finished_at:stamp},recoveryAt=null,calls=0,wait=true;
 const getEdition=async()=>({requestedAt:check,provenance:{modelStatus:'withheld',availableWeight:0},series:{vix:[{}]}});
 const deps={now:()=>now,readRefreshEvidence:async()=>({lastAttempt:attempt,dailyCompletedAt:stamp,lastRecoveryAt:recoveryAt,nextAllowedAt:wait?'2026-12-05T05:40:00Z':null}),
  readLatestMacroSnapshot:getEdition,readEdition:getEdition,collect:()=>assert.fail('daily call after publication'),
  recover:async()=>{calls++;check=replacement;recoveryAt=replacement;attempt={id:'recovery',outcome:'published',mode:'recovery',provider_checked_at:check,snapshot_at:check,finished_at:check};return Response.json({requestedAt:check,providerCheckedAt:check,refreshResult:'published'});}
 };
 assert.equal((await checkNativeMacro(deps)).status,'WAITING');assert.equal(calls,0);
 wait=false;assert.equal((await checkNativeMacro(deps)).status,'VERIFIED');
 assert.equal((await checkNativeMacro(deps)).status,'ALREADY_VERIFIED');assert.equal(calls,1);
});

test('persisted provenance is not enough for index readiness: the returned score must be 0–100',async()=>{
 const now=Date.parse('2026-12-05T05:30:00Z'),stamp='2026-12-05T04:01:00Z';
 const attempt={id:'daily',outcome:'published',mode:'daily',provider_checked_at:stamp,snapshot_at:stamp,finished_at:stamp};
 for(const score of [null,undefined,'51',-1,101,NaN,0,51,100]){
  const expected=typeof score==='number'&&Number.isFinite(score)&&score>=0&&score<=100;
  const edition={requestedAt:stamp,provenance:{modelStatus:'complete',availableWeight:1},
   series:Object.fromEntries(Array.from({length:20},(_,i)=>['series'+i,[{}]])),derived:{scores:{composite:score}}};
  const deps={now:()=>now,readRefreshEvidence:async()=>({lastAttempt:attempt,dailyCompletedAt:stamp}),
   readLatestMacroSnapshot:async()=>edition,readEdition:async()=>edition};
  const result=await inspectNativeMacro(deps);
  assert.equal(result.verified,true,'database readback remains distinct from index readiness');
  assert.equal(result.coverageSufficient,expected,`score: ${score}`);
  assert.equal(result.recoveryEligible,!expected,`score: ${score}`);
 }
});

test('failed recovery cannot erase the successful check linked to the edition or start another collection',async()=>{
 const now=Date.parse('2026-12-10T14:10Z'),stamp='2026-12-10T04:02:17.654Z',later='2026-12-10T05:03:00.000Z';
 const edition={requestedAt:stamp,provenance:{modelStatus:'provisional',availableWeight:.85},derived:{scores:{composite:51}}};
 let confirmed=stamp;
 const deps={now:()=>now,readRefreshEvidence:async()=>({lastAttempt:{id:'recovery-failed',mode:'recovery',outcome:'failed',error_code:'fixture'},latestValidDaily:{snapshot_at:confirmed,provider_checked_at:stamp,finished_at:stamp},dailyCompletedAt:stamp,lastRecoveryAt:later}),
  readLatestMacroSnapshot:async()=>edition,readEdition:async()=>edition,collect:()=>assert.fail('duplicate daily collection')};
 const result=await checkNativeMacro(deps);
 assert.equal(result.status,'ALREADY_VERIFIED');
 assert.equal(result.checkedToday,true);
 assert.equal(result.verified,false);
 assert.equal(result.recoveryEligible,false);
 assert.equal(result.providerCheckedAt,stamp);
 assert.equal(result.outcome,'failed');
 confirmed='2026-12-09T04:03:00.000Z';
 assert.equal((await inspectNativeMacro(deps)).checkedToday,false);
});
