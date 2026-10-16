import test from 'node:test';
import assert from 'node:assert/strict';
import {chartRange,buildChartView,chartViewCsv,NORMALIZED_UNIT} from '../lib/chart-view.ts';
import {miniChartScale,formatAxisTick} from '../lib/chart-scale.ts';
import {historicalComparison} from '../lib/historical-comparison.ts';

// Synthetic observations exercise calendar/provenance boundaries, not economic claims.
const snapshot='bc-000000000000000000000001';
const definition={key:'synthetic-a',id:'SYNTHETIC_A',frequency:'quarterly',unit:'units',download:true,sourceUrl:'https://example.test/source'};
function csvRows(csv){
 let quoted=false,cell='',row=[],rows=[];
 for(let i=0;i<csv.length;i++){const c=csv[i];if(c==='"'){if(quoted&&csv[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&c===','){row.push(cell);cell='';}else if(!quoted&&c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}else cell+=c;}
 const headers=rows.shift();return rows.map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]])));
}
test('leap-day chart ranges include the clamped anniversary for 1, 5 and 10 years',()=>{
 for(const years of [1,5,10]){
  const year=2024-years,points=[{date:`${year}-02-27`,value:1},{date:`${year}-02-28`,value:2},{date:`${year}-03-01`,value:3},{date:'2024-02-29',value:4}];
  assert.deepEqual(chartRange(points,`${years}y`).map(p=>p.date),[`${year}-02-28`,`${year}-03-01`,'2024-02-29']);
 }
});
test('range cleaning preserves input and keeps the exact non-leap anniversary',()=>{
 const points=[{date:'2025-02-28',value:4},{date:'2024-02-28',value:2},{date:'2024-02-27',value:1},{date:'2024-02-29',value:3}],before=JSON.stringify(points);
 assert.deepEqual(chartRange(points,'1y').map(p=>p.date),['2024-02-28','2024-02-29','2025-02-28']);assert.equal(JSON.stringify(points),before);
});
test('annual quarterly comparisons align a calendar quarter across source date conventions',()=>{
 const points=[{date:'2025-03-31',value:10},{date:'2025-12-31',value:12},{date:'2026-01-01',value:15}],result=historicalComparison(points,'quarterly');
 assert.equal(result.annual?.before.date,'2025-03-31');assert.equal(result.annual?.after.date,'2026-01-01');assert.equal(result.annual?.absolute,5);assert.equal(result.annual?.percent,50);
 assert.equal(result.lastTwo.before.date,'2025-12-31');assert.equal(result.lastTwo.absolute,3);
});
test('annual comparisons do not borrow an adjacent quarter or a different monthly period',()=>{
 const quarterly=historicalComparison([{date:'2025-06-30',value:10},{date:'2025-12-31',value:12},{date:'2026-01-01',value:15}],'quarterly');
 assert.equal(quarterly.annual,null);
 const monthly=historicalComparison([{date:'2025-01-01',value:8},{date:'2025-01-31',value:10},{date:'2025-02-01',value:20},{date:'2026-01-01',value:15}],'monthly');
 assert.equal(monthly.annual.before.date,'2025-01-31');assert.equal(monthly.annual.absolute,5);
});
test('constant mini charts have distinct labelled endpoints and an interior flat line',()=>{
 for(const value of [0,50,-50]){
  const scale=miniChartScale([value,value,value]),y=78-(value-scale.min)*62/(scale.max-scale.min);
  assert.ok(Number.isFinite(y)&&y>16&&y<78);assert.ok(scale.min<value&&scale.max>value);
  for(const locale of ['es','en'])assert.notEqual(formatAxisTick(scale.min,scale.step,locale),formatAxisTick(scale.max,scale.step,locale));
 }
});
test('mini scale keeps varying observed endpoints and excludes nonfinite values',()=>{
 assert.deepEqual(miniChartScale([NaN,2,4,Infinity]),{min:2,max:4,step:1});
 const empty=miniChartScale([]);assert.ok(empty.max>empty.min&&Number.isFinite(empty.step));
});
test('leap-day raw plot and CSV retain the same selected observations and exact values',()=>{
 const points=[{date:'2023-02-27',value:1},{date:'2023-02-28',value:12.123456789},{date:'2024-02-29',value:14.987654321}],before=JSON.stringify(points);
 const view=buildChartView({definition:{...definition,frequency:'daily'},points},'1y'),rows=csvRows(chartViewCsv(view,snapshot));
 assert.equal(rows.length,2);assert.equal(rows[0].observation_date,'2023-02-28');assert.equal(rows[0].value,'12.123456789');
 for(const [index,point] of view.series[0].points.entries()){assert.equal(rows[index].observation_date,point.originalDate);assert.equal(rows[index].plot_period,point.date);assert.equal(Number(rows[index].value),point.value);assert.equal(Number(rows[index].original_value),point.originalValue);assert.equal(rows[index].edition_id,snapshot);assert.equal(rows[index].transformation,'identity');}
 assert.equal(JSON.stringify(points),before);
});
test('normalized quarterly plot and CSV preserve both original dates, values and provider provenance',()=>{
 const left={definition,points:[{date:'2026-01-01',value:10},{date:'2026-04-01',value:12}]},right={definition:{...definition,key:'synthetic-b',id:'SYNTHETIC_B'},points:[{date:'2026-03-31',value:20},{date:'2026-06-30',value:22}],observation:{providerId:'synthetic-provider',providerSeriesId:'synthetic-series',sourceUrl:'https://example.test/a,b',checkedAt:'2026-07-01T12:00:00Z',validationStatus:'VALID',freshnessStatus:'CURRENT'}};
 const before=JSON.stringify([left,right]),view=buildChartView(left,'max',right),rows=csvRows(chartViewCsv(view,snapshot));assert.equal(view.normalized,true);assert.equal(view.unit,NORMALIZED_UNIT);assert.equal(rows.length,4);
 for(const [i,series] of view.series.entries())for(const [j,point] of series.points.entries()){
  const row=rows[i*2+j];assert.equal(row.observation_date,point.originalDate);assert.equal(row.plot_period,point.date);assert.equal(Number(row.value),point.value);assert.equal(Number(row.original_value),point.originalValue);assert.equal(row.edition_id,snapshot);assert.equal(row.base_observation_date,series.points[0].originalDate);assert.equal(Number(row.base_value),series.points[0].originalValue);assert.equal(row.unit,NORMALIZED_UNIT);assert.equal(row.transformation,'original_value / base_value * 100');
 }
 assert.equal(rows[2].observation_date,'2026-03-31');assert.equal(rows[2].plot_period,'2026-01-01');assert.equal(rows[2].provider_id,'synthetic-provider');assert.equal(rows[2].provider_series_id,'synthetic-series');assert.equal(rows[2].source_url,'https://example.test/a,b');assert.equal(rows[2].source_checked_at,'2026-07-01T12:00:00Z');assert.equal(JSON.stringify([left,right]),before);
});
