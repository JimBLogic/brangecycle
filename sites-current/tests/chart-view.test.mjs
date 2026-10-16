import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildChartView,chartViewCsv,chartSegmentsForFrequency,formatChartPeriod,differenceUnit,csvCell} from '../lib/chart-view.ts';
import {dateTicks} from '../lib/chart-scale.ts';
import {BY_KEY} from '../lib/economics/registry.ts';
import {HistoricalComparison} from '../components/historical-comparison.tsx';
import {MiniChart} from '../components/signal-card.tsx';
import {runEditionLabel} from '../components/data-status.tsx';
const snapshot='bc-000000000000000000000001';
function csvRows(csv){let quoted=false,cell='',row=[],rows=[];for(let i=0;i<csv.length;i++){const c=csv[i];if(c==='"'){if(quoted&&csv[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&c===','){row.push(cell);cell='';}else if(!quoted&&c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}else cell+=c;}const headers=rows.shift();return rows.map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]])));}
test('normalized plot, table model and CSV preserve both original quarterly dates and values',()=>{
 const definition={...BY_KEY.gold,key:'quarter-a',frequency:'quarterly',download:true},other={...definition,key:'quarter-b'};
 const a={definition,points:[{date:'2026-01-01',value:10},{date:'2026-04-01',value:12}]},b={definition:other,points:[{date:'2026-03-31',value:20},{date:'2026-06-30',value:22}]};
 const view=buildChartView(a,'max',b),rows=csvRows(chartViewCsv(view,snapshot));assert.equal(view.normalized,true);assert.equal(rows.length,4);
 for(const [i,series] of view.series.entries())for(const [j,point] of series.points.entries()){const row=rows[i*2+j];assert.equal(Number(row.value),point.value);assert.equal(Number(row.original_value),point.originalValue);assert.equal(row.observation_date,point.originalDate);assert.equal(row.plot_period,point.date);assert.equal(row.edition_id,snapshot);assert.equal(row.unit,view.unit);}
 assert.equal(rows[2].observation_date,'2026-03-31');assert.equal(rows[2].plot_period,'2026-01-01');assert.equal(Number(rows[3].value),view.series[1].points[1].value);assert.equal(view.series[1].points[1].originalValue,22);
});
test('view CSV exports the selected range with exact precision and provider provenance',()=>{
 const view=buildChartView({definition:BY_KEY.gold,points:[{date:'2023-01-01',value:1},{date:'2025-02-01',value:123.456789},{date:'2026-01-01',value:200.123456789}],observation:{providerId:'actual-mirror',providerSeriesId:'vendor-series',sourceUrl:'https://example.test/a,b',checkedAt:'2026-01-02T12:00:00Z',validationStatus:'VALID',freshnessStatus:'CURRENT'}},'1y');
 const rows=csvRows(chartViewCsv(view,snapshot));assert.equal(rows.length,2);assert.equal(rows[1].value,'200.123456789');assert.equal(rows[0].provider_id,'actual-mirror');assert.equal(rows[0].source_url,'https://example.test/a,b');assert.equal(rows[1].transformation,'identity');
});
test('comparison CSV respects redistribution restrictions on either series',()=>{
 const points=[{date:'2026-01-01',value:10},{date:'2026-02-01',value:11}],a={definition:BY_KEY.gold,points},b={definition:{...BY_KEY.gold,key:'restricted',download:false},points};
 assert.throws(()=>chartViewCsv(buildChartView(a,'max',b),snapshot),/rights/);assert.throws(()=>chartViewCsv(buildChartView(a),'latest'),/edition/);assert.ok(csvCell('=HYPERLINK("url")').includes("'=HYPERLINK"));
});
test('missing monthly and quarterly periods break lines below old day-count thresholds',()=>{
 assert.equal(chartSegmentsForFrequency([{date:'2026-01-01',value:1},{date:'2026-03-01',value:2}],'monthly').length,2);
 assert.equal(chartSegmentsForFrequency([{date:'2026-01-01',value:1},{date:'2026-07-01',value:2}],'quarterly').length,2);
 assert.equal(chartSegmentsForFrequency([{date:'2026-01-01',value:1},{date:'2026-02-01',value:2}],'monthly').length,1);
});
test('irregular date ticks use actual dates without clustered or invented labels',()=>{
 const points=[{date:'2020-01-01',value:1},{date:'2025-12-28',value:2},{date:'2025-12-29',value:3},{date:'2025-12-30',value:4},{date:'2026-01-01',value:5}];
 const ticks=dateTicks(points,5);assert.equal(ticks[0].date,points[0].date);assert.equal(ticks.at(-1).date,points.at(-1).date);assert.equal(ticks.length,2);assert.equal(formatChartPeriod('en','2026-03-31','quarterly'),'Q1 2026');assert.equal(formatChartPeriod('es','2026-04-01','quarterly'),'T2 2026');
});
test('rate differences are percentage points in historical readings',()=>{
 assert.equal(differenceUnit('%'),'percentage points');const html=renderToStaticMarkup(React.createElement(HistoricalComparison,{locale:'en',definition:BY_KEY.fedFunds,points:[{date:'2026-01-01',value:2},{date:'2026-02-01',value:3}]}));assert.ok(html.includes('Δ 1 percentage points'));
});
test('mini charts expose units, real periods and numeric axis endpoints',()=>{
 for(const locale of ['es','en']){const html=renderToStaticMarkup(React.createElement(MiniChart,{locale,frequency:'monthly',unit:'%',name:'Rate',points:[{date:'2026-01-01',value:2},{date:'2026-02-01',value:3},{date:'2026-03-01',value:4}]}));assert.ok(html.includes('role="img"'));assert.ok(html.includes('<title'));assert.ok(html.includes('2026'));assert.ok(html.includes('>4</text>'));assert.ok(html.includes('>2</text>'));assert.ok(html.includes('%'));}
});
test('failed attempts without snapshots never claim a stored edition',()=>{
 assert.equal(runEditionLabel('en',{unchanged:false,snapshotId:null}),'No associated edition');assert.equal(runEditionLabel('es',{unchanged:true,snapshotId:snapshot}),'Sin nueva edición');assert.equal(runEditionLabel('en',{unchanged:false,snapshotId:snapshot}),'With an associated edition');
});

test('constant mini charts render distinct axis values and keep the line inside the plot',()=>{
 for(const value of [0,50,-50])for(const locale of ['es','en']){
  const html=renderToStaticMarkup(React.createElement(MiniChart,{locale,frequency:'monthly',unit:'%',name:'Synthetic constant',points:[{date:'2026-01-01',value},{date:'2026-02-01',value},{date:'2026-03-01',value}]}));
  const labels=[...html.matchAll(/<text[^>]*class="mini-axis"[^>]*>([^<]*)<\/text>/g)].map(match=>match[1]);
  const ys=[...html.matchAll(/<circle[^>]*cy="([^"]+)"/g)].map(match=>Number(match[1]));
  assert.ok(labels.length>=2);assert.notEqual(labels[0],labels[1]);assert.equal(ys.length,3);
  assert.ok(ys.every(y=>Number.isFinite(y)&&y>16&&y<78));assert.ok(!html.includes('NaN'));
 }
});
