import {BY_KEY,MODEL_VERSION,POLICY_VERSION} from './registry';
import {calculateBrangeCycleModel as referenceModel} from './engine';
import type {Edition,Intake,Observation,Point,ModelResult,ProviderCheck} from './types';
export async function sha256(value:string|Uint8Array){const b=typeof value==='string'?new TextEncoder().encode(value):value;return [...new Uint8Array(await crypto.subtle.digest('SHA-256',b as BufferSource))].map(x=>x.toString(16).padStart(2,'0')).join('');}
export function canonical(value:unknown):string{if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';if(value&&typeof value==='object')return '{'+Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+':'+canonical(v)).join(',')+'}';return JSON.stringify(value);}
export function period(date:string,freq:string){const [y,m]=date.split('-').map(Number);if(freq==='monthly')return {periodStart:`${date.slice(0,7)}-01`,periodEnd:new Date(Date.UTC(y,m,0)).toISOString().slice(0,10)};if(freq==='quarterly'){const q=Math.floor((m-1)/3)*3;return {periodStart:`${y}-${String(q+1).padStart(2,'0')}-01`,periodEnd:new Date(Date.UTC(y,q+3,0)).toISOString().slice(0,10)};}return {periodStart:date,periodEnd:date};}
export function ageStatus(o:Observation,now=Date.now()):Observation['freshnessStatus']{if(o.value===null)return 'UNAVAILABLE';const def=BY_KEY[o.seriesId];const days=(now-Date.parse(o.observationDate))/864e5;if(!def||days>def.maxAgeDays)return 'STALE';if(o.errorCode)return 'OLD';return 'CURRENT';}
export function validPoints(points:Point[],key:string,now=Date.now()){const d=BY_KEY[key];const seen=new Map<string,number>();for(const p of points){const t=Date.parse(p.date);if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==p.date||t>now||!Number.isFinite(p.value)||p.value<d.min||p.value>d.max)throw new Error(`INVALID_OBSERVATION:${key}`);seen.set(p.date,p.value);}return [...seen].sort(([a],[b])=>a.localeCompare(b)).map(([date,value])=>({date,value}));}
export async function makeEdition(intake:Intake,previous:Edition|null):Promise<Edition>{
 const observations:Record<string,Observation>={};const series:Record<string,Point[]>={};
 for(const [key,d] of Object.entries(BY_KEY)){
  const candidate=intake.series[key]??[];const prev=previous?.series[key]??[];
  const success=candidate.length>0;const oldWins=prev.length>0&&(prev.at(-1)!.date>(candidate.at(-1)?.date??''));
  const usable=success&&!oldWins;series[key]=usable?validPoints([...prev,...candidate],key):prev;
  const latest=series[key].at(-1);const prior=previous?.observations[key];
  const providerId=usable?intake.providers[key]??'unavailable':prior?.providerId??'unavailable';
  const version=await sha256(canonical({key,date:latest?.date,value:latest?.value,providerId}));
  const o:Observation={seriesId:key,providerId,providerSeriesId:d.id,sourceUrl:d.sourceUrl,licenseNote:d.download?'Original provider attribution required; rights reviewed separately from code.':'Third-party rights; CSV redistribution disabled pending clearance.',value:latest?.value??null,unit:d.unit,frequency:d.frequency,...period(latest?.date??intake.checkedAt.slice(0,10),d.frequency),observationDate:latest?.date??'',releasedAt:null,checkedAt:intake.checkedAt,lastSuccessfulCheckAt:usable?intake.checkedAt:prior?.lastSuccessfulCheckAt??null,fetchedAt:usable?intake.checkedAt:prior?.fetchedAt??null,validatedAt:usable?intake.checkedAt:prior?.validatedAt??null,vintageId:version,revisionOf:prior&&prior.observationDate===latest?.date&&prior.value!==latest?.value?prior.vintageId:null,validationStatus:latest?'VALID':'MISSING',freshnessStatus:'UNAVAILABLE',fallbackRole:usable?(providerId==='fred-csv'||key==='gold'||key==='bitcoin'?'PRIMARY':'EQUIVALENT_BACKUP'):'LAST_KNOWN_GOOD',errorCode:usable?null:latest?'SOURCE_ERROR':'MISSING'};
  o.freshnessStatus=ageStatus(o);observations[key]=o;
 }
 if(intake.series.treasuryDebt?.length)series.treasuryDebt=intake.series.treasuryDebt;
 else if(previous?.series.treasuryDebt?.length)series.treasuryDebt=previous.series.treasuryDebt;
 const model=referenceModel(series,series.treasuryDebt??[],series.bitcoin??[],intake.quote.price) as ModelResult;
 const economic={schemaVersion:'brangecycle-1.0',modelVersion:MODEL_VERSION,sourcePolicyVersion:POLICY_VERSION,series,values:Object.fromEntries(Object.entries(observations).map(([k,o])=>[k,{value:o.value,date:o.observationDate,provider:o.providerId}])),model};
 const contentHash=await sha256(canonical(economic));
 return {id:`bc-${contentHash.slice(0,24)}`,schemaVersion:'brangecycle-1.0',modelVersion:MODEL_VERSION,sourcePolicyVersion:POLICY_VERSION,checkedAt:intake.checkedAt,committedAt:new Date().toISOString(),effectiveAsOf:Object.values(observations).filter(o=>o.value!==null).map(o=>o.observationDate).sort().at(-1)??'',contentHash,inputsCoverage:{available:model.modelInputsAvailable,total:model.modelInputsTotal,usableWeight:model.availableWeight},status:model.modelStatus.toUpperCase() as Edition['status'],observations,series,model,sourceChecks:intake.checks.map(c=>c.id),events:[],previousSnapshotId:previous?.id??null};
}
/** Verification-window expiry is independent from the original observation cadence. */
export function verificationWindowExpired(committedAt:string,now:number,lastVerifiedCheckAt:string|null=null):boolean{
 const committedMs=Date.parse(committedAt);
 const verifiedMs=lastVerifiedCheckAt?Date.parse(lastVerifiedCheckAt):NaN;
 const freshestMs=Number.isFinite(verifiedMs)&&verifiedMs<=now+60000&&verifiedMs>committedMs?verifiedMs:committedMs;
 return !Number.isFinite(freshestMs)||now-freshestMs>36*36e5;
}
export function serveEdition(edition:Edition|null,now=Date.now(),lastVerifiedCheckAt:string|null=null):Edition|null{
 if(!edition)return null;
 // A successful no-change verification extends the validity window WITHOUT creating or rewriting an edition.
 // A failed or degraded check must never be passed as lastVerifiedCheckAt.
 const expired=verificationWindowExpired(edition.committedAt,now,lastVerifiedCheckAt);
 const observations=Object.fromEntries(Object.entries(edition.observations).map(([k,o])=>[k,{...o,freshnessStatus:ageStatus(o,now)}]));
 if(expired)return {...edition,observations,status:'WITHHELD',model:{...edition.model,modelStatus:'withheld',scores:Object.fromEntries(Object.keys(edition.model.scores).map(k=>[k,null]))}};
 // Remove a signal if its input has aged out since commit, retaining the immutable stored result.
 const newlyStale=Object.entries(observations).some(([key,o])=>o.freshnessStatus==='STALE'&&edition.observations[key].freshnessStatus!=='STALE');
 const model=newlyStale?referenceModel(edition.series,edition.series.treasuryDebt??[],edition.series.bitcoin??[],null) as ModelResult:edition.model;
 return {...edition,observations,status:model.modelStatus.toUpperCase() as Edition['status'],model};
}
export function applyChecks(edition:Edition|null,checks:ProviderCheck[]):Edition|null{if(!edition)return null;const observations=Object.fromEntries(Object.entries(edition.observations).map(([key,o])=>{const latest=checks.filter(c=>c.providerId==='observation:'+key).sort((a,b)=>b.checkedAt.localeCompare(a.checkedAt))[0];if(!latest||latest.checkedAt<o.checkedAt)return [key,o];const next={...o,checkedAt:latest.checkedAt,lastSuccessfulCheckAt:latest.success&&o.fallbackRole!=='LAST_KNOWN_GOOD'?latest.checkedAt:o.lastSuccessfulCheckAt,errorCode:latest.success&&o.fallbackRole!=='LAST_KNOWN_GOOD'?null:'SOURCE_ERROR'};next.freshnessStatus=ageStatus(next);return [key,next];}));return {...edition,observations};}
