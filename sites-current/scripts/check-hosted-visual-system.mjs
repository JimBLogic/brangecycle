import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createInterface} from 'node:readline';
import vm from 'node:vm';
if(process.stdin.isTTY)execFileSync('stty',['-echo'],{stdio:'inherit'});
console.log('Ready for private brand/theme JSON on stdin (input is hidden).');
const rl=createInterface({input:process.stdin}),config=await new Promise(r=>rl.once('line',l=>r(JSON.parse(l))));rl.close();
assert.equal(new URL(config.origin).hostname,'brangecycle.jimblogic.chatgpt.site');
const headers={'OAI-Sites-Authorization':'Bearer '+config.token},checks=[],startedAt=new Date().toISOString();let health;
async function req(path,extra={}){let url=config.origin+path;for(let i=0;i<3;i++){const r=await fetch(url,{headers:{...headers,...extra},redirect:'manual',signal:AbortSignal.timeout(25000)});if([301,302,303,307,308].includes(r.status)){const next=new URL(r.headers.get('location'),url);assert.equal(next.origin,new URL(config.origin).origin);await r.body?.cancel();url=next.href;continue;}return r;}throw new Error('Redirect limit');}
async function check(name,fn){if(config.only&&!config.only.includes(name))return;try{const detail=await fn();checks.push({name,status:'PASS',detail});console.log('PASS '+name);}catch(e){checks.push({name,status:'FAIL',error:e.message});console.log('FAIL '+name+': '+e.message);}}
await check('Owner-private boundary',async()=>{const r=await fetch(config.origin+'/api/data',{redirect:'manual',signal:AbortSignal.timeout(25000)});assert.ok([301,302,303,307,308,401,403].includes(r.status));await r.body?.cancel();return {unauthenticatedStatus:r.status};});
await check('Independent healthy database',async()=>{const r=await req('/api/health');assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');health=await r.json();assert.equal(health.service,'BrangeCycle');assert.equal(health.components.database,'READY');return {edition:health.lastEdition.id};});
const styles=new Set();
function verifyHostedTheme(html){
 const head=html.slice(0,html.indexOf('<body'));
 const bootstrap=[...head.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(source=>source.includes('themePreference')&&source.includes('brangecycle:theme'));
 assert.ok(bootstrap,'Theme bootstrap must run in the head');
 assert.ok(head.includes('data-theme="dark"')&&head.includes('data-theme-preference="default"'));
 for(const saved of [null,'auto','light','dark'])for(const blocked of [false,true]){
  const document={documentElement:{dataset:{theme:'dark',themePreference:'default'}}};
  const localStorage={getItem:()=>{if(blocked)throw new Error('Storage blocked');return saved;}};
  const window={matchMedia:()=>{throw new Error('Theme must not depend on browser preference');}};
  vm.runInNewContext(bootstrap,{document,localStorage,window},{timeout:1000});
  const explicit=!blocked&&(saved==='light'||saved==='dark');
  assert.equal(document.documentElement.dataset.theme,explicit?saved:'dark');
  assert.equal(document.documentElement.dataset.themePreference,explicit?'explicit':'default');
 }
}
for(const locale of ['es','en'])await check('Joined accessible wordmark and theme bootstrap in '+locale,async()=>{const r=await req('/'+locale+'/');assert.equal(r.status,200);const html=await r.text();assert.ok(html.includes('lang="'+locale+'"'));assert.ok(html.includes('/favicon-v4.svg'));assert.ok(html.includes('/og-'+locale+'-v4.png'));assert.ok(html.includes('class="brand-word" aria-hidden="true"><span class="orange">range</span>Cycle'));assert.ok((html.match(/aria-label="BrangeCycle"/g)||[]).length>=2);assert.ok(html.includes('stroke-width="10"'));assert.ok(html.includes('fill="#F8F7F3"'));assert.ok(html.indexOf('themePreference')<html.indexOf('<body'));verifyHostedTheme(html);assert.ok(html.includes('class="theme-sun"')&&html.includes('class="theme-moon"'));for(const m of html.matchAll(/href="([^"<>]+\.css(?:\?[^"<>]*)?)"/g))if(m[1].startsWith('/'))styles.add(m[1]);assert.ok(styles.size>0);return {locale,serverRendered:true};});
await check('Hosted CSS defaults to dark with an explicit light theme and compact logo spacing',async()=>{const bodies=await Promise.all([...styles].map(async path=>{const r=await req(path);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/text\/css/);return r.text();}));const css=bodies.join('\n');assert.ok(!css.includes('prefers-color-scheme'));assert.match(css,/data-theme=light/);assert.ok(css.includes('--theme-sun'));assert.match(css,/--orange\s*:\s*#ad4900/i);assert.match(css,/\.brand\{[^}]*gap:0/);assert.ok(css.includes('--theme-duration'));assert.match(css,/--theme-duration\s*:\s*(160ms|(?:0?\.)16s)/);return {stylesheets:styles.size};});
await check('Eight v4 identity resources match their hashes and native MIME',async()=>{const identity=JSON.parse(await readFile('assets/brand-identity-v4.json'));const queue=identity.assets.slice();let count=0;await Promise.all(Array.from({length:4},async()=>{while(queue.length){const asset=queue.shift();const r=await req(asset.path.slice('public'.length));assert.equal(r.status,200);assert.match(r.headers.get('content-type'),asset.path.endsWith('.svg')?/image\/svg\+xml/:/image\/png/);const bytes=Buffer.from(await r.arrayBuffer());assert.equal(bytes.length,asset.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);count++;}}));assert.equal(count,8);return {resources:count};});
for(const route of ['/es/aprender','/es/aprender/austrian','/es/aprender/bitcoin','/es/senales','/es/ciclo','/es/bitcoin','/es/sobre','/es/estado-datos','/en/data-status'])await check('Section '+route,async()=>{const r=await req(route);assert.equal(r.status,200);const html=await r.text();assert.ok(html.includes('<h1'));return {route};});
await check('Active artwork bytes and MIME',async()=>{const report=JSON.parse(await readFile('evidence/visual-system-assets.json'));const queue=report.assets.filter(a=>a.width===(['mini','emblem','card'].includes(a.placement)?160:480));let count=0;await Promise.all(Array.from({length:4},async()=>{while(queue.length){const a=queue.shift(),r=await req(a.path.slice(6));assert.equal(r.status,200);assert.match(r.headers.get('content-type'),a.format==='avif'?/image\/avif/:/image\/jpeg/);const bytes=Buffer.from(await r.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);count++;}}));return {resources:count};});
await check('Read-only data and conditional 304 remain intact',async()=>{const r=await req('/api/data');assert.equal(r.status,200);const edition=await r.json();assert.equal(edition.id,health.lastEdition.id);assert.equal(Object.keys(edition.observations).length,20);const cached=await req('/api/data',{'If-None-Match':r.headers.get('etag')});assert.equal(cached.status,304);assert.equal(await cached.text(),'');return {edition:edition.id,observations:20};});
await check('Theme/brand readback leaves macro check unchanged',async()=>{const after=await (await req('/api/health')).json();assert.equal(after.lastEdition.id,health.lastEdition.id);assert.equal(after.lastCompletedCheck.completed_at,health.lastCompletedCheck.completed_at);assert.equal(after.lastCompletedCheck.upstream_requests,health.lastCompletedCheck.upstream_requests);return {unchanged:true};});
if(config.only){const previous=JSON.parse(await readFile('evidence/hosted-visual-system.json'));assert.equal(previous.sourceCommit,config.sourceCommit);checks.unshift(...previous.checks.filter(c=>!config.only.includes(c.name)));}
const report={startedAt,completedAt:new Date().toISOString(),scope:'HTTP SSR, CSS and exact asset bytes; no browser execution or browser visual QA',origin:config.origin,sourceCommit:config.sourceCommit,workerHash:config.workerHash,deployment:config.deployment,checks,passed:checks.filter(c=>c.status==='PASS').length,failed:checks.filter(c=>c.status==='FAIL').length};
await writeFile('evidence/hosted-visual-system.json',JSON.stringify(report,null,2));console.log(JSON.stringify({passed:report.passed,failed:report.failed}));process.exit(report.failed?1:0);
