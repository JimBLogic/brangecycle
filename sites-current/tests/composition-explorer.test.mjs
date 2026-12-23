import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {COMPOSITION_COUNT,COMPOSITION_SIGNALS,FULL_COVERAGE_FLOOR,KNOWN_FLOORS,composeIndex} from '../lib/index-compositions.ts';
import {WEIGHTS} from '../lib/economics/registry.ts';
import {IndexReading} from '../components/index-reading.tsx';

test('1000 exact distinct compositions: reproduce the canonical weighted round for every 1..100 and signal',()=>{
 assert.equal(COMPOSITION_COUNT,1000);
 assert.equal(COMPOSITION_SIGNALS.length,10);
 const ids=new Set(),vectors=new Set();
 for(let target=1;target<=100;target++)for(const focus of COMPOSITION_SIGNALS){
  const c=composeIndex(target,focus),vector=c.rows.map(r=>r.value);
  const recomputed=c.rows.reduce((sum,r)=>sum+Math.round(100*WEIGHTS[r.signal])*r.value,0);
  assert.equal(c.numerator,recomputed);
  assert.deepEqual(c.rows.map(r=>[r.signal,r.weight]),Object.entries(WEIGHTS).map(([k,w])=>[k,Math.round(w*100)]));
  assert.equal(c.rows.reduce((sum,row)=>sum+row.weight,0),100);
  assert.ok(c.total>=target-.5&&c.total<=100&&(target===100||c.total<target+.5));
  assert.equal(c.score,target,c.id);
  assert.ok(vector.every(n=>Number.isInteger(n)&&n>=0&&n<=100));
  const others=c.rows.filter(r=>r.signal!==focus);
  assert.equal(c.restMin,Math.min(...others.map(r=>r.value)));
  assert.equal(c.restMax,Math.max(...others.map(r=>r.value)));
  assert.ok(target===100?c.selected<c.equivalent:c.selected>c.equivalent);
  if(target>=FULL_COVERAGE_FLOOR)assert.deepEqual(c.violates,[],c.id);
  ids.add(c.id);vectors.add(vector.join(','));
 }
 assert.equal(ids.size,1000);
 assert.equal(vectors.size,1000);
});

test('same score 49 is reconcilable with M2 or labour as the outlier, without an edition input',()=>{
 const money=composeIndex(49,'money'),labour=composeIndex(49,'labour');
 assert.notDeepEqual(money.rows,labour.rows);
 assert.ok(money.total>=48.5&&money.total<49.5);
 assert.equal(labour.score,money.score);
 assert.ok(money.rows.find(r=>r.signal==='money').points>labour.rows.find(r=>r.signal==='money').points);
 assert.ok(labour.rows.find(r=>r.signal==='labour').points>money.rows.find(r=>r.signal==='labour').points);
});

test('zero is one unobserved, deliberately hypothetical case and 100 follows inclusive .50 rounding',()=>{
 const zeroIds=new Set(COMPOSITION_SIGNALS.map(k=>composeIndex(0,k).id));
 assert.deepEqual([...zeroIds],['zero']);
 assert.ok(composeIndex(0,'money').rows.every(r=>r.value===0));
 const top=composeIndex(100,'termStructure');
 assert.equal(top.numerator,9950);
 assert.equal(top.score,100);
 for(const x of [-1,101,NaN,49.5])assert.throws(()=>composeIndex(x,'money'),RangeError);
 assert.throws(()=>composeIndex(49,'__proto__'),RangeError);
});

test('known formula floors flag non-reachable compositions without certifying the others',()=>{
 assert.deepEqual(KNOWN_FLOORS,{termStructure:35,debtBurden:35});
 assert.equal(FULL_COVERAGE_FLOOR,7);
 for(let score=1;score<FULL_COVERAGE_FLOOR;score++)for(const focus of COMPOSITION_SIGNALS)assert.ok(composeIndex(score,focus).violates.length);
 assert.deepEqual(composeIndex(49,'money').violates,[]);
});

test('localized composition explorer is distinct from observed index and legacy exercises',()=>{
 for(const locale of ['es','en']){
  const html=renderToStaticMarkup(h(IndexReading,{locale,edition:null,showAustrianReadings:true}));
  assert.match(html,/id="composiciones-1000"/);
  assert.match(html,/id="ejercicios-indice"/);
  assert.doesNotMatch(html,/data-composition-id="50-money"/);
  assert.match(html,locale==='es'?/Abriendo el comparador/:/Opening the comparison/);

  assert.match(html,locale==='es'?/707 ejercicios originales/:/707 original exercises/);
  assert.doesNotMatch(html,/data-role="austrian-live"/);
 }
});

test('shared URLs validate exact scores, choose real identifiers only and never persist a duplicate comparison',async()=>{
 const {parseCompositionQuery}=await import('../lib/index-compositions.ts');
 assert.deepEqual(parseCompositionQuery('?puntos=49&senal=money&comparar=labour'),{score:49,focus:'money',comparison:'labour'});
 assert.deepEqual(parseCompositionQuery('?puntos=0&senal=termStructure&comparar=labour'),{score:0,focus:'termStructure',comparison:''});
 assert.deepEqual(parseCompositionQuery('?puntos=100&senal=creditRisk&comparar=creditRisk'),{score:100,focus:'creditRisk',comparison:''});
 assert.deepEqual(parseCompositionQuery('?puntos=49&senal=__proto__&comparar=toString'),{score:49,focus:'money',comparison:''});
 for(const query of ['puntos=-1','puntos=50.5','puntos=101','puntos=049','puntos=','senal=money'])assert.equal(parseCompositionQuery(query),null);
});

test('each signal gets distinct bilingual empirical checks for low arithmetic, intermediate and upper-bound cases',async()=>{
 const {compositionQuestion}=await import('../lib/composition-questions.ts');
 for(const lang of [0,1]){
  const questions=new Set();
  for(const signal of COMPOSITION_SIGNALS)for(const score of [1,49,100]){
   const caseItem=composeIndex(score,signal);
   const question=compositionQuestion(caseItem)[lang];
   assert.ok(question.includes('?'),caseItem.id);
   questions.add(question);
  }
  assert.equal(questions.size,30);
 }
});

test('language switch keeps valid composition state and known anchors, not arbitrary query values',async()=>{
 const {translatedSuffix}=await import('../components/locale-link.tsx');
 assert.equal(translatedSuffix('cycle','?puntos=49&senal=money&comparar=labour#ignored','#composiciones-1000'),'?puntos=49&senal=money#composiciones-1000');
 assert.equal(translatedSuffix('cycle','?puntos=49&senal=money&comparar=labour&token=private','#composiciones-1000'),'?puntos=49&senal=money&comparar=labour#composiciones-1000');
 assert.equal(translatedSuffix('cycle','?puntos=49&senal=__proto__&comparar=money','#austriaco-money'),'?puntos=49&senal=money#austriaco-money');
 assert.equal(translatedSuffix('cycle','?puntos=101','#composiciones-1000'),'#composiciones-1000');
 assert.equal(translatedSuffix('macro','?puntos=49','#dashboard'),'#dashboard');
 assert.equal(translatedSuffix('cycle','?puntos=49','#unrecognised'),'');
});

test('Bitcoin route prepaints a decorative panorama without two eager picture elements',async()=>{
 const {PageIntro}=await import('../components/pages.tsx');
 const html=renderToStaticMarkup(h(PageIntro,{locale:'es',title:'Bitcoin',description:'En contexto',art:'bitcoin-world'}));
 assert.match(html,/btc-panorama.*aria-hidden="true"/);
 assert.match(html,/btc-orbit/);
 assert.doesNotMatch(html,/<picture|<img|<video/);
});
