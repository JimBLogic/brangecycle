import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {AUSTRIAN_NOTES,ROBUSTNESS_CITATION} from '../lib/austrian-sources.ts';
import {AUSTRIAN_PATHS} from '../lib/austrian-paths.ts';
import {CASE_PROFILES} from '../lib/scenario-editorial.ts';
import {WEIGHTS} from '../lib/economics/registry.ts';
import {observedReading,QUOTES} from '../lib/score-reading.ts';
import {interpretationTrace} from '../lib/interpretation-trace.ts';
import {IndexReading} from '../components/index-reading.tsx';
import {publicEdition} from '../lib/public-release.ts';
const native=JSON.parse(readFileSync('evidence/source-sample.json')).edition;

test('all ten model signals have primary passages, distinct checks and bilingual interpretation',()=>{
 assert.deepEqual(Object.keys(AUSTRIAN_NOTES).sort(),Object.keys(WEIGHTS).sort());
 const entries=Object.values(AUSTRIAN_NOTES);
 assert.equal(new Set(entries.map(n=>n.citation.author)).size,5);
 assert.equal(new Set(entries.map(n=>n.citation.original)).size,10);
 for(const n of entries){
  for(const field of ['application','supports','weakens']){
   assert.equal(n[field].length,2);
   assert.ok(n[field].every(s=>s.length>30));
  }
  assert.ok(n.citation.translation&&n.citation.locator.every(Boolean)&&n.citation.context.every(Boolean));
  assert.equal(new URL(n.check.url).protocol,'https:');
  assert.notEqual(n.check.url,n.citation.url);
 }
 // Keep the combined quotations short even across different editions or chapters.
 const pages={};
 for(const c of [...entries.map(n=>n.citation),ROBUSTNESS_CITATION,...Object.values(QUOTES)]){
  const work=c.work.startsWith('Human Action')?'Human Action':c.work.replace(/\s*\(\d{4}\)$/,'');
  pages[work]=(pages[work]??0)+(c.original??c.text).split(/\s+/).length;
 }
 assert.ok(Object.values(pages).every(n=>n<=25));
});

test('each simulator focus links to an actual anchor and the catalogue is only rendered on Cycle',()=>{
 assert.deepEqual(Object.keys(AUSTRIAN_PATHS).sort(),[...CASE_PROFILES].sort());
 for(const locale of ['es','en']){
  const html=renderToStaticMarkup(h(IndexReading,{locale,edition:native,showAustrianReadings:true}));
  for(const id of Object.values(AUSTRIAN_PATHS))assert.equal(html.split(`id="${id}"`).length,2);
  assert.equal((html.match(/<blockquote cite=/g)??[]).length,11);
  assert.equal(html.includes('Traducción de BrangeCycle'),locale==='es');
  const elsewhere=renderToStaticMarkup(h(IndexReading,{locale,edition:native}));
  assert.match(elsewhere,locale==='es'?/href="\/es\/ciclo#lecturas-austriacas"/:/href="\/en\/cycle#lecturas-austriacas"/);
  assert.doesNotMatch(elsewhere,/id="lecturas-austriacas"/);
 }
});

test('published-only signal cards use the reconciled edition, matching counts and real input periods',()=>{
 const now=Date.now;
 let edition;
 try{Date.now=()=>Date.parse(native.checkedAt);edition=publicEdition(native);}finally{Date.now=now;}
 const live=observedReading(edition,'es');
 assert.ok(live);
 const html=renderToStaticMarkup(h(IndexReading,{locale:'es',edition,showAustrianReadings:true}));
 assert.match(html,new RegExp(`data-role="austrian-live"><strong>${live.score}/100`));
 assert.equal((html.match(/data-included="yes"/g)??[]).length,live.used);
 assert.equal((html.match(/data-included="no"/g)??[]).length,10-live.used);
 const credit=html.match(/id="austriaco-creditRisk".*?<\/article>/)?.[0];
 assert.match(credit,/data-included="no"/);
 assert.doesNotMatch(credit,/class="austrian-inputs"|Subpuntuación/);
 const trace=interpretationTrace(edition).money.inputs[0];
 const money=html.match(/id="austriaco-money".*?<\/article>/)?.[0];
 assert.ok(trace.start&&trace.end&&money.includes(trace.start)&&money.includes(trace.end));
});

test('withheld or inconsistent editions show only theory, not even a previous contribution',()=>{
 for(const edition of [{...native,status:'WITHHELD'},null]){
  const html=renderToStaticMarkup(h(IndexReading,{locale:'en',edition,historical:native,showAustrianReadings:true}));
  assert.match(html,/No reconciled score is available/);
  assert.doesNotMatch(html,/data-included="yes"|data-role="austrian-live"|class="austrian-inputs"/);
  assert.equal((html.match(/data-included="no"/g)??[]).length,10);
 }
});
