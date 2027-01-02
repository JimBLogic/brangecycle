/** Actual API functions in local Workerd, synthetic D1 only. */
import {createRequire} from 'node:module';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
for(const key of ['HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy']) delete process.env[key];
process.env.CLOUDFLARE_CF_FETCH_ENABLED='false';
process.env.WRANGLER_SEND_METRICS='false';
const require=createRequire(import.meta.url),wr=require.resolve('wrangler/package.json');
const {Miniflare}=createRequire(wr)('miniflare'),{build}=createRequire(wr)('esbuild');
const bundled=await build({entryPoints:[resolve(import.meta.dirname,'real-surfaces-worker.ts')],bundle:true,format:'esm',platform:'browser',external:['cloudflare:workers'],write:false,treeShaking:true,tsconfig:resolve('tsconfig.json')});
const mf=new Miniflare({modules:true,script:bundled.outputFiles[0].text,compatibilityDate:'2026-05-15',d1Databases:{DB:'brange-r94-synthetic'},bindings:{BRANGE_R94_MODE:'local-read-only'},host:'127.0.0.1',port:0,cf:false,telemetry:{enabled:false}});
try{
 const db=await mf.getD1Database('DB');
 for(const p of readdirSync('drizzle').filter(p=>p.endsWith('.sql')))for(const s of readFileSync('drizzle/'+p,'utf8').replaceAll('--> statement-breakpoint','').split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(s).run();
 for(const s of ['CREATE TABLE macro_refresh_integrity_activation(id INTEGER PRIMARY KEY, activated_at TEXT NOT NULL)','CREATE TABLE macro_refresh_integrity_receipts(attempt_id TEXT PRIMARY KEY,version INTEGER NOT NULL,snapshot_id TEXT NOT NULL,snapshot_at TEXT NOT NULL,sha256 TEXT NOT NULL,previous_attempt_id TEXT,previous_sha256 TEXT,state TEXT NOT NULL)'])await db.prepare(s).run();
 const call=async p=>{let r=await mf.dispatchFetch('http://127.0.0.1/'+p);return {status:r.status,body:await r.json()}};
 assert.equal((await call('init')).status,200);
 const tableState=async()=>{const {results}=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name").all();return await Promise.all(results.map(async r=>[r.name,(await db.prepare('SELECT * FROM "'+r.name+'"').all()).results]));};
 async function scenario(expected){
  const before=await tableState();
  const h=await call('health'),d=await call('data'),r=await call('inspect'),c=await call('check'),f=await call('recover'),p=await call('post');
  assert.equal(h.body.integrity.status,expected,JSON.stringify(h.body));
  assert.deepEqual(h.body.integrity,r.body.integrity);
  assert.equal(d.body.updateEvidence.dayClosed,r.body.dayClosed);
  assert.equal(c.body.status,'RESEARCH_READ_ONLY');assert.equal(f.status,409);assert.equal(p.status,409);
  assert.deepEqual(await tableState(),before);
 }
 await scenario('content-bound');
 const original=(await db.prepare('SELECT metrics_json FROM macro_snapshots WHERE id=?').bind('current').first()).metrics_json;
 await db.prepare('UPDATE macro_snapshots SET metrics_json=? WHERE id=?').bind(original+' ','current').run();await scenario('unverified');
 await db.prepare('UPDATE macro_snapshots SET metrics_json=? WHERE id=?').bind(original,'current').run();
 await db.prepare('DELETE FROM macro_refresh_integrity_receipts WHERE attempt_id=?').bind('attempt').run();await scenario('unverified');
 await db.prepare('DROP TABLE macro_refresh_integrity_receipts').run();await scenario('unverified');
 console.log(JSON.stringify({status:'PASS',runtime:'local Workerd/D1',scenarios:4,actualCalls:24,wholeTableReadback:true,providerCalls:'none requested'}));
}finally{await mf.dispose();}
