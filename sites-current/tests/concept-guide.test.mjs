import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {concepts,groups,referencesFor,seriesTopic} from '../content/concepts.ts';
import {ConceptProvider,GuideShelf,Term} from '../components/concept-guide.tsx';
import {ComponentAudit,TraceCard} from '../components/component-audit.tsx';
import {sheetGesture,outsideDialog,readingOrigin} from '../components/reading-origin.ts';
import {SignalRole} from '../components/signal-role.tsx';
import {SERIES,WEIGHTS} from '../lib/economics/registry.ts';
import {readingEvidence} from '../lib/reading-evidence.ts';
import {publicHistoricalEdition} from '../lib/public-release.ts';
import {indexRobustness} from '../lib/index-robustness.ts';
import {contributionAnalysis} from '../lib/market-interpretation.ts';
const {edition:sample}=JSON.parse(readFileSync('evidence/source-sample.json'));
const edition=publicHistoricalEdition(sample);
const rows=readingEvidence(edition);

test('the bilingual catalogue has one reachable entry per topic and covers all series',()=>{
 const topics=Object.values(groups).flat();
 assert.equal(topics.length,24);
 assert.deepEqual([...new Set(topics)].sort(),Object.keys(concepts).sort());
 for(const series of SERIES)assert.ok(concepts[seriesTopic[series.key]],series.key);
 for(const id of topics){
  const item=concepts[id];
  for(const field of ['title','definition','example','austrian','bitcoin','limit','technical']){
   assert.equal(item[field].length,2);
   assert.ok(item[field].every(s=>s.trim().length>0));
   assert.notEqual(item[field][0],item[field][1]);
  }
  assert.ok(item.related.length>=2);
  assert.ok(item.related.every(key=>key!==id&&topics.includes(key)));
  for(const locale of ['es','en']){
   const refs=referencesFor(id,locale);
   assert.ok(refs.length);
   for(const [name,url] of refs){
    assert.ok(name.length>0);
    assert.ok(url.startsWith('https://')||url.startsWith('/'+locale+'/'));
   }
  }
 }
});

test('Simple starts compact, shares a single panel host and excludes technical copy',()=>{
 for(const locale of ['es','en']){
  const shelf=render(h(ConceptProvider,null,h(GuideShelf,{locale})));
  assert.equal((shelf.match(/aria-haspopup="dialog"/g)??[]).length,4);
  assert.doesNotMatch(shelf,/<dialog|Nota técnica|Technical note/);
  const html=render(h(Term,{locale,topic:'rates'}));
  assert.match(html,/method="dialog"/);
  assert.ok(html.includes('hidden="" id="'+html.match(/aria-describedby="([^"]+)"/)[1]+'"'));
  assert.doesNotMatch(html,/Fisher/);
  const simple=render(h(ConceptProvider,null,h(ComponentAudit,{locale,rows})));
  assert.match(simple,/<details class="simple-components">/);
  assert.doesNotMatch(simple,/clamp\(|trace-values/);
 }
});

test('verified public evidence uses existing scores, offsets, sources and omissions',()=>{
 const original=contributionAnalysis(edition);
 const omissions=indexRobustness(original.rows).omissions;
 assert.equal(original.score,52);
 assert.equal(rows.length,10);
 for(const row of rows){
  assert.equal(row.weight,WEIGHTS[row.key]);
  assert.equal(row.score,edition.model.scores[row.key]);
  assert.deepEqual(row.omission,omissions.find(x=>x.key===row.key)??null);
  if(row.score===null){
   assert.deepEqual(row.observations,[]);
   assert.equal(row.points,null);
   assert.equal(row.raw,null);
   continue;
  }
  assert.ok(row.inputs.length>0);
  assert.equal(Math.max(0,Math.min(100,Math.round(row.raw))),row.score);
  assert.ok(Math.abs(row.points-row.score*row.weight/0.78)<1e-10);
  assert.ok(Math.abs(row.deviation-(row.score-50)*row.weight/0.78)<1e-10);
 }
 assert.equal(Math.round(rows.reduce((sum,r)=>sum+(r.points??0),0)),52);
 assert.equal(rows.find(r=>r.key==='labour').omission.score,55);
 assert.equal(rows.find(r=>r.key==='money').omission.score,null);
 assert.doesNotMatch(JSON.stringify(rows),/providerId|vintageId|contentHash|sourceChecks|licenseNote/);
});

test('inconsistent, withheld and unprojected editions never provide a contribution',()=>{
 const mismatch=structuredClone(edition);
 mismatch.series.m2.at(-1).value*=2;
 for(const invalid of [null,sample,mismatch,{...edition,status:'WITHHELD'},{...edition,modelVersion:'other'}]){
  for(const row of readingEvidence(invalid)){
   assert.equal(row.score,null);
   assert.equal(row.points,null);
   assert.deepEqual(row.observations,[]);
   assert.deepEqual(row.inputs,[]);
   assert.equal(row.omission,null);
  }
 }
});

test('Treasury daily values use billions and the actual source, never the quarterly unit',()=>{
 const fiscal=rows.find(r=>r.key==='fiscalImpulse');
 assert.deepEqual(fiscal.sources,['treasuryDebt']);
 const html=render(h(TraceCard,{row:fiscal,locale:'es'}));
 assert.match(html,/miles de millones de USD/);
 assert.match(html,/debt-to-the-penny/);
 assert.doesNotMatch(html,/federal-debt/);
 const fallback=readingEvidence(publicHistoricalEdition({...sample,series:{...sample.series,treasuryDebt:[]}}));
 assert.deepEqual(fallback.find(r=>r.key==='fiscalImpulse').sources,['federalDebt']);
});

test('raw evidence never substitutes check time for an unknown release time',()=>{
 const row=rows.find(r=>r.key==='money');
 assert.equal(row.observations[0].releasedAt,null);
 assert.equal(row.observations[0].ageDays,43);
 for(const locale of ['es','en']){
  const html=render(h(TraceCard,{locale,row}));
  assert.match(html,/sin fecha confirmada|date unconfirmed/);
  assert.match(html,/64 %/);
  assert.doesNotMatch(html,/NaN|undefined|Infinity/);
 }
});

test('a series can feed several components or be entirely contextual',()=>{
 const role=series=>render(h(SignalRole,{locale:'en',series,rows:rows.filter(r=>r.sources.includes(series))}));
 assert.match(role('cpi'),/Monetary stance · Consumer prices/);
 assert.match(role('gold'),/no direct weight/);
 assert.match(role('federalDebt'),/daily Treasury debt/);
});

test('a short tap or deliberate downward pull dismisses, sideways and incomplete gestures cancel',()=>{
 assert.equal(sheetGesture(3,4),'tap');
 assert.equal(sheetGesture(0,59),'cancel');
 assert.equal(sheetGesture(10,60),'dismiss');
 assert.equal(sheetGesture(90,85),'cancel');
 assert.equal(sheetGesture(0,-95),'cancel');
});

test('only an actual click outside the dialog dismisses it',()=>{
 let count=0;
 const panel={close(){count++},getBoundingClientRect:()=>({left:30,top:50,right:360,bottom:740})};
 const press=(x,y,target=panel)=>outsideDialog({currentTarget:panel,target,clientX:x,clientY:y});
 press(140,90,{});press(359,120);press(30,50);
 assert.equal(count,0);
 press(29,550);press(80,40);
 assert.equal(count,2);
});

test('reading origin restores the same visible spot even if the trigger moves during a mode switch',()=>{
 const original=globalThis.window;
 try{
  let top=220,focused=false,position;
  globalThis.window={scrollX:0,scrollY:640,innerHeight:720,scrollTo(opts){position=opts;}};
  const restore=readingOrigin({dataset:{topic:'m2'},getBoundingClientRect:()=>({top,height:44}),
   getClientRects:()=>[{}],tabIndex:0,hasAttribute:()=>false,focus(opts){focused=opts.preventScroll;}});
  top+=85;
  restore();
  assert.ok(focused);
  assert.deepEqual(position,{left:0,top:725,behavior:'instant'});
 }finally{
  if(original===undefined)delete globalThis.window;
  else globalThis.window=original;
 }
});

test('the worked formula shows the verified inputs in both languages and never fabricates missing values',()=>{
 for(const r of rows){
  for(const locale of ['es','en']){
   const html=render(h(TraceCard,{locale,row:r}));
   assert.equal(html.includes(locale==='es'?'Sustituir los valores':'Substitute the inputs'),r.score!==null);
   if(r.score!==null)assert.ok(html.includes('→ '+r.score+'/100'));
   if(r.key==='money'&&locale==='es')assert.ok(html.includes('clamp(50 + (5,65891) × 6) → 84/100'));
   if(r.key==='termStructure')assert.ok(html.includes(locale==='es'?'10 años − 2 años':'10Y − 2Y'));
  }
 }
});
