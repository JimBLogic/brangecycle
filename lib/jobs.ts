import {VERSION} from './economics/registry';
import {Store} from '../db/store';
import {collectIntake,collectQuote,Transport} from './economics/providers';
import {makeEdition} from './economics/integrity';
import {diffEditions} from './economics/changes';
import {dailyKey} from './economics/clock';
export async function checkEconomy(store:Store,key=dailyKey(),fetcher:typeof fetch=fetch){
 key=key+':'+VERSION;
 const last=await store.lastRun();if(key.startsWith('daily:')&&!key.includes(':main:')&&last?.status==='COMPLETED'&&last.last_verified_at&&Date.now()-Date.parse(last.last_verified_at)<24*36e5)return {status:'RECOVERY_NOT_NEEDED',snapshotId:last.snapshot_id,runId:key};
 const done=await store.completed(key);if(done)return {status:'IDEMPOTENT',snapshotId:done.snapshot_id,runId:key};
 const lease=await store.lease('macro');if(!lease)return {status:'BUSY',runId:key};
 let t:Transport|undefined;
 try{
  const repeated=await store.completed(key);if(repeated)return {status:'IDEMPOTENT',snapshotId:repeated.snapshot_id,runId:key};
  await store.begin(key);const previous=await store.latest();
  const historical=await store.providerChecks();const circuits:Record<string,{failures:number;checkedAt:string}>={};
  for(const c of historical){const state=circuits[c.providerId];if(!state)circuits[c.providerId]={failures:c.success?0:1,checkedAt:c.checkedAt};else if(state.failures>0&&!c.success)state.failures++;else if(c.success)state.failures=0;}
  t=new Transport(fetcher,32,circuits);const intake=await collectIntake(t);const candidate=await makeEdition(intake,previous);
  const any=Object.values(candidate.observations).some(o=>o.value!==null);const changed=any&&candidate.contentHash!==previous?.contentHash;
  if(changed)candidate.events=diffEditions(previous,candidate);
  const healthy=intake.checks.filter(c=>c.providerId.startsWith('observation:')).every(c=>c.success);
  await store.commit(key,lease,changed?candidate:null,intake.checks,t.attempts,healthy?'COMPLETED':'DEGRADED');
  await store.persistQuote(intake.quote);if(changed&&candidate.events.some(e=>e.importance>=60))await store.saveDraft(candidate);
  return {status:healthy?'COMPLETED':'DEGRADED',runId:key,snapshotId:changed?candidate.id:previous?.id??null,changed,requests:t.attempts,providerErrors:intake.checks.filter(c=>!c.success).map(c=>({provider:c.providerId,error:c.errorCode})),modelStatus:candidate.status};
 }catch(e){if(t)await store.commit(key,lease,null,t.checks,t.attempts,'FAILED').catch(()=>{});throw e;}
 finally{await store.release('macro',lease.owner,lease.fence);}
}
export async function checkBitcoin(store:Store){const current=await store.quote();if(current&&Date.now()-Date.parse(current.checkedAt)<60e3)return {status:'CACHED',quote:current};const lease=await store.lease('bitcoin',30e3);if(!lease)return {status:'BUSY',quote:current};try{const q=await collectQuote();if(q.price!==null)await store.persistQuote(q);return {status:q.price===null?'DEGRADED':'COMPLETED',quote:q.price!==null?q:current};}finally{await store.release('bitcoin',lease.owner,lease.fence);}}
