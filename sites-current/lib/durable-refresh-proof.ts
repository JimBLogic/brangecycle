import {madridRefreshWindow,nextMadridRefreshWindow} from './macro-core/lib/daily-refresh.mjs';
export type RefreshProofRow={started_at?:unknown;finished_at?:unknown;provider_checked_at?:unknown;snapshot_at?:unknown;outcome?:unknown;mode?:unknown;snapshot_exists?:unknown};
export type RefreshOutcome='published'|'unchanged';
export function canonicalRefreshStamp(value:unknown):number|null{
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value))return null;
 const n=Date.parse(value);
 return Number.isFinite(n)&&new Date(n).toISOString()===value?n:null;
}
export function verifyDurableRefresh(row:RefreshProofRow|null|undefined,now:number){
 if(!row||!Number.isFinite(now))return null;
 const start=canonicalRefreshStamp(row.started_at),finish=canonicalRefreshStamp(row.finished_at),checked=canonicalRefreshStamp(row.provider_checked_at),edition=canonicalRefreshStamp(row.snapshot_at);
 if((row.mode!=='daily'&&row.mode!=='recovery')||(row.outcome!=='published'&&row.outcome!=='unchanged')||row.snapshot_exists!==1||
  start===null||finish===null||checked===null||edition===null||checked<start||finish<checked||finish>now||finish>=nextMadridRefreshWindow(madridRefreshWindow(start))||edition>checked||(row.outcome==='published'&&edition!==checked))return null;
 return {start,finish,checked,edition,outcome:row.outcome as RefreshOutcome};
}
