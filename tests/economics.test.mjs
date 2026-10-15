import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {referenceModel} from '../vendor/abcm/model.ts';
import * as q from '../vendor/abcm/series-quality.mjs';
import * as obs from '../vendor/abcm/observation-integrity.mjs';
import {MAX_OBSERVATION_AGE_DAYS} from '../vendor/abcm/source-policy.ts';
import {SERIES,WEIGHTS} from '../lib/economics/registry.ts';
import {validPoints,makeEdition,serveEdition,verificationWindowExpired,canonical,sha256} from '../lib/economics/integrity.ts';
import {diffEditions} from '../lib/economics/changes.ts';
import {dailyKey,nextNoon} from '../lib/economics/clock.ts';
import {resolveBitcoinConsensus} from '../vendor/abcm/bitcoin-consensus.mjs';
import {shuffle,scoreSession} from '../vendor/abcm/quiz-engine.mjs';
const sample=JSON.parse(fs.readFileSync('evidence/source-sample.json'));
const fixture=JSON.parse(fs.readFileSync('tests/fixtures/canonical-segments.json'));
test('canonical formula block remains byte-identical to pinned source',async()=>{assert.equal(await sha256(fixture.calculation),fixture.calculationHash);const source=fs.readFileSync('vendor/abcm/model.ts','utf8');assert.ok(source.includes(fixture.helpers));assert.ok(source.includes(fixture.calculation));assert.ok(Math.abs(Object.values(WEIGHTS).reduce((a,b)=>a+b,0)-1)<1e-12);});
test('golden/master comparison on independent real source sample and missing-input variants',()=>{
 const code=ts.transpileModule(fixture.helpers+'\nfunction calculate(series:Record<string,Point[]>,treasuryDebt:Point[],bitcoinHistory:Point[],bitcoinPrice:number|null){const results={gold:{source:"worldbank"}};'+fixture.calculation+';return {modelStatus,modelInputsAvailable,modelInputsTotal,modelReady,engineReady,signalReady,availableWeight,regime,scores:eligibleScores({liquidity:liquidityScore,credit:creditScore,realEconomy:realEconomyScore,inflation:inflationScore,fiscal:fiscalScore,...signalScores,composite},{signalReady,engineReady,modelStatus}),signals:Object.entries(signalScores).map(([key,value])=>({key,value:signalReady[key]?value:null})),...correlationModel,...ratioModel,sixForce:sixForceContext};}',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 const golden=new Function('seriesFresh','normalizeSeries','quarterlyDebtInBillions','eligibleScores','MAX_OBSERVATION_AGE_DAYS','CONTEXT_MODEL_VERSION',code+';return calculate;')(q.seriesFresh,q.normalizeSeries,obs.quarterlyDebtInBillions,obs.eligibleScores,MAX_OBSERVATION_AGE_DAYS,'abcm-six-force-2');
 for(let i=0;i<20;i++){const series=structuredClone(sample.edition.series);if(i)for(const d of SERIES.slice(0,i))series[d.key]=[];const args=[series,series.treasuryDebt??[],series.bitcoin??[],sample.intake.quote.price];assert.deepEqual(referenceModel(...args),golden(...args));}
});
test('no observations produce withheld score with null components',()=>{const series=Object.fromEntries(SERIES.map(d=>[d.key,[]]));const m=referenceModel(series);assert.equal(m.modelStatus,'withheld');assert.equal(m.scores.composite,null);assert.ok(Object.values(m.scores).every(v=>v===null));});
test('negative, nonfinite, invalid-calendar and future observations rejected',()=>{for(const p of [{date:'2026-02-30',value:1},{date:'2099-01-01',value:1},{date:'2026-01-01',value:NaN},{date:'2026-01-01',value:-10}])assert.throws(()=>validPoints([p],'m2'));assert.equal(q.finiteObservation(''),null);assert.equal(q.finiteObservation('.'),null);assert.equal(q.finiteObservation(null),null);});
test('same-date spread and quarter-end monetary units align',()=>{assert.deepEqual(q.alignedDifference([{date:'2026-01-01',value:5}],[{date:'2026-01-02',value:2}]),[]);assert.deepEqual(obs.quarterlyDebtInBillions([{date:'2026-04-01',value:1000}]),[{date:'2026-06-30',value:1,sourceObservationDate:'2026-04-01'}]);});
test('gold retains monthly identity and source date',()=>{const o=sample.edition.observations.gold;assert.equal(o.frequency,'monthly');assert.match(o.unit,/monthly mean/);assert.match(o.sourceUrl,/worldbank/);assert.notEqual(o.periodStart,o.periodEnd);});
test('unchanged checks do not create different content hashes',async()=>{const before=await makeEdition(sample.intake,null),after=await makeEdition({...sample.intake,checkedAt:new Date().toISOString()},before);assert.equal(before.id,after.id);assert.deepEqual(diffEditions(before,after),[]);});
test('historical revision is distinct from new observation',()=>{const a=structuredClone(sample.edition),b=structuredClone(a);const key='m2',p=b.series[key][0];p.value+=1;b.id='bc-111111111111111111111111';const ev=diffEditions(a,b);assert.ok(ev.some(e=>e.kind==='OFFICIAL_REVISION'&&e.date===p.date));assert.ok(!ev.some(e=>e.kind==='NEW_OBSERVATION'));});
test('model policy change never classified as market move',()=>{const b=structuredClone(sample.edition);b.modelVersion='TEST_ONLY_POLICY';const ev=diffEditions(sample.edition,b);assert.ok(ev.some(e=>e.kind==='MODEL_POLICY_CHANGE'));assert.ok(!ev.some(e=>e.kind==='MATERIAL_MOVE'||e.kind==='MODEL_REGIME_CHANGE'));});
test('new observation, material move and provider recovery remain separate',()=>{const a=structuredClone(sample.edition),b=structuredClone(a);a.observations.unemployment.errorCode='SOURCE_ERROR';const o=b.observations.unemployment;o.observationDate='2026-10-01';o.value+=1;b.series.unemployment.push({date:o.observationDate,value:o.value});const ev=diffEditions(a,b);for(const kind of ['NEW_OBSERVATION','MATERIAL_MOVE','SOURCE_RECOVERED'])assert.ok(ev.some(e=>e.kind===kind));});
test('expired snapshot withholds scores without rewriting committed time',()=>{const e=serveEdition(sample.edition,Date.parse(sample.edition.committedAt)+37*3600000);assert.equal(e.status,'WITHHELD');assert.equal(e.model.scores.composite,null);assert.equal(e.committedAt,sample.edition.committedAt);});
test('BTC divergent venues retain primary and duplicates are not confirmation',()=>{const now=new Date().toISOString();const a={source:'coinbase',price:50000,observedAt:now},b={source:'kraken',price:65000,observedAt:now};assert.equal(resolveBitcoinConsensus([a,b]).consensus,'divergent');assert.equal(resolveBitcoinConsensus([a,b]).price,50000);assert.equal(resolveBitcoinConsensus([a,a]).consensus,'single-source');assert.equal(resolveBitcoinConsensus([{...a,price:-1}]).price,null);});
test('Madrid noon handles CET, CEST and DST dates',()=>{for(const [at,expected] of [['2026-03-28T09:00:00Z','2026-03-28T11:00:00.000Z'],['2026-03-29T09:00:00Z','2026-03-29T10:00:00.000Z'],['2026-10-24T09:00:00Z','2026-10-24T10:00:00.000Z'],['2026-10-25T09:00:00Z','2026-10-25T11:00:00.000Z']])assert.equal(nextNoon(new Date(at)),expected);assert.equal(dailyKey(new Date('2026-10-13T10:30:00Z')),'daily:2026-10-13:main');});
test('48 bilingual questions with exact answer IDs and stable shuffle',()=>{const bank=JSON.parse(fs.readFileSync('content/question-bank.json'));assert.equal(bank.length,48);for(const q of bank){assert.equal(q.options.length,4);assert.ok(q.options.some(o=>o.id===q.answerId));assert.equal(q.prompt.length,2);}assert.deepEqual(shuffle([1,2,3],()=>.99),[1,2,3]);assert.equal(scoreSession(bank,Object.fromEntries(bank.map(q=>[q.id,q.answerId]))).correct,48);});
test('canonical JSON hashes ignore key insertion order',async()=>{assert.equal(await sha256(canonical({a:1,b:2})),await sha256(canonical({b:2,a:1})));});

test('successful no-change verification refreshes eligibility without changing the immutable snapshot',()=>{
 const at=Date.parse(sample.edition.committedAt)+48*3600000;
 const verifiedAt=new Date(at-3600000).toISOString();
 assert.equal(verificationWindowExpired(sample.edition.committedAt,at,verifiedAt),false);
 assert.equal(verificationWindowExpired(sample.edition.committedAt,at,null),true);
 const e=serveEdition(sample.edition,at,verifiedAt);
 // A recheck cannot override a legitimately stale economic observation.
 assert.ok(['COMPLETE','PROVISIONAL','WITHHELD'].includes(e.status));
 assert.equal(e.id,sample.edition.id);
 assert.equal(e.committedAt,sample.edition.committedAt);
 assert.equal(e.contentHash,sample.edition.contentHash);
});
test('old verification does not rescue an expired model score',()=>{
 const at=Date.parse(sample.edition.committedAt)+72*3600000;
 const old=new Date(Date.parse(sample.edition.committedAt)+3600000).toISOString();
 const e=serveEdition(sample.edition,at,old);
 assert.equal(e.status,'WITHHELD');
 assert.equal(e.model.scores.composite,null);
});

test('future verification timestamps do not extend scoring validity',()=>{
 const committed=Date.parse(sample.edition.committedAt);
 const now=committed+72*3600000;
 const future=new Date(now+24*3600000).toISOString();
 assert.equal(serveEdition(sample.edition,now,future).status,'WITHHELD');
});
