import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {calculatePublicModel,publicHistoricalEdition,publicEdition} from '../lib/public-release.ts';
import {PUBLIC_SERIES_KEYS} from '../lib/public-series.ts';
import {interpretationTrace} from '../lib/interpretation-trace.ts';
import {readingEvidence} from '../lib/reading-evidence.ts';
import {historicalComparison} from '../lib/historical-comparison.ts';
import {priorDay,editionDay,cutoff} from '../lib/compare-day.ts';
const raw=JSON.parse(readFileSync('evidence/source-sample.json')).edition;
const clock=Date.parse(raw.checkedAt);
const p=(date,value)=>({date,value});
const clone=(override={})=>({...structuredClone(raw.series),...override});
const oil=(start,end='2026-10-12',v=100)=>[p(start,v),p(end,120)];
const m2=(...points)=>clone({m2:points});
const scenarios={
 fixture:[clone(),false,clock],
 annualUnique:[m2(p('2025-08-31',100),p('2026-08-01',120)),false,clock],
 annualAmbiguous:[m2(p('2025-08-15',100),p('2025-08-31',110),p('2026-08-01',120)),false,clock],
 annualMissing:[m2(p('2025-07-01',100),p('2026-08-01',120)),false,clock],
 annualZero:[m2(p('2025-08-01',0),p('2026-08-01',120)),false,clock],
 exact90:[clone({oil:oil('2026-07-14'),dollar:oil('2026-07-14')}),false,clock],
 prior90:[clone({oil:oil('2026-07-17','2026-10-16'),dollar:oil('2026-07-17','2026-10-16')}),false,Date.parse('2026-10-17T12:00:00Z')],
 sparse90:[clone({oil:oil('2026-07-01','2026-12-30'),dollar:oil('2026-07-01','2026-12-30')}),false,Date.parse('2026-12-31T12:00:00Z')],
 missing90:[clone({oil:oil('2026-08-01'),dollar:oil('2026-07-14')}),false,clock],
 zero90:[clone({oil:oil('2026-07-14','2026-10-12',0),dollar:oil('2026-07-14')}),false,clock],
 stale90:[clone({oil:oil('2026-03-01','2026-06-01'),dollar:oil('2026-07-14')}),false,clock],
 treasuryLeap:[{treasuryDebt:[p('2023-02-24',100),p('2023-03-01',110),p('2024-02-29',120)]},false,Date.parse('2024-03-01T12:00:00Z')],
 treasuryTooOld:[{treasuryDebt:[p('2023-02-20',100),p('2023-03-01',110),p('2024-02-29',120)]},false,Date.parse('2024-03-01T12:00:00Z')],
 realAligned:[clone({fedFunds:[p('2025-09-01',3.5),p('2026-08-01',4),p('2026-09-01',4.5)],cpi:[p('2025-08-01',100),p('2026-08-01',103)]}),false,clock],
 realStale:[{fedFunds:[p('2025-08-01',3),p('2026-08-01',4)],cpi:[p('2025-08-01',100),p('2026-08-01',103)]},false,Date.parse('2026-12-01T12:00:00Z')],
 futureClamped:[m2(p('2025-09-01',100),p('2025-10-31',100),p('2026-09-01',120),p('2026-10-31',150)),false,clock],
 held:[clone(),true,clock],
};
function oldFields({model,changes}){
 return {scores:model.scores,availableWeight:model.availableWeight,modelStatus:model.modelStatus,modelReady:model.modelReady,modelInputsAvailable:model.modelInputsAvailable,modelInputsTotal:model.modelInputsTotal,engineReady:model.engineReady,signalReady:model.signalReady,regime:model.regime,ratios:model.ratios,ratioEvidence:model.ratioEvidence,changes};
}
// Independent exact v88 model-output digest witness from git archive
// 5646fa5392e059ecdedea4a8ef7f04829ae10f8b. Pin only existing numerical
// fields, not any added explanatory metadata.
const golden={
 fixture:'b79e3f6774d7190b2e4c603826ca937136ce9eabf3c6b8bac5267a50a2e2be92',
 annualUnique:'2b6fd77e03ff52538d971664dbde3a599cb80732ec5022b375c4f5068682ca33',
 annualAmbiguous:'a7182cf7324f0c561699f9fb8bc26379fdf6e0519b03593a9f0f5552728fa2cb',
 annualMissing:'a7182cf7324f0c561699f9fb8bc26379fdf6e0519b03593a9f0f5552728fa2cb',
 annualZero:'a7182cf7324f0c561699f9fb8bc26379fdf6e0519b03593a9f0f5552728fa2cb',
 exact90:'baa1f91f5d1bc86e564a3090d8ffc7c9e767320a5bcadc6378f28d06dfd59313',
 prior90:'baa1f91f5d1bc86e564a3090d8ffc7c9e767320a5bcadc6378f28d06dfd59313',
 sparse90:'f33d7ad5ec9ad5db535a184ec11deb5b3fa7e3a3196f773a108f42db109054e5',
 missing90:'3f20a18e07959093985531bb0915d661c4286e8f314effe8870b4d8d2b350be4',
 zero90:'3f20a18e07959093985531bb0915d661c4286e8f314effe8870b4d8d2b350be4',
 stale90:'3f20a18e07959093985531bb0915d661c4286e8f314effe8870b4d8d2b350be4',
 treasuryLeap:'36de8574a97a426c07952a4278432cfe4a377d1c0c4944a7ec8381fc95a7d9e6',
 treasuryTooOld:'1a85730dec372234660671c6574bb87f194f3a12f64291de145c9a9b5cd5e3f0',
 realAligned:'305c1986767b69ae053e5778000b793dbdf866f0b668aff05db0e0091113f178',
 realStale:'fa4f0223adb9ea743ecf529642fe0223ea621ee5eee8f1836f9a3b074bbb6174',
 futureClamped:'1350ad0cb9b488e2e015f10d85f8299a47a68e9d777ccbc01260936b045db616',
 held:'c0847d0b05189ed7e44a97fb1c98cb81b5987d4242c81a48697ba22fa451720e',
};
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const resultFor=key=>calculatePublicModel(...scenarios[key]);
function editionFor(key){
 const [series,hold,asOf]=scenarios[key],at=new Date(asOf).toISOString();
 const through=Object.fromEntries(Object.entries(series).map(([k,points])=>[k,points.filter(v=>Date.parse(v.date)<=asOf)]));
 return publicHistoricalEdition({...raw,series:through,checkedAt:at,committedAt:at,status:hold?'WITHHELD':'PROVISIONAL'});
}
function clonedWithCapture(e){
 const clone=JSON.parse(JSON.stringify(e));
 // Deliberately reconstruct an advisory serialized copy; actual public
 // projections keep view-only metadata non-enumerable. Old v88 has none.
 if(e.calculationAsOf!==undefined)clone.calculationAsOf=e.calculationAsOf;
 if(e.calculationWindows!==undefined)clone.calculationWindows=structuredClone(e.calculationWindows);
 return clone;
}
const termFor=(scenario,key,index=0)=>interpretationTrace(editionFor(scenario))[key].inputs[index];
function near(actual,expected){assert.ok(typeof actual==='number'&&Math.abs(actual-expected)<1e-10,`expected ${expected}`);}

test('v88 exact numerical fields stay byte-equivalent across 17 independent model histories',async t=>{
 let providerCalls=0,dbCalls=0;
 const priorFetch=globalThis.fetch, priorEnv=globalThis.__brangeTestEnv;
 globalThis.fetch=()=>{providerCalls++;throw Error('forbidden provider call in model fixture');};
 globalThis.__brangeTestEnv={DB:new Proxy({}, {get(){dbCalls++;throw Error('forbidden D1 call in model fixture');}})};
 try{
  for(const [key,args] of Object.entries(scenarios))await t.test(key,()=>{
   const before=digest(args[0]);
   const result=calculatePublicModel(...args);
   assert.equal(digest(oldFields(result)),golden[key]);
   assert.equal(digest(args[0]),before,'model must not mutate supplied series');
  });
  assert.equal(providerCalls,0);assert.equal(dbCalls,0);
 }finally{globalThis.fetch=priorFetch;globalThis.__brangeTestEnv=priorEnv;}
});

test('same month, leap and daily comparator baselines preserve actual observations, not guessed anniversaries',()=>{
 const unique=historicalComparison([p('2025-08-31',100),p('2026-07-01',110),p('2026-08-01',120)],'monthly');
 assert.equal(unique.annual.before.date,'2025-08-31');assert.equal(unique.annual.after.date,'2026-08-01');near(unique.annual.percent,20);
 const ambiguous=historicalComparison([p('2025-08-15',100),p('2025-08-31',110),p('2026-08-01',120)],'monthly');
 assert.equal(ambiguous.annual,null);
 const missing=historicalComparison([p('2025-07-31',100),p('2026-08-01',120)],'monthly');assert.equal(missing.annual,null);
 const leap=historicalComparison([p('2023-02-24',100),p('2023-03-01',110),p('2024-02-29',120)],'daily');
 assert.equal(leap.annual.before.date,'2023-02-24');near(leap.annual.percent,20);
 const tooOld=historicalComparison([p('2023-02-20',100),p('2023-03-01',110),p('2024-02-29',120)],'daily');assert.equal(tooOld.annual,null);
 assert.equal(historicalComparison([p('2025-08-01',0),p('2026-08-01',120)],'monthly').annual.percent,null);
 assert.equal(priorDay('2024-03-31','month'),'2024-02-29');
 assert.equal(priorDay('2026-03-31','month'),'2026-02-28');
 assert.equal(priorDay('2026-01-02','week'),'2025-12-26');
 assert.equal(editionDay('2025-12-31T23:01:00Z'),'2026-01-01');
 assert.equal(cutoff('2026-03-29'),'2026-03-29T22:00:00.000Z');
 assert.equal(cutoff('2026-10-25'),'2026-10-25T23:00:00.000Z');
});

test('public model and evidence do not disclose rights-restricted input sentinel or metadata',()=>{
 const sentinel=987654321;
 const changed=structuredClone(raw);
 for(const key of ['creditSpread','vix','sp500','bitcoin'])changed.series[key]=[p('2026-10-12',sentinel)];
 changed.events=[...changed.events,{id:'synthetic-rights',seriesId:'creditSpread',before:sentinel,after:sentinel,date:'2026-10-12',kind:'OFFICIAL_REVISION'}];
 const publicEdition=publicHistoricalEdition(changed);
 const result=resultFor('fixture');
 assert.equal(digest(oldFields(calculatePublicModel(changed.series,false,clock))),digest(oldFields(result)));
 assert.equal(publicEdition.model.scores.composite,52);assert.equal(publicEdition.model.availableWeight,.78);
 for(const key of ['creditSpread','vix','sp500','bitcoin'])assert.equal(Object.hasOwn(publicEdition.series,key),false);
 const trace=interpretationTrace(publicEdition),evidence=readingEvidence(publicEdition);
 assert.ok(!JSON.stringify({publicEdition,trace,evidence}).includes(String(sentinel)));
 assert.equal(evidence.find(r=>r.key==='creditRisk').inputs.length,0);
});

test('rounded-score agreement cannot authorize a future raw observation that was absent from the model cutoff',()=>{
 const canonical=editionFor('futureClamped');
 assert.equal(canonical.model.signalReady.money,true);assert.equal(canonical.model.scores.money,100);
 const money=interpretationTrace(canonical).money;
 // The old trace reads future Oct31 and claims +50%, matching score 100
 // only because of clamping. The exact model input is Sep25 -> Sep26 +20%.
 assert.equal(money.inputs[0].start,'2025-09-01');
 assert.equal(money.inputs[0].end,'2026-09-01');
 near(money.inputs[0].value,20);
 const e=clonedWithCapture(canonical);e.series.m2=structuredClone(scenarios.futureClamped[0].m2);
 const forged=interpretationTrace(e).money;assert.equal(forged.matches,false,'copied dates and saturated score are not captured proof');assert.deepEqual(forged.inputs,[]);
 const view=readingEvidence(e).find(row=>row.key==='money');
 assert.deepEqual(view.inputs,[]);assert.ok(!JSON.stringify(view).includes('2026-10-31'),'future raw observation must not cross public evidence boundary');
});


function eligibleSeries(at){
  // Synthetic fresh eligible histories at each actual edition timestamp;
  // do not rely on old real-source completeness around the holidays.
  const day=at.slice(0,10),y=Number(day.slice(0,4)),m=Number(day.slice(5,7));
  const month=new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,10);
  const baseMonth=String(Number(month.slice(0,4))-1)+month.slice(4),prev90=new Date(Date.parse(day)-90*864e5).toISOString().slice(0,10);
  const quarter=new Date(Date.UTC(y,Math.floor((m-1)/3)*3-3,1)).toISOString().slice(0,10);
  const pair=(a,b)=>[p(baseMonth,a),p(month,b)];
  return {m2:pair(100,105),fedFunds:pair(3,4),cpi:pair(100,103),unemployment:pair(5,4.9),
   industrialProduction:pair(100,101),capacityUtilization:pair(75,76),yieldCurve:[p(day,1)],
   oil:[p(prev90,100),p(day,110)],dollar:[p(prev90,100),p(day,105)],
   treasuryDebt:[p(String(y-1)+day.slice(4),100),p(day,110)],
   debtToGdp:[p(quarter,100)],creditSpread:[p(day,999999)],vix:[p(day,999999)]};
}

test('real daily-reading lookup across missing weekends and year boundary selects actual prior editions without D1 writes',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE macro_snapshots(requested_at TEXT,scores_json TEXT,provenance_json TEXT,metrics_json TEXT)');
 let providerCalls=0,reads=0,mutations=0;
 const priorFetch=globalThis.fetch,priorEnv=globalThis.__brangeTestEnv;
 globalThis.fetch=()=>{providerCalls++;throw Error('forbidden provider call');};
 globalThis.__brangeTestEnv={DB:{prepare:sql=>{
   if(!/^SELECT\b/i.test(sql.trim())){mutations++;throw Error('forbidden D1 mutation');}
   return {bind:(...args)=>({all:()=>{reads++;return {success:true,results:db.prepare(sql).all(...args)};},
    run:()=>{mutations++;throw Error('forbidden D1 run');}})};},batch:()=>{mutations++;throw Error('forbidden D1 batch');}}};
 function add(at){
  const series=eligibleSeries(at);
  const e=publicHistoricalEdition({...raw,series,checkedAt:at,committedAt:at});
  const latest=Object.fromEntries(Object.entries(series).filter(([,v])=>v.length).map(([k,v])=>[k,v.at(-1)]));
  db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?)').run(at,JSON.stringify({composite:999999}),JSON.stringify({
    sourcePolicyVersion:'2026-10-02-retain-history-v2',modelStatus:'provisional'}),JSON.stringify({series,latest,freshness:Object.keys(latest).map(key=>({key,source:'api',status:'live'}))}));
  return e;
 }
 try{
  const {readDailyReading}=await import('../lib/daily-reading-store.ts');
  const current=add('2026-10-13T15:00:00.000Z');
  const monthPrior=add('2026-09-11T21:59:00.000Z'); // Friday before requested Sunday
  add('2026-09-13T22:00:00.000Z'); // exact following Madrid midnight, excluded
  const dayPrior=add('2026-10-09T15:00:00.000Z'); // Friday before holiday/Monday gap
  add('2026-10-12T22:00:00.000Z'); // exact next day, excluded
  const yearCurrent=add('2026-01-02T15:00:00.000Z');
  const yearPrior=add('2025-12-24T15:00:00.000Z');
  add('2025-12-27T15:00:00.000Z');
  // Local SQLite seeded once above; D1 adapter is SELECT-only afterwards.
  const snapshot=JSON.stringify(db.prepare('SELECT * FROM macro_snapshots ORDER BY requested_at').all());
  for(const [e,target,wanted] of [
    [current,priorDay('2026-10-13','month'),monthPrior],
    [current,priorDay('2026-10-13','day'),dayPrior],
    [yearCurrent,priorDay('2026-01-02','week'),yearPrior],
  ]){
   assert.ok(Number.isInteger(e.model.scores.composite));
   assert.ok(Number.isInteger(wanted.model.scores.composite));
   const reading=await readDailyReading(e,Date.parse(e.committedAt),cutoff(target),null);
   assert.equal(reading.baselineAt,wanted.committedAt);
   assert.equal(reading.currentScore,e.model.scores.composite);
   assert.equal(reading.previousScore,wanted.model.scores.composite);
   assert.equal(reading.currentWeight,e.model.availableWeight);
   assert.equal(reading.previousWeight,wanted.model.availableWeight);
   assert.ok(!JSON.stringify(reading).includes('999999'));
  }
  assert.equal(JSON.stringify(db.prepare('SELECT * FROM macro_snapshots ORDER BY requested_at').all()),snapshot);
  assert.equal(mutations,0);assert.equal(providerCalls,0);assert.equal(reads,6);
 }finally{db.close();globalThis.fetch=priorFetch;globalThis.__brangeTestEnv=priorEnv;}
});


test('exact public projection metadata is date-only, view-only, immutable and excluded from serialized API bytes',()=>{
 const input=structuredClone(raw),before=digest(input);
 const e=publicHistoricalEdition(input);
 assert.equal(e.calculationAsOf,new Date(clock).toISOString());
 assert.equal(Object.getOwnPropertyDescriptor(e,'calculationAsOf').enumerable,false);
 assert.equal(Object.getOwnPropertyDescriptor(e,'calculationWindows').enumerable,false);
 assert.ok(Object.isFrozen(e.calculationWindows));
 assert.ok(!JSON.stringify(e).includes('"calculationAsOf"'));
 assert.ok(!JSON.stringify(e).includes('"calculationWindows"'));
 assert.equal(e.calculationWindows.creditRisk.status,'policy-withheld');
 assert.deepEqual(e.calculationWindows.creditRisk.inputs,[]);
 assert.equal(e.calculationWindows.creditRisk.reasons,undefined);
 for(const [key,row] of Object.entries(e.calculationWindows)){
  if(row.status==='verified'){
   assert.ok(row.inputs.length,key);
   for(const input of row.inputs){
    assert.deepEqual(Object.keys(input).sort(),['end','series','start','unit','window']);
    assert.ok(input.series==='fedFunds + cpi'||PUBLIC_SERIES_KEYS.includes(input.series));
    assert.ok(!Object.hasOwn(input,'value'));
   }
  }else assert.deepEqual(row.inputs,[],key);
 }
 assert.equal(digest(input),before);assert.equal(Object.isFrozen(input.series.m2),false);
 assert.equal(Object.isFrozen(input.observations.m2),false);assert.equal(Object.isFrozen(input.model.scores),false);
 assert.ok(Object.isFrozen(e));assert.ok(Object.isFrozen(e.observations.m2));assert.ok(Object.isFrozen(e.series.m2));
 const legacyJSON=JSON.parse(JSON.stringify(e));
 assert.equal(legacyJSON.observations.industrialProduction.unit,'index points');
 legacyJSON.observations.industrialProduction.unit='index · 2017 = 100';
 assert.equal(digest(legacyJSON),'760b6d4ac5b39138ff9a496ad500c94170531dbd88ceb91045985183e4b0671b','only reviewed INDPRO metadata string changed');
 const windows=digest(e.calculationWindows),publicBytes=digest(e);
 input.observations.m2.value=999999;input.series.m2.at(-1).value=777777;input.model.scores.composite=0;
 assert.equal(digest(e),publicBytes);assert.equal(digest(e.calculationWindows),windows);
 assert.equal(interpretationTrace(e).money.matches,true);

 // Defensive malformed-but-permitted shaped input with nested fictional
 // metadata: projection keeps the existing JSON shape, but recursive freeze
 // must never reach caller-owned observation/event subobjects.
 const nested=structuredClone(raw);
 nested.observations.m2.syntheticFixtureMeta={level:{marker:'fictional'}};
 nested.events.push({id:'synthetic-nested-event',kind:'OFFICIAL_REVISION',seriesId:'m2',date:'2026-08-01',
   before:{nested:{marker:'before'}},after:{nested:{marker:'after'}},
   snapshotId:'synthetic-snapshot',previousSnapshotId:'synthetic-previous',importance:1,sourceUrl:null});
 const nestedBefore=digest(nested),view=publicHistoricalEdition(nested);
 const event=view.events.find(v=>v.id==='synthetic-nested-event');
 assert.equal(digest(nested),nestedBefore);
 assert.equal(Object.isFrozen(nested.observations.m2.syntheticFixtureMeta.level),false);
 assert.equal(Object.isFrozen(nested.events.at(-1).before.nested),false);
 assert.equal(Object.isFrozen(nested.events.at(-1).after.nested),false);
 assert.deepEqual(view.observations.m2.syntheticFixtureMeta,{level:{marker:'fictional'}});
 assert.deepEqual(event.before,{nested:{marker:'before'}});
 assert.deepEqual(event.after,{nested:{marker:'after'}});
 assert.ok(Object.isFrozen(view.observations.m2.syntheticFixtureMeta.level));
 assert.ok(Object.isFrozen(event.before.nested));assert.ok(Object.isFrozen(event.after.nested));
 const viewBytes=digest(view),viewWindows=digest(view.calculationWindows);
 nested.observations.m2.syntheticFixtureMeta.level.marker='changed';
 nested.events.at(-1).before.nested.marker='changed';nested.events.at(-1).after.nested.marker='changed';
 assert.equal(digest(view),viewBytes);assert.equal(digest(view.calculationWindows),viewWindows);
 assert.equal(interpretationTrace(view).money.matches,true);
});

test('same-reference-month evidence records actual source labels without falsely claiming exact 365 days',()=>{
 const e=editionFor('annualUnique'),money=interpretationTrace(e).money.inputs[0];
 assert.ok(e.calculationWindows,'public calculation windows required');
 assert.equal(e.calculationWindows.money.status,'verified');
 assert.equal(money.start,'2025-08-31');assert.equal(money.end,'2026-08-01');near(money.value,20);
 assert.deepEqual(money.window,{kind:'annual-reference-month',reason:'available',nominalTarget:'2025-08',actualDays:null,lagDays:null,referenceMonths:12});
 const metadata=e.calculationWindows.money.inputs[0];
 assert.equal(metadata.start,money.start);assert.equal(metadata.end,money.end);assert.deepEqual(metadata.window,money.window);
 for(const [key,reason] of [['annualAmbiguous','missing-comparator'],['annualMissing','missing-comparator'],['annualZero','zero-base']]){
  const missing=editionFor(key);assert.equal(missing.model.scores.composite,null,key);
  assert.deepEqual(interpretationTrace(missing).money.inputs,[],key);
  assert.deepEqual(missing.calculationWindows.money.inputs,[],key);
  // Add an eligible debt/GDP signal so missing M2 is visible as a component
  // omission in a still-publicable edition, with only a static reason.
  const available=publicHistoricalEdition({...raw,series:{...scenarios[key][0],debtToGdp:[...raw.series.debtToGdp,p('2026-04-01',125)]}});
  const m=available.calculationWindows.money;assert.equal(m.status,'component-withheld',key);
  assert.deepEqual(m.inputs,[],key);assert.ok(m.reasons.includes(reason),key);
 }
});

test('90-day nominal lookback distinguishes exact, prior trading day, and very sparse actual gaps',()=>{
 for(const [key,target,start,end,elapsed,lag] of [
  ['exact90','2026-07-14','2026-07-14','2026-10-12',90,0],
  ['prior90','2026-07-18','2026-07-17','2026-10-16',91,1],
  ['sparse90','2026-10-01','2026-07-01','2026-12-30',182,92],
 ]){
  const e=editionFor(key);
  if(key==='sparse90'){
   assert.equal(e.model.scores.composite,null);assert.equal(e.calculationWindows.resourcesFx.status,'edition-withheld');
   assert.deepEqual(e.calculationWindows.resourcesFx.inputs,[]);assert.deepEqual(interpretationTrace(e).resourcesFx.inputs,[]);
  }else{
   const term=interpretationTrace(e).resourcesFx.inputs[0];near(term.value,20);assert.equal(term.start,start);assert.equal(term.end,end);
   assert.deepEqual(term.window,{kind:'prior-at-or-before-90d',reason:'available',nominalTarget:target,actualDays:elapsed,lagDays:lag,referenceMonths:null});
   assert.deepEqual(e.calculationWindows.resourcesFx.inputs[0].window,term.window);
  }
 }
 // Same 182-day approximation can appear in a published, otherwise eligible
 // model. It must remain explicit rather than silently pretending to be 90.
 const published=publicHistoricalEdition({...raw,series:clone({oil:oil('2026-04-13'),dollar:oil('2026-04-13')})});
 const row=readingEvidence(published).find(x=>x.key==='resourcesFx');
 assert.equal(row.windowStatus,'verified');
 assert.equal(row.inputs[0].start,'2026-04-13');assert.equal(row.inputs[0].end,'2026-10-12');
 assert.equal(row.inputs[0].window.nominalTarget,'2026-07-14');
 assert.equal(row.inputs[0].window.actualDays,182);
 assert.equal(row.inputs[0].window.lagDays,92);near(row.inputs[0].value,20);
});

test('missing comparator, zero divisor and stale inputs expose no invented window evidence',()=>{
 for(const [key,reason] of [['missing90','missing-comparator'],['zero90','zero-base'],['stale90','input-ineligible']]){
  const e=editionFor(key);
  assert.equal(e.model.signalReady.resourcesFx,false,key);
  assert.deepEqual(interpretationTrace(e).resourcesFx.inputs,[],key);
  const meta=e.calculationWindows.resourcesFx;
  assert.equal(meta.status,'component-withheld',key);assert.deepEqual(meta.inputs,[],key);
  assert.ok(meta.reasons.includes(reason),key);
  const row=readingEvidence(e).find(x=>x.key==='resourcesFx');
  assert.equal(row.windowStatus,'component-withheld',key);assert.deepEqual(row.inputs,[],key);assert.deepEqual(row.observations,[],key);
 }
});

test('Treasury leap-year anniversary permits bounded prior close, not the next date or an older gap',()=>{
 const at='2024-03-01T12:00:00.000Z';
 const base={...raw,checkedAt:at,committedAt:at,observations:{},events:[]};
 const e=publicHistoricalEdition({...base,series:{...eligibleSeries(at),...scenarios.treasuryLeap[0]}}),term=interpretationTrace(e).fiscalImpulse.inputs[0];
 assert.equal(term.series,'treasuryDebt');assert.equal(term.start,'2023-02-24');assert.equal(term.end,'2024-02-29');near(term.value,20);
 assert.deepEqual(term.window,{kind:'annual-anniversary',reason:'available',nominalTarget:'2023-02-28',actualDays:370,lagDays:4,referenceMonths:null});
 const old=publicHistoricalEdition({...base,series:{...eligibleSeries(at),...scenarios.treasuryTooOld[0]}});
 assert.deepEqual(interpretationTrace(old).fiscalImpulse.inputs,[]);
 assert.equal(old.calculationWindows.fiscalImpulse.status,'component-withheld');
 assert.ok(old.calculationWindows.fiscalImpulse.reasons.includes('missing-comparator'));
});

test('real-rate evidence records all three aligned operand months and withholds stale alignment',()=>{
 const e=editionFor('realAligned'),term=interpretationTrace(e).monetaryStance.inputs[1];
 assert.equal(term.series,'fedFunds + cpi');assert.equal(term.unit,'pp');near(term.value,1);
 assert.equal(term.start,'2025-08');assert.equal(term.end,'2026-08');
 assert.deepEqual(term.window,{kind:'aligned-month',reason:'available',nominalTarget:'2025-08',actualDays:null,lagDays:null,referenceMonths:12,operandMonths:{fedFunds:'2026-08',cpiCurrent:'2026-08',cpiBase:'2025-08'}});
 assert.deepEqual(e.calculationWindows.monetaryStance.inputs[1].window,term.window);
 const stale=publicHistoricalEdition({...raw,series:clone({
   fedFunds:[p('2025-08-01',3.5),p('2026-06-01',4),p('2026-08-01',4.5)],
   cpi:[p('2025-06-01',100),p('2025-09-01',102),p('2026-06-01',103),p('2026-09-01',105)],
   debtToGdp:[...raw.series.debtToGdp,p('2026-04-01',125)],
 })});
 assert.equal(stale.model.ratios.realRate,null);assert.deepEqual(interpretationTrace(stale).monetaryStance.inputs,[]);
 assert.equal(stale.calculationWindows.monetaryStance.status,'component-withheld');
 assert.ok(stale.calculationWindows.monetaryStance.reasons.includes('stale-aligned-month'));
 assert.deepEqual(stale.calculationWindows.monetaryStance.inputs,[]);
});

test('exact request cutoff selects quarterly debt after daily age-out even if both transformations clamp to score 100',()=>{
 const fiscal={...raw,series:clone({
  treasuryDebt:[p('2025-10-08',100),p('2026-10-08',130)],
  federalDebt:[p('2025-04-01',100000),p('2026-04-01',130000)],
  debtToGdp:[...raw.series.debtToGdp,p('2026-04-01',125)],
 })};
 const historic=publicHistoricalEdition(fiscal);
 const now=Date.parse('2026-10-24T12:00:00Z'),proof=new Date(now).toISOString();
 const live=publicEdition(fiscal,proof,now);
 assert.equal(historic.model.scores.fiscalImpulse,100);assert.equal(live.model.scores.fiscalImpulse,100);
 assert.equal(interpretationTrace(historic).fiscalImpulse.inputs[0].series,'treasuryDebt');
 assert.equal(live.calculationAsOf,proof);assert.notEqual(live.calculationAsOf,live.checkedAt);
 const term=interpretationTrace(live).fiscalImpulse.inputs[0];assert.equal(term.series,'federalDebt');
 assert.equal(term.start,'2025-04-01');assert.equal(term.end,'2026-04-01');near(term.value,30);
 assert.equal(term.window.kind,'annual-reference-month');
 assert.deepEqual(live.calculationWindows.fiscalImpulse.inputs.map(x=>x.series),['federalDebt']);
 const restored=clonedWithCapture(live);
 assert.deepEqual(interpretationTrace(restored).fiscalImpulse.inputs,[]);
});

test('missing, malformed or contradictory serialized public evidence cannot fallback to the checkedAt clock',()=>{
 const e=publicHistoricalEdition(raw);
 assert.equal(interpretationTrace(e).money.matches,true);
 const cases=[
  ['unregistered exact copy',()=>{}],
  ['serialization drops both',clone=>{delete clone.calculationAsOf;delete clone.calculationWindows;}],
  ['clock missing',clone=>{delete clone.calculationAsOf;}],
  ['windows missing',clone=>{delete clone.calculationWindows;}],
  ['clock malformed',clone=>{clone.calculationAsOf='not-a-date';}],
  ['clock before edition check',clone=>{clone.calculationAsOf='2025-01-01T00:00:00.000Z';}],
  ['contradictory actual date',clone=>{clone.calculationWindows.money.inputs[0].end='2099-12-31';}],
  ['contradictory role',clone=>{clone.calculationWindows.money.status='policy-withheld';}],
 ];
 for(const [label,mutate] of cases){
  const clone=clonedWithCapture(e);mutate(clone);
  const audit=interpretationTrace(clone).money;assert.equal(audit.matches,false,label);
  assert.deepEqual(audit.inputs,[],label);
  const row=readingEvidence(clone).find(x=>x.key==='money');assert.notEqual(row.windowStatus,'verified',label);assert.deepEqual(row.inputs,[],label);assert.deepEqual(row.observations,[],label);
 }
});

test('technical hold and restricted series never expose dates or values through public calculation windows or reading rows',()=>{
 const held=publicEdition(raw,null,clock);
 assert.equal(held.model.scores.composite,null);assert.equal(held.status,'WITHHELD');
 assert.ok(held.calculationWindows,'held view still declares explicit empty window statuses');
 for(const [key,row] of Object.entries(held.calculationWindows)){
  assert.equal(row.status,key==='creditRisk'?'policy-withheld':'edition-withheld');
  assert.deepEqual(row.inputs,[]);
 }
 for(const row of readingEvidence(held)){
  assert.deepEqual(row.inputs,[]);assert.deepEqual(row.observations,[]);assert.notEqual(row.windowStatus,'verified');
 }
});


test('standalone finite synthetic date oracle remains part of the regular offline test gate',()=>{
 const path=url=>fileURLToPath(new URL(url,import.meta.url));
 const result=spawnSync(process.execPath,['--import',path('./loader.mjs'),path('./check-model-window-oracle.mjs')],{
  cwd:path('../'),encoding:'utf8',timeout:20000,maxBuffer:16384,
 });
 assert.equal(result.error,undefined,'finite oracle must run locally');
 assert.equal(result.status,0,'finite synthetic date oracle failed');
 assert.equal(result.signal,null);
 const report=JSON.parse(result.stdout);
 assert.deepEqual({status:report.status,fixed90:report.fixed90,annualTreasury:report.annualTreasury,annualMonthly:report.annualMonthly,total:report.total,mismatches:report.mismatches,providerCalls:report.providerCalls,dbCalls:report.dbCalls,publicProof:report.publicProof},
  {status:'PASS_SYNTHETIC_WINDOW_DATE_ORACLE',fixed90:7672,annualTreasury:5480,annualMonthly:180,total:13332,mismatches:0,providerCalls:0,dbCalls:0,publicProof:false});
});
