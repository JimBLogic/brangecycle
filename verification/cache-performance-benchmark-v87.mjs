// Run from the checked-out sites-current directory with pinned dependencies:
// node --import ./tests/loader.mjs path/to/benchmark.mjs baseline small
// node --import ./tests/loader.mjs path/to/benchmark.mjs candidate large
// Entirely synthetic D1; no production provider requests, no hosted-data reset.
// Local timing diagnostics only, not a production SLA; 8 cold, 10/20 warm & concurrent.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=process.cwd(),abs=p=>pathToFileURL(p).href,sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const label=process.argv[2],size=process.argv[3];
assert.ok(['baseline','candidate'].includes(label)&&['small','large'].includes(size),'usage: baseline|candidate small|large');
const large=size==='large';
globalThis.__brangeTestEnv={};
let providerCalls=0;globalThis.fetch=async()=>{providerCalls++;throw Error('offline benchmark provider request blocked');};
const {LocalD1}=await import(abs(root+'/tests/d1-adapter.mjs'));
const {referenceCalculation}=await import(abs(root+'/vendor/abcm/model.ts'));
const {SOURCE_POLICY_VERSION}=await import(abs(root+'/lib/macro-core/lib/snapshot-policy.mjs'));
const {GET:homeGET}=await import(abs(root+'/app/api/data/route.ts'));
const {GET:macroGET}=await import(abs(root+'/app/api/macro/data/route.ts'));
const smallPath='tests/fixtures/abcm-shared-1.5.json',largePath='evidence/history-lab/public-edition-20261228.json.gz';
const raw=JSON.parse(readFileSync(smallPath,'utf8'));
if(large){const pinned=JSON.parse(gunzipSync(readFileSync(largePath)));raw.series={...Object.fromEntries(Object.keys(raw.series).map(k=>[k,[]])),...pinned.series};raw.requestedAt=pinned.editionAt;}
const fixturePath=large?largePath:smallPath,expectedScore=large?51:52,expectedCoverage=large?.87:.72,concurrency=large?10:20;
const saved=raw.requestedAt,clock=Date.parse(saved),stamp=ms=>new Date(clock+ms).toISOString();
Date.now=()=>clock+3600000;
const native=referenceCalculation(raw.series,raw.series.treasuryDebt??[],[],null,clock).model;
const freshness=raw.freshness.filter(f=>raw.series[f.key]?.length).map(f=>({...f,observedAt:raw.series[f.key].at(-1).date}));
const snapshot=[ 'fixture',saved,'daily',native.regime,JSON.stringify(native.scores),JSON.stringify({series:raw.series,latest:Object.fromEntries(Object.entries(raw.series).map(([k,p])=>[k,p.at(-1)])),freshness,bitcoin:{}}),JSON.stringify({...native,sourcePolicyVersion:SOURCE_POLICY_VERSION,persistence:'ready'}),saved];
const routes={home:[homeGET,'/api/data'],macro:[macroGET,'/api/macro/data']};
function makeDb(){const db=globalThis.__brangeTestEnv.DB=new LocalD1(); db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run(...snapshot);db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('proof',stamp(-60000),stamp(60000),'published','daily',saved,saved,null);
 const prepare=db.prepare.bind(db);db.nativeWriteStatements=0;
 db.prepare=sql=>{const statement=prepare(sql),run=statement.run.bind(statement);statement.run=async()=>{if(/\bmacro_(snapshots|refresh_attempts|refresh_control)\b/i.test(sql))db.nativeWriteStatements++;return run();};return statement;};
 return db;}
function counts(db){return ['macro_snapshots','macro_refresh_attempts','macro_refresh_control'].map(t=>db.db.prepare('SELECT * FROM '+t+' ORDER BY id').all())}
async function request(which){const [get,path]=routes[which];const start=performance.now();const response=await get(new Request('https://fixture.invalid'+path));const x=await response.json();const ms=performance.now()-start;assert.equal(response.status,200);assert.equal(x.model?.scores.composite??x.derived?.scores.composite,expectedScore);assert.equal(x.inputsCoverage?.usableWeight??x.provenance?.availableWeight,expectedCoverage);return ms;}
function stats(a){const b=[...a].sort((a,b)=>a-b),q=f=>b[Math.min(b.length-1,Math.ceil(b.length*f)-1)];return {n:b.length,min:+b[0].toFixed(2),p50:+q(.5).toFixed(2),p95:+q(.95).toFixed(2),max:+b.at(-1).toFixed(2),mean:+(b.reduce((a,b)=>a+b)/b.length).toFixed(2)};}
async function batch(db,kind,n=1,concurrent=false){const state=counts(db),r=db.reads,w=db.writes,t=performance.now();const times=concurrent?await Promise.all(Array.from({length:n},()=>request(kind))):await (async()=>{const a=[];for(let i=0;i<n;i++)a.push(await request(kind));return a;})();assert.deepEqual(counts(db),state);assert.equal(db.nativeWriteStatements,0);return {stats:stats(times),times,reads:db.reads-r,derivedWrites:db.writes-w,wallMs:+(performance.now()-t).toFixed(2)}}
const outputs={label,head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),node:process.version,fixture:{path:fixturePath,sha256:sha(readFileSync(fixturePath)),metadataFixtureSha256:sha(readFileSync(smallPath)),observations:Object.values(raw.series).reduce((n,p)=>n+p.length,0),expectedScore,expectedCoverage},sourceHashes:Object.fromEntries(['lib/macro-core/lib/series-quality.mjs','lib/shared-source.ts','lib/macro-core/app/api/data/route.ts','app/api/data/route.ts','app/api/macro/data/route.ts','lib/public-reliability.ts','lib/http.ts','lib/public-release.ts'].map(p=>[p,sha(readFileSync(p))])),calls:{}};
for(const kind of Object.keys(routes)){
 // priming JIT only, excluded from sample
 {const db=makeDb();await request(kind);db.close();}
 const times=[],reads=[],writes=[];for(let i=0;i<8;i++){const db=makeDb();const b=await batch(db,kind);times.push(...b.times);reads.push(b.reads);writes.push(b.derivedWrites);db.close();}
 const cold={stats:stats(times),readsPerRequest:reads,derivedWritesPerRequest:writes};
 const db=makeDb();await request(kind);const warm=await batch(db,kind,concurrency,false);delete warm.times;
 const concurrentWarm=await batch(db,kind,concurrency,true);delete concurrentWarm.times;db.close();
 const concurrentDb=makeDb();const concurrentCold=await batch(concurrentDb,kind,concurrency,true);delete concurrentCold.times;concurrentDb.close();
 outputs.calls[kind]={cold,warm,concurrentCold,concurrentWarm};
}
assert.equal(providerCalls,0);outputs.providerCalls=providerCalls;outputs.nativeWriteStatements=0;outputs.nativeRowsUnchanged=true;outputs.scope='In-memory SQLite fixture, single Node process; database calls immediate, no network/production SLA';console.log(JSON.stringify(outputs,null,2));
