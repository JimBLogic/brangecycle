import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {publicHistoricalEdition} from '../lib/public-release.ts';
import {readingEvidence} from '../lib/reading-evidence.ts';
import {traceTermDisplay,windowStatusText,windowReasonText} from '../lib/trace-display.ts';
import {formulaText} from '../lib/signal-method-display.ts';
import {TraceCard} from '../components/component-audit.tsx';
import {ResearchDesk} from '../components/research-desk.tsx';
import {MarketReading} from '../components/market-reading.tsx';
import {AustrianSignalReadings} from '../components/austrian-signal-readings.tsx';
import {observedReading} from '../lib/score-reading.ts';

const {edition:sample}=JSON.parse(readFileSync('evidence/source-sample.json'));
const edition=publicHistoricalEdition(sample);
const rows=readingEvidence(edition);
const row=key=>rows.find(r=>r.key===key);
const locales=['en','es'];
const windowTerm=(actualDays,lagDays,start,end,nominalTarget)=>({name:'dollar · 90d',series:'dollar',unit:'%',value:5,start,end,window:{kind:'prior-at-or-before-90d',reason:'available',actualDays,lagDays,nominalTarget,referenceMonths:null}});

test('bilingual nominal cutoff and actual elapsed days are explicit; no exact-90 claim on an earlier baseline',()=>{
 for(const locale of locales){
  const es=locale==='es';
  for(const [days,lag,start] of [[91,1,'2026-03-31'],[182,92,'2025-12-30']]){
   const t=windowTerm(days,lag,start,'2026-06-30','2026-04-01');
   const x=traceTermDisplay(locale,t);
   assert.match(x.label,es?/referencia nominal de 90 días/:/nominal 90-day lookback/);
   assert.ok(x.period.includes(start+' → 2026-06-30'));
   assert.ok(x.note.includes('2026-04-01'));
   assert.ok(x.note.includes(`${days} ${es?'días naturales':'calendar days'}`));
   assert.match(x.note,es?/no equivale a una variación exacta de 90 días/:/not an exact 90-day change/);
  }
  const exact=traceTermDisplay(locale,windowTerm(90,0,'2026-04-01','2026-06-30','2026-04-01'));
  assert.ok(exact.note.includes(`90 ${es?'días naturales':'calendar days'}`));
  assert.doesNotMatch(exact.note,/not an exact|no equivale/);
 }
});

test('annual monthly labels keep reference-month semantics and true pp; the aligned real rate uses three reference months',()=>{
 for(const locale of locales){const es=locale==='es';const [rate,real]=row('monetaryStance').inputs;
  const annual=traceTermDisplay(locale,rate),aligned=traceTermDisplay(locale,real);
  assert.match(annual.value,es?/puntos porcentuales/:/percentage points/);
  assert.ok(annual.period.includes(`${rate.start} → ${rate.end}`));
  assert.match(annual.note,es?/Mismo mes de referencia/:/Same reference month/);
  const m=real.window.operandMonths;
  for(const v of [m.fedFunds,m.cpiCurrent,m.cpiBase])assert.ok(aligned.period.includes(v));
  assert.match(aligned.period,es?/Tipo nominal .*IPC actual .*IPC base/:/Nominal rate .*Current CPI .*Base CPI/);
  assert.doesNotMatch(aligned.period,/\d{4}-\d{2}-\d{2}/);
 }
});

test('four Advanced disclosures render identical actual public windows in both languages',()=>{
 for(const locale of locales){
  const es=locale==='es',dollar=row('resourcesFx').inputs.find(t=>t.series==='dollar');
  const pattern=new RegExp(`${dollar.window.actualDays} ${es?'días naturales':'calendar days'}`);
  const cards=[h(TraceCard,{locale,row:row('resourcesFx')}),h(ResearchDesk,{locale,edition}),h(MarketReading,{locale,edition}),h(AustrianSignalReadings,{locale,edition,live:observedReading(edition,locale)})];
  for(const card of cards){const html=render(card);assert.match(html,pattern);assert.ok(html.includes(`${dollar.start} → ${dollar.end}`));assert.ok(html.includes(dollar.window.nominalTarget));}
  assert.match(formulaText(locale,'resourcesFx'),es?/referencia 90 días/:/90-day lookback/);
 }
});

test('restricted, missing and unverified evidence cannot render dates, values or worked substitutions',()=>{
 const denied=row('creditRisk');assert.equal(denied.windowStatus,'policy-withheld');assert.equal(denied.inputs.length,0);
 const secret={...windowTerm(182,92,'1901-10-10','1902-04-10','1902-01-10'),series:'vix',value:987654321};
 for(const locale of locales){
  assert.equal(traceTermDisplay(locale,secret),null);
  assert.equal(traceTermDisplay(locale,{...secret,series:'dollar',window:{...secret.window,reason:'missing-comparator'}}),null);
  const forged={...denied,windowStatus:'verified',score:85,raw:987654321,inputs:[secret,secret],observations:[]};
  const html=render(h(TraceCard,{locale,row:forged}));
  assert.doesNotMatch(html,/1901-10-10|1902-04-10|987[,.]?654[,.]?321|Sustituir los valores|Substitute the inputs/);
  const withheld=render(h(TraceCard,{locale,row:denied}));
  assert.ok(withheld.includes(windowStatusText(locale,'policy-withheld')));
  for(const reason of ['missing-comparator','zero-base','input-ineligible','no-common-month','stale-aligned-month'])assert.ok(windowReasonText(locale,reason));
  const rawRows=readingEvidence(sample);assert.ok(rawRows.every(r=>r.inputs.length===0));
  const held=render(h(TraceCard,{locale,row:rawRows.find(r=>r.key==='resourcesFx')}));
  assert.doesNotMatch(held,/Sustituir los valores|Substitute the inputs|Dates used|Fechas utilizadas/);
 }
});

test('quarterly evidence explains reference-quarter labels and Spanish worked formula preserves grouping',()=>{
 const t={name:'federalDebt · YoY',series:'federalDebt',value:10000.5,unit:'%',start:'2025-01-01',end:'2026-01-01',window:{kind:'annual-reference-month',reason:'available',actualDays:null,lagDays:null,nominalTarget:'2025-01',referenceMonths:12}};
 for(const locale of locales){const es=locale==='es';const x=traceTermDisplay(locale,t);assert.match(x.note,es?/Mismo trimestre .*inicio del trimestre/:/Same quarter .*start of the quarter/);}
 const example={...row('fiscalImpulse'),windowStatus:'verified',score:100,raw:30036.5,sources:['federalDebt'],inputs:[t],observations:[]};
 const es=render(h(TraceCard,{locale:'es',row:example}));
 assert.ok(es.includes('clamp(35 + (10.000,5) × 3) → 100/100'));
 assert.doesNotMatch(es,/10,000,5/);
 assert.match(formulaText('es','termStructure'),/máx\(0; /);
 assert.match(formulaText('en','termStructure'),/max\(0, /);
});

test('nominal lookbacks are not described as exact intervals in the theory, concepts and six-force monitor',async()=>{
 const {AUSTRIAN_NOTES}=await import('../lib/austrian-sources.ts');
 const {concepts}=await import('../content/concepts.ts');
 const {publicMacro}=await import('../lib/public-release.ts');
 const {default:Monitor}=await import('../lib/macro-core/app/monitor.tsx');
 const data=publicMacro(JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8')));
 assert.match(AUSTRIAN_NOTES.resourcesFx.application[0],/referencia nominal de 90 días; el periodo real puede ser mayor/);
 assert.match(AUSTRIAN_NOTES.resourcesFx.application[1],/nominal 90-day lookback; the actual interval may be longer/);
 assert.match(concepts.resources.technical[0],/superiores a 90 días.*huecos en las series/);
 assert.match(concepts.resources.technical[1],/exceed 90 days.*gaps in the series/);
 for(const locale of locales){
  const html=render(h(Monitor,{locale,initialData:data}));
  assert.match(html,locale==='es'?/Las referencias de 90 y 31 días usan la última observación en la fecha de corte o antes\. El intervalo real puede ser mayor; estas tarjetas no muestran la duración exacta\./:/The 90- and 31-day lookbacks use the last observation on or before the cutoff\. The actual interval may be longer; these cards do not show its exact duration\./);
  assert.match(html,locale==='es'?/WTI y dólar · ref\. nominal 90 días/:/WTI and broad dollar · nominal 90-day lookback/);
  assert.doesNotMatch(html,/Δ90D|· 90D |Δ1M/);
  const btc=html.match(/<article class="six-force-card force-bitcoin"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(btc);
  assert.match(btc,locale==='es'?/FUERA DE LA BETA/:/OUTSIDE BETA/);
  assert.doesNotMatch(btc,/90d ref\.|<time|six-force-value/);
 }
});
