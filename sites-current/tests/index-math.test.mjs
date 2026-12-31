import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { referenceCalculation, referenceModel } from '../vendor/abcm/model.ts';
import { aggregateSignals, hasDisinflation } from '../lib/economics/index-math.ts';
import { SERIES, WEIGHTS } from '../lib/economics/registry.ts';
import { observedReading } from '../lib/score-reading.ts';
import { contributionAnalysis } from '../lib/market-interpretation.ts';
import { indexRobustness } from '../lib/index-robustness.ts';

const asOf = Date.parse('2026-12-14T08:00:00Z');
const pair = (monthDay, from, to) => [{date:'2025-'+monthDay,value:from},{date:'2026-'+monthDay,value:to}];
const monthly = (a,b) => pair('11-01',a,b);
const daily = (a,b) => pair('12-10',a,b);
const cpi = (previous,current) => [
  {date:'2025-10-01',value:100},{date:'2025-11-01',value:100},
  {date:'2026-10-01',value:previous},{date:'2026-11-01',value:current},
];
const series = {
  ...Object.fromEntries(SERIES.map(({key})=>[key,[]])),
  m2:monthly(100,95),fedFunds:monthly(4,6),cpi:cpi(102,105),
  yieldCurve:daily(1,1),industrialProduction:monthly(100,100+25/6),
  capacityUtilization:monthly(74,74),unemployment:monthly(4,3.64),
  oil:daily(70,80),dollar:daily(100,100),federalDebt:pair('07-01',20e6,21e6),
};
const modelAt = input => referenceModel(input,[],[],null,asOf);

test('the 78% public example rounds 2769/78 to 36 across calculation, explanation and robustness',()=>{
  const model=modelAt(series);
  const edition={model,series,observations:{},status:'PROVISIONAL',checkedAt:new Date(asOf).toISOString()};
  assert.deepEqual(model.signals.map(s=>s.value),[20,26,null,35,20,26,85,48,null,50]);
  assert.equal(model.availableWeight,.78);
  assert.equal(model.scores.composite,36);
  const analysis=contributionAnalysis(edition);
  assert.equal(analysis.total,35.5);
  assert.equal(analysis.valid,true);
  assert.equal(analysis.score,36);
  assert.equal(indexRobustness(analysis.rows).unrounded,35.5);
  for (const locale of ['es','en']) assert.equal(observedReading(edition,locale),null,'synthetic arithmetic is not a certified public reading');
  model.scores.composite=35;
  assert.equal(observedReading(edition,'es'),null);
});

test('each of 1,024 coverage masks agrees with the exact weighted score and its explanation',()=>{
  const keys=Object.keys(WEIGHTS);
  const scores=Object.fromEntries(keys.map((k,i)=>[k,32+i*3]));
  for(let mask=0;mask<1024;mask++){
    const signalReady=Object.fromEntries(keys.map((k,i)=>[k,!!(mask&(1<<i))]));
    const active=keys.filter(k=>signalReady[k]);
    const units=active.reduce((n,k)=>n+Math.round(WEIGHTS[k]*100),0);
    const sum=active.reduce((n,k)=>n+scores[k]*Math.round(WEIGHTS[k]*100),0);
    const expected=units<70?null:Math.round(sum/units);
    const {availableWeight,composite}=aggregateSignals(scores,signalReady);
    assert.equal(availableWeight,units/100);
    assert.equal(composite,expected);
    const model={availableWeight,signalReady,scores:{...scores,composite}};
    assert.equal(contributionAnalysis({model,status:'PROVISIONAL'}).score,expected);
  }
});

test('weak liquidity and low real stress alone cannot imply disinflation',()=>{
  const input={...series,m2:monthly(100,97),industrialProduction:monthly(100,105),
    capacityUtilization:monthly(74,76),unemployment:monthly(5,4),debtToGdp:pair('07-01',115,120)};
  const rising=modelAt(input);
  assert.equal(rising.scores.liquidity,29);
  assert.equal(rising.scores.realEconomy,7);
  assert.equal(rising.scores.inflation,70);
  assert.equal(rising.regime,'mixed-transition');
  for(const prices of [cpi(105,105),cpi(103,99),cpi(105,102).slice(1),monthly(100,102)]){
    assert.notEqual(modelAt({...input,cpi:prices}).regime,'disinflationary-reset');
  }
  assert.equal(modelAt({...input,cpi:cpi(105,102)}).regime,'disinflationary-reset');
  assert.equal(hasDisinflation([
    {date:'2024-12-01',value:100},{date:'2025-01-01',value:100},
    {date:'2025-12-01',value:105},{date:'2026-01-01',value:102},
  ]),true);
});

test('explicit cutoff freezes signals, ratios, context and derived changes across visits',t=>{
  const {edition}=JSON.parse(readFileSync('evidence/source-sample.json'));
  const cutoff=Date.parse(edition.checkedAt);
  const args=[edition.series,edition.series.treasuryDebt,edition.series.bitcoin,null];
  const clock=t.mock.method(Date,'now',()=>cutoff);
  const original=referenceCalculation(...args,cutoff);
  assert.ok(original.model.scores.composite!==null);
  assert.equal(Object.keys(original.changes).length,9);
  clock.mock.mockImplementation(()=>cutoff+180*864e5);
  assert.equal(referenceModel(...args).modelStatus,'withheld');
  assert.deepEqual(referenceCalculation(...args,cutoff),original);
  clock.mock.mockImplementation(()=>cutoff-365*864e5);
  assert.deepEqual(referenceCalculation(...args,cutoff),original);
  assert.throws(()=>referenceCalculation(...args,NaN),RangeError);
  const future={...series,cpi:[...series.cpi,{date:'2026-12-15',value:500}]};
  assert.deepEqual(modelAt(future),modelAt(series));
  assert.equal(future.cpi.length,5);
});

test('missing annual M2 period excludes its 14 weight points from the public index',async()=>{
 const {edition}=JSON.parse(readFileSync('evidence/source-sample.json'));
 const {publicHistoricalEdition}=await import('../lib/public-release.ts');
 const m2=[{date:'2024-08-01',value:100},{date:'2026-09-01',value:105}];
 const sparse={...edition,series:{...edition.series,m2}};
 const valid=publicHistoricalEdition({...sparse,series:{...sparse.series,m2:[m2[0],{date:'2025-09-01',value:100},m2[1]]}});
 const missing=publicHistoricalEdition(sparse);
 const result=referenceCalculation(sparse.series, [], [], null, Date.parse(edition.checkedAt));
 assert.equal(result.changes.m2Growth,null);
 assert.equal(valid.inputsCoverage.usableWeight,0.78);
 assert.equal(missing.inputsCoverage.usableWeight,0.64);
 assert.equal(valid.model.signalReady.money,true);
 assert.equal(missing.model.signalReady.money,false);
 assert.equal(missing.model.scores.money,null);
 assert.equal(Math.round((valid.model.availableWeight-missing.model.availableWeight)*100),14);
 assert.equal(missing.model.scores.composite,null);
});

test('quarterly references require the corresponding quarter and daily closes have a bounded gap',async()=>{
 const {annualBase}=await import('../lib/economics/annual-base.ts');
 const base=(start,end,daily=false)=>annualBase([{date:start,value:1},{date:end,value:2}],daily)?.date??null;
 assert.equal(base('2025-01-01','2026-04-01'),null);
 assert.equal(base('2025-04-01','2026-04-01'),'2025-04-01');
 assert.equal(base('2023-02-28','2024-02-29',true),'2023-02-28');
 assert.equal(base('2025-09-05','2026-09-08',true),'2025-09-05');
 assert.equal(base('2025-08-29','2026-09-08',true),null);
});

test('missing M2 alone does not turn a native ten-signal snapshot into a legacy snapshot',async()=>{
  const {hasSignalScores}=await import('../lib/economics/index-math.ts');
  const scores={money:null,monetaryStance:45,creditRisk:60,termStructure:35,production:32,
    labour:23,consumerPrices:70,resourcesFx:22,debtBurden:66,fiscalImpulse:55};
  const ready=Object.fromEntries(Object.keys(scores).map(key=>[key,key!=='money']));
  assert.equal(hasSignalScores(scores,ready),true);
  assert.equal(hasSignalScores(scores,{...ready,money:true}),false);
  assert.equal(hasSignalScores({money:55,composite:52},ready),false);
  assert.equal(hasSignalScores(scores),false);
});

test('month start and month end share a freshness boundary, preserving daily dates',async()=>{
  const {referencePeriodEnd,seriesFreshForKey}=await import('../lib/macro-core/lib/observation-freshness.mjs');
  const now=Date.parse('2026-12-21T05:02:08Z');
  for(const date of ['2026-10-01','2026-10-31']){
    assert.equal(referencePeriodEnd('m2',date,now),'2026-10-31');
    assert.equal(seriesFreshForKey([{date,value:1}],'m2',75,now),true);
  }
  assert.equal(referencePeriodEnd('m2','2026-12-01',now),null);
  assert.equal(referencePeriodEnd('cpi','2024-02-01',now),'2024-02-29');
  assert.equal(referencePeriodEnd('oil','2026-10-01',now),'2026-10-01');
  assert.equal(seriesFreshForKey([{date:'2026-09-01',value:1}],'m2',75,now),false);
});

test('quarterly debt expires from quarter end and Treasury requires a current curve', () => {
  const {edition}=JSON.parse(readFileSync('evidence/source-sample.json'));
  const series={...edition.series,treasuryDebt:[],federalDebt:pair('07-01',38000000,40000000),
    m2:[{date:'2026-09-01',value:20000}],treasury10y:[{date:'2026-12-17',value:4}],
    yieldCurve:[{date:'2026-11-01',value:1}]};
  const at=date=>referenceModel(series,[],[],null,Date.parse(date));
  const model=at('2026-12-21');
  assert.equal(model.sixForce.forces.debt.available,true);
  assert.equal(model.sixForce.forces.treasury.state,'stale');
  assert.equal(model.ratios.debtToM2,2);
  const old=at('2027-03-15');
  assert.equal(old.sixForce.forces.debt.available,false);
  assert.equal(old.ratios.debtToM2,null);
});

test('in-month regional survey freshness does not incorrectly wait for month end; full-period inputs still do',async()=>{
 const {referencePeriodEnd,observationAgeDays,seriesFreshForKey}=await import('../lib/macro-core/lib/observation-freshness.mjs');
 const now=Date.parse('2026-12-28T04:02:40.411Z');
 const point={date:'2026-12-01',value:24.3902435303};
 const row=[point];
 // FRED CFSBCACTIVITYMFG reports December's value in the December 22 release.
 assert.equal(seriesFreshForKey(row,'manufacturingSurvey',75,now),true);
 assert.ok(observationAgeDays('manufacturingSurvey',point.date,now)>27);
 assert.equal(referencePeriodEnd('manufacturingSurvey',point.date,now),null);
 assert.equal(seriesFreshForKey(row,'m2',75,now),false);
 assert.equal(seriesFreshForKey(row,'cpi',75,now),false);
 assert.equal(seriesFreshForKey([{date:'2027-01-01',value:1}],'manufacturingSurvey',75,now),false);
 assert.equal(seriesFreshForKey([{date:'2026-12-15',value:1}],'manufacturingSurvey',75,now),false);
 assert.equal(seriesFreshForKey([{date:'2026-10-01',value:1}],'manufacturingSurvey',75,now),false);
});
