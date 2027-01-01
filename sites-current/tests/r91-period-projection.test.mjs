import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import fs from 'node:fs';
import {historicalComparison} from '../lib/historical-comparison.ts';
import {HistoricalComparison} from '../components/historical-comparison.tsx';
import {DailyReadingPanel} from '../components/daily-reading.tsx';
import {MarketReading} from '../components/market-reading.tsx';
import {publicHistoricalEdition} from '../lib/public-release.ts';
import {BY_KEY} from '../lib/economics/registry.ts';
const p=(date,value)=>({date,value});
test('same reference month is not two economic observations',()=>{
  const c=historicalComparison([p('2026-01-01',110),p('2026-01-31',150)],'monthly');
  assert.equal(c.lastTwo,null);assert.equal(c.lastTwoReason,'conflicting-period');
  assert.equal(c.annual,null);
});
test('a conflict in latest or previous period invalidates sequential comparison',()=>{
  for(const rows of [
    [p('2025-01-01',100),p('2026-01-01',110),p('2026-01-31',150)],
    [p('2026-01-01',110),p('2026-01-31',150),p('2026-02-01',160)]
  ]){const c=historicalComparison(rows,'monthly');assert.equal(c.lastTwo,null);assert.equal(c.lastTwoReason,'conflicting-period');}
});
test('equal duplicate monthly labels collapse to one distinct period',()=>{
 const c=historicalComparison([p('2026-01-01',110),p('2026-01-31',110),p('2026-02-01',160)],'monthly');
 assert.equal(c.lastTwo.absolute,50);assert.equal(c.lastTwo.after.date,'2026-02-01');
});
test('quarterly chart comparison groups quarter labels; exact date conflict is not silently selected',()=>{
  const c=historicalComparison([p('2026-01-01',110),p('2026-03-31',150),p('2026-04-01',160)],'quarterly');
  assert.equal(c.lastTwo,null);assert.equal(c.lastTwoReason,'conflicting-period');
  assert.equal(historicalComparison([p('2026-01-01',1),p('2026-01-01',2),p('2026-01-02',3)],'daily').lastTwo,null);
});
test('both locales explicitly withhold conflicting observations, without false delta',()=>{
 for(const locale of ['en','es']){
  const html=renderToStaticMarkup(React.createElement(HistoricalComparison,{locale,definition:BY_KEY.cpi,points:[p('2026-01-01',110),p('2026-01-31',150)]}));
  assert.ok(html.includes(locale==='en'?'Conflicting values for one observation period':'Valores contradictorios para un mismo periodo'));
  assert.ok(!html.includes('Δ'));
 }
});
test('rights-filtered historical public projection never advertises an empty native digest as verification',()=>{
 const edition=publicHistoricalEdition(JSON.parse(fs.readFileSync('evidence/source-sample.json')).edition);
 assert.equal(edition.contentHash,'');
 for(const locale of ['en','es']){
  const html=renderToStaticMarkup(React.createElement(MarketReading,{locale,edition}));
  assert.ok(html.includes(locale==='en'?'Public historical projection':'Proyección histórica pública'));
  assert.ok(html.includes(locale==='en'?'Native content digest not published':'Huella del contenido nativo no publicada'));
  assert.ok(!html.includes('historical and immutable'));assert.ok(!html.includes('histórica e inmutable'));
  assert.ok(!html.includes('<dt>SHA-256</dt><dd><code></code>'));
 }
});

test('quiet brief explicitly limits the comparison to its compared indicators in both locales',()=>{
 const reading={state:'quiet',moves:Array.from({length:6},()=>({})),at:null,baselineAt:null,lead:null,opposition:null,verification:null};
 for(const locale of ['en','es'])for(const advanced of [true,false]){
  const html=renderToStaticMarkup(React.createElement(DailyReadingPanel,{locale,reading,advanced}));
  assert.ok(html.includes(locale==='en'?'No material changes in 6 compared indicators':'Sin cambios materiales en 6 indicadores comparados'));
  assert.ok(html.includes(locale==='en'?'not all published series':'no todas las series publicadas'));
 }
});
test('annual comparison rejects conflicting values at the selected exact date, in either input order',()=>{
 for(const frequency of ['monthly','quarterly','daily','intraday'])for(const [a,b] of [[100,200],[200,100]]){
  const c=historicalComparison([p('2025-01-01',a),p('2025-01-01',b),p('2026-01-01',110)],frequency);
  assert.equal(c.annual,null,frequency);
 }
 for(const frequency of ['monthly','quarterly','daily','intraday']){
  const c=historicalComparison([p('2025-01-01',100),p('2025-01-01',100),p('2026-01-01',110)],frequency);
  assert.equal(c.annual.absolute,10,frequency);
 }
});

test('monthly and quarterly chart annual comparator withholds conflicting reference periods, even if an exact label matches',()=>{
 for(const frequency of ['monthly','quarterly']){
  const end=frequency==='monthly'?'2025-01-31':'2025-03-31';
  const c=historicalComparison([p('2025-01-01',100),p(end,200),p('2025-12-01',105),p('2026-01-01',110)],frequency);
  assert.equal(c.annual,null,frequency);assert.equal(c.annualReason,'conflicting-period');
 }
 const c=historicalComparison([p('2025-03-31',100),p('2026-01-01',110)],'quarterly');
 assert.equal(c.annual.absolute,10);assert.equal(c.annual.before.date,'2025-03-31');
});

test('annual conflict is explained in the public chart even when last two periods are comparable',()=>{
 for(const locale of ['en','es']){
  const html=renderToStaticMarkup(React.createElement(HistoricalComparison,{locale,definition:BY_KEY.cpi,points:[p('2025-01-01',100),p('2025-01-31',200),p('2025-12-01',105),p('2026-01-01',110)]}));
  assert.ok(html.includes(locale==='en'?'Annual comparison withheld':'Comparación interanual no calculada'));
  assert.ok(html.includes('Δ'));
 }
});
