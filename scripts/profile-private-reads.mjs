import {execFileSync} from 'node:child_process';
import {createInterface} from 'node:readline';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
if(process.stdin.isTTY)execFileSync('stty',['-echo'],{stdio:'inherit'});
console.log('Ready for private Site access JSON on stdin (input is hidden).');
const rl=createInterface({input:process.stdin});
const config=await new Promise(r=>rl.once('line',l=>r(JSON.parse(l))));rl.close();
const origin=new URL(config.origin).origin;
assert.equal(origin,'https://brangecycle.jimblogic.chatgpt.site');
const output=process.argv[2]??'evidence/read-profile.json';
assert.match(output,/^evidence\/[a-z-]+\.json$/);
async function read(path){const start=performance.now();const r=await fetch(origin+path,{headers:{'OAI-Sites-Authorization':'Bearer '+config.token},redirect:'error'});const ttfb=performance.now()-start;const bytes=(await r.arrayBuffer()).byteLength;return {status:r.status,ttfbMs:ttfb,totalMs:performance.now()-start,bytes,serverTiming:r.headers.get('server-timing')};}
const groups=[];
for(const concurrency of [1,10,100])for(const path of ['/robots.txt','/api/data']){
 const samples=await Promise.all(Array.from({length:concurrency},()=>read(path)));
 const durations=samples.map(x=>x.totalMs).sort((a,b)=>a-b);
 const group={path,concurrency,p50Ms:durations[Math.ceil(durations.length*.5)-1],p95Ms:durations[Math.ceil(durations.length*.95)-1],samples};groups.push(group);
 console.log(JSON.stringify({path,concurrency,p50Ms:group.p50Ms,p95Ms:group.p95Ms,passed:samples.every(x=>x.status===200)}));
}
await writeFile(output,JSON.stringify({timestamp:new Date().toISOString(),origin,scope:'Synthetic HTTP from this development region, including private dispatcher/network; server-timing app covers handler until headers, not transport or streamed body. Not browser or field CWV.',groups},null,2));
process.exit(groups.every(g=>g.samples.every(x=>x.status===200))?0:1);
