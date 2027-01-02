/** Local fabricated data only; no external provider or production D1. */
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
for(const key of ['HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy']) delete process.env[key];
process.env.CLOUDFLARE_CF_FETCH_ENABLED='false';
process.env.WRANGLER_SEND_METRICS='false';
const require=createRequire(import.meta.url), wr=require.resolve('wrangler/package.json');
const {Miniflare}=createRequire(wr)('miniflare'),{build}=createRequire(wr)('esbuild');
const writer=resolve(import.meta.dirname,'../../../research/prospective-integrity/writer');
const py=spawnSync('python3',['-B','-c','from writer_prototype import SCHEMA;print(SCHEMA)'],{cwd:writer,encoding:'utf8'});
assert.equal(py.status,0,py.stderr);
const schema=(readFileSync(resolve(writer,'base.sql'),'utf8')+py.stdout).replaceAll('--> statement-breakpoint','').split(';').map(s=>s.trim()).filter(Boolean);
const bundled=await build({entryPoints:[resolve(import.meta.dirname,'scalable.ts')],bundle:true,format:'esm',platform:'browser',external:['cloudflare:workers'],write:false,treeShaking:true});
const reader=bundled.outputFiles[0].text.replace(/export \{[\s\S]*?\};\s*$/,'');
const worker=String.raw`
const execute=(db,sql,...p)=>db.prepare(sql).bind(...p).run();
function check(ok,label){if(!ok)throw Error(label);}
export default {async fetch(_req,env){
 const db=env.DB;
 try {
 for(const sql of schema)await execute(db,sql);
 await execute(db,"INSERT INTO macro_refresh_integrity_activation VALUES(1,?)",'2026-11-01T04:00:00.000Z');
 const now=Date.parse('2027-01-02T04:30:00.000Z');
 let at,priorId=null,priorHash=null;
 for(let n=27;n>=0;n--){
 const day=new Date(now-n*86400000).toISOString().slice(0,10),rAt=day+'T04:02:00.000Z';
 const row={id:'row'+n,requested_at:rAt,refresh_mode:'daily',regime:'fixture',scores_json:'{"composite":51}',metrics_json:JSON.stringify({blob:'x'.repeat(582000)}),provenance_json:'{}',created_at:rAt};
 await execute(db,'INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)',...Object.values(row));
 await execute(db,'INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)','attempt'+n,day+'T04:01:00.000Z',day+'T04:03:00.000Z','published','daily',rAt,rAt,null);
 const hash=await sealSnapshot(row);await execute(db,'INSERT INTO macro_refresh_integrity_receipts VALUES(?,?,?,?,?,?,?,?)','attempt'+n,1,row.id,rAt,hash,priorId,priorHash,'committed');priorId='attempt'+n;priorHash=hash;
 if(n===0)at=rAt;
 }
 const current=await captureCurrentEdition(db,at,now);check(current.current&&current.rawReads===1&&current.state==='content-verified','current');
 let cursor=null,pages=0,count=0,bytes=0;
 do{const p=await captureHistoricalPage(db,now,cursor);check(p.complete&&p.counts.contentVerified===p.entries.length&&p.rawReads<=4,'page');count+=p.entries.length;bytes+=p.admittedBytes;pages++;cursor=p.next;check(pages<=7,'pagination');}while(cursor);
 check(count===28&&pages===7&&bytes>16000000,'total observed');
 await execute(db,'UPDATE macro_snapshots SET metrics_json=? WHERE requested_at=?',JSON.stringify({x:'y'.repeat(1900000)}),at);
 const over=await captureCurrentEdition(db,at,now);check(over.reason==='row-byte-limit'&&over.admittedBytes===0&&!over.current,'oversize');
 return Response.json({status:'PASS',runtime:'local D1',current:current.admittedBytes,historyBytes:bytes,pages,count,oversize:over.reason,synthetic:true});
 }catch(e){return Response.json({status:'FAIL',error:String(e)},{status:500})}
}};
`;
const mf=new Miniflare({modules:true,script:reader+'\nconst schema='+JSON.stringify(schema)+';\n'+worker,compatibilityDate:'2026-05-15',d1Databases:{DB:'brange-r93-synthetic'},host:'127.0.0.1',port:0,cf:false,telemetry:{enabled:false}});
try{const r=await mf.dispatchFetch('http://127.0.0.1/synthetic');const result=await r.json();console.log(JSON.stringify(result));assert.equal(result.status,'PASS');}finally{await mf.dispose();}
