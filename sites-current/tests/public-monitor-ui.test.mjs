import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import Monitor from '../lib/macro-core/app/monitor.tsx';
import {FEATURES, FeatureHelp, PublicDataGuide} from '../components/feature-help.tsx';
import {HistoricalComparison} from '../components/historical-comparison.tsx';
import {BY_KEY} from '../lib/economics/registry.ts';
import {publicMacro} from '../lib/public-release.ts';
import {link} from '../lib/routes.ts';

const sample=publicMacro(JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8')));
for(const locale of ['es','en']){
 test(locale+' public monitor excludes restricted comparisons, keeps external Bitcoin resources and monthly gold',()=>{
  for(const editionVariant of ['brange-public-beta-1','brange-public-beta-2',sample.editionVariant].filter((v,i,a)=>a.indexOf(v)===i)){
   const body=render(h(Monitor,{locale,initialData:{...sample,editionVariant}}));
   for(const forbidden of ['CHECKPOINT 105','ABCM 1.3.0','series-tab-bitcoin','series-tab-sp500','series-tab-vix','metric-tab-creditSpread','BTC / USD','BTC / 1 M USD','BITCOIN S2F','GOLDAMGBD228NLBM','/api/macro/source-health','not-in-public-beta','/api/macro/bitcoin','Bitcoin ↔','S&amp;P 500 ↔','BTC / GOLD','BTC / ORO','30 MIN','0/0 providers','0/0 proveedores']){
    assert.ok(!body.includes(forbidden),forbidden);
   }
   for(const label of ['series-tab-gold','metric-tab-yieldCurve','https://mempool.space/','/explorer/charts/total-bitcoins',link(locale,'bitcoin'),'World Bank · Pink Sheet','https://www.worldbank.org/en/research/commodity-markets',sample.latest.gold.date.slice(0,7),'six-force-bitcoin','/api/macro/health']){
    assert.ok(body.includes(label),label);
   }
   assert.ok(body.includes(locale==='es'?'MEDIA MENSUAL · USD POR ONZA TROY':'MONTHLY AVERAGE · USD PER TROY OUNCE'));
  }
 });
 test(locale+' public data guide resolves every help anchor and avoids private diagnostics',()=>{
  const body=render(h(PublicDataGuide,{locale}));
  assert.ok(!body.includes('source-health'));
  for(const page of Object.keys(FEATURES)){
   const help=render(h(FeatureHelp,{locale,page}));
   for(const target of ['glossary','how-it-works']){
    assert.ok(help.includes(link(locale,'status')+'#'+target));
    assert.equal(body.split('id="'+target+'"').length,2);
   }
  }
 });
 test(locale+' rate changes use percentage points and levels retain their original units',()=>{
  const points=[{date:'2025-04-01',value:3},{date:'2026-01-01',value:4},{date:'2026-04-01',value:5}];
  const pp=locale==='es'?'p. p.':'pp';
  for(const key of ['fedFunds','unemployment','capacityUtilization','debtToGdp','realGdpGrowth','treasury2y','treasury10y']){
   const html=render(h(HistoricalComparison,{locale,points,definition:BY_KEY[key]}));
   assert.ok(html.includes('Δ 1 '+pp),key);
   if(BY_KEY[key].frequency!=='daily')assert.ok(html.includes('Δ 2 '+pp),key);
   assert.ok(!html.includes('Δ 1 %'),key);
  }
  const growth=render(h(HistoricalComparison,{locale,points,definition:BY_KEY.cpi}));
  assert.ok(growth.includes('(25%)'));
 });
}
