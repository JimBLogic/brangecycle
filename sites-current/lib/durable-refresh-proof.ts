import {madridRefreshWindow,nextMadridRefreshWindow} from './macro-core/lib/daily-refresh.mjs';
export type RefreshProofRow={started_at?:unknown;finished_at?:unknown;provider_checked_at?:unknown;snapshot_at?:unknown;outcome?:unknown;mode?:unknown;snapshot_exists?:unknown};
export type RefreshOutcome='published'|'unchanged';
// Legacy receipt identity is a timestamp, not a row ID or content hash.
// All readers must require one retained row and a canonical creation time
// between its edition timestamp and completion; unchanged receipts must already
// refer to a row saved by the provider check. This detects duplicate rows
// and observable postdated replacements, but not same-clock content changes.
// Correlated subquery: the attempt table must be aliased as a.
export const DURABLE_SNAPSHOT_REFERENCE_SQL = `(SELECT CASE WHEN COUNT(*)=1
 AND MAX(s.created_at)>=a.snapshot_at AND MAX(s.created_at)<=a.finished_at
 AND (a.outcome<>'unchanged' OR MAX(s.created_at)<=a.provider_checked_at)
 AND MAX(s.created_at)=strftime('%Y-%m-%dT%H:%M:%fZ',MAX(s.created_at))
 THEN 1 ELSE 0 END FROM macro_snapshots s WHERE s.requested_at=a.snapshot_at) AS snapshot_exists`;

export function canonicalRefreshStamp(value:unknown):number|null{
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value))return null;
 const n=Date.parse(value);
 return Number.isFinite(n)&&new Date(n).toISOString()===value?n:null;
}
// A saved timestamp alone is not verification. Current readers use the
// exact durable provider-check clock returned by readVerifiedEditionCheck.
export function currentEditionCheckState(value:unknown,now:number,editionAt?:unknown) {
 const checked=canonicalRefreshStamp(value);
 const edition=editionAt===undefined?undefined:canonicalRefreshStamp(editionAt);
 if(!Number.isFinite(now)||checked===null||checked>now||edition===null||
  (edition!==undefined&&edition>checked))return 'unverified' as const;
 return now-checked>36*3600000?'expired' as const:'current' as const;
}
export function verifyDurableRefresh(row:RefreshProofRow|null|undefined,now:number){
 if(!row||!Number.isFinite(now))return null;
 const start=canonicalRefreshStamp(row.started_at),finish=canonicalRefreshStamp(row.finished_at),checked=canonicalRefreshStamp(row.provider_checked_at),edition=canonicalRefreshStamp(row.snapshot_at);
 if((row.mode!=='daily'&&row.mode!=='recovery')||(row.outcome!=='published'&&row.outcome!=='unchanged')||row.snapshot_exists!==1||
  start===null||finish===null||checked===null||edition===null||checked<start||finish<checked||finish>now||finish>=nextMadridRefreshWindow(madridRefreshWindow(start))||edition>checked||(row.outcome==='published'&&edition!==checked))return null;
 return {start,finish,checked,edition,outcome:row.outcome as RefreshOutcome};
}

export type EditionProofReadback={
 requestedAt?:string;
 updateEvidence?:{lastValidProviderQueryAt?:string|null;currentEditionVerified?:boolean;latestValidDaily?:RefreshProofRow&{id?:unknown}}|null;
 provenance?:{modelWithheldReason?:string};
};
// Recovery needs agreement between two independent reads, not merely a
// successful label or a previously stored score. The current daily proof may
// remain valid after another failed attempt, but cannot certify other data.
export function hasExactEditionProofReadback(readback:EditionProofReadback|null|undefined,editionAt:string,expected:RefreshProofRow&{id?:unknown}|null|undefined,now:number) {
 const evidence=readback?.updateEvidence,proof=evidence?.latestValidDaily;
 if(!readback||readback.requestedAt!==editionAt||readback.provenance?.modelWithheldReason==='edition-unverified'||
  evidence?.currentEditionVerified!==true||!expected?.id||!proof||!verifyDurableRefresh(expected,now)||!verifyDurableRefresh(proof,now)||
  expected.snapshot_at!==editionAt||evidence.lastValidProviderQueryAt!==expected.provider_checked_at||
  currentEditionCheckState(evidence.lastValidProviderQueryAt,now,editionAt)!=='current')return false;
 return (['id','mode','outcome','started_at','finished_at','snapshot_at','provider_checked_at'] as const)
   .every(key=>proof[key]===expected[key]);
}
