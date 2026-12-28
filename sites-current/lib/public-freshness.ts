import {getBindings} from './macro-core/db/runtime';
import {madridRefreshWindow,nextMadridRefreshWindow} from './macro-core/lib/daily-refresh.mjs';
import {canonicalRefreshStamp,verifyDurableRefresh,type RefreshProofRow} from './durable-refresh-proof';

export type PublicFreshness = {
 lastCheckedAt:string|null; lastVerifiedAt:string|null; lastAttemptAt:string|null; checkedToday:boolean;
 state:'checked'|'partial'|'checking'|'overdue'|'unverified'|'unavailable';
};
type Row = {outcome:string|null; started_at:string|null; finished_at:string|null;
 last_checked:string|null; last_success:string|null; last_daily:string|null; last_success_start?:string|null; running:number|null};
function safeTimestamp(at:string|null|undefined,now:number) {
 const ms=canonicalRefreshStamp(at);
 return ms!==null&&ms<=now ? new Date(ms).toISOString() : null;
}
export function publicFreshnessFromRow(row:Row|null|undefined,now=Date.now()):PublicFreshness {
 if(!row)return {lastCheckedAt:null,lastVerifiedAt:null,lastAttemptAt:null,checkedToday:false,state:'unverified'};
 const lastAttemptAt=safeTimestamp(row.started_at,now);
 const lastCheckedAt=safeTimestamp(row.last_checked,now);
 const successfulAt=safeTimestamp(row.last_success,now);
 const dailyAt=safeTimestamp(row.last_daily,now);
 const startAt=safeTimestamp(row.last_success_start??row.last_success,now);
 const boundary=madridRefreshWindow(now);
 const ordered=!!dailyAt&&!!successfulAt&&!!startAt&&Date.parse(successfulAt)>=Date.parse(startAt)&&Date.parse(dailyAt)>=Date.parse(successfulAt)&&Date.parse(dailyAt)<nextMadridRefreshWindow(madridRefreshWindow(Date.parse(startAt)));
 const verifiedAt=ordered?successfulAt:null;
 const checkedToday=!!verifiedAt&&!!startAt&&Date.parse(startAt)>=boundary;
 if(row.running===1&&lastAttemptAt)return {lastCheckedAt,lastVerifiedAt:verifiedAt,lastAttemptAt,checkedToday,state:'checking'};
 if(!lastCheckedAt&&!lastAttemptAt)return {lastCheckedAt,lastVerifiedAt:verifiedAt,lastAttemptAt,checkedToday,state:'unverified'};
 if(lastAttemptAt&&now-Date.parse(lastAttemptAt)<86_400_000&&
    (['failed','expired','running'].includes(row.outcome??'')||
     (['published','unchanged'].includes(row.outcome??'')&&(!verifiedAt||Date.parse(lastAttemptAt)>Date.parse(verifiedAt)))))
  return {lastCheckedAt,lastVerifiedAt:verifiedAt,lastAttemptAt,checkedToday,state:'partial'};
 const state=verifiedAt&&(now-Date.parse(verifiedAt)<86_400_000||checkedToday)?'checked':'overdue';
 return {lastCheckedAt,lastVerifiedAt:verifiedAt,lastAttemptAt,checkedToday,state};
}
const unavailable:PublicFreshness={lastCheckedAt:null,lastVerifiedAt:null,lastAttemptAt:null,checkedToday:false,state:'unavailable'};
export async function readPublicFreshness(now=Date.now()):Promise<PublicFreshness>{
 try{
  const {db}=getBindings();
  const iso=new Date(now).toISOString();
  // Keep attempts and an independently validated durable success in one
  // bounded read. Do not select MAX(success) on unvalidated timestamp labels.
  const result=await db.prepare(`WITH latest AS (
    SELECT outcome,started_at,finished_at FROM macro_refresh_attempts
    WHERE mode IN ('daily','recovery') AND started_at<=? ORDER BY started_at DESC,id DESC LIMIT 1
   ), checks AS (
    SELECT MAX(provider_checked_at) AS last_checked
    FROM macro_refresh_attempts WHERE mode IN ('daily','recovery') AND provider_checked_at<=?
   ), candidates AS (
    SELECT a.started_at AS proof_started,a.finished_at AS proof_finished,a.provider_checked_at,
      a.snapshot_at,a.outcome AS proof_outcome,a.mode,
      CASE WHEN EXISTS (SELECT 1 FROM macro_snapshots s WHERE s.requested_at=a.snapshot_at) THEN 1 ELSE 0 END AS snapshot_exists
    FROM macro_refresh_attempts a
    WHERE a.mode IN ('daily','recovery') AND a.outcome IN ('published','unchanged') AND a.finished_at<=?
    ORDER BY a.finished_at DESC,a.id DESC LIMIT 64
   )
   SELECT latest.outcome,latest.started_at,latest.finished_at,checks.*,candidates.*,
    COALESCE((SELECT CASE WHEN owner IS NOT NULL AND expires_at > ? THEN 1 ELSE 0 END
     FROM macro_refresh_control WHERE id='shared'),0) AS running
   FROM checks LEFT JOIN latest ON 1=1 LEFT JOIN candidates ON 1=1`).bind(iso,iso,iso,iso).all<Row & RefreshProofRow & {proof_started:string|null;proof_finished:string|null;proof_outcome:string|null}>();
  if(result.success!==true||!Array.isArray(result.results)||!result.results.length||result.results.length>64)return unavailable;
  let latest:ReturnType<typeof verifyDurableRefresh>=null;
  for(const row of result.results){
   const proof=verifyDurableRefresh({...row,started_at:row.proof_started,finished_at:row.proof_finished,outcome:row.proof_outcome},now);
   if(proof&&(!latest||proof.finish>latest.finish))latest=proof;
  }
  if(!latest&&result.results.length===64)return unavailable;
  const row=result.results[0];
  return publicFreshnessFromRow({...row,last_success_start:latest?new Date(latest.start).toISOString():null,
   last_success:latest?new Date(latest.checked).toISOString():null,last_daily:latest?new Date(latest.finish).toISOString():null},now);
 }catch{return unavailable;}
}
