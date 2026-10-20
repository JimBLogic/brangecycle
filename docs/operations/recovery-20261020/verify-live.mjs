import assert from 'node:assert/strict';
import {createInterface} from 'node:readline';
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
if(process.stdin.isTTY)execFileSync('stty',['-echo'],{stdio:'inherit'});
console.log('Ready for private BrangeCycle verification on hidden stdin.');
const rl=createInterface({input:process.stdin});
const auth=await new Promise(resolve=>rl.once('line',s=>resolve(JSON.parse(s))));rl.close();
const origin='https://brangecycle.jimblogic.chatgpt.site';
async function request(path,method='GET'){
 const response=await fetch(origin+path,{method,headers:{'OAI-Sites-Authorization':'Bearer '+auth.token,...(method==='POST'?{'Content-Type':'application/json'}:{})},...(method==='POST'?{body:JSON.stringify({mode:'daily'})}:{}),redirect:'error',signal:AbortSignal.timeout(60000)});
 assert.equal(response.status,200,path);return response.json();
}
const before=await request('/api/health'),data=await request('/api/data');
assert.equal(before.components.sourceCheck,'RECENT');assert.equal(data.status,'PROVISIONAL');
assert.equal(data.id,before.lastEdition.id);assert.equal(data.id,'bc-c9a8f64883be6bc4a0d04c51');
assert.equal(Object.values(data.observations).filter(o=>typeof o.value==='number'&&Number.isFinite(o.value)).length,20);
assert.equal(data.inputsCoverage.available,12);assert.equal(data.inputsCoverage.total,14);
const repeat=await request('/api/jobs/check','POST');
assert.ok(['RECOVERY_NOT_NEEDED','IDEMPOTENT'].includes(repeat.status));
const health=await request('/api/health'),again=await request('/api/data');
assert.equal(health.lastCompletedCheck.id,before.lastCompletedCheck.id);
assert.equal(again.id,data.id);assert.equal(health.macroUpstreamRequestsForThisRead,0);
const denied=await fetch(origin+'/api/health',{redirect:'manual',signal:AbortSignal.timeout(60000)});
assert.ok([302,303,307,308,401,403].includes(denied.status),'private boundary');await denied.body?.cancel();
const proof={checkedAt:new Date().toISOString(),sourceCommit:'78a7224fc921dd2e04fa5a97c210b3236f500338',siteVersion:22,audience:'owner-private',edition:{id:data.id,hash:data.contentHash,committedAt:data.committedAt,status:data.status,coverage:data.inputsCoverage},verification:{series:20,expected:20,sourceCheck:health.components.sourceCheck,lastRun:health.lastCompletedCheck.id,completedAt:health.lastCompletedCheck.completed_at,requests:health.lastCompletedCheck.upstream_requests},repeat:{status:repeat.status,editionUnchanged:again.id===data.id,jobUnchanged:health.lastCompletedCheck.id===before.lastCompletedCheck.id},privateBoundary:{unauthenticatedStatus:denied.status},limitations:{autonomousTrigger:'NOT_ACTIVATED',branchProtection:'NOT_ACTIVATED'}};
await writeFile(new URL('./recovery-20261020.json',import.meta.url),JSON.stringify(proof,null,2)+'\n');
console.log(JSON.stringify(proof));process.exit(0);
