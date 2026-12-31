import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {getScoreReading,observedReading,QUOTES,pointReading} from '../lib/score-reading.ts';
import {CASE_PROFILES,buildCase} from '../lib/scenario-editorial.ts';
import {indexRobustness,packageScoreRange} from '../lib/index-robustness.ts';
import {IndexReading} from '../components/index-reading.tsx';
import {publicHistoricalEdition,publicEdition} from '../lib/public-release.ts';
const {edition}=JSON.parse(readFileSync('evidence/source-sample.json'));
const projected=publicHistoricalEdition(edition);
test('all 101 points have an editorial check, with 51 unique bilingual prompts and two-point intervals',()=>{
 for(const lang of ['es','en']){
  const cards=Array.from({length:101},(_,i)=>getScoreReading(i,lang));
  for(let i=0;i<100;i+=2){
    assert.equal(cards[i].lo,i);assert.equal(cards[i].hi,i+1);
    assert.equal(cards[i].prompt,cards[i+1].prompt);
    assert.notEqual(cards[i].prompt,cards[i+2].prompt);
  }
  assert.equal(cards[100].hi,100);assert.equal(new Set(cards.map(x=>x.prompt)).size,51);
  assert.throws(()=>getScoreReading(NaN,lang));assert.throws(()=>getScoreReading(101,lang));
 }
 for(const quote of Object.values(QUOTES)){assert.match(quote.url,/^https:/);assert.ok(quote.text.split(/\s+/).length<=25);}
});
test('real reading requires a reconciled covered edition and draws its leader from actual composition',()=>{
 assert.equal(observedReading(edition,'en'),null);
 const reading=observedReading(projected,'en');
 assert.equal(reading?.score,projected.model.scores.composite);
 assert.ok(reading?.leader?.inputs.length);
 const broken=structuredClone(edition);broken.series.m2.at(-1).value*=2;
 assert.equal(observedReading(broken,'es'),null);
 const withheld={...edition,status:'WITHHELD'};assert.equal(observedReading(withheld,'es'),null);
 assert.equal(observedReading(null,'es'),null);
});
test('archived score is separately labeled; simulator is still available with no live score',()=>{
 const withheld=publicEdition(edition,null,Date.parse(edition.checkedAt));
 const html=renderToStaticMarkup(h(IndexReading,{locale:'es',edition:withheld,historical:projected}));
 assert.match(html,/Sin puntuación actual verificable/);
 assert.match(html,/Puntuación histórica, no actual/);
 assert.match(html,/Puntuación simulada, no observada/);
 assert.match(html,/step="1"/);
 assert.doesNotMatch(html,/Mayor desviación ponderada/);
 const mismatch=renderToStaticMarkup(h(IndexReading,{locale:'es',edition:{...withheld,id:'another'},historical:projected}));
 assert.doesNotMatch(mismatch,/Puntuación histórica, no actual/);
});

test('101 exact readings by seven educational contexts, with separately identified observed drivers',()=>{
 for(const lang of ['es','en']){
  const profiles=CASE_PROFILES;
  assert.equal(profiles.length,7);
  const combinations=Array.from({length:101},(_,value)=>profiles.map(profile=>({...buildCase(value,profile,lang),point:pointReading(value,lang)}))).flat();
  assert.equal(new Set(combinations.map(x=>x.id)).size,707);
  assert.equal(new Set(combinations.map(x=>x.point+' | '+x.question)).size,707);
  assert.equal(new Set(combinations.map(x=>x.question+' | '+x.action)).size,707);
  assert.notEqual(pointReading(48,lang),pointReading(49,lang));
  assert.notEqual(pointReading(49,lang),pointReading(50,lang));
  assert.notEqual(pointReading(0,lang),pointReading(100,lang));
  assert.throws(()=>buildCase(49,'not-a-profile',lang));
 }
 const reading=observedReading(projected,'es');
 assert.ok(reading&&Math.abs(reading.weightedSum/reading.weight-reading.total)<1e-8);
 assert.equal(Math.round(reading.total),reading.score);
 assert.ok(reading.positive===null||reading.positive.delta>0);
 assert.ok(reading.negative===null||reading.negative.delta<0);
 const html=renderToStaticMarkup(h(IndexReading,{locale:'es',edition:projected}));
 assert.match(html,/Cómo sale: /);
 assert.match(html,/no puntúan como cero/);
});

test('public methodology states the eligible denominator and keeps diagnostic engines separate',async()=>{
 const {GET}=await import('../app/api/macro/data-manifest/route.ts');
 const {methodology,product,build,execution}=await (await GET()).json();
 assert.equal(product,'BrangeCycle');
 assert.equal(build.scope,'ABCM upstream version identifiers and methodology; not the current BrangeCycle deployment version or public data inventory.');
 assert.match(execution.updateEndpoint.access,/Owner only/);
 const m=methodology.scores;
 assert.match(m.composite,/\/ sum\(eligible original weights\)/);
 assert.match(m.composite,/>= \.70/);
 assert.equal(m.tenSignalModel.money.compositeWeight,.14);
 assert.equal(m.liquidity.groupWeight,.27);
 assert.match(m.liquidity.formula,/money\*\.14 \+ monetaryStance\*\.13/);
 assert.match(methodology.publicationRule,/diagnostics/);
});

test('all 707 cases respect the unrounded windows and full-coverage illustration math',()=>{
 for(const profile of CASE_PROFILES)for(let s=0;s<=100;s++){
  const c=buildCase(s,profile,'es');
  assert.equal(Math.round(c.lower),s);
  assert.equal(Math.round(c.upper),s===100?100:s+1);
  assert.deepEqual({lower:c.lower,upper:c.upper,upperIncluded:c.upperIncluded},packageScoreRange(s));
  if(c.illustration){
   const {group,other,weight}=c.illustration;
   assert.ok(group>=0&&group<=100&&other>=-1e-10&&other<=100);
   assert.ok(Math.abs(group*weight+other*(1-weight)-s)<1e-10);
  }else{
   assert.equal(profile,'robustness');
   assert.equal(c.beforeRound,s);
   assert.ok(c.afterRound===s||c.afterRound===s+1);
  }
  if(s<100){const next=buildCase(s+1,profile,'es');assert.notEqual(c.action,next.action);if(s%10===9)assert.notEqual(c.question,next.question);}
 }
});
test('same displayed 49 can offset real signals or neither side; 72% cannot lose any current signal',()=>{
 const keys=['money','monetaryStance','termStructure','production','labour','consumerPrices','resourcesFx'];
 const weights=[.14,.13,.10,.12,.08,.09,.06];
 const scores=[85,45,35,34,23,74,29];
 const rows=keys.map((key,i)=>({key,weight:weights[i],score:scores[i]}));
 const real=indexRobustness(rows);
 const uniform=indexRobustness(rows.map(r=>({...r,score:49})));
 assert.ok(Math.abs(real.unrounded-49.40277777777778)<1e-10);
 assert.equal(Math.round(real.unrounded),Math.round(uniform.unrounded));
 assert.ok(real.p>9&&real.n>10);
 assert.equal(uniform.p,0);
 assert.ok(Math.abs(uniform.n-1)<1e-10);
 assert.equal(real.withheld,7);
 assert.deepEqual(real.omissions.map(r=>r.score),Array(7).fill(null));
 assert.ok(Math.abs(Math.max(...real.omissions.map(x=>x.weight))-.66)<1e-10);
 assert.equal(indexRobustness(rows.filter(r=>r.key!=='consumerPrices')),null);
 const boundary=indexRobustness([{key:'a',weight:.70,score:49},{key:'b',weight:.30,score:49},{key:'missing',weight:.10,score:null}]);
 assert.equal(boundary.omissions[1].score,49);
 assert.equal(boundary.omissions[0].score,null);
});

test('robustness omits signals with exact decimal half rounding and no guesses at invalid weights',()=>{
 const weights=[14,13,13,10,12,8,9,9], scores=[63,0,69,85,92,70,53,70];
 const rows=weights.map((w,i)=>({key:String(i),weight:w/100,score:scores[i]}));
 const q=indexRobustness(rows);
 assert.equal(q.omissions[5].weight,.8);
 assert.equal(q.omissions[5].score,61); // exact 4840/80 = 60.5
 assert.equal(indexRobustness([...rows,rows[0]]),null);
 assert.equal(indexRobustness([{key:'fraction',weight:.705,score:49}]),null);
 assert.equal(indexRobustness([{key:'score',weight:1,score:101}]),null);
});

test('all 1024 availability subsets observe the 70% gate and omitting terms uses authoritative weights',()=>{
 const weights=[14,13,13,10,12,8,9,6,9,6];
 const scores=[85,45,61,35,34,23,74,29,100,0];
 for(let mask=0;mask<1024;mask++){
  const w=weights.reduce((sum,n,i)=>sum+((mask & (1<<i))?n:0),0);
  const rows=weights.map((n,i)=>({key:String(i),weight:n/100,score:mask & (1<<i)?scores[i]:null}));
  const q=indexRobustness(rows);
  if(w<70){assert.equal(q,null);continue;}
  assert.equal(q.weight,w/100);
  assert.ok(Math.abs((50+q.p-q.n)-q.unrounded)<1e-10);
  for(const a of q.omissions){
   const i=Number(a.key); const rest=w-weights[i];
   assert.equal(a.weight,rest/100);
   if(rest<70){assert.equal(a.score,null);continue;}
   const sum=weights.reduce((acc,k,j)=>acc+((j!==i&&(mask&(1<<j)))?k*scores[j]:0),0);
   assert.equal(a.score,Math.round(sum/rest));
  }
 }
});
