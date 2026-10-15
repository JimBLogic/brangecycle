import type {Edition} from './economics/types';

export type JobHistoryRow={
 id:string; started_at:string; completed_at:string|null; status:string;
 snapshot_id:string|null; upstream_requests:number; payload_json:string|null;
};
export type EditionHistoryRow={id:string;committed_at:string;status:string};
export type LatestJob=JobHistoryRow&{last_verified_at:string|null};

export type CheckRecency='NO_SUCCESS'|'RECENT'|'WARNING'|'OVERDUE';
export type ComparisonReason='EVENTS'|'NO_EDITION'|'BASELINE_ONLY'|'NO_RECENT_VERIFICATION'|'UNCHANGED';

const HOUR=3600000;
export function verificationRecency(lastVerifiedAt:string|null,now=Date.now()):CheckRecency {
 if(!lastVerifiedAt)return 'NO_SUCCESS';
 const t=Date.parse(lastVerifiedAt);
 if(!Number.isFinite(t)||t>now+60000)return 'NO_SUCCESS';
 const age=now-t;
 return age>24*HOUR?'OVERDUE':age>18*HOUR?'WARNING':'RECENT';
}

export function comparisonReason(input:{
 editionCount:number; eventCount:number; lastVerifiedAt:string|null; now?:number;
}):ComparisonReason {
 if(input.editionCount<1)return 'NO_EDITION';
 if(input.eventCount>0)return 'EVENTS';
 if(input.editionCount===1)return 'BASELINE_ONLY';
 if(verificationRecency(input.lastVerifiedAt,input.now??Date.now())!=='RECENT')return 'NO_RECENT_VERIFICATION';
 return 'UNCHANGED';
}

export function lastJobSummary(run:JobHistoryRow|null):{unchanged:boolean|null;providerCount:number|null;failedCount:number|null} {
 if(!run?.payload_json)return {unchanged:null,providerCount:null,failedCount:null};
 try {
  const p=JSON.parse(run.payload_json) as Record<string,unknown>;
  const validCount=(v:unknown)=>Number.isInteger(v)&&typeof v==='number'&&v>=0?v:null;
  return {
   unchanged:typeof p.unchanged==='boolean'?p.unchanged:null,
   providerCount:validCount(p.providers),
   failedCount:validCount(p.failed)
  };
 } catch {return {unchanged:null,providerCount:null,failedCount:null};}
}

/** This is a storage/verification view, not a claim that a scheduler is active. */
export function scoreVerificationAge(edition:Edition|null,lastVerifiedAt:string|null,now=Date.now()){
 if(!edition)return null;
 const committed=Date.parse(edition.committedAt);
 const verified=lastVerifiedAt?Date.parse(lastVerifiedAt):NaN;
 const anchor=Number.isFinite(verified)&&verified<=now+60000&&verified>committed?verified:committed;
 return Number.isFinite(anchor)?now-anchor:null;
}
