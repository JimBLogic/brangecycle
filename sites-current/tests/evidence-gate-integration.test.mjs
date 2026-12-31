import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {LocalD1} from './d1-adapter.mjs';
import {referenceCalculation} from '../vendor/abcm/model.ts';
import {SOURCE_POLICY_VERSION} from '../lib/macro-core/lib/snapshot-policy.mjs';
import {Overview,CyclePage} from '../components/pages.tsx';
import Monitor from '../lib/macro-core/app/monitor.tsx';
import {SeriesAvailability} from '../components/series-availability.tsx';

// Freeze an existing source fixture and vary only the synthetic persistence
// evidence. All D1 writes are against :memory:; provider/network calls fail.
const raw=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8'));
const saved=raw.requestedAt;
const clock=Date.parse(saved);
const stamp=ms=>new Date(clock+ms).toISOString();
const minute=60_000,hour=60*minute;
const env=globalThis.__brangeTestEnv={};
const {GET:homeGET}=await import('../app/api/data/route.ts');
const {GET:macroGET}=await import('../app/api/macro/data/route.ts');
const {readPersistedEdition}=await import('../lib/macro-core/app/api/data/route.ts');
const {readShared}=await import('../lib/shared-source.ts');
const {getStore}=await import('../lib/server.ts');
const {publicEdition,publicNativeMacro}=await import('../lib/public-release.ts');
const {readPublicFreshness}=await import('../lib/public-freshness.ts');
const {FreshnessStatus}=await import('../components/freshness-status.tsx');
const req=path=>new Request('https://fixture.invalid'+path);

function fixture(t,{now=stamp(hour),series=raw.series}={}){
 const db=env.DB=new LocalD1();
 t.mock.timers.enable({apis:['Date'],now:Date.parse(now)});
 const fetch=t.mock.method(globalThis,'fetch',async()=>assert.fail('unexpected network request'));
 t.after(()=>{db.close();delete env.DB;assert.equal(fetch.mock.callCount(),0);});
 const native=referenceCalculation(series,series.treasuryDebt??[],[],null,clock).model;
 const freshness=raw.freshness.filter(f=>series[f.key]?.length).map(f=>({...f,observedAt:series[f.key].at(-1).date}));
 const snap=db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)');
 snap.run('fixture',saved,'daily',native.regime,JSON.stringify(native.scores),JSON.stringify({series,latest:Object.fromEntries(Object.entries(series).map(([k,p])=>[k,p.at(-1)])),freshness,bitcoin:{}}),JSON.stringify({...native,sourcePolicyVersion:SOURCE_POLICY_VERSION,persistence:'ready'}),saved);
 let id=0;
 function attempt({start=stamp(-minute),finish=stamp(minute),outcome='published',mode='daily',edition=saved,check=saved}={}){
  db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('proof-'+(++id),start,finish,outcome,mode,edition,check,null);
 }
 return {db,attempt,native};
}
function visible(html){return html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();}
async function readBoth(){
 const history=()=>Object.fromEntries(['macro_snapshots','macro_refresh_attempts'].map(table=>[table,env.DB.db.prepare(`SELECT * FROM ${table} ORDER BY id`).all()]));
 const before=history();
 const native=await readPersistedEdition(req('/api/macro/data'));
 assert.equal(native?.status,200,'native edition remains readable');
 const macroResponse=await macroGET(req('/api/macro/data'));
 const homeResponse=await homeGET(req('/api/data'));
 assert.equal(macroResponse.status,200,'public macro API retains the observation catalogue');
 assert.equal(homeResponse.status,200,'public home API retains the observation catalogue');
 const macro=await macroResponse.json(),data=await homeResponse.json(),stored=await native.json();
 const view=await readShared(getStore());
 assert.equal(view.provenance.mode,'BRANGE_NATIVE');
 const edition=publicEdition(view.edition,view.lastCheck);
 assert.ok(edition);
 assert.equal(data.model.scores.composite,macro.derived.scores.composite,'both actual GETs publish the exact same score');
 assert.equal(data.inputsCoverage.usableWeight,macro.provenance.availableWeight,'both actual GETs publish the same usable weight');
 assert.equal(data.model.modelStatus,macro.provenance.modelStatus);
 assert.deepEqual(data.model.scores,macro.derived.scores);
 assert.deepEqual(history(),before,'public read paths never mutate native editions or refresh attempts');
 return {macro,data,stored,edition,view};
}
async function renderSurfaces(result,{score,coverage,kind}){
 const {macro,edition,view}=result;
 assert.equal(edition.model.scores.composite,score);
 assert.equal(macro.derived.scores.composite,score);
 assert.equal(macro.provenance.availableWeight,coverage);
 const check=await readPublicFreshness();
 for(const locale of ['es','en']){
  const freshnessStatus=h(FreshnessStatus,{locale,check,editionAt:edition.committedAt});
  const props={locale,edition,quote:null,events:[],lastCheck:view.lastCheck,lastOutcome:view.lastOutcome,page:'home',tail:'',now:Date.now(),freshnessStatus};
  const home=render(h(Overview,props));
  const cycle=render(h(CyclePage,props));
  const monitor=render(h(Monitor,{locale,initialData:macro,freshnessStatus}));
  const scoreRing=monitor.match(/<button class="score-ring"[^>]*><strong>([^<]+)<\/strong>/)?.[1];
  assert.equal(scoreRing,score===null?'—':String(score));
  if(kind==='unknown'){
   assert.match(home,/data-home-coverage="unavailable"/);
   assert.match(visible(cycle),locale==='es'?/Sin puntuación actual verificable/:/No verifiable current score/);
   assert.match(monitor,/data-monitor-coverage="unverified"/);
   assert.match(visible(monitor),locale==='es'?/Cobertura utilizable no verificable/:/Usable coverage not verifiable/);
   assert.ok(!home.includes('data-home-score='),'withheld must never masquerade as zero');
  }else if(kind==='below'){
   assert.match(home,/data-home-coverage="withheld"/);
   assert.match(home,new RegExp(`data-home-weight="${Math.round(coverage*100)}"`));
   assert.match(monitor,/data-monitor-coverage="measured"/);
   assert.match(visible(monitor),/70\s*%/);
  }else{
   assert.match(home,new RegExp(`data-home-score="${score}"`));
   assert.match(cycle,new RegExp(`class="score-number">${score}<span>`));
   assert.match(monitor,/data-monitor-coverage="measured"/);
  }
  // Observation catalogue remains available even when score is withheld.
  const catalog=render(h(SeriesAvailability,{locale,macro,edition}));
  assert.match(catalog,/data-series="yieldCurve"/);
 }
}

for(const [label,setup,now] of [
 ['no exact closure',()=>{},stamp(hour)],
 ['future finish',f=>f.attempt({finish:stamp(2*hour)}),stamp(hour)],
 ['manual is not daily closure',f=>f.attempt({mode:'manual'}),stamp(hour)],
 ['proved source check expired >36h',f=>f.attempt(),stamp(37*hour)],
 ['proof for a nonexistent snapshot',f=>f.attempt({edition:stamp(-hour),outcome:'unchanged'}),stamp(hour)],
])test(`integrated evidence gate: ${label}`,async t=>{
 const f=fixture(t,{now});setup(f);
 const result=await readBoth();
 assert.equal(result.stored.provenance.modelStatus,'withheld');
 assert.equal(result.macro.derived.scores.composite,null);
 assert.ok(Object.values(result.macro.derived.scores).every(v=>v===null));
 assert.equal(result.macro.provenance.availableWeight,0);
 assert.ok(Object.values(result.macro.provenance.signalReady).every(v=>!v));
 assert.notEqual(result.view.lastOutcome,'COMPLETED','unaccredited closure is not reported as completed');
 assert.ok(result.data.observations.m2.value!==null,'underlying source value was retained');
 await renderSurfaces(result,{score:null,coverage:0,kind:'unknown'});
});

for(const [label,now,setup] of [
 ['current proved edition',stamp(hour),f=>f.attempt()],
 ['previous verified edition while new window pending',stamp(12*hour),f=>f.attempt()],
 ['unchanged verified edition on later window',stamp(20*hour),f=>f.attempt({start:stamp(15*hour),check:stamp(15*hour+minute),finish:stamp(15*hour+2*minute),outcome:'unchanged'})],
 ['late proof then failed retry',stamp(20*hour),f=>{f.attempt({start:stamp(15*hour),check:stamp(15*hour+minute),finish:stamp(15*hour+2*minute),outcome:'unchanged'});f.attempt({start:stamp(18*hour),finish:stamp(18*hour+minute),mode:'recovery',outcome:'failed',edition:null,check:null});}],
])test(`integrated evidence gate: ${label}`,async t=>{
 const f=fixture(t,{now});setup(f);
 const result=await readBoth();
 assert.equal(result.macro.derived.scores.composite,52,'frozen fixture score must survive valid exact proof');
 assert.equal(result.macro.provenance.availableWeight,.72,'frozen fixture coverage must survive valid exact proof');
 assert.equal(result.view.lastCheck,result.stored.updateEvidence.lastValidProviderQueryAt);
 if(label==='previous verified edition while new window pending')assert.equal(result.stored.updateEvidence.currentEditionVerified,false);
 if(label.includes('unchanged')||label.includes('failed retry'))assert.equal(result.stored.updateEvidence.lastValidProviderQueryAt,stamp(15*hour+minute));
 if(label.includes('failed retry'))assert.equal((await readPublicFreshness()).state,'partial');
 await renderSurfaces(result,{score:result.macro.derived.scores.composite,coverage:result.macro.provenance.availableWeight,kind:'measured'});
});

test('integrated evidence gate: verified but below threshold is measured, not unknown coverage; genuine zero is retained',async t=>{
 const latest=raw.series.yieldCurve.at(-1);
 const series={...Object.fromEntries(Object.keys(raw.series).map(k=>[k,[]])),m2:raw.series.m2,yieldCurve:[...raw.series.yieldCurve.slice(0,-1),{...latest,value:0}]};
 const f=fixture(t,{series});f.attempt();
 const result=await readBoth();
 assert.equal(result.macro.derived.scores.composite,null);
 assert.equal(result.macro.provenance.availableWeight,.24,'this below-threshold fixture has two measured signals');
 assert.equal(result.macro.latest.yieldCurve.value,0);
 assert.equal(result.data.observations.yieldCurve.value,0);
 await renderSurfaces(result,{score:null,coverage:result.macro.provenance.availableWeight,kind:'below'});
});

// The public score cannot attain zero with the current 70% floor and
// positive termStructure/debtBurden floors: excluding both leaves 68%.
// A real zero *signal* under adequate coverage still must not disappear.
test('integrated evidence gate: genuine computed zero signal survives a verified edition',async t=>{
 const latest=raw.series.m2.at(-1);
 const series={...raw.series,m2:[...raw.series.m2.slice(0,-1),{...latest,value:latest.value*.75}]};
 const f=fixture(t,{series});f.attempt();
 assert.equal(f.native.scores.money,0);
 const result=await readBoth();
 assert.equal(result.data.model.scores.money,0);
 assert.equal(result.macro.derived.scores.money,0);
 assert.equal(result.macro.provenance.signalReady.money,true);
 assert.equal(result.macro.provenance.availableWeight,.72);
 assert.equal(result.macro.derived.scores.composite,36);
 await renderSurfaces(result,{score:result.macro.derived.scores.composite,coverage:result.macro.provenance.availableWeight,kind:'measured'});
});

function heldMacro(payload,label){
 const result=publicNativeMacro(payload);
 assert.equal(result.derived.scores.composite,null,label);
 assert.equal(result.provenance.availableWeight,0,label);
 assert.ok(Object.values(result.derived.scores).every(v=>v===null),label);
 assert.ok(Object.values(result.provenance.signalReady).every(v=>v===false),label);
 assert.equal(result.latest.m2.value,raw.series.m2.at(-1).value,label);
}

test('direct projections fail closed for absent, noncanonical, future or pre-edition proof',async t=>{
 const f=fixture(t);f.attempt();
 const {stored,view}=await readBoth();
 assert.equal(publicNativeMacro(stored).derived.scores.composite,52);
 assert.equal(publicEdition(view.edition,saved).model.scores.composite,52);
 for(const [label,invalid] of Object.entries({
  absent:null,malformed:'not-a-timestamp',noncanonical:saved.replace('.477Z','Z'),
  future:stamp(2*hour),beforeEdition:stamp(-minute),
 })) {
  heldMacro({...stored,updateEvidence:{...stored.updateEvidence,lastValidProviderQueryAt:invalid}},label);
  const edition=publicEdition(view.edition,invalid);
  assert.equal(edition.model.scores.composite,null,label);
  assert.equal(edition.model.availableWeight,0,label);
 }
 heldMacro({...stored,updateEvidence:undefined},'missing evidence');
});

test('direct native projection rejects forged measured partial metadata and explicit technical hold',async t=>{
 const f=fixture(t);f.attempt();
 const {stored}=await readBoth();
 const held=structuredClone(stored);
 held.provenance.modelStatus='withheld';
 held.provenance.availableWeight=.14;
 held.provenance.signalReady=Object.fromEntries(Object.keys(held.provenance.signalReady).map(k=>[k,k==='money']));
 held.derived.scores=Object.fromEntries(Object.keys(held.derived.scores).map(k=>[k,k==='money'?84:null]));
 // A coherent measured signal vector cannot override an explicit technical hold.
 heldMacro({...held,provenance:{...held.provenance,modelWithheldReason:'edition-unverified'}},'technical hold');
 const variants={
  weight:{...held,provenance:{...held.provenance,availableWeight:.69}},
  readiness:{...held,provenance:{...held.provenance,signalReady:{...held.provenance.signalReady,money:false}}},
  missingReadiness:{...held,provenance:{...held.provenance,signalReady:{money:true}}},
  invalidComponent:{...held,derived:{...held.derived,scores:{...held.derived.scores,money:101}}},
  nonintegerComponent:{...held,derived:{...held.derived,scores:{...held.derived.scores,money:42.5}}},
  forgedComposite:{...held,derived:{...held.derived,scores:{...held.derived.scores,composite:0}}},
 };
 for(const [label,payload] of Object.entries(variants))heldMacro(payload,label);
});
