/** R95 disposable local Workerd/D1 migration rehearsal. Never uses hosted D1. */
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
for(const key of ['HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy']) delete process.env[key];
process.env.CLOUDFLARE_CF_FETCH_ENABLED='false';
process.env.WRANGLER_SEND_METRICS='false';
const req=createRequire(import.meta.url);
const wr=req.resolve('wrangler/package.json');
const {Miniflare}=createRequire(wr)('miniflare');
const writer=resolve(import.meta.dirname,'../../../research/prospective-integrity/writer');
const py=String.raw`
import json
from migration_rehearsal import FORWARD,ACTIVATE,ROLLBACK
from writer_prototype import FIELDS,ATTEMPT_FIELDS,seal,params,RESERVE,FINISH as FINISH_SQL,RELEASE,COMMIT,ASSERT_COMMITTED
ACT='2027-01-02T03:59:00.000Z'; START='2027-01-02T04:00:00.000Z'; AT='2027-01-02T04:01:00.000Z'; FINISH='2027-01-02T04:02:00.000Z'; END='2027-01-02T04:30:00.000Z'
row=dict(zip(FIELDS,['fresh',AT,'daily','mixed','{}','{}','{}',AT]))
a=dict(zip(ATTEMPT_FIELDS,['owner',START,None,'running','daily',None,None,None]))
print(json.dumps(dict(forward=FORWARD,activate=ACTIVATE,rollback=ROLLBACK,writer=[RESERVE,FINISH_SQL,RELEASE,COMMIT,ASSERT_COMMITTED],binds=params('owner',row,'published',AT,FINISH,END,current_attempt=a,activation_at=ACT),row=row,attempt=a,digest=seal(row),times=[ACT,START,AT,FINISH,END])))
`;
const pr=spawnSync(process.env.PYTHON??'python3',['-B','-c',py],{cwd:writer,encoding:'utf8'});assert.equal(pr.status,0,pr.stderr);const fixture=JSON.parse(pr.stdout);
const base=readFileSync(resolve(writer,'base.sql'),'utf8').replaceAll('--> statement-breakpoint','').split(';').map(s=>s.trim()).filter(Boolean);
const [ACT,START,AT,FINISH,END]=fixture.times;
const OLD='2027-01-01T04:02:00.000Z';
const CASES=['roundtrip','double-forward','partial-schema','forward-atomic','rollback-atomic','inflight-activation','owner-activation','touching-activation','activation-only','reserved-only','owner-rollback','running-rollback','witness-deletion','committed-receipt','forward-quiescence','malformed-clock'];
const dbs=Object.fromEntries(CASES.map((c,i)=>['DB'+i,'r95-synthetic-'+i]));
const writerSQL=fixture.writer.map(sql=>{const names=[];return {sql:sql.replace(/:([a-z_][a-z_0-9]*)/g,(_m,n)=>{names.push(n);return '?';}),names};});
const worker='const statements='+JSON.stringify(writerSQL)+';const values='+JSON.stringify(fixture.binds)+';'+
 'export default {async fetch(_req,env){const result=await env.DB13.batch(statements.map(s=>env.DB13.prepare(s.sql).bind(...s.names.map(n=>values[n]??null))));return Response.json(result.map(r=>r.meta.changes));}}';
const mf=new Miniflare({modules:true,script:worker,compatibilityDate:'2026-05-15',d1Databases:dbs,host:'127.0.0.1',port:0,cf:false,telemetry:{enabled:false}});
const run=(db,s,...p)=>db.prepare(s).bind(...p).run();
const all=async(db,s)=>(await db.prepare(s).all()).results;
const bound=(db,sql,binds={})=>{const values=[];const s=sql.replace(/:([a-z_][a-z_0-9]*)/g,(_m,n)=>{values.push(binds[n]??null);return '?';});return db.prepare(s).bind(...values);};
async function state(db){
 const schema=await all(db,"SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name");
 return {schema,data:await Promise.all(schema.filter(x=>x.type==='table').map(async r=>[r.name,await all(db,'SELECT * FROM "'+r.name+'" ORDER BY 1')]))};
}
async function native(db){return Promise.all(['macro_snapshots','macro_refresh_attempts','macro_refresh_control'].map(t=>all(db,'SELECT * FROM '+t+' ORDER BY 1')));}
async function seed(db){
 await db.batch(base.map(s=>db.prepare(s)));
 await run(db,'INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)','legacy',OLD,'daily','mixed','{}','{}','{}',OLD);
 await run(db,'INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)','legacy','2027-01-01T04:01:00.000Z','2027-01-01T04:03:00.000Z','published','daily',OLD,OLD,null);
 await run(db,"INSERT INTO macro_refresh_control VALUES('shared',NULL,?,?)",OLD,OLD);
}
async function forward(db,interruption=null){const sql=[...fixture.forward];if(interruption!==null)sql.splice(interruption,0,"INSERT INTO macro_snapshots VALUES(NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL)");return db.batch(sql.map(s=>db.prepare(s)));}
// Independent host-side witness only demonstrative; not a durable external production control.
function witness(state='never-activated'){return {state};}
async function activate(db,w){if(w.state!=='never-activated')throw Error('witness');w.state='activation-intended';await db.batch([bound(db,fixture.activate,{at:ACT})]);w.state='activation-confirmed';}
async function rollback(db,w,interruption=null){if(w.state!=='never-activated')throw Error('witness');const sql=[...fixture.rollback];if(interruption!==null)sql.splice(interruption,0,"INSERT INTO macro_snapshots VALUES(NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL)");return db.batch(sql.map(s=>db.prepare(s)));}
async function denied(db,fn,expected=/constraint|already exists/i){const before=await state(db);await assert.rejects(fn,expected);assert.deepEqual(await state(db),before);}
let checks=0;
try{
 for(let i=0;i<CASES.length;i++){
  const name=CASES[i],db=await mf.getD1Database('DB'+i),w=witness();await seed(db);
  const old=await state(db),n=await native(db);
  if(name==='forward-atomic'){for(let j=1;j<=fixture.forward.length;j++)await denied(db,()=>forward(db,j));checks+=fixture.forward.length;continue;}
  if(name==='partial-schema'){await run(db,fixture.forward[0]);await denied(db,()=>forward(db));checks++;continue;}
  if(name==='forward-quiescence'){await run(db,"UPDATE macro_refresh_control SET owner='unresolved'");await denied(db,()=>forward(db));await run(db,"UPDATE macro_refresh_control SET owner=NULL");await run(db,"INSERT INTO macro_refresh_attempts(id,started_at,outcome,mode) VALUES('run',?,'running','manual')",START);await denied(db,()=>forward(db));checks+=2;continue;}
  await forward(db);assert.deepEqual(await native(db),n);assert.equal((await all(db,'SELECT * FROM macro_refresh_integrity_receipts')).length,0);
  if(name==='roundtrip'){await rollback(db,w);assert.deepEqual(await state(db),old);}
  if(name==='double-forward')await denied(db,()=>forward(db));
  if(name==='rollback-atomic'){for(let j=1;j<=fixture.rollback.length;j++)await denied(db,()=>rollback(db,w,j));checks+=fixture.rollback.length;continue;}
  if(name==='inflight-activation'){await run(db,"INSERT INTO macro_refresh_attempts(id,started_at,outcome,mode) VALUES('run',?,'running','manual')",START);await denied(db,()=>activate(db,w));assert.equal(w.state,'activation-intended');await run(db,"DELETE FROM macro_refresh_attempts WHERE id='run'");await denied(db,()=>rollback(db,w),/witness/);}
  if(name==='owner-activation'){await run(db,"UPDATE macro_refresh_control SET owner='unresolved'");await denied(db,()=>activate(db,w));}
  if(name==='malformed-clock'){await run(db,"UPDATE macro_refresh_attempts SET started_at='0000-bad'");await denied(db,()=>activate(db,w));}
  if(name==='touching-activation'){await run(db,"UPDATE macro_refresh_attempts SET finished_at=? WHERE id='legacy'",ACT);await denied(db,()=>activate(db,w));}
  if(name==='reserved-only'){await run(db,"INSERT INTO macro_refresh_integrity_receipts VALUES('r',1,'legacy',?,?,NULL,NULL,'reserved')",OLD,'0'.repeat(64));await denied(db,()=>rollback(db,w));}
  if(name==='owner-rollback'){await run(db,"UPDATE macro_refresh_control SET owner='unresolved'");await denied(db,()=>rollback(db,w));}
  if(name==='running-rollback'){await run(db,"INSERT INTO macro_refresh_attempts(id,started_at,outcome,mode) VALUES('run',?,'running','daily')",START);await denied(db,()=>rollback(db,w));}
  if(name==='activation-only'||name==='witness-deletion'||name==='committed-receipt'){
   await activate(db,w);assert.deepEqual(await native(db),n);
   if(name==='activation-only'){await denied(db,()=>rollback(db,w),/witness/);await denied(db,()=>rollback(db,witness()));}
   if(name==='witness-deletion'){await run(db,'DELETE FROM macro_refresh_integrity_activation');await denied(db,()=>rollback(db,w),/witness/);await denied(db,()=>rollback(db,witness('unknown')),/witness/);}
   if(name==='committed-receipt'){
    await run(db,"UPDATE macro_refresh_control SET owner='owner',expires_at=?,next_allowed_at=?",END,START);
    await run(db,'INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)',...Object.values(fixture.attempt));
    await run(db,'INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)',...Object.values(fixture.row));
    const reply=await mf.dispatchFetch('http://127.0.0.1/local-writer');const body=await reply.text();assert.equal(reply.status,200,body);assert.deepEqual(JSON.parse(body),[1,1,1,1,0]);
    assert.equal((await all(db,'SELECT sha256 FROM macro_refresh_integrity_receipts'))[0].sha256,fixture.digest);
    await denied(db,()=>rollback(db,w),/witness/);await denied(db,()=>rollback(db,witness()));
   }
  }
  checks++;
 }
 console.log(JSON.stringify({status:'PASS',runtime:'local Workerd/D1',scenarios:CASES.length,checkedGroups:checks,forwardStatements:fixture.forward.length,rollbackStatements:fixture.rollback.length,exactSchemaAndTableReadback:true,providerCalls:'none requested'}));
}finally{await mf.dispose();}
