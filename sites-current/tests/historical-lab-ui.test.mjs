import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {HistoricalLab} from '../components/historical-lab.tsx';
import {normalizeHistoricalSelection,historicalSelectionQuery} from '../lib/historical-lab-selection.ts';
import {translatedSuffix} from '../components/locale-link.tsx';
const report=JSON.parse(readFileSync('lib/historical-lab-report.json','utf8'));
const markup=(locale,query,model=report)=>renderToStaticMarkup(React.createElement(HistoricalLab,{locale,report:model,initial:normalizeHistoricalSelection(new URLSearchParams(query),model)}));
test('2008 explains insufficient coverage not a zero or an index line',()=>{
 for(const [locale,missing,notice] of [['es','No hay meses puntuables','Sin puntuación: cobertura insuficiente'],['en','No scorable months','Unscored: insufficient coverage']]){
  const h=markup(locale,'period=2008');assert.ok(h.includes(missing));assert.ok(h.includes(notice));assert.match(h,/55\s*%/);assert.ok(h.includes('2008-09-30'));assert.ok(h.includes('hl-observations'));
 }
});
test('2020 and 2022 selected month compare only same available signal set',()=>{
 const h=markup('en','period=2020&month=2020-03-31&compare=2022-06-30');
 assert.match(h,/61<small>/);assert.match(h,/87%/);assert.ok(h.includes('Reconstructed difference'));assert.ok(h.includes('+7'));
 assert.ok(markup('es','period=2020&month=2020-03-31&compare=2008-09-30').includes('No se calcula diferencia global'));
});
test('invalid period, out-of-range dates and unknown fields cannot change historical navigation',()=>{
 const q=new URLSearchParams('period=2008&month=2020-03-31&compare=2020-02-30&x=<script>');
 assert.deepEqual(normalizeHistoricalSelection(q,report),{range:'2008',selected:'',comparison:''});
 assert.equal(historicalSelectionQuery('?period=2020&month=2020-03-31&compare=2022-06-30&x=ignored'),'?period=2020&month=2020-03-31&compare=2022-06-30');
 assert.equal(translatedSuffix('history','?period=2008&month=2008-09-30','#hl-explore'),'?period=2008&month=2008-09-30#hl-explore');
});
test('missing report has explicit unavailable state, no synthetic value',()=>{
 assert.ok(markup('es','',null).includes('No hay un conjunto histórico verificable disponible'));
});

test('CSV export preserves missing score and labels vintage and retrospective mode',async()=>{
 const {historicalLabCsv}=await import('../lib/historical-lab-export.ts');
 const r=report.rows.find(row=>row.date==='2008-09-30');
 const csv=historicalLabCsv(report,[r]);
 assert.match(csv,/month_end_utc/);assert.match(csv,/"2008-09-30",,55,/);
 assert.match(csv,/"retrospective-revised-data","false"/);assert.match(csv,/2026-12-28T04:02:40.411Z/);
 assert.throws(()=>historicalLabCsv(report,[{...r}]));
 assert.ok(markup('es','period=2008').includes('Descargar intervalo en CSV'));
});
test('source rebase does not relabel historic machine metadata or change formula',async()=>{
 const {unitText}=await import('../lib/routes.ts');const {BY_KEY}=await import('../lib/economics/registry.ts');
 assert.equal(BY_KEY.industrialProduction.unit,'index · 2017 = 100');
 assert.equal(unitText('es',BY_KEY.industrialProduction.unit),'puntos de índice');
 assert.equal(unitText('en',BY_KEY.industrialProduction.unit),'index points');
 assert.ok(markup('en','period=2020').includes('2022 = 100'));
});
