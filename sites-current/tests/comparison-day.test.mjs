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
 db.exec('CREATE TABLE macro_snapshots(requested_at TEXT,scores_json TEXT,provenance_json TEXT,metrics_json TEXT)');
 globalThis.__brangeTestEnv={DB:{prepare:sql=>({bind:(...args)=>({all:()=>({results:db.prepare(sql).all(...args)})})})}};
 const {readDailyReading}=await import('../lib/daily-reading-store.ts');
 const e=publicHistoricalEdition(JSON.parse(readFileSync('evidence/source-sample.json')).edition);
 function add(at,n){
  const latest={m2:{date:'2026-08-01',value:n},bitcoin:{date:'2026-08-01',value:n}};
  db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?)').run(at,JSON.stringify(e.model.scores),JSON.stringify({modelStatus:'provisional',sourcePolicyVersion:'2026-10-02-retain-history-v2',signalReady:e.model.signalReady}),JSON.stringify({latest,freshness:Object.keys(latest).map(key=>({key,source:'api',status:'live'}))}));
 }
 add('2026-10-08T21:59:00.000Z',100);
 add('2026-10-08T22:00:00.000Z',110);
 add(e.committedAt,120);
 const get=day=>readDailyReading(e,Date.parse(e.committedAt),cutoff(day));
 const r=await get('2026-10-08');
 assert.equal(r.currentScore,52);assert.equal(r.previousScore,52);assert.equal(r.previousWeight,0.78);
 assert.equal(r.baselineAt,'2026-10-08T21:59:00.000Z');
 assert.deepEqual(r.moves.map(m=>m.key),['m2']);
 assert.equal(r.lead.revision,true);
 assert.equal((await get('2026-10-11')).baselineAt,'2026-10-08T22:00:00.000Z');
 assert.equal((await get('2026-10-01')).baselineAt,null);
 db.close();
});
