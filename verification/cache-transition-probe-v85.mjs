/**
 * BrangeCycle v85: synthetic diagnostic, not a production health check.
 *
 * Save this file at verification/cache-transition-probe-v85.mjs, sibling to
 * sites-current/. With the pinned dependencies already installed, run from
 * the repository root:
 *   cd sites-current
 *   node --import ./tests/loader.mjs --test --test-reporter=spec ../verification/cache-transition-probe-v85.mjs
 *
 * PASS means the documented pre-existing cache divergence was reproduced,
 * and the v85 expiry / archival fallback controls behaved as expected. It
 * does NOT mean instantaneous agreement across APIs. Intended for Node 24;
 * no external network, provider collection, real database or deployment.
 * The local SQLite fixture and frozen clock are synthetic; the only series
 * inputs are the public repository's tests/fixtures/abcm-shared-1.5.json.
 * Client Cache-Control is printed but browser cache behavior is not measured.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LocalD1} from '../sites-current/tests/d1-adapter.mjs';
import {referenceCalculation} from '../sites-current/vendor/abcm/model.ts';
import {SOURCE_POLICY_VERSION} from '../sites-current/lib/macro-core/lib/snapshot-policy.mjs';
const env=globalThis.__brangeTestEnv={};
const {GET:homeGET}=await import('../sites-current/app/api/data/route.ts');
const {GET:macroGET}=await import('../sites-current/app/api/macro/data/route.ts');
const {readShared,adaptABCM}=await import('../sites-current/lib/shared-source.ts');
const {getStore}=await import('../sites-current/lib/server.ts');
const {publicEdition}=await import('../sites-current/lib/public-release.ts');
const raw=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8'));
const saved=raw.requestedAt,clock=Date.parse(saved),minute=60_000,hour=60*minute,stamp=ms=>new Date(clock+ms).toISOString();
const req=path=>new Request('https://fixture.invalid'+path);
let id=0;
function fixture(t,offset=hour){
 const db=env.DB=new LocalD1();
 t.mock.timers.enable({apis:['Date'],now:clock+offset});
 const fetch=t.mock.method(globalThis,'fetch',async()=>assert.fail('provider forbidden'));
 t.after(()=>{db.close();delete env.DB;assert.equal(fetch.mock.callCount(),0);});
 function snapshot(at,mode='daily',series=raw.series){
  const native=referenceCalculation(series,series.treasuryDebt??[],[],null,Date.parse(at)).model;
  const freshness=raw.freshness.filter(f=>series[f.key]?.length).map(f=>({...f,observedAt:series[f.key].at(-1).date}));
  db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run('row-'+(++id),at,mode,native.regime,JSON.stringify(native.scores),JSON.stringify({series,latest:Object.fromEntries(Object.entries(series).map(([k,p])=>[k,p.at(-1)])),freshness,bitcoin:{}}),JSON.stringify({...native,sourcePolicyVersion:SOURCE_POLICY_VERSION,persistence:'ready'}),at);
 }
 function attempt({start=stamp(-minute),finish=stamp(minute),outcome='published',mode='daily',edition=saved,check=saved}={}){
  db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('proof-'+(++id),start,finish,outcome,mode,edition,check,null);
 }
 snapshot(saved);attempt();
 return {db,snapshot,attempt};
}
async function readBoth(label){
 const [h,m]=await Promise.all([homeGET(req('/api/data')),macroGET(req('/api/macro/data'))]);
 const home=await h.json(),macro=await m.json();
 const result={label,clock:new Date().toISOString(),homeStatus:h.status,macroStatus:m.status,homeScore:home.model?.scores.composite,macroScore:macro.derived?.scores.composite,homeEdition:home.committedAt,macroEdition:macro.requestedAt,homeWeight:home.inputsCoverage?.usableWeight,macroWeight:macro.provenance?.availableWeight,homeLastCheck:home.lastCheck,homeMode:home.sharedSource?.mode,homeCacheControl:h.headers.get('Cache-Control'),macroCacheControl:m.headers.get('Cache-Control')};
 console.log(JSON.stringify(result));return result;
}
test('DIAGNOSTIC REPRODUCTION: valid cached -> newer manual unverified -> exact proof catches up on cache expiry',async t=>{
 const f=fixture(t),base=await readBoth('warm');assert.equal(base.homeScore,52);assert.equal(base.macroScore,52);
 t.mock.timers.tick(1);
 const newAt=new Date().toISOString();f.snapshot(newAt,'manual');
 f.attempt({mode:'manual',edition:newAt,start:newAt,finish:newAt,check:newAt});
 const immediate=await readBoth('manual +1ms');assert.equal(immediate.homeScore,52);assert.equal(immediate.macroScore,null);assert.notEqual(immediate.homeEdition,immediate.macroEdition);
 t.mock.timers.tick(299_998);const before=await readBoth('manual +299999ms');assert.equal(before.homeScore,52);assert.equal(before.macroScore,null);
 t.mock.timers.tick(1);const after=await readBoth('manual +300000ms');assert.equal(after.homeScore,null);assert.equal(after.macroScore,null);assert.equal(after.homeEdition,after.macroEdition);
 t.mock.timers.tick(1);const newCheck=new Date().toISOString();f.attempt({mode:'recovery',outcome:'unchanged',edition:newAt,start:newCheck,finish:newCheck,check:newCheck});
 const newProof=await readBoth('proof +1ms');assert.equal(newProof.homeScore,null);assert.equal(newProof.macroScore,52);
 t.mock.timers.tick(299_998);const beforeNew=await readBoth('proof +299999ms');assert.equal(beforeNew.homeScore,null);assert.equal(beforeNew.macroScore,52);
 t.mock.timers.tick(1);const afterNew=await readBoth('proof +300000ms');assert.equal(afterNew.homeScore,52);assert.equal(afterNew.macroScore,52);
});
test('CONTROL: fresh proof expiry remains synchronized despite warm cache',async t=>{
 fixture(t,36*hour-1);
 const before=await readBoth('expiry -1ms');assert.equal(before.homeScore,52);assert.equal(before.macroScore,52);
 t.mock.timers.tick(1);const at=await readBoth('expiry exact');assert.equal(at.homeScore,52);assert.equal(at.macroScore,52);
 t.mock.timers.tick(1);const past=await readBoth('expiry +1ms');assert.equal(past.homeScore,null);assert.equal(past.macroScore,null);
});
test('DIAGNOSTIC REPRODUCTION: cached native during loss; archived last-valid fallback never regains current score',async t=>{
 const f=fixture(t);const base=await readBoth('warm before native loss');assert.equal(base.homeScore,52);
 const archiveRaw=structuredClone(raw);
 archiveRaw.series.m2.at(-1).value+=1;archiveRaw.latest.m2={...archiveRaw.series.m2.at(-1)};
 const archive=await adaptABCM(archiveRaw,null,Date.now());
 f.db.db.prepare('INSERT INTO shared_source_editions(id,source_at,payload_json) VALUES(?,?,?)').run(archive.edition.id,saved,JSON.stringify(archive));
 f.db.db.prepare('DELETE FROM macro_snapshots').run();
 t.mock.timers.tick(1);const held=await readBoth('native lost +1ms');assert.equal(held.homeScore,52);assert.equal(held.macroStatus,503);
 t.mock.timers.tick(299_999);const fallback=await readBoth('native lost +300000ms');assert.equal(fallback.homeStatus,200);assert.equal(fallback.homeMode,'LAST_VALID_SHARED');assert.equal(fallback.homeScore,null);assert.equal(fallback.homeLastCheck,null);assert.equal(fallback.macroStatus,503);
 const view=await readShared(getStore());assert.equal(publicEdition(view.edition,view.lastCheck).model.scores.composite,null);
});
