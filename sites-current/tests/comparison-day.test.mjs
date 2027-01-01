import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {priorDay,editionDay,validDay,cutoff} from '../lib/compare-day.ts';
import {publicHistoricalEdition} from '../lib/public-release.ts';
test('reference dates use calendar months and Madrid days',()=>{
 assert.equal(priorDay('2024-03-31','month'),'2024-02-29');
 assert.equal(priorDay('2026-03-31','month'),'2026-02-28');
 assert.equal(priorDay('2026-01-02','week'),'2025-12-26');
 assert.equal(priorDay('2026-01-01','day'),'2025-12-31');
 assert.equal(validDay('2026-02-29'),false);
 assert.equal(editionDay('2026-07-14T22:01:00Z'),'2026-07-15');
 assert.equal(cutoff('2026-03-29'),'2026-03-29T22:00:00.000Z');
 assert.equal(cutoff('2026-10-25'),'2026-10-25T23:00:00.000Z');
});
test('comparison chooses latest before Madrid midnight, skips gaps and excludes restricted series',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE macro_snapshots(requested_at TEXT,scores_json TEXT,provenance_json TEXT,metrics_json TEXT); CREATE INDEX snapshots_at ON macro_snapshots(requested_at); PRAGMA temp_store=MEMORY;');
 globalThis.__brangeTestEnv={DB:{prepare:sql=>({bind:(...args)=>({all:()=>({success:true,results:db.prepare(sql).all(...args)})})})}};
 const {readDailyReading}=await import('../lib/daily-reading-store.ts');
 const raw=JSON.parse(readFileSync('evidence/source-sample.json')).edition;
 const e=publicHistoricalEdition(raw);
 function add(at,n){
  const series=Object.fromEntries(Object.entries(raw.series).map(([k,points])=>[k,points.filter(p=>Date.parse(p.date)<=Date.parse(at)).map(p=>({...p}))]));
  series.m2.at(-1).value=n;
  const latest={m2:series.m2.at(-1),bitcoin:series.bitcoin.at(-1)};
  // Deliberately bogus private score: the historical comparison must ignore it.
  db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?)').run(at,JSON.stringify({composite:999999,money:999999}),JSON.stringify({modelStatus:'provisional',sourcePolicyVersion:'2026-10-02-retain-history-v2',signalReady:e.model.signalReady}),JSON.stringify({series,latest,freshness:Object.keys(latest).map(key=>({key,source:'api',status:'live'}))}));
  return publicHistoricalEdition({...raw,series,checkedAt:at,committedAt:at});
 }
 const prior=add('2026-10-08T21:59:00.000Z',22000);
 add('2026-10-08T22:00:00.000Z',22500);
 add(e.committedAt,e.series.m2.at(-1).value);
 const get=day=>readDailyReading(e,Date.parse(e.committedAt),cutoff(day));
 const r=await get('2026-10-08');
 assert.equal(r.currentScore,e.model.scores.composite);
 assert.equal(r.previousScore,prior.model.scores.composite);
 assert.equal(r.previousWeight,prior.model.availableWeight);
 assert.equal(r.baselineAt,'2026-10-08T21:59:00.000Z');
 assert.deepEqual(r.moves.map(m=>m.key),['m2']);
 assert.equal(r.lead.revision,true);
 assert.equal(r.components.length,10);
 assert.deepEqual(r.components.find(c=>c.key==='creditRisk'),{key:'creditRisk',weight:0.13,before:null,after:null});
 assert.equal((await get('2026-10-11')).baselineAt,'2026-10-08T22:00:00.000Z');
 assert.equal((await get('2026-10-01')).baselineAt,null);
 // The actual previous-edition SQL must not pick between two same-clock rows.
 for(const values of [[22000,30000],[30000,22000]]){
  db.prepare('DELETE FROM macro_snapshots WHERE requested_at=?').run('2026-10-08T21:59:00.000Z');
  for(const n of values)add('2026-10-08T21:59:00.000Z',n);
  const conflict=await get('2026-10-08');
  assert.equal(conflict.state,'baseline');
  assert.equal(conflict.baselineAt,null);assert.equal(conflict.previousScore,null);
  assert.deepEqual(conflict.moves,[]);assert.equal(conflict.components,null);
 }
 // An incomplete DB read must not masquerade as an ordinary missing baseline.
 const original=globalThis.__brangeTestEnv.DB.prepare;
 for(const malformed of [{success:false,results:[]},{success:true,results:[{at:'a'},{at:'b'},{at:'c'}]}]){
  globalThis.__brangeTestEnv.DB.prepare=sql=>sql.includes('requested_at<?')?{bind:()=>({all:()=>malformed})}:original(sql);
  await assert.rejects(get('2026-10-08'),/BASELINE_READ_UNAVAILABLE/);
 }
 globalThis.__brangeTestEnv.DB.prepare=original;
 db.close();
});

test('historic projection withholds an edition with future, duplicate or absent raw series',async()=>{
 const {reconstructPreviousIndex}=await import('../lib/daily-reading-store.ts');
 const raw=JSON.parse(readFileSync('evidence/source-sample.json')).edition;
 const at=raw.checkedAt;
 const meta={modelStatus:'complete'};
 const base={at,meta:'{}',latest:'{}',freshness:'[]'};
 assert.equal(reconstructPreviousIndex(base,meta),null);
 const useful=reconstructPreviousIndex({...base,series:JSON.stringify(raw.series)},meta);
 assert.equal(useful.score,52);
 assert.equal(useful.weightPercent,78);
 assert.equal(useful.components.creditRisk,null);
 for(const points of [[...raw.series.m2,{date:'2027-01-01',value:1}],[...raw.series.m2,raw.series.m2.at(-1)]]) {
  assert.equal(reconstructPreviousIndex({...base,series:JSON.stringify({...raw.series,m2:points})},meta),null);
 }
 const changed={...raw.series,creditSpread:[{date:'2026-10-12',value:99999}],vix:[{date:'2026-10-12',value:99999}]};
 assert.deepEqual(reconstructPreviousIndex({...base,series:JSON.stringify(changed)},meta),useful);
});

test('reading endpoint rejects ambiguous previous/date selectors',async()=>{
 const {GET}=await import('../app/api/reading/route.ts');
 for(const q of ['previous=1&date=2026-12-20','previous=1&previous=1','previous=0','date=2026-12-20&date=2026-12-19']){
  const r=await GET(new Request('https://example.test/api/reading?'+q));
  assert.equal(r.status,400);
 }
});
