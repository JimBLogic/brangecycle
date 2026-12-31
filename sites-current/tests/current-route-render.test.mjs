import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';
import {LocalD1} from './d1-adapter.mjs';
import {referenceCalculation} from '../vendor/abcm/model.ts';
import {SOURCE_POLICY_VERSION} from '../lib/macro-core/lib/snapshot-policy.mjs';

// The bare Node loader cannot resolve these Next framework entry points.
// They belong to the unrelated Learn/not-found branches and must not run in
// the six selected routes. Throw if a test accidentally enters either branch.
registerHooks({resolve(specifier,context,next){
 if(specifier==='next/navigation')return {url:'data:text/javascript,export function notFound(){throw new Error(%22Unexpected notFound%22)}',shortCircuit:true};
 if(specifier==='next/link')return {url:'data:text/javascript,export default function Link(){throw new Error(%22Unexpected Learn Link%22)}',shortCircuit:true};
 return next(specifier,context);
}});
const env=globalThis.__brangeTestEnv={};
const {default:Page}=await import('../app/[locale]/[[...path]]/page.tsx');
const raw=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8'));
const saved=raw.requestedAt,clock=Date.parse(saved),minute=60_000;
const stamp=ms=>new Date(clock+ms).toISOString();
const routes={es:{home:[],cycle:['ciclo'],monitor:['monitor-macro']},en:{home:[],cycle:['cycle'],monitor:['macro-monitor']}};

for(const locale of ['es','en'])for(const [surface,path] of Object.entries(routes[locale]))test(`actual ${locale} ${surface} route reads one snapshot + exact proof per render, not a warm stale view`,async t=>{
 const db=env.DB=new LocalD1();
 t.mock.timers.enable({apis:['Date'],now:clock+60*minute});
 const fetch=t.mock.method(globalThis,'fetch',async()=>assert.fail('unexpected provider request'));
 t.after(()=>{db.close();delete env.DB;assert.equal(fetch.mock.callCount(),0);});
 const native=referenceCalculation(raw.series,raw.series.treasuryDebt??[],[],null,clock).model;
 db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run('current',saved,'daily',native.regime,JSON.stringify(native.scores),JSON.stringify({series:raw.series,latest:raw.latest,freshness:raw.freshness,bitcoin:{}}),JSON.stringify({...native,sourcePolicyVersion:SOURCE_POLICY_VERSION,persistence:'ready'}),saved);
 db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('proof',stamp(-minute),stamp(minute),'published','daily',saved,saved,null);
 const prepare=db.prepare.bind(db);
 let snapshotReads=0,proofReads=0;
 db.prepare=sql=>{
  if(sql.includes('FROM macro_snapshots ORDER BY requested_at DESC LIMIT 8'))snapshotReads++;
  if(sql.includes('FROM macro_refresh_attempts a WHERE a.snapshot_at=?'))proofReads++;
  return prepare(sql);
 };
 const persisted=()=>Object.fromEntries(['macro_snapshots','macro_refresh_attempts'].map(table=>[table,db.db.prepare(`SELECT * FROM ${table} ORDER BY id`).all()]));
 async function renderPage(){
  const before=persisted();snapshotReads=0;proofReads=0;
  const html=renderToStaticMarkup(await Page({params:Promise.resolve({locale,path}),searchParams:Promise.resolve({})}));
  assert.equal(snapshotReads,1,'each route must use one authoritative native snapshot read');
  assert.equal(proofReads,1,'each route must use one authoritative exact-edition proof read');
  assert.deepEqual(persisted(),before,'public rendering may archive a copy but never mutate native snapshots or attempts');
  return html;
 }
 const valid=await renderPage();
 if(surface==='home')assert.match(valid,/data-home-score="52"[^>]*data-home-weight="72"/);
 if(surface==='cycle')assert.match(valid,/class="score-number">52<span>/);
 if(surface==='monitor'){
  assert.match(valid,/<button class="score-ring"[^>]*><strong>52<\/strong>/);
  assert.match(valid,/data-monitor-coverage="measured"/);
 }
 // Same store/worker binding without a clock advance: prove cache cannot
 // reuse the previous score after authoritative exact proof disappears.
 db.db.prepare('DELETE FROM macro_refresh_attempts WHERE id=?').run('proof');
 const held=await renderPage();
 if(surface==='home'){
  assert.match(held,/data-home-coverage="unavailable"/);
  assert.doesNotMatch(held,/data-home-score=/);
 }
 if(surface==='cycle')assert.doesNotMatch(held,/class="score-number">52<span>/);
 if(surface==='monitor'){
  assert.match(held,/<button class="score-ring"[^>]*><strong>—<\/strong>/);
  assert.match(held,/data-monitor-coverage="unverified"/);
 }
});
