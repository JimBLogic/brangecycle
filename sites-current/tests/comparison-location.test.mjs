import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseReadingComparison,resolveReadingComparison,readingComparisonQuery,defaultComparison} from '../lib/reading-comparison-location.ts';
import {translatedSuffix} from '../components/locale-link.tsx';
import {Comparison} from '../components/comparison.tsx';
import {dailyReading} from '../lib/daily-reading.ts';

test('URL comparison state is allowlisted, date-aware, and strips unrelated parameters',()=>{
 const day='2026-12-28';
 assert.deepEqual(resolveReadingComparison(parseReadingComparison('?compare=week&token=private'),day),{choice:'week',date:'2026-12-21'});
 assert.equal(readingComparisonQuery({choice:'week',date:'2026-12-21'}),'?compare=week');
 assert.deepEqual(resolveReadingComparison(parseReadingComparison('?compare=custom&date=2026-12-20'),day),{choice:'custom',date:'2026-12-20'});
 assert.equal(readingComparisonQuery({choice:'custom',date:'2026-12-20'}),'?compare=custom&date=2026-12-20');
 for(const query of ['?compare=week&compare=day','?compare=foo','?compare=custom&date=2026-02-30','?compare=day&date=2026-12-20','?compare=custom&date=2026-12-28','?compare=custom&date=2027-01-01'])assert.deepEqual(resolveReadingComparison(parseReadingComparison(query),day),defaultComparison);
});
test('language switching preserves a comparison or data reliability anchor, not arbitrary fields',()=>{
 assert.equal(translatedSuffix('home','?compare=week&token=private','#daily-brief-title'),'?compare=week#daily-brief-title');
 assert.equal(translatedSuffix('home','?compare=custom&date=2026-12-20&token=no','#changes'),'?compare=custom&date=2026-12-20#changes');
 assert.equal(translatedSuffix('home','?compare=week','#not-recognized'),'?compare=week');
 assert.equal(translatedSuffix('status','?token=no','#reliability'),'#reliability');
 assert.equal(translatedSuffix('status','?token=no','#todas-las-series'),'#todas-las-series');
});
test('SSR marks the requested comparison selected and displays its exact baseline, without a prior-default flash',()=>{
 const at='2026-12-28T04:02:40.411Z',before='2026-12-21T05:02:08.006Z';
 const fixture=(at,score)=>({at,index:score,meta:{modelStatus:'provisional',availableWeight:.87,sourcePolicyVersion:'v'},latest:{},freshness:[],components:{money:80}});
 const reading=dailyReading(fixture(at,51),fixture(before,50),Date.parse(at)+1000);
 for(const [locale,button,label] of [['es','1 semana','Referencia histórica recalculada'],['en','1 week','Reconstructed historical baseline']]){
  const body=renderToStaticMarkup(h(Comparison,{locale,reading,initialSelection:{choice:'week',date:'2026-12-21'}}));
  assert.ok(body.includes('aria-pressed="true">'+button));
  assert.match(body,/50.*51/);assert.ok(body.includes(label));assert.match(body,/role="region"/);
 }
});

test('same-coverage attribution adds up exactly; changed coverage cannot masquerade as a market move',async()=>{
 const {comparisonAttribution}=await import('../lib/comparison-attribution.ts');
 const old=[85,45,null,35,32,23,70,22,66,55],next=[87,45,null,35,32,23,70,33,66,55];
 const {WEIGHTS}=await import('../lib/economics/registry.ts');
 const rows=Object.entries(WEIGHTS).map(([key,weight],i)=>({key,weight,before:old[i],after:next[i]}));
 const result=comparisonAttribution(rows,50,51);
 assert.equal(result.coveragePercent,87);assert.equal(result.displayedDelta,1);
 assert.ok(Math.abs(result.exactDelta-94/87)<1e-12);
 assert.ok(Math.abs(result.contributions.money-28/87)<1e-12);
 assert.ok(Math.abs(result.contributions.resourcesFx-66/87)<1e-12);
 assert.equal(result.contributions.creditRisk,null);
 assert.equal(comparisonAttribution(rows,44,51),null);
 assert.equal(comparisonAttribution(rows.map(r=>r.key==='money'?{...r,before:null}:r),44,51),null);
});
