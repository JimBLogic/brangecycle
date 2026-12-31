import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {comparePair,initialResearchPair,monthlyMeans,monthLabel} from '../lib/research-pairs.ts';
import {ResearchDesk} from '../components/research-desk.tsx';
import {ReadingExperience} from '../components/reading-mode.tsx';
import {publicHistoricalEdition} from '../lib/public-release.ts';
const origin=2020*12;
const mk=(n,fn)=>Array.from({length:n},(_,i)=>({month:origin+i,value:fn(i)}));
test('months exclude current and future values, invalid dates and duplicate inflation of the count',()=>{
 const points=Array.from({length:12},(_,i)=>({date:'2026-09-'+String(i+1).padStart(2,'0'),value:i+1}));
 points.push({date:'2026-09-01',value:1},{date:'2026-09-31',value:100000},{date:'2026-10-01',value:100000},{date:'2026-11-01',value:100000});
 const data=monthlyMeans(points,'2026-10-20','daily');
 assert.deepEqual(data.map(x=>[monthLabel(x.month),x.value]),[['2026-09',6.5]]);
 assert.equal(monthlyMeans(points.slice(0,11),'2026-10-20','daily').length,0);
});
test('matched first differences recover perfect relation and respect calendar windows',()=>{
 const x=mk(62,i=>i*i), y=mk(62,i=>100-3*i*i);
 for(const w of [24,36,60]){
  const r=comparePair(x,y,w,'diff','diff');assert.ok(Math.abs(r.r+1)<1e-12);assert.equal(r.rows.length,w);
 }
 const holes=y.filter(p=>p.month!==origin+60);
 const r=comparePair(x,holes,24,'diff','diff');
 assert.equal(r.r,null);assert.equal(r.rows.length,22);
});
test('constant or nonpositive return inputs never yield false correlations',()=>{
 assert.equal(comparePair(mk(30,i=>i),mk(30,i=>i),24,'diff','diff').r,null);
 assert.equal(comparePair(mk(30,i=>-i),mk(30,i=>i*i+1),24,'pct','pct').rows.length,0);
});
test('Simple renders separately by default; the Advanced desk still provides substantiated content when empty',()=>{
 const initial=renderToStaticMarkup(h(ReadingExperience,{simple:h('h1',null,'Simple'),advanced:h('h1',null,'Advanced')}));
 assert.match(initial,/data-reading-experience="simple"/);assert.doesNotMatch(initial,/>Advanced</);
 const page=renderToStaticMarkup(h(ResearchDesk,{locale:'es',edition:null}));
 for(const key of ['Mesa de investigación','Laboratorio de correlaciones','Δ %','Sin periodo común','Peso base','Minsky','Friedman','Hayek','74 × 0,14'])assert.ok(page.includes(key),key);
 assert.doesNotMatch(page,/NaN|∞/);
});
test('a saved edition exposes reproducible scores and real series values without placeholders',()=>{
 const {edition}=JSON.parse(readFileSync('evidence/source-sample.json'));
 const rawView=renderToStaticMarkup(h(ResearchDesk,{locale:'en',edition}));
 assert.doesNotMatch(rawView,/Verified component: <strong>\d+/);
 const page=renderToStaticMarkup(h(ResearchDesk,{locale:'en',edition:publicHistoricalEdition(edition)}));
 assert.match(page,/Verified component: <strong>\d+/);
 assert.match(page,/Inspect the input pairs/);
 assert.doesNotMatch(page,/No verified edition is available in this view/);
});

test('the research desk heading is a stable programmatic focus target in both languages',()=>{
 for(const locale of ['es','en']){
  const page=renderToStaticMarkup(h(ResearchDesk,{locale,edition:null}));
  assert.match(page,/<h2 id="research-desk-title" tabindex="-1">(?:Mesa de investigación|Research desk)<\/h2>/);
  assert.equal((page.match(/id="research-desk-title"/g)??[]).length,1);
 }
});

test('lab selects a usable public example without inventing BTC results',()=>{
 const m2=mk(38,i=>100+i*i),gold=mk(38,i=>100+i*i+i);
 assert.deepEqual(initialResearchPair({m2,gold}),['m2','gold']);
 assert.deepEqual(initialResearchPair({bitcoin:gold,m2,gold}),['bitcoin','m2']);
 assert.deepEqual(initialResearchPair({m2,gold:mk(38,()=>100)}),['bitcoin','m2']);
 assert.deepEqual(initialResearchPair({m2:m2.slice(0,20),gold}),['bitcoin','m2']);
});
