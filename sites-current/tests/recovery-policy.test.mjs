import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isRecoveryWindow,improvesRecovery} from '../lib/macro-core/lib/recovery-policy.mjs';
test('the recovery window honors Europe/Madrid daylight saving and is limited to 06:00 local',()=>{
 assert.equal(isRecoveryWindow(Date.parse('2026-12-05T05:30:00Z')),true);
 assert.equal(isRecoveryWindow(Date.parse('2026-12-05T04:30:00Z')),false);
 assert.equal(isRecoveryWindow(Date.parse('2026-07-05T04:30:00Z')),true);
 assert.equal(isRecoveryWindow(Date.parse('2026-07-05T05:30:00Z')),false);
});
test('recovering never trades away model weight or existing series',()=>{
 assert.equal(improvesRecovery(0,2,0,2),false);
 assert.equal(improvesRecovery(0,2,.7,18),true);
 assert.equal(improvesRecovery(.8,18,.7,19),false);
 assert.equal(improvesRecovery(.8,18,.81,17),false);
 assert.equal(improvesRecovery(.8,18,.8,19),true);
});
test('two recoveries cannot reserve the same Madrid day even after the first lease ends',async()=>{
 const {DatabaseSync}=await import('node:sqlite');const {readFileSync}=await import('node:fs');const d=new DatabaseSync(':memory:');
 try{
  d.exec(readFileSync('drizzle/0000_complete_loki.sql','utf8'));d.exec(readFileSync('drizzle/0001_cute_trauma.sql','utf8'));
  const wrap=(query,bindings=[])=>({bind:(...args)=>wrap(query,args),all:async()=>({results:d.prepare(query).all(...bindings)}),run:async()=>({success:true,meta:d.prepare(query).run(...bindings)})});
  globalThis.__brangeTestEnv={DB:{prepare:q=>wrap(q)}};
  const {claimRefresh}=await import('../lib/macro-core/db/refresh.ts');
  const now=Date.parse('2026-12-05T05:10:00Z');
  const [a,b]=await Promise.all([claimRefresh('recovery',now),claimRefresh('recovery',now)]);
  assert.equal([a,b].filter(Boolean).length,1);
  d.exec("update macro_refresh_control set owner=null,next_allowed_at='2026-12-05T05:10:00.000Z'");
  assert.equal(await claimRefresh('recovery',now+900_001),null);
  assert.ok(await claimRefresh('recovery',now+86400_000));
 }finally{d.close();}
});
test('one configured commissioning window expires and cannot alter the daily Madrid window',()=>{
 const at='2026-12-04T13:45:00.000Z',t=Date.parse(at);
 assert.equal(isRecoveryWindow(t-1,at),false);
 assert.equal(isRecoveryWindow(t,at),true);
 assert.equal(isRecoveryWindow(t+14*60_000,at),true);
 assert.equal(isRecoveryWindow(t+15*60_000,at),false);
 assert.equal(isRecoveryWindow(t+86400_000,at),false);
 assert.equal(isRecoveryWindow(t,'invalid'),false);
});

test('a same-coverage recovery can restore the index but never discard a previously usable score',()=>{
 assert.equal(improvesRecovery(.85,20,.85,20,false,true),true);
 assert.equal(improvesRecovery(.85,20,.86,21,true,false),false);
 assert.equal(improvesRecovery(.85,20,.84,20,false,true),false);
 assert.equal(improvesRecovery(.85,20,.85,19,false,true),false);
 assert.equal(improvesRecovery(.85,20,.86,20,true,true),true);
});

test('native recovery and reporting both require the saved score for a full-coverage edition',async()=>{
 const {recoverPartialEdition}=await import('../lib/macro-core/app/api/data/route.ts');
 const stamp='2026-12-05T04:01:00.000Z';
 const proof={id:'daily',mode:'daily',outcome:'published',started_at:stamp,finished_at:stamp,provider_checked_at:stamp,snapshot_at:stamp,snapshot_exists:1};
 const req=new Request('https://fixture.invalid/api/macro/data',{method:'POST'});
 const provenance={modelStatus:'complete',availableWeight:1};
 const snapshot={requestedAt:stamp,provenance,metrics:{series:Object.fromEntries(Array.from({length:20},(_,i)=>['series'+i,[{}]]))}};
 let score=null,lastRecoveryAt=null,editionAt=stamp,now=Date.parse('2026-12-05T05:30:00Z'),calls=0;
 const deps={
  now:()=>now,
  readRefreshEvidence:async()=>({lastAttempt:proof,latestValidDaily:proof,dailyCompletedAt:stamp,lastRecoveryAt}),
  readLatestMacroSnapshot:async()=>snapshot,
  readPersistedEdition:async request=>{assert.equal(request.method,'GET');return Response.json({requestedAt:editionAt,provenance,updateEvidence:{currentEditionVerified:true,lastValidProviderQueryAt:stamp,latestValidDaily:proof},derived:{scores:{composite:score}}});},
  collectWithLease:async(request,recovery)=>{assert.equal(request,req);assert.equal(recovery,true);calls++;return Response.json({ok:true});}
 };
 const call=()=>recoverPartialEdition(req,deps);
 assert.equal((await call()).status,200);
 assert.equal(calls,1);
 score=51;
 let blocked=await call();
 assert.equal(blocked.status,409);
 assert.equal((await blocked.json()).errorCode,'recovery_not_needed');
 score=null;editionAt='2026-12-05T05:00:00Z';
 assert.equal((await call()).status,503);
 editionAt=stamp;lastRecoveryAt='2026-12-05T05:15:00Z';
 assert.equal((await (await call()).json()).errorCode,'recovery_already_attempted');
 now=Date.parse('2026-12-05T06:30:00Z');
 assert.equal((await (await call()).json()).errorCode,'recovery_outside_window');
 assert.equal(calls,1);
});
