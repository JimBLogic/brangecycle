import {getBindings} from './macro-core/db/runtime';
import {madridRefreshWindow} from './macro-core/lib/daily-refresh.mjs';

export type PublicFreshness = {
 lastCheckedAt:string|null; lastVerifiedAt:string|null; lastAttemptAt:string|null; checkedToday:boolean;
 state:'checked'|'partial'|'checking'|'overdue'|'unverified';
};
type Row = {outcome:string|null; started_at:string|null; finished_at:string|null;
 last_checked:string|null; last_success:string|null; last_daily:string|null; last_success_start?:string|null; running:number|null};
function safeTimestamp(at:string|null|undefined,now:number) {
 const ms=at?Date.parse(at):NaN;
 return Number.isFinite(ms)&&ms<=now ? new Date(ms).toISOString() : null;
}
export function publicFreshnessFromRow(row:Row|null|undefined,now=Date.now()):PublicFreshness {
 if(!row)return {lastCheckedAt:null,lastVerifiedAt:null,lastAttemptAt:null,checkedToday:false,state:'unverified'};
 const lastAttemptAt=safeTimestamp(row.started_at,now);
 const lastCheckedAt=safeTimestamp(row.last_checked,now);
 const successfulAt=safeTimestamp(row.last_success,now);
 const dailyAt=safeTimestamp(row.last_daily,now);
 const startAt=safeTimestamp(row.last_success_start??row.last_success,now);
 const boundary=madridRefreshWindow(now);
 const checkedToday=!!dailyAt&&!!successfulAt&&!!startAt&&Date.parse(startAt)>=boundary&&Date.parse(successfulAt)>=Date.parse(startAt)&&Date.parse(dailyAt)>=Date.parse(successfulAt);
 if(row.running===1&&lastAttemptAt)return {lastCheckedAt,lastVerifiedAt:successfulAt,lastAttemptAt,checkedToday,state:'checking'};
 if(!lastCheckedAt&&!lastAttemptAt)return {lastCheckedAt,lastVerifiedAt:successfulAt,lastAttemptAt,checkedToday,state:'unverified'};
 if(lastAttemptAt&&now-Date.parse(lastAttemptAt)<86_400_000&&
    (['failed','expired','running'].includes(row.outcome??'')||
     (['published','unchanged'].includes(row.outcome??'')&&(!successfulAt||Date.parse(lastAttemptAt)>Date.parse(successfulAt)))))
  return {lastCheckedAt,lastVerifiedAt:successfulAt,lastAttemptAt,checkedToday,state:'partial'};
 const state=successfulAt&&(now-Date.parse(successfulAt)<86_400_000||checkedToday)?'checked':'overdue';
 return {lastCheckedAt,lastVerifiedAt:successfulAt,lastAttemptAt,checkedToday,state};
}
export async function readPublicFreshness(now=Date.now()):Promise<PublicFreshness>{
 try{
  const {db}=getBindings();
  const row=await db.prepare(`WITH latest AS (
    SELECT outcome,started_at,finished_at FROM macro_refresh_attempts
    WHERE mode IN ('daily','recovery') ORDER BY started_at DESC,id DESC LIMIT 1
   ), checks AS (
    SELECT MAX(provider_checked_at) AS last_checked
    FROM macro_refresh_attempts WHERE mode IN ('daily','recovery') AND provider_checked_at<=?
   ), verified AS (
    SELECT a.started_at AS last_success_start,a.provider_checked_at AS last_success,a.finished_at AS last_daily
    FROM macro_refresh_attempts a
    WHERE a.mode IN ('daily','recovery') AND a.outcome IN ('published','unchanged')
      AND a.started_at<=a.provider_checked_at AND a.provider_checked_at<=a.finished_at AND a.finished_at<=?
      AND a.snapshot_at<=a.provider_checked_at AND (a.outcome='unchanged' OR a.snapshot_at=a.provider_checked_at)
      AND EXISTS (SELECT 1 FROM macro_snapshots s WHERE s.requested_at=a.snapshot_at)
    ORDER BY a.finished_at DESC,a.id DESC LIMIT 1
   )
   SELECT latest.outcome,latest.started_at,latest.finished_at,checks.*,verified.*,
    COALESCE((SELECT CASE WHEN owner IS NOT NULL AND expires_at > ? THEN 1 ELSE 0 END
     FROM macro_refresh_control WHERE id='shared'),0) AS running
   FROM checks LEFT JOIN latest ON 1=1 LEFT JOIN verified ON 1=1`).bind(new Date(now).toISOString(),new Date(now).toISOString(),new Date(now).toISOString()).first<Row>();
  return publicFreshnessFromRow(row,now);
 }catch{return publicFreshnessFromRow(null,now);}
}
