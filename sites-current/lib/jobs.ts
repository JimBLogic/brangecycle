import {VERSION} from './economics/registry';
import {Store} from '../db/store';
import {collectIntake,collectQuote,Transport} from './economics/providers';
import {makeEdition,classifyEditionChange} from './economics/integrity';
import {diffEditions} from './economics/changes';
import {dailyKey} from './economics/clock';
export async function checkEconomy(store:Store,key=dailyKey(),fetcher:typeof fetch=fetch){
 key=key+':'+VERSION;
 const history=await store.operationalHistory(),last=history.success as {status:string;completed_at:string;snapshot_id:string}|null;if(key.startsWith('daily:')&&!key.includes(':main:')&&last?.status==='COMPLETED'&&Date.now()-Date.parse(last.completed_at)<24*36e5)return {status:'RECOVERY_NOT_NEEDED',snapshotId:last.snapshot_id,runId:key};
 const done=await store.completed(key);if(done)return {status:'IDEMPOTENT',snapshotId:done.snapshot_id,runId:key};
 const lease=await store.lease('macro');if(!lease)return {status:'BUSY',runId:key};
 let t:Transport|undefined;
 try{
  const repeated=await store.completed(key);if(repeated)return {status:'IDEMPOTENT',snapshotId:repeated.snapshot_id,runId:key};
  await store.begin(key);const previous=await store.latest();
  const historical=await store.providerChecks();const circuits:Record<string,{failures:number;checkedAt:string}>={};
  for(const c of historical){const state=circuits[c.providerId];if(!state)circuits[c.providerId]={failures:c.success?0:1,checkedAt:c.checkedAt};else if(state.failures>0&&!c.success)state.failures++;else if(c.success)state.failures=0;}
  t=new Transport(fetcher,32,circuits);const intake=await collectIntake(t);const candidate=await makeEdition(intake,previous);
  for(const c of intake.checks.filter(c=>c.providerId.startsWith('observation:'))){const o=candidate.observations[c.seriesKeys[0]];if(c.success&&o?.fallbackRole==='LAST_KNOWN_GOOD'){c.success=false;c.errorCode='REGRESSIVE_SOURCE';}}
  const any=Object.values(candidate.observations).some(o=>o.value!==null);const changeTypes=classifyEditionChange(previous,candidate);const changed=any&&changeTypes.some(t=>['INITIAL_BASELINE','ECONOMIC_OBSERVATION_CHANGE','HISTORICAL_REVISION','MODEL_POLICY_CHANGE'].includes(t));
  if(changed)candidate.events=diffEditions(previous,candidate);
  const observations=intake.checks.filter(c=>c.providerId.startsWith('observation:'));const healthy=observations.length===20&&observations.every(c=>c.success&&c.bodyHash);
  await store.commit(key,lease,changed?candidate:null,intake.checks,t.attempts,healthy?'COMPLETED':'DEGRADED',changeTypes);
  await store.persistQuote(intake.quote);if(changed&&candidate.events.some(e=>e.importance>=60))await store.saveDraft(candidate);
  return {status:healthy?'COMPLETED':'DEGRADED',runId:key,snapshotId:changed?candidate.id:previous?.id??null,changed,changeTypes,requests:t.attempts,providerErrors:intake.checks.filter(c=>!c.success).map(c=>({provider:c.providerId,error:c.errorCode})),modelStatus:candidate.status};
 }catch(e){await store.commit(key,lease,null,t?.checks??[],t?.attempts??0,'FAILED').catch(()=>{});throw e;}
 finally{await store.release('macro',lease.owner,lease.fence);}
}
export async function checkBitcoin(store:Store){const current=await store.quote();if(current&&Date.now()-Date.parse(current.checkedAt)<60e3)return {status:'CACHED',quote:current};const lease=await store.lease('bitcoin',30e3);if(!lease)return {status:'BUSY',quote:current};try{const q=await collectQuote();if(q.price!==null)await store.persistQuote(q);return {status:q.price===null?'DEGRADED':'COMPLETED',quote:q.price!==null?q:current};}finally{await store.release('bitcoin',lease.owner,lease.fence);}}
