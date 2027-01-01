import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LocalD1} from './d1-adapter.mjs';
import {referenceCalculation} from '../vendor/abcm/model.ts';
import {SOURCE_POLICY_VERSION} from '../lib/macro-core/lib/snapshot-policy.mjs';

// Regression for the origin cache divergence reproduced in v85 and v86.
// All reads are actual route handlers. Only a public pinned fixture, an
// in-memory D1 adapter, and synthetic writes by the test are used.
const raw=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8'));
const saved=raw.requestedAt,clock=Date.parse(saved),minute=60_000,hour=60*minute;
const stamp=ms=>new Date(clock+ms).toISOString();
const env=globalThis.__brangeTestEnv={};
const {GET:homeGET}=await import('../app/api/data/route.ts');
const {GET:macroGET}=await import('../app/api/macro/data/route.ts');
const {GET:readingGET}=await import('../app/api/reading/route.ts');
const {GET:snapshotGET}=await import('../app/api/snapshots/[id]/route.ts');
const {adaptABCM}=await import('../lib/shared-source.ts');
const {sameCurrentReading}=await import('../components/comparison.tsx');
const {readPersistedEdition}=await import('../lib/macro-core/app/api/data/route.ts');
const {readPublicReliability,readVerifiedEditionCheck}=await import('../lib/public-reliability.ts');
const {hasExactEditionProofReadback}=await import('../lib/durable-refresh-proof.ts');
const paths={home:'/api/data',macro:'/api/macro/data'};
const sha=text=>createHash('sha256').update(text).digest('hex');
const req=(path,tag)=>new Request('https://fixture.invalid'+path,tag===undefined?{}:{headers:{'If-None-Match':tag}});
const readingPath=at=>'/api/reading?previous=1&at='+encodeURIComponent(at);

function nativeRows(db){
 return Object.fromEntries(['macro_snapshots','macro_refresh_attempts','macro_refresh_control']
   .map(table=>[table,db.db.prepare(`SELECT * FROM ${table} ORDER BY id`).all()]));
}
function nativeDigest(db){return sha(JSON.stringify(nativeRows(db)));}
function makeFixture(t,offset=hour){
 t.mock.timers.enable({apis:['Date'],now:clock+offset});
 const stores=[];
 const fetch=t.mock.method(globalThis,'fetch',async()=>assert.fail('provider/network forbidden'));
 t.after(()=>{delete env.DB;for(const db of stores)db.close();assert.equal(fetch.mock.callCount(),0);});
 const create=({proof=true}={})=>{
  const db=new LocalD1();stores.push(db);
  let id=0;
  const snapshot=(at=saved,mode='daily',series=raw.series)=>{
   const native=referenceCalculation(series,series.treasuryDebt??[],[],null,Date.parse(at)).model;
   const freshness=raw.freshness.filter(f=>series[f.key]?.length).map(f=>({...f,observedAt:series[f.key].at(-1).date}));
   const metrics={series,latest:Object.fromEntries(Object.entries(series).map(([k,p])=>[k,p.at(-1)])),freshness,bitcoin:{}};
   db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run(
     'snap-'+(++id),at,mode,native.regime,JSON.stringify(native.scores),JSON.stringify(metrics),
     JSON.stringify({...native,sourcePolicyVersion:SOURCE_POLICY_VERSION,persistence:'ready'}),at);
  };
  const attempt=({start=stamp(-minute),finish=stamp(minute),outcome='published',mode='daily',edition=saved,check=saved}={})=>{
   db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run(
     'proof-'+(++id),start,finish,outcome,mode,edition,check,outcome==='failed'?'PROVIDER_UNAVAILABLE':null);
  };
  snapshot();if(proof)attempt();
  return {db,snapshot,attempt,activate(){env.DB=db;}};
 };
 return {create,tick:ms=>t.mock.timers.tick(ms),now:()=>new Date().toISOString()};
}

async function routeRead(fn,path,tag,...args){
 const response=await fn(req(path,tag),...args),body=await response.text();
 return {status:response.status,etag:response.headers.get('etag'),cache:response.headers.get('cache-control'),
   text:body,value:body?JSON.parse(body):null};
}
function assertCurrent(r,label){
 assert.equal(r.cache,'no-store',label+' current representation must not be cached');
 if(r.status===200)assert.equal(r.etag,'"'+sha(r.text)+'"',label+' validator describes exact projected body');
 if(r.status===304)assert.equal(r.text,'',label+' 304 has no body');
}
async function readBoth(f,label,tags={}){
 const before=nativeDigest(f.db);
 const home=await routeRead(homeGET,paths.home,tags.home);
 const macro=await routeRead(macroGET,paths.macro,tags.macro);
 assert.equal(nativeDigest(f.db),before,label+' reads cannot mutate native rows');
 assertCurrent(home,label+' Home');assertCurrent(macro,label+' Macro');
 return {home,macro};
}
function expectPair(pair,{at,score,weight,check},label){
 const {home,macro}=pair;
 assert.equal(home.status,200,label+' home');
 assert.equal(macro.status,200,label+' macro');
 assert.equal(home.value.committedAt,at,label+' home edition');
 assert.equal(macro.value.requestedAt,at,label+' macro edition');
 assert.equal(home.value.sharedSource.mode,'BRANGE_NATIVE',label+' mode');
 assert.equal(home.value.model.scores.composite,score,label+' home score');
 assert.equal(macro.value.derived.scores.composite,score,label+' macro score');
 assert.equal(home.value.inputsCoverage.usableWeight,weight,label+' home weight');
 assert.equal(macro.value.provenance.availableWeight,weight,label+' macro weight');
 assert.equal(home.value.lastCheck,check,label+' exact source check');
 assert.deepEqual(home.value.model.scores,macro.value.derived.scores,label+' complete score vector');
 assert.deepEqual(home.value.model.signalReady,macro.value.provenance.signalReady,label+' readiness');
 if(score===null){
  assert.ok(Object.values(home.value.model.scores).every(v=>v===null),label+' technical hold nulls not zero scores');
  assert.ok(Object.values(macro.value.provenance.signalReady).every(v=>v===false),label+' no fabricated readiness');
  assert.notEqual(home.value.observations.m2.value,null,label+' observations remain available');
 }
 // Enforce the public data boundary while exercising warm and cold projections.
 for(const key of ['creditSpread','sp500','vix','bitcoin']){
  assert.ok(!(key in macro.value.series),label+' restricted series suppressed: '+key);
 }
}
function tags(pair){return {home:pair.home.etag,macro:pair.macro.etag};}
async function assertMatchingValidators(f,pair,label){
 for(const weak of [false,true]){
  const expected=tags(pair);
  const conditional=await readBoth(f,label+(weak?' weak':' strong'),
    Object.fromEntries(Object.entries(expected).map(([k,v])=>[k,(weak?'W/':'')+v])));
  assert.equal(conditional.home.status,304,label+' home exact validator');
  assert.equal(conditional.macro.status,304,label+' macro exact validator');
 }
 const wildcard=await readBoth(f,label+' wildcard',{home:'*',macro:'*'});
 assert.equal(wildcard.home.status,200,label+' wildcard does not prove stored bytes');
 assert.equal(wildcard.macro.status,200,label+' wildcard does not prove stored bytes');
}
async function exactSnapshot(f,id,tag){
 const before=nativeDigest(f.db);
 const result=await routeRead(snapshotGET,'/api/snapshots/'+id,tag,{params:Promise.resolve({id})});
 assert.equal(nativeDigest(f.db),before,'historical route does not mutate native rows');
 assert.equal(result.cache,'private, max-age=3600, must-revalidate','immutable history cache unchanged');
 return result;
}
async function reading(f,at,tag){
 const before=nativeDigest(f.db);
 const result=await routeRead(readingGET,readingPath(at),tag);
 assert.equal(nativeDigest(f.db),before,'reading route does not mutate native rows');
 assertCurrent(result,'reading');
 return result;
}

test('same-store transition is immediate: warm -> manual -> exact proof -> failed retry; validators track actual projection',async t=>{
 const x=makeFixture(t),f=x.create();f.activate();
 const warm=await readBoth(f,'warm');
 expectPair(warm,{at:saved,score:52,weight:.72,check:saved},'warm');
 await assertMatchingValidators(f,warm,'warm');
 const history=await exactSnapshot(f,warm.home.value.id);
 assert.equal(history.status,200);
 assert.equal(history.value.historical,true);
 assert.equal(history.value.currentReading,false);
 assert.equal(history.value.edition.committedAt,saved);
 assert.equal((await exactSnapshot(f,warm.home.value.id,history.etag)).status,304);

 x.tick(1);
 const manualAt=x.now();
 f.snapshot(manualAt,'manual');
 f.attempt({mode:'manual',edition:manualAt,start:manualAt,finish:manualAt,check:manualAt});
 const held=await readBoth(f,'manual +1ms',tags(warm));
 expectPair(held,{at:manualAt,score:null,weight:0,check:null},'manual +1ms');
 assert.notEqual(held.home.etag,warm.home.etag);
 assert.notEqual(held.macro.etag,warm.macro.etag);
 const oldReading=await reading(f,saved);
 assert.equal(oldReading.status,409,'old comparison edition rejected rather than reused');
 const heldReading=await reading(f,manualAt);
 assert.equal(heldReading.status,200);
 assert.equal(heldReading.value.state,'partial');
 assert.equal(heldReading.value.verification,null);
 assert.equal(heldReading.value.currentScore,null);
 await assertMatchingValidators(f,held,'manual hold');

 x.tick(299_998);
 const heldBeforeTTL=await readBoth(f,'manual +299999ms');
 expectPair(heldBeforeTTL,{at:manualAt,score:null,weight:0,check:null},'manual +299999ms');
 x.tick(1);
 const proofAt=x.now();
 f.attempt({mode:'recovery',outcome:'unchanged',edition:manualAt,start:proofAt,finish:proofAt,check:proofAt});
 const recovered=await readBoth(f,'exact proof arrives',tags(heldBeforeTTL));
 expectPair(recovered,{at:manualAt,score:52,weight:.72,check:proofAt},'exact proof arrives');
 assert.notEqual(recovered.home.etag,held.home.etag);
 assert.notEqual(recovered.macro.etag,held.macro.etag);
 const provedReading=await reading(f,manualAt,heldReading.etag);
 assert.equal(provedReading.status,200,'old reading validator cannot hide valid proof');
 assert.equal(provedReading.value.verification.checkedAt,proofAt);
 assert.equal(provedReading.value.at,manualAt);
 assert.notEqual(provedReading.value.state,'partial');
 await assertMatchingValidators(f,recovered,'exact proof');
 assert.equal((await reading(f,manualAt,provedReading.etag)).status,304);
 assert.equal((await reading(f,manualAt,'*')).status,200);

 x.tick(1);
 const failureAt=x.now();
 f.attempt({mode:'recovery',outcome:'failed',edition:null,start:failureAt,finish:failureAt,check:null});
 const retried=await readBoth(f,'failed retry after exact proof');
 expectPair(retried,{at:manualAt,score:52,weight:.72,check:proofAt},'failed retry keeps exact proof');
 const unchanged=await exactSnapshot(f,warm.home.value.id);
 assert.equal(unchanged.status,200);
 assert.equal(unchanged.text,history.text,'historical payload is byte-identical across current transitions');
 assert.equal(unchanged.etag,history.etag);
});

test('same-store warm proof expires only after exact 36h boundary',async t=>{
 const x=makeFixture(t,36*hour-1),f=x.create();f.activate();
 const warm=await readBoth(f,'expiry -1ms');
 expectPair(warm,{at:saved,score:52,weight:.72,check:saved},'expiry -1ms');
 x.tick(1);
 const boundary=await readBoth(f,'expiry exact');
 expectPair(boundary,{at:saved,score:52,weight:.72,check:saved},'expiry exact');
 x.tick(1);
 const past=await readBoth(f,'expiry +1ms',tags(boundary));
 expectPair(past,{at:saved,score:null,weight:0,check:saved},'expiry +1ms');
 assert.notEqual(past.home.etag,boundary.home.etag);
 assert.notEqual(past.macro.etag,boundary.macro.etag);
});

test('native snapshot loss bypasses warm state; corrupt newest archive is ignored and retained fallback stays held',async t=>{
 const x=makeFixture(t),f=x.create();f.activate();
 const warm=await readBoth(f,'warm before loss');
 expectPair(warm,{at:saved,score:52,weight:.72,check:saved},'warm before loss');
 const originalHistory=await exactSnapshot(f,warm.home.value.id);
 assert.equal(originalHistory.status,200);
 // Distinct content, using the existing fixture only. Archived payloads are
 // never returned as current verified data; the newer row deliberately fails
 // the saved edition id/hash check.
 const archiveRaw=structuredClone(raw);
 archiveRaw.series.m2.at(-1).value+=1;
 archiveRaw.latest.m2={...archiveRaw.series.m2.at(-1)};
 const valid=await adaptABCM(archiveRaw,null,Date.now());
 const invalid=structuredClone(valid);
 invalid.edition.id='bc-000000000000000000000000';
 f.db.db.prepare('INSERT INTO shared_source_editions(id,source_at,payload_json) VALUES(?,?,?)')
   .run(valid.edition.id,saved,JSON.stringify(valid));
 f.db.db.prepare('INSERT INTO shared_source_editions(id,source_at,payload_json) VALUES(?,?,?)')
   .run(invalid.edition.id,stamp(minute),JSON.stringify(invalid));
 f.db.db.prepare('DELETE FROM macro_snapshots').run();
 x.tick(1);
 const lost=await readBoth(f,'native lost +1ms',tags(warm));
 assert.equal(lost.macro.status,503,'no retained ready macro payload');
 assert.equal(lost.macro.value.status,'UNAVAILABLE');
 assert.equal(lost.home.status,200,'valid historical archive remains reachable');
 assert.equal(lost.home.value.id,valid.edition.id,'corrupt newer archive cannot replace validated predecessor');
 assert.equal(lost.home.value.sharedSource.mode,'LAST_VALID_SHARED');
 assert.equal(lost.home.value.lastCheck,null);
 assert.equal(lost.home.value.model.scores.composite,null);
 assert.equal(lost.home.value.inputsCoverage.usableWeight,0);
 assert.ok(Object.values(lost.home.value.model.scores).every(v=>v===null));
 assert.equal((await reading(f,saved)).status,409);
 const retained=await exactSnapshot(f,warm.home.value.id);
 assert.equal(retained.text,originalHistory.text);
 assert.equal(retained.etag,originalHistory.etag);
});

test('lost D1 binding never serves warmed current data; reappearance is read afresh',async t=>{
 const x=makeFixture(t),f=x.create();f.activate();
 const warm=await readBoth(f,'warm before DB loss');
 expectPair(warm,{at:saved,score:52,weight:.72,check:saved},'warm before DB loss');
 delete env.DB;
 const lost=await readBoth(f,'binding lost',tags(warm));
 assert.equal(lost.home.status,503);
 assert.equal(lost.macro.status,503);
 assert.equal(lost.home.value.status,'UNAVAILABLE');
 assert.equal(lost.macro.value.status,'UNAVAILABLE');
 assert.ok(!('model' in lost.home.value));
 assert.ok(!('derived' in lost.macro.value));
 f.activate();
 const restored=await readBoth(f,'binding restored');
 expectPair(restored,{at:saved,score:52,weight:.72,check:saved},'binding restored');
});

test('two independent D1 stores never inherit another store’s current verification',async t=>{
 const x=makeFixture(t),a=x.create(),b=x.create({proof:false});
 a.activate();
 const warmA=await readBoth(a,'store A verified');
 expectPair(warmA,{at:saved,score:52,weight:.72,check:saved},'store A verified');
 b.activate();
 const heldB=await readBoth(b,'store B unverified',tags(warmA));
 expectPair(heldB,{at:saved,score:null,weight:0,check:null},'store B unverified');
 a.activate();
 expectPair(await readBoth(a,'return to A'),{at:saved,score:52,weight:.72,check:saved},'return to A');
 b.activate();
 b.attempt();
 const verifiedB=await readBoth(b,'B exact proof added',tags(heldB));
 expectPair(verifiedB,{at:saved,score:52,weight:.72,check:saved},'B exact proof added');
 a.activate();
 a.db.db.prepare('DELETE FROM macro_snapshots').run();
 const lostA=await readBoth(a,'A native lost');
 assert.equal(lostA.macro.status,503);
 if(lostA.home.status===200){
  assert.notEqual(lostA.home.value.sharedSource.mode,'BRANGE_NATIVE');
  assert.equal(lostA.home.value.model.scores.composite,null);
  assert.equal(lostA.home.value.inputsCoverage.usableWeight,0);
  assert.equal(lostA.home.value.lastCheck,null);
 }else assert.equal(lostA.home.status,503);
 b.activate();
 expectPair(await readBoth(b,'B remains verified'),{at:saved,score:52,weight:.72,check:saved},'B remains verified');
});

test('duplicate different bytes at the same timestamp invalidate current proof, while deletion restores the unique edition',async t=>{
 const x=makeFixture(t),f=x.create();f.activate();
 const warm=await readBoth(f,'warm before duplicate');
 expectPair(warm,{at:saved,score:52,weight:.72,check:saved},'warm before duplicate');
 const original=await reading(f,saved);
 assert.equal(original.status,200);
 assert.equal(original.value.verification.checkedAt,saved);
 const calendarBefore=await readPublicReliability();
 assert.ok(calendarBefore,'historical calendar is available');

 // Give the same timestamp a distinct valid series payload. The older proof
 // does not identify which of these rows was verified; neither is current.
 const different=structuredClone(raw.series);
 different.m2.at(-1).value*=.75;
 f.snapshot(saved,'manual',different);
 const duplicate=await readBoth(f,'duplicate distinct payload at same timestamp',tags(warm));
 expectPair(duplicate,{at:saved,score:null,weight:0,check:null},'duplicate distinct payload at same timestamp');
 assert.equal(await readVerifiedEditionCheck(saved),null);
 const calendarAmbiguous=await readPublicReliability();
 assert.equal(calendarAmbiguous.verified,calendarBefore.verified-1,'ambiguous snapshot no longer certifies a historical close');
 assert.equal(calendarAmbiguous.incomplete,calendarBefore.incomplete+1);
 assert.equal(calendarAmbiguous.windows.at(-1).state,'incomplete');
 assert.equal(calendarAmbiguous.windows.at(-1).unverifiedAttempts,1);

 const nativeBefore=nativeDigest(f.db);
 let captured='unread';
 const persisted=await readPersistedEdition(req(paths.macro),proof=>{captured=proof;});
 assert.equal(persisted?.status,200,'raw native observations survive ambiguity');
 const native=await persisted.json();
 assert.equal(captured,null,'request-scoped exact proof callback must deny duplicate identity');
 assert.equal(native.updateEvidence.lastValidProviderQueryAt,null);
 assert.equal(native.provenance.modelWithheldReason,'edition-unverified');
 assert.equal(hasExactEditionProofReadback(native,saved,native.updateEvidence.latestValidDaily,Date.now()),false,
   'duplicate timestamp cannot authorize recovery through the existing exact proof guard');
 assert.equal(nativeDigest(f.db),nativeBefore,'proof readback cannot mutate native rows');

 const ambiguousReading=await reading(f,saved,original.etag);
 assert.notEqual(ambiguousReading.status,304,'same timestamp does not authorize stale reading');
 if(ambiguousReading.status===200){
  assert.equal(ambiguousReading.value.state,'missing');
  assert.equal(ambiguousReading.value.at,null);
  assert.equal(ambiguousReading.value.currentScore,null);
  assert.equal(ambiguousReading.value.verification,null);
 }else assert.equal(ambiguousReading.status,409,'edition has become ambiguous');

 const removed=f.db.db.prepare("DELETE FROM macro_snapshots WHERE requested_at=? AND refresh_mode='manual'").run(saved);
 assert.equal(removed.changes,1,'remove only the test-created duplicate');
 const restored=await readBoth(f,'unique original restored',tags(duplicate));
 expectPair(restored,{at:saved,score:52,weight:.72,check:saved},'unique original restored');
 assert.equal((await readVerifiedEditionCheck(saved)).checkedAt,saved);
 const restoredReading=await reading(f,saved);
 assert.equal(restoredReading.status,200);
 assert.equal(restoredReading.value.verification.checkedAt,saved);
 assert.deepEqual(await readPublicReliability(),calendarBefore);
});

test('comparison client accepts only the same current proof and projection, while a different baseline is allowed',()=>{
 const proof={editionAt:saved,checkedAt:stamp(minute),outcome:'unchanged'};
 const initial={at:saved,state:'changed',verification:proof,currentScore:52,currentWeight:.72,baselineAt:stamp(-hour)};
 const currentModel={score:52,weight:.72};
 const bothWrong={...initial,verification:{...proof,editionAt:stamp(minute)}};
 assert.equal(sameCurrentReading(bothWrong,bothWrong,currentModel),false,'identical proof must identify the reading edition');
 assert.equal(sameCurrentReading(initial,{...initial,baselineAt:stamp(-2*hour)},currentModel),true);
 assert.equal(sameCurrentReading(initial,{...initial,state:'not-comparable'},currentModel),true);
 // A verified current reading can still have no suitable prior baseline.
 assert.equal(sameCurrentReading(initial,{...initial,state:'baseline',currentScore:null,currentWeight:undefined,baselineAt:null},currentModel),true);
 for(const [label,changed] of [
  ['different edition',{at:stamp(minute)}],
  ['missing proof',{verification:null}],
  ['different proof edition',{verification:{...proof,editionAt:stamp(minute)}}],
  ['different proof check',{verification:{...proof,checkedAt:stamp(2*minute)}}],
  ['different proof outcome',{verification:{...proof,outcome:'published'}}],
  ['different score',{currentScore:53}],
  ['different weight',{currentWeight:.87}],
  ['missing score on compared state',{currentScore:null}],
  ['missing weight on compared state',{currentWeight:undefined}],
  ['withheld comparison',{state:'partial'}],
  ['missing comparison',{state:'missing'}],
  ['expired comparison',{state:'stale'}],
  ['unknown comparison state',{state:'unknown'}],
 ]){
  assert.equal(sameCurrentReading(initial,{...initial,...changed},currentModel),false,label);
 }
});
