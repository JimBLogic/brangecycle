import {getBindings} from './macro-core/db/runtime';
import {madridRefreshWindow} from './macro-core/lib/daily-refresh.mjs';

export type PublicFreshness = {
 lastCheckedAt:string|null; lastAttemptAt:string|null; checkedToday:boolean;
 state:'checked'|'partial'|'checking'|'overdue'|'unverified';
};
type Row = {outcome:string|null; started_at:string|null; finished_at:string|null;
 last_checked:string|null; last_success:string|null; last_daily:string|null; running:number|null};
function safeTimestamp(at:string|null|undefined,now:number) {
 const ms=at?Date.parse(at):NaN;
 return Number.isFinite(ms)&&ms<=now ? new Date(ms).toISOString() : null;
}
export function publicFreshnessFromRow(row:Row|null|undefined,now=Date.now()):PublicFreshness {
 if(!row)return {lastCheckedAt:null,lastAttemptAt:null,checkedToday:false,state:'unverified'};
 const lastAttemptAt=safeTimestamp(row.started_at,now);
 const lastCheckedAt=safeTimestamp(row.last_checked,now);
 const successfulAt=safeTimestamp(row.last_success,now);
 const dailyAt=safeTimestamp(row.last_daily,now);
 const checkedToday=!!dailyAt&&Date.parse(dailyAt)>=madridRefreshWindow(now);
 if(row.running===1&&lastAttemptAt)return {lastCheckedAt,lastAttemptAt,checkedToday,state:'checking'};
 if(!lastCheckedAt&&!lastAttemptAt)return {lastCheckedAt,lastAttemptAt,checkedToday,state:'unverified'};
 if(lastAttemptAt&&['failed','expired','running'].includes(row.outcome??'')&&now-Date.parse(lastAttemptAt)<86_400_000)
  return {lastCheckedAt,lastAttemptAt,checkedToday,state:'partial'};
 const state=successfulAt&&(now-Date.parse(successfulAt)<86_400_000||checkedToday)?'checked':'overdue';
 return {lastCheckedAt,lastAttemptAt,checkedToday,state};
}
export async function readPublicFreshness(now=Date.now()):Promise<PublicFreshness>{
 try{
  const {db}=getBindings();
  const row=await db.prepare(`WITH latest AS (
    SELECT outcome,started_at,finished_at FROM macro_refresh_attempts
    WHERE mode IN ('daily','recovery') ORDER BY started_at DESC,id DESC LIMIT 1
   ), checks AS (
    SELECT MAX(provider_checked_at) AS last_checked,
     MAX(CASE WHEN outcome IN ('published','unchanged') THEN provider_checked_at END) AS last_success,
     MAX(CASE WHEN outcome IN ('published','unchanged') THEN finished_at END) AS last_daily
    FROM macro_refresh_attempts WHERE mode IN ('daily','recovery')
   )
   SELECT latest.outcome,latest.started_at,latest.finished_at,checks.*,
    COALESCE((SELECT CASE WHEN owner IS NOT NULL AND expires_at > ? THEN 1 ELSE 0 END
     FROM macro_refresh_control WHERE id='shared'),0) AS running
   FROM checks LEFT JOIN latest ON 1=1`).bind(new Date(now).toISOString()).first<Row>();
  return publicFreshnessFromRow(row,now);
 }catch{return publicFreshnessFromRow(null,now);}
}
