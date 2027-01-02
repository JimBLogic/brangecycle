import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';
import {LocalD1} from './d1-adapter.mjs';
import {referenceCalculation} from '../vendor/abcm/model.ts';
import {SOURCE_POLICY_VERSION} from '../lib/macro-core/lib/snapshot-policy.mjs';
import {sealSnapshot} from '../../research/prospective-integrity/reader/lib/prospective-snapshot-proof.ts';
registerHooks({resolve(specifier,context,next){
 if(specifier==='next/navigation')return {url:'data:text/javascript,export function notFound(){throw new Error(%22Unexpected notFound%22)}',shortCircuit:true};
 if(specifier==='next/link')return {url:'data:text/javascript,export default function Link(){throw new Error(%22Unexpected Learn Link%22)}',shortCircuit:true};
 return next(specifier,context);
}});
const env=globalThis.__brangeTestEnv={BRANGE_R94_MODE:'local-read-only'};
const {default:Page}=await import('../app/[locale]/[[...path]]/page.tsx');
const {GET:health}=await import('../app/api/health/route.ts');
const {inspectNativeMacro,checkNativeMacro}=await import('../lib/native-macro-job.ts');
const {recoverPartialEdition,GET:data,POST:post}=await import('../lib/macro-core/app/api/data/route.ts');
const raw=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8'));
const saved=raw.requestedAt,clock=Date.parse(saved),minute=60000,stamp=ms=>new Date(clock+ms).toISOString();
const routes={es:{home:[],monitor:['monitor-macro']},en:{home:[],monitor:['macro-monitor']}};
async function setup(t,variant){
 const db=env.DB=new LocalD1();
 t.mock.timers.enable({apis:['Date'],now:clock+(variant==='stale'?40*60:variant==='prior-day'?25*60:60)*minute});
 const fetch=t.mock.method(globalThis,'fetch',async()=>assert.fail('provider request'));
 t.after(()=>{assert.equal(fetch.mock.callCount(),0);assert.equal(db.writes,0);db.close();delete env.DB;});
 const native=referenceCalculation(raw.series,raw.series.treasuryDebt??[],[],null,clock).model;
 const series=structuredClone(raw.series);
 if(variant==='derived')delete series.m2;
 const row={id:'current',requested_at:saved,refresh_mode:'daily',regime:native.regime,scores_json:JSON.stringify(native.scores),metrics_json:JSON.stringify({series,latest:raw.latest,freshness:variant==='adapter-failure'?[]:raw.freshness,bitcoin:{}}),provenance_json:JSON.stringify({...native,sourcePolicyVersion:SOURCE_POLICY_VERSION,persistence:'ready'}),created_at:saved};
 db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run(...Object.values(row));
 db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('proof',stamp(-minute),stamp(minute),'published','daily',saved,saved,null);
 if(variant!=='absent-schema'){
 db.db.exec("CREATE TABLE macro_refresh_integrity_activation(id INTEGER PRIMARY KEY, activated_at TEXT NOT NULL); CREATE TABLE macro_refresh_integrity_receipts(attempt_id TEXT PRIMARY KEY,version INTEGER NOT NULL,snapshot_id TEXT NOT NULL,snapshot_at TEXT NOT NULL,sha256 TEXT NOT NULL,previous_attempt_id TEXT,previous_sha256 TEXT,state TEXT NOT NULL);");
 db.db.prepare('INSERT INTO macro_refresh_integrity_activation VALUES(1,?)').run(stamp(variant==='legacy'?2*minute:-2*minute));
 if(variant!=='missing'&&variant!=='legacy')db.db.prepare('INSERT INTO macro_refresh_integrity_receipts VALUES(?,?,?,?,?,?,?,?)').run('proof',1,row.id,saved,await sealSnapshot(row),null,null,'committed');
 }
 if(variant==='oversize')db.db.prepare('UPDATE macro_snapshots SET metrics_json=? WHERE id=?').run(JSON.stringify({x:'x'.repeat(1900000)}),'current');
 if(variant==='budget'){for(let n=1;n<=7;n++)db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run('older'+n,stamp(-n*86400000),'daily',row.regime,row.scores_json,JSON.stringify({blob:'x'.repeat(1100000)}),row.provenance_json,stamp(-n*86400000));}
 if(variant==='changed')db.db.prepare('UPDATE macro_snapshots SET metrics_json=? WHERE id=?').run(row.metrics_json+' ','current');
 if(variant==='derived')db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run('older',stamp(-86400000),'daily',row.regime,row.scores_json,JSON.stringify({series:{m2:raw.series.m2},latest:raw.latest,freshness:raw.freshness,bitcoin:{}}),row.provenance_json,stamp(-86400000));
 const prepare=db.prepare.bind(db);let materialized=0,reads=0,maxRows=0;
 db.prepare=sql=>{const stmt=prepare(sql);if(!sql.includes('WITH candidates AS (SELECT *'))return stmt;const all=stmt.all;stmt.all=async function(){const out=await all.call(this);reads++;maxRows=Math.max(maxRows,out.results.length);materialized=Math.max(materialized,out.results.reduce((n,r)=>n+Object.values(r).reduce((a,v)=>a+(typeof v==='string'?Buffer.byteLength(v):0),0),0));return out;};return stmt;};
 return {db,measure:()=>({reads,maxRows,materialized})};
}
for(const [variant,expected] of [['valid','content-bound'],['changed','unverified'],['oversize','unverified'],['budget','unverified'],['prior-day','content-bound'],['stale','expired'],['missing','unverified'],['absent-schema','unverified'],['legacy','legacy-temporal'],['derived','derived-recovered']])test('R94 four actual surfaces: '+variant,async t=>{
 const {measure}=await setup(t,variant);
 for(const locale of ['es','en'])for(const [surface,path] of Object.entries(routes[locale])){
  const html=renderToStaticMarkup(await Page({params:Promise.resolve({locale,path}),searchParams:Promise.resolve({})}));
  assert.match(html,new RegExp('data-proof-status="'+expected+'"'),surface+' '+locale);
  assert.doesNotMatch(html,/captureDigest|previous_sha256|row0/);
 }
 const h=await (await health()).json(),recovery=await inspectNativeMacro();
 assert.equal(h.integrity.status,expected);
 assert.deepEqual(h.integrity,recovery.integrity);
 const response=await data(new Request('https://fixture.invalid'));
 if(response.ok){const payload=await response.json();assert.equal(payload.updateEvidence.dayClosed,recovery.dayClosed);assert.equal(payload.updateEvidence.currentEditionVerified,recovery.currentEditionVerified);}
 assert.equal(recovery.recoveryEligible,false);
 if(variant==='prior-day'){assert.equal(recovery.dayClosed,false);assert.equal(recovery.currentEditionVerified,false);}
 const measured=measure();assert.ok(measured.reads>0&&measured.maxRows<=8&&measured.materialized<=7600000);if(variant==='budget'||variant==='oversize')assert.equal(measured.materialized,0);if(variant==='valid')console.log('integrated source view measured',JSON.stringify(measured));
 assert.equal((await checkNativeMacro()).status,'RESEARCH_READ_ONLY');
 assert.equal((await recoverPartialEdition(new Request('https://fixture.invalid',{method:'POST'}))).status,409);
 assert.equal((await post(new Request('https://fixture.invalid',{method:'POST'}))).status,409);
 assert.doesNotMatch(JSON.stringify(h.integrity),/captureDigest|sha256|proof"/);
});

test('R94 failed public adaptation cannot display proof for an absent view',async t=>{
 await setup(t,'adapter-failure');
 for(const locale of ['es','en'])for(const [surface,path] of Object.entries(routes[locale])){
  const html=renderToStaticMarkup(await Page({params:Promise.resolve({locale,path}),searchParams:Promise.resolve({})}));
  assert.match(html,/data-proof-status="unverified"/,surface+' '+locale);
  assert.doesNotMatch(html,/data-proof-status="content-bound"/);
 }
 const h=await (await health()).json(),r=await inspectNativeMacro();
 assert.equal(h.integrity.status,'content-bound');assert.deepEqual(h.integrity,r.integrity);
});
