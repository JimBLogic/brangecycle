/** Opt-in: local Miniflare/workerd D1 with entirely fabricated data.
 * No provider URLs, production credentials, network queries or live DB.
 * Run from sites-current: node research/prospective-integrity/d1-workerd.mjs
 */
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
// Older Miniflare's local proxy client can route loopback through inherited
// proxies. This process is strictly local, so remove only its proxy variables.
for(const key of ['HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy']) delete process.env[key];
process.env.CLOUDFLARE_CF_FETCH_ENABLED='false';
process.env.WRANGLER_SEND_METRICS='false';
const require=createRequire(import.meta.url);
const wranglerRequire=createRequire(require.resolve('wrangler/package.json'));
const {Miniflare}=wranglerRequire('miniflare');
const {build}=wranglerRequire('esbuild');
const writer=resolve(import.meta.dirname,'../../../research/prospective-integrity/writer');
const py=String.raw`
import json
from writer_prototype import SCHEMA,FIELDS,RECEIPT_FIELDS,ATTEMPT_FIELDS,seal,params,RESERVE,FINISH,RELEASE,COMMIT,ASSERT_COMMITTED
T0='2027-01-02T03:59:00.000Z'; T1='2027-01-02T04:00:00.000Z'; T2='2027-01-02T04:01:00.000Z'; T3='2027-01-02T04:02:00.000Z'; T4='2027-01-02T04:03:00.000Z'; T5='2027-01-02T04:04:00.000Z'; T6='2027-01-02T04:05:00.000Z'; END='2027-01-02T05:00:00.000Z'
row=dict(zip(FIELDS,['snap',T2,'daily','mixed','{"composite":51}','{"series":{"synthetic":[1,2]}}','{"scope":"fixture"}',T2]))
a1=dict(zip(ATTEMPT_FIELDS,['owner',T1,None,'running','daily',None,None,None]))
prior=dict(zip(ATTEMPT_FIELDS,['owner',T1,T3,'published','daily',T2,T2,None]))
receipt=dict(zip(RECEIPT_FIELDS,['owner',1,'snap',T2,seal(row),None,None,'committed']))
a2=dict(zip(ATTEMPT_FIELDS,['next',T4,None,'running','daily',None,None,None]))
b1=params('owner',row,'published',T2,T3,T4,current_attempt=a1,activation_at=T0)
b2=params('next',row,'unchanged',T5,T6,END,receipt,row,prior,current_attempt=a2,activation_at=T0)
oldrow=dict(row,id='legacy-snap',requested_at='2027-01-01T04:02:00.000Z',created_at='2027-01-01T04:02:00.000Z')
oldattempt=dict(zip(ATTEMPT_FIELDS,['legacy','2027-01-01T04:01:00.000Z','2027-01-01T04:03:00.000Z','published','daily',oldrow['requested_at'],oldrow['requested_at'],None]))
bLegacy=params('owner',oldrow,'unchanged',T2,T3,T4,current_attempt=a1,activation_at=T0)
print(json.dumps(dict(oldrow=oldrow,oldattempt=oldattempt,bLegacy=bLegacy,schema=SCHEMA,sql=[RESERVE,FINISH,RELEASE,COMMIT,ASSERT_COMMITTED],row=row,a1=a1,a2=a2,prior=prior,receipt=receipt,b1=b1,b2=b2,times=[T0,T1,T2,T3,T4,T5,T6,END],fields=FIELDS,attemptFields=ATTEMPT_FIELDS)))
`;
const pyRun=spawnSync(process.env.PYTHON??'python3',['-B','-c',py],{cwd:writer,encoding:'utf8',timeout:15000});
assert.equal(pyRun.status,0,pyRun.stderr);const fixture=JSON.parse(pyRun.stdout);
const base=readFileSync(resolve(writer,'base.sql'),'utf8');
const schema=(base+fixture.schema).replaceAll('--> statement-breakpoint','').split(';').map(x=>x.trim()).filter(Boolean);
const bindSql=fixture.sql.map(sql=>{const names=[];return {sql:sql.replace(/:([a-z_][a-z_0-9]*)/g,(_m,n)=>{names.push(n);return '?';}),names};});
// Bundle actual isolated composition adapter plus its dependencies.
const bundled=await build({entryPoints:[resolve(import.meta.dirname,'projection.ts')],bundle:true,format:'esm',platform:'browser',external:['cloudflare:workers'],write:false,treeShaking:true});
const readerJS=bundled.outputFiles[0].text.replace(/export \{\s*captureProspectiveSurfaces\s*\};\s*$/,'');
assert.ok(readerJS.includes('function captureProspectiveSurfaces'));
assert.ok(readerJS.includes('function verifyMacroSnapshotProof'));
const cases=['published','unchanged','legacy-first-check','same-clock-content','duplicate-row','lease-expired','zero-attempt','zero-release','zero-finalize','predecessor-receipt-changed','predecessor-clock-changed','receipt-removed','old-legacy-no-downgrade','same-row-readback','two-competing-batches'];
const workerBody=String.raw`
const [T0,T1,T2,T3,T4,T5,T6,END]=fixture.times;
function check(v,label){if(!v)throw Error(label);}
const all=async(db,sql,...p)=>(await db.prepare(sql).bind(...p).all()).results;
const execute=async(db,sql,...p)=>db.prepare(sql).bind(...p).run();
const start=async(db,a)=>{await execute(db,"INSERT INTO macro_refresh_control VALUES('shared',?,?,?) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner,expires_at=excluded.expires_at,next_allowed_at=excluded.next_allowed_at",a.id,END,a.started_at);await execute(db,'INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)',...fixture.attemptFields.map(k=>a[k]));};
const batch=async(db,p)=>db.batch(statements.map(s=>db.prepare(s.sql).bind(...s.names.map(n=>p[n]??null))));
async function snapshot(db){const tables=['macro_snapshots','macro_refresh_attempts','macro_refresh_control','macro_refresh_integrity_receipts','macro_refresh_integrity_activation'];return JSON.stringify(await Promise.all(tables.map(t=>all(db,'SELECT * FROM '+t+' ORDER BY 1'))));}
async function classify(db,id,startAt,at){const bundle=await readExactAttemptBundle(db,id);if(bundle.state!=='captured'||bundle.attempt.started_at!==startAt||bundle.attempt.snapshot_at!==at)return 'unverified';return verifyMacroSnapshotProof({context:bundle.context,attempt:bundle.attempt,referenceVerified:true,exact:bundle.exact});}
async function ensureCommit(db,p,id,startAt,at=T2){
 const res=await batch(db,p);check(JSON.stringify(res.map(x=>x.meta.changes))==='[1,1,1,1,0]','counts');
 check(res.every(x=>x.success===true),'success');
 check(await classify(db,id,startAt,at)==='prospective-content-bound','bound proof');
}
async function reject(db,p){
 const before=await snapshot(db);let failure='';try{await batch(db,p);}catch(error){failure=String(error);}
 check(/constraint failed/i.test(failure),'expected constraint rollback, observed '+failure);check(await snapshot(db)===before,'rollback exact state');
}
export default {async fetch(_request,env){
 try{
 const db=env.DB;
 for(const sql of schema) await execute(db,sql);
 await execute(db,'INSERT INTO macro_refresh_integrity_activation VALUES(1,?)',T0);
 await start(db,fixture.a1);
 const legacyMode=['legacy-first-check','old-legacy-no-downgrade'].includes(scenario);
 const saved=legacyMode?fixture.oldrow:fixture.row;
 await execute(db,'INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)',...fixture.fields.map(k=>saved[k]));
 if(legacyMode){
   await execute(db,'INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)',...fixture.attemptFields.map(k=>fixture.oldattempt[k]));
   check(await classify(db,'legacy',fixture.oldattempt.started_at,saved.requested_at)==='legacy-temporal','prior legacy proof');
   await ensureCommit(db,fixture.bLegacy,'owner',T1,saved.requested_at);
   check((await all(db,'SELECT * FROM macro_snapshots')).length===1,'same prior row retained');
   check(await classify(db,'legacy',fixture.oldattempt.started_at,saved.requested_at)==='unverified','no older legacy fallback');
   if(scenario==='old-legacy-no-downgrade'){
    await execute(db,"DELETE FROM macro_refresh_integrity_receipts WHERE attempt_id='owner'");
    check(await classify(db,'legacy',fixture.oldattempt.started_at,saved.requested_at)==='unverified','missing receipt no legacy fallback');
   }
   return Response.json({status:'PASS',scenario});
 }
 if(['published','unchanged','predecessor-receipt-changed','predecessor-clock-changed','receipt-removed','same-row-readback'].includes(scenario)){
   await ensureCommit(db,fixture.b1,'owner',T1);
   check((await all(db,'SELECT sha256 FROM macro_refresh_integrity_receipts'))[0].sha256===fixture.receipt.sha256,'python/js digest');
 }
 if(scenario==='published'){
   const snapshotBefore=await snapshot(db);
   const p=await captureProspectiveSurfaces(db,T2,Date.parse(T4));
   check(p.complete&&p.edition.status==='content-bound'&&p.monitor.current&&p.recovery.eligibleByProof&&p.calendar.windows.at(-1).state==='published','actual Worker projection agrees');
   const derived=await captureProspectiveSurfaces(db,T2,Date.parse(T4),'derived');
   check(derived.edition.level==='unverified'&&derived.edition.status==='derived-recovered'&&!derived.monitor.current&&!derived.recovery.eligibleByProof,'derived scope');
   check(await snapshot(db)===snapshotBefore,'projection reads only');
   return Response.json({status:'PASS',scenario});
 }
 if(scenario==='same-row-readback'){
   const before=await snapshot(db);
   const captured=await readExactAttemptBundle(db,'owner');
   check(captured.state==='captured'&&captured.exact.state==='unique','atomic exact read capture');
   check(await classify(db,'owner',T1,T2)==='prospective-content-bound','valid readback');
   check(await snapshot(db)===before,'read-only');
   await execute(db,"UPDATE macro_snapshots SET metrics_json=metrics_json||' '");
   check(await verifyMacroSnapshotProof({context:captured.context,attempt:captured.attempt,referenceVerified:true,exact:captured.exact})==='prospective-content-bound','captured bytes retain their receipt');
   check(await classify(db,'owner',T1,T2)==='unverified','changed raw bytes rejected');
   const p=await captureProspectiveSurfaces(db,T2,Date.parse(T4));
   check(p.edition.status==='unverified'&&!p.monitor.current&&!p.recovery.eligibleByProof&&p.calendar.verified===0,'all projections withhold');
   return Response.json({status:'PASS',scenario});
 }
 if(scenario==='unchanged'||scenario.startsWith('predecessor-')||scenario==='receipt-removed'){
   await start(db,fixture.a2);
   if(scenario==='unchanged'){
    await ensureCommit(db,fixture.b2,'next',T4);
    check((await all(db,'SELECT id FROM macro_snapshots')).length===1,'same row');
    check((await all(db,'SELECT sha256 FROM macro_refresh_integrity_receipts')).every(x=>x.sha256===fixture.receipt.sha256),'same digest');
   }else{
    if(scenario==='predecessor-receipt-changed')await execute(db,"UPDATE macro_refresh_integrity_receipts SET state='reserved' WHERE attempt_id='owner'");
    if(scenario==='predecessor-clock-changed')await execute(db,"UPDATE macro_refresh_attempts SET finished_at=? WHERE id='owner'",T4);
    if(scenario==='receipt-removed')await execute(db,"DELETE FROM macro_refresh_integrity_receipts WHERE attempt_id='owner'");
    await reject(db,fixture.b2);
   }
   return Response.json({status:'PASS',scenario});
 }
 if(scenario==='two-competing-batches'){
   const outcomes=await Promise.allSettled([batch(db,fixture.b1),batch(db,fixture.b1)]);
   check(outcomes.filter(x=>x.status==='fulfilled').length===1,'single winner');
   check((await all(db,'SELECT * FROM macro_refresh_integrity_receipts')).length===1,'single durable receipt');
   check(await classify(db,'owner',T1,T2)==='prospective-content-bound','winner bound');
   return Response.json({status:'PASS',scenario});
 }
 if(scenario==='same-clock-content')await execute(db,"UPDATE macro_snapshots SET metrics_json=metrics_json||' '");
 if(scenario==='duplicate-row')await execute(db,'INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)',...fixture.fields.map(k=>k==='id'?'duplicate':fixture.row[k]));
 if(scenario==='lease-expired')await execute(db,'UPDATE macro_refresh_control SET expires_at=?',T3);
 if(scenario==='zero-attempt')await execute(db,"CREATE TRIGGER skip_attempt BEFORE UPDATE ON macro_refresh_attempts BEGIN SELECT RAISE(IGNORE); END");
 if(scenario==='zero-release')await execute(db,"CREATE TRIGGER skip_release BEFORE UPDATE ON macro_refresh_control BEGIN SELECT RAISE(IGNORE); END");
 if(scenario==='zero-finalize')await execute(db,"CREATE TRIGGER skip_finalize BEFORE UPDATE ON macro_refresh_integrity_receipts BEGIN SELECT RAISE(IGNORE); END");
 await reject(db,fixture.b1);
 return Response.json({status:'PASS',scenario});
 }catch(e){return Response.json({status:'FAIL',scenario,error:String(e)},{status:500});}
}};
`;
const results=[];
for(const scenario of cases){
 const script=readerJS+'\nconst fixture='+JSON.stringify(fixture)+';\nconst schema='+JSON.stringify(schema)+';\nconst statements='+JSON.stringify(bindSql)+';\nconst scenario='+JSON.stringify(scenario)+';\n'+workerBody;
 const mf=new Miniflare({modules:true,script,compatibilityDate:'2026-05-15',d1Databases:{DB:'brange-prospective-qa'},host:'127.0.0.1',port:0,cf:false,telemetry:{enabled:false}});
 try{
  const response=await mf.dispatchFetch('http://127.0.0.1/synthetic');
  const result=await response.json();results.push(result);console.log(JSON.stringify(result));
 }finally{await mf.dispose();}
}
assert.equal(results.filter(x=>x.status==='PASS').length,cases.length);
console.log(JSON.stringify({runtime:'local Miniflare/workerd D1',passed:cases.length,failed:0,production:false,providerQueries:0}));
