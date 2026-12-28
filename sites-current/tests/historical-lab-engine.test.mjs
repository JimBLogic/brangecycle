import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildHistoricalLab,mergeHistoricalSeries,seriesThroughPeriodEnd} from '../lib/historical-lab.ts';
import {archiveFor} from '../lib/chart-history.ts';
import {BY_KEY,WEIGHTS} from '../lib/economics/registry.ts';
import {weightedIndex} from '../lib/economics/index-math.ts';
const archiveEditionAt='2026-12-04T07:58:52.946Z',nativeEditionAt='2026-12-28T04:02:40.411Z';
const meta={nativeEditionAt,archiveEditionAt};
const p=(date,value)=>({date,value});
const freeze=series=>Object.freeze(Object.fromEntries(Object.entries(series).map(([k,v])=>[k,Object.freeze(v.map(Object.freeze))])));

test('native owns overlapping monthly periods and earlier archive only',()=>{
 const native=freeze({cpi:[p('2014-12-31',230),p('2015-02-01',231)],creditSpread:[p('2026-01-01',3)]});
 const archive=freeze({cpi:[p('2014-11-01',228),p('2014-12-01',999)],vix:[p('2014-11-03',100)]});
 const result=mergeHistoricalSeries(native,archive,nativeEditionAt,archiveEditionAt);
 assert.deepEqual(result.series.cpi,[p('2014-11-01',228),...native.cpi]);
 assert.equal(result.seriesCoverage.cpi.archiveCount,1);
 assert.ok(!Object.hasOwn(result.series,'creditSpread'));assert.ok(!Object.hasOwn(result.series,'vix'));
 assert.equal(native.cpi[0].value,230);assert.equal(archive.cpi[1].value,999);
});
test('economic period completion precedes use even when label is at start',()=>{
 const series={cpi:[p('2026-01-01',100),p('2026-02-01',101)],gold:[p('2026-02-01',1000)],
 federalDebt:[p('2025-10-01',3000),p('2026-01-01',5000)],manufacturingSurvey:[p('2026-02-01',20)],
 yieldCurve:[p('2026-02-14',1),p('2026-02-16',2)],creditSpread:[p('2026-01-01',50)]};
 const feb15=seriesThroughPeriodEnd(series,'2026-02-15');
 assert.deepEqual(feb15.cpi,[series.cpi[0]]);assert.deepEqual(feb15.federalDebt,[series.federalDebt[0]]);
 assert.deepEqual(feb15.gold,[]);assert.deepEqual(feb15.manufacturingSurvey,[]);
 assert.deepEqual(feb15.yieldCurve,[series.yieldCurve[0]]);assert.ok(!Object.hasOwn(feb15,'creditSpread'));
 assert.deepEqual(seriesThroughPeriodEnd(series,'2026-03-31').federalDebt,series.federalDebt);
});
test('fail closed for duplicate periods, invalid date, future vintage and non-pinned archive',()=>{
 const reject=rows=>assert.throws(()=>mergeHistoricalSeries({cpi:rows},{},nativeEditionAt,archiveEditionAt));
 reject([p('2026-01-01',100),p('2026-01-31',100)]);reject([p('2026-02-30',100)]);reject([p('2027-01-01',100)]);reject([p('2026-01-01',null)]);
 assert.throws(()=>mergeHistoricalSeries({},{},nativeEditionAt,'2026-12-01T00:00:00.000Z'));
 assert.throws(()=>mergeHistoricalSeries({cpi:[p('2020-01-01',100)]},{cpi:[p('2015-01-01',200)]},nativeEditionAt,archiveEditionAt));
});
test('insufficient coverage is null and future observation cannot change earlier reconstruction',()=>{
 const fixture={...meta,archiveSeries:{},from:'2026-01-01',to:'2026-01-31'};
 const nativeSeries=freeze({yieldCurve:[p('2026-01-30',-1)]});
 const a=buildHistoricalLab({...fixture,nativeSeries});
 const b=buildHistoricalLab({...fixture,nativeSeries:{yieldCurve:[...nativeSeries.yieldCurve,p('2026-02-27',-5)]}});
 assert.deepEqual(a.rows,b.rows);assert.equal(a.rows.length,1);
 const row=a.rows[0];assert.equal(row.score,null);assert.equal(row.coverage,.10);assert.equal(row.signalScores.termStructure,70);assert.equal(row.signalScores.creditRisk,null);assert.equal(row.regime,null);
 assert.equal(a.pointInTime,false);assert.equal(a.publicationDatesKnown,false);assert.equal(a.firstScoredDate,null);
});
test('range cannot end after source vintage and partial vintage month cannot appear',()=>{
 const input={...meta,nativeSeries:{},archiveSeries:{},from:'2026-11-01'};
 assert.deepEqual(buildHistoricalLab(input).rows.map(r=>r.date),['2026-11-30']);
 assert.throws(()=>buildHistoricalLab({...input,to:'2027-01-01'}));
});
test('historical lab static archive is bounded to public pre-2015 periods',()=>{
 const manifest=JSON.parse(readFileSync('lib/archive-manifest.json','utf8'));
 assert.equal(manifest.edition,archiveEditionAt);
 const eligible=['cpi','debtToGdp','dollar','fedFunds','oil','treasury10y','treasury2y','unemployment','yieldCurve'];
 assert.deepEqual(Object.keys(manifest.series).sort(),eligible);
 let total=0;
 for(const key of eligible){
  const entry=archiveFor(BY_KEY[key]); assert.ok(entry);
  assert.deepEqual([entry.id,entry.unit,entry.frequency],[BY_KEY[key].id,BY_KEY[key].unit,BY_KEY[key].frequency]);
  const raw=readFileSync('public/history/'+entry.file);
  assert.ok(entry.file.endsWith('-'+createHash('sha256').update(raw).digest('hex').slice(0,16)+'.json'));
  const points=JSON.parse(raw);
  assert.equal(points.length,entry.count); total+=points.length;
  assert.equal(points[0].date,entry.first); assert.equal(points.at(-1).date,entry.last);
  for(const [i,p] of points.entries()){
   assert.deepEqual(Object.keys(p).sort(),['date','value']);
   assert.match(p.date,/^\d{4}-\d{2}-\d{2}$/);
   assert.equal(new Date(p.date).toISOString().slice(0,10),p.date);
   assert.ok(p.date<'2015-01-01' && (!i||p.date>points[i-1].date));
   assert.ok(Number.isFinite(p.value)&&p.value>=BY_KEY[key].min&&p.value<=BY_KEY[key].max);
   if(entry.frequency==='monthly') assert.equal(p.date.slice(8),'01');
   if(entry.frequency==='quarterly') assert.match(p.date,/^\d{4}-(01|04|07|10)-01$/);
  }
 }
 assert.equal(total,43913);
 for(const key of ['bitcoin','creditSpread','sp500','vix'])assert.equal(archiveFor(BY_KEY[key]),null);
});
test('all packaged months comply with public weights, no zero invented for withheld',()=>{
 const report=JSON.parse(readFileSync('lib/historical-lab-report.json','utf8'));
 assert.equal(report.rows.length,323);
 assert.equal(report.rows.filter(r=>r.score!==null).length,131);
 for(const row of report.rows){
  const rows=Object.entries(WEIGHTS).map(([k,weight])=>({weight,score:row.signalScores[k]}));
  const result=weightedIndex(rows);
  assert.equal(row.score,result.score,row.date);assert.equal(row.coverage,result.availableWeight,row.date);
  assert.equal(row.signalScores.creditRisk,null);assert.ok(row.coverage<=.87);
  assert.equal(row.regime===null,row.score===null);
 }
 const scoreAt=date=>report.rows.find(row=>row.date===date);
 assert.deepEqual([scoreAt('2008-09-30').score,scoreAt('2008-09-30').coverage],[null,.55]);
 assert.deepEqual([scoreAt('2020-03-31').score,scoreAt('2020-03-31').coverage],[61,.87]);
 assert.deepEqual([scoreAt('2022-06-30').score,scoreAt('2022-06-30').coverage],[54,.87]);
 assert.deepEqual([scoreAt('2026-11-30').score,scoreAt('2026-11-30').coverage],[51,.87]);
});
