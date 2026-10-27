import{productionDecision}from'../lib/production-refresh-policy.mjs';import{pathToFileURL}from'node:url';import{createInterface}from'node:readline';import{execFileSync}from'node:child_process';
const ORIGIN='https://brangecycle.jimblogic.chatgpt.site';
export async function runProductionRefresh({token,fetcher=fetch,now=new Date()}){
 const started=performance.now();
 if(!token)throw Error('OWNER_PRIVATE_SERVICE_ACCESS_REQUIRED');
 async function req(path,write=false){const r=await fetcher(ORIGIN+path,{method:write?'POST':'GET',headers:{'OAI-Sites-Authorization':'Bearer '+token,...(write?{'Content-Type':'application/json'}:{})},...(write?{body:'{"mode":"daily"}'}:{}),redirect:'error',signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error('HTTP_'+r.status);return r.json();}
 const before=await req('/api/health');if(before.service!=='BrangeCycle'||before.audience!=='owner-private')throw Error('WRONG_SERVICE');
 const decision=productionDecision(before,now);if(decision==='OUTSIDE_WINDOW')return{decision};
 const job=decision==='REFRESH'?await req('/api/jobs/check',true):null;
 if(job&&!['COMPLETED','IDEMPOTENT','RECOVERY_NOT_NEEDED'].includes(job.status))throw Error('REFRESH_NOT_VERIFIED_'+job.status);
 const after=await req('/api/health');if(productionDecision(after,new Date(now.getTime()+performance.now()-started))!=='VERIFY')throw Error('PERSISTED_CHECK_NOT_VERIFIED');
 const data=await req('/api/data'),again=await req('/api/health');
 if(data.id!==after.lastEdition?.id||data.contentHash!==after.lastEdition?.hash)throw Error('DATA_SNAPSHOT_MISMATCH');
 if(!after.lastEdition?.id||again.lastEdition?.id!==after.lastEdition.id||again.lastCompletedCheck?.id!==after.lastCompletedCheck?.id)throw Error('UNSTABLE_READBACK');
 return{decision,job,checkedAt:again.servedAt,snapshotId:again.lastEdition.id,coverage:again.lastEdition.coverage,readbackStable:true,schedulerVerified:again.schedulerVerified,economicStates:again.operations?.series?.map(s=>({key:s.key,observedAt:s.observedAt,state:s.observationState})),dataAvailable:!!data};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){if(process.stdin.isTTY)execFileSync('stty',['-echo'],{stdio:'inherit'});console.log('Ready for scoped Site access JSON on hidden stdin.');const rl=createInterface({input:process.stdin});const c=await new Promise(r=>rl.once('line',l=>r(JSON.parse(l))));rl.close();console.log(JSON.stringify(await runProductionRefresh(c)));}
