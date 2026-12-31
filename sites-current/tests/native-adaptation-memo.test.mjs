import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LocalD1} from './d1-adapter.mjs';
import {referenceCalculation} from '../vendor/abcm/model.ts';
import {SOURCE_POLICY_VERSION} from '../lib/macro-core/lib/snapshot-policy.mjs';

// The memo may reuse only immutable adaptation of the current native input.
// Faults, proof state, time, derived view and archive existence are separate.
const raw=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8'));
const saved=raw.requestedAt,clock=Date.parse(saved),minute=60_000,hour=60*minute;
const env=globalThis.__brangeTestEnv={};
const {getStore}=await import('../lib/server.ts');
const {readSharedRequest,sharedSnapshot}=await import('../lib/shared-source.ts');
const {publicEdition,publicNativeMacro}=await import('../lib/public-release.ts');
const nativeOnly={archive:false,quote:false,fallback:false};
const stamp=ms=>new Date(clock+ms).toISOString();
function fixture(t){
 const db=env.DB=new LocalD1();t.mock.timers.enable({apis:['Date'],now:clock+hour});
 const fetch=t.mock.method(globalThis,'fetch',async()=>assert.fail('provider forbidden'));
 t.after(()=>{db.close();delete env.DB;assert.equal(fetch.mock.callCount(),0);});
 const inputs=()=>structuredClone({series:raw.series,latest:raw.latest,freshness:raw.freshness,bitcoin:{}});
 function put(metrics){
  const model=referenceCalculation(metrics.series,metrics.series.treasuryDebt??[],[],null,clock).model;
  const provenance={...model,sourcePolicyVersion:SOURCE_POLICY_VERSION,persistence:'ready'};
  db.db.prepare(`INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
   scores_json=excluded.scores_json,metrics_json=excluded.metrics_json,provenance_json=excluded.provenance_json`).run(
   'same-id',saved,'daily',model.regime,JSON.stringify(model.scores),JSON.stringify(metrics),JSON.stringify(provenance),saved);
 }
 function attempt(id,checkedAt=saved){
  db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run(id,checkedAt,checkedAt,id==='first'?'published':'unchanged','daily',saved,checkedAt,null);
 }
 put(inputs());attempt('first');
 return {db,inputs,put,attempt,read:options=>readSharedRequest(getStore(),options??nativeOnly)};
}
function anchor(result){assert.ok(result.view&&result.nativeData);assert.equal(result.view.edition.committedAt,saved);return result.view.edition.series;}

test('warm immutable memo must re-read exact proof and never repeat archive writes',async t=>{
 const f=fixture(t),options={quote:false};
 const first=await f.read(options),series=anchor(first),writes=f.db.writes;
 assert.equal(writes,2,'existing table setup and first archive insert only');
 assert.ok(Object.isFrozen(series)&&Object.isFrozen(series.m2)&&Object.isFrozen(series.m2[0]));
 t.mock.timers.tick(minute);const checked=new Date().toISOString();f.attempt('rechecked',checked);
 const second=await f.read(options);
 assert.equal(anchor(second),series,'same immutable series may safely reuse adapter');
 assert.equal(second.now,Date.now());assert.equal(second.verification.checkedAt,checked);assert.equal(second.view.lastCheck,checked);
 assert.equal(second.view.provenance.retrievedAt,checked);
 assert.equal(publicEdition(second.view.edition,second.view.lastCheck,second.now).model.scores.composite,publicNativeMacro(second.nativeData,second.now).derived.scores.composite);
 assert.equal(f.db.writes,writes);
 t.mock.timers.tick(300_001);await f.read(options);assert.equal(f.db.writes,writes,'existing archive ID requires no repeat insert after dedupe expiry');
 assert.equal((await sharedSnapshot(getStore(),first.view.edition.id)).contentHash,first.view.edition.contentHash);
 const original=f.db.prepare.bind(f.db);f.db.prepare=sql=>{const stmt=original(sql);if(sql.includes('WHERE a.snapshot_at=?'))stmt.all=async()=>{throw Error('isolated proof fault')};return stmt;};
 const failed=await f.read(options);assert.ok(failed.view&&failed.nativeData);assert.equal(failed.verification,null);assert.equal(failed.view.lastCheck,null);
 assert.equal(publicEdition(failed.view.edition,failed.view.lastCheck,failed.now).model.scores.composite,null);
 assert.equal(publicNativeMacro(failed.nativeData,failed.now).derived.scores.composite,null);
 assert.equal(f.db.writes,writes);
});

test('same persisted identifier and clock cannot hide changed native values, metadata or corrupt input',async t=>{
 const f=fixture(t),initial=await f.read(),originalSeries=anchor(initial);
 const changed=f.inputs();changed.series.m2.at(-1).value+=10;f.put(changed);
 const revised=await f.read();assert.notEqual(anchor(revised),originalSeries);assert.equal(revised.view.edition.series.m2.at(-1).value,changed.series.m2.at(-1).value);
 const metadata=f.inputs();metadata.freshness.find(x=>x.key==='m2').source='csv';f.put(metadata);
 const reattributed=await f.read();assert.notEqual(anchor(reattributed),originalSeries);assert.equal(reattributed.view.edition.observations.m2.providerId,'brange:csv');
 // Invalid source metadata and an inconsistent gold metric/unit from a changed
 // auxiliary provider both fail; they cannot hit an earlier successful memo.
 const wrong=f.inputs();wrong.freshness.find(x=>x.key==='m2').id='invalid';f.put(wrong);
 const rejected=await f.read();assert.equal(rejected.view,null);assert.equal(rejected.nativeData,null);
 const wrongGold=f.inputs();wrongGold.freshness.find(x=>x.key==='gold').source='api';f.put(wrongGold);
 const rejectedAuxiliary=await f.read();assert.equal(rejectedAuxiliary.view,null);assert.equal(rejectedAuxiliary.nativeData,null);
 f.db.db.prepare("UPDATE macro_snapshots SET metrics_json='{' WHERE id='same-id'").run();
 const corrupt=await f.read();assert.equal(corrupt.view,null);assert.equal(corrupt.nativeData,null);
 f.put(f.inputs());const recovered=await f.read();assert.ok(recovered.view);assert.equal(recovered.view.edition.series.m2.at(-1).value,raw.series.m2.at(-1).value);
 assert.equal(f.db.writes,0,'native validation-only reads never archive');
});

test('immutable adaptation LRU is bounded to four content identities',async t=>{
 const f=fixture(t);const original=anchor(await f.read());
 for(let i=1;i<=4;i++){
  const changed=f.inputs();changed.series.m2.at(-1).value+=i;f.put(changed);
  const series=anchor(await f.read());assert.notEqual(series,original);assert.equal(series,anchor(await f.read()));
 }
 f.put(f.inputs());const reloaded=anchor(await f.read());
 assert.notEqual(reloaded,original,'fifth distinct content must evict the oldest');
 assert.equal(reloaded,anchor(await f.read()));assert.equal(f.db.writes,0);
});

test('clock rewind requires a new validation, rather than reusing a future validation result',async t=>{
 const f=fixture(t),first=anchor(await f.read());
 t.mock.timers.setTime(clock+hour-minute);
 const earlier=await f.read(),earlierSeries=anchor(earlier);assert.notEqual(earlierSeries,first);
 assert.equal(earlier.now,clock+hour-minute);assert.equal(earlier.view.lastCheck,saved);
 t.mock.timers.setTime(clock+hour);const again=await f.read();assert.equal(anchor(again),earlierSeries);
 assert.equal(f.db.writes,0);
});
