/** Research adapter only: not imported by any active route.
 * Capture one exact raw edition and project the same evidence into four
 * UI/API consumers. No writes or provider calls, even on missing evidence.
 */
import {
  readExactAttemptBundle,verifyMacroSnapshotProof,SNAPSHOT_ROW_FIELDS,snapshotRawUtf8Size,
  type SnapshotProofLevel,type ExactSnapshotRead,type RawSnapshotRow,
} from '../../../research/prospective-integrity/reader/lib/prospective-snapshot-proof';
import {canonicalRefreshStamp,currentEditionCheckState,verifyDurableRefresh,type RefreshProofRow} from '../../lib/durable-refresh-proof';
import {projectReliability} from '../../lib/public-reliability';
import {madridRefreshWindow} from '../../lib/macro-core/lib/daily-refresh.mjs';
import type {ProofStatus} from './ProofNotice';
type Attempt=RefreshProofRow&{id:string;started_at:string;finished_at:string|null;provider_checked_at:string|null;snapshot_at:string|null;outcome:string;mode:string;error_code:string|null;snapshot_exists:number};
type DB=Parameters<typeof readExactAttemptBundle>[0];
const CAP=64, RAW_READ_BUDGET=8_000_000;
const attemptFields=["id","started_at","finished_at","provider_checked_at","snapshot_at","outcome","mode","error_code"] as const;
function reference(attempt:Attempt, exact:ExactSnapshotRead,now:number) {
  if(exact.state!=='unique')return false;
  const row=exact.row;
  const created=canonicalRefreshStamp(row.created_at),edition=canonicalRefreshStamp(row.requested_at);
  const c=canonicalRefreshStamp(attempt.provider_checked_at),f=canonicalRefreshStamp(attempt.finished_at);
  return row.requested_at===attempt.snapshot_at&&created!==null&&edition!==null&&c!==null&&f!==null&&
    created>=edition&&created<=f&&(attempt.outcome!=='unchanged'||created<=c)&&
    Boolean(verifyDurableRefresh({...attempt,snapshot_exists:1},now));
}
type PublicProof={level:SnapshotProofLevel;sourceLevel:SnapshotProofLevel;checkAt:string|null;outcome:'published'|'unchanged'|null;current:boolean;status:ProofStatus};
function absent():PublicProof {return {level:'unverified',sourceLevel:'unverified',checkAt:null,outcome:null,current:false,status:'unverified'};}
export async function captureProspectiveSurfaces(db:DB,editionAt:unknown,now:number,projection:'exact'|'derived'='exact'){
 let sourceRowsRead=0,rawBytesRead=0,historicalTemporalReceipts=0;
 const priorRows=new Map<string,RawSnapshotRow>();
 const counts=()=>({sourceRowsRead,rawBytesRead,distinctSourceRows:priorRows.size});
 const unknown=()=>({complete:false,historicalTemporalReceipts:null,edition:absent(),calendar:null,monitor:{current:false,level:'unverified' as const},recovery:{eligibleByProof:false,level:'unverified' as const},...counts()});
 if(canonicalRefreshStamp(editionAt)===null||typeof editionAt!=='string'||!Number.isFinite(now))return unknown();
 // This prototype uses a stricter cap than the existing public 28-day service.
 // More than 64 attempts is explicitly incomplete, not sampled success.
 const end=new Date(now).toISOString();
 const cutoff=new Date(madridRefreshWindow(now)-30*86400000).toISOString();
 try{
  const list=()=>db.prepare(`SELECT id,started_at,finished_at,provider_checked_at,snapshot_at,outcome,mode,error_code,0 AS snapshot_exists
     FROM macro_refresh_attempts WHERE mode IN ('daily','recovery') AND started_at>=? AND started_at<=?
     ORDER BY started_at DESC,id DESC LIMIT ?`).bind(cutoff,end,CAP+1).all<Attempt>();
  const result=await list();
  if(result.success!==true||!Array.isArray(result.results)||result.results.length>CAP)return unknown();
  const accepted:Array<{attempt:Attempt;level:SnapshotProofLevel}>=[];
  const temporalRows:Attempt[]=[];
  for(const a of result.results){
   if(!a||typeof a.id!=='string'||canonicalRefreshStamp(a.started_at)===null)return unknown();
   let level:SnapshotProofLevel='unverified';
   if(a.snapshot_at&&canonicalRefreshStamp(a.snapshot_at)!==null&&['published','unchanged'].includes(a.outcome)){
    const captured=await readExactAttemptBundle(db,a.id);
    // Each attempt, stored row and receipt are captured by one SELECT. A
    // vanished attempt or failed database read cannot establish a full window.
    if(captured.state==='missing'||captured.state==='unavailable')return unknown();
    if(captured.state==='captured'){
      if(!attemptFields.every(key=>captured.attempt[key]===a[key]))return unknown();
      const exact=captured.exact;
      if(exact.state==='unique'){
        sourceRowsRead++;
        const bytes=snapshotRawUtf8Size(exact.row);if(bytes===null)return unknown();
        rawBytesRead+=bytes;
        if(rawBytesRead>RAW_READ_BUDGET)return unknown();
        const prior=priorRows.get(exact.row.requested_at);
        if(prior&&!SNAPSHOT_ROW_FIELDS.every(key=>prior[key]===exact.row[key]))return unknown();
        if(!prior)priorRows.set(exact.row.requested_at,exact.row);
      }
      if(reference({...captured.attempt,snapshot_exists:1},exact,now)){
        const activation=captured.context.activation;
        if(activation.state==='inactive'||
          activation.state==='active'&&captured.attempt.started_at<activation.activatedAt&&
          captured.attempt.finished_at!==null&&captured.attempt.finished_at<activation.activatedAt)historicalTemporalReceipts++;
        level=await verifyMacroSnapshotProof({context:captured.context,attempt:captured.attempt,referenceVerified:true,exact});
      }
    }
   }
   temporalRows.push({...a,snapshot_exists:level==='unverified'?0:1});
   accepted.push({attempt:a,level});
  }
  // Still not a database-wide read transaction; detect changes in the bounded
  // attempt set on both sides and refuse inconsistent repeated raw rows.
  const final=await list();
  if(final.success!==true||JSON.stringify(final.results)!==JSON.stringify(result.results))return unknown();
  // Actual native recovery also considers the latest attempt of ANY mode;
  // a newer manual or anomalous future attempt cannot authorize recovery.
  const latestAny=await db.prepare("SELECT id,started_at,mode,outcome FROM macro_refresh_attempts ORDER BY started_at DESC,id DESC LIMIT 1").bind().all<{id:string;started_at:string;mode:string;outcome:string}>();
  if(latestAny.success!==true||!Array.isArray(latestAny.results)||latestAny.results.length>1)return unknown();
  const calendar=projectReliability(temporalRows,now);
  const selected=accepted.filter(x=>x.level!=='unverified'&&x.attempt.snapshot_at===editionAt)
   .sort((a,b)=>Date.parse(b.attempt.provider_checked_at!)-Date.parse(a.attempt.provider_checked_at!))[0];
  const newest=accepted[0];
  if(!selected)return {complete:true,historicalTemporalReceipts,edition:absent(),calendar,monitor:{current:false,level:'unverified' as const},recovery:{eligibleByProof:false,level:'unverified' as const},...counts()};
  const checkAt=selected.attempt.provider_checked_at!;
  const level=selected.level;
  const outcome=selected.attempt.outcome as 'published'|'unchanged';
  const recent=currentEditionCheckState(checkAt,now,editionAt)==='current';
  const current=recent&&projection==='exact';
  const status:ProofStatus=projection==='derived'?'derived-recovered':!recent?'expired':level==='prospective-content-bound'?'content-bound':'legacy-temporal';
  const displayedLevel:SnapshotProofLevel=projection==='derived'?'unverified':level;
  const edition={level:displayedLevel,sourceLevel:level,checkAt,outcome,current,status};
  // This is a proof precondition only: a real recovery also requires all
  // existing model, scheduling, and lease checks. Derived views cannot pass.
  const latest=latestAny.results[0];
  const recoveryEligible=current&&newest?.attempt.id===selected.attempt.id&&!!latest&&
    (["id","started_at","mode","outcome"] as const).every(k=>latest[k]===selected.attempt[k])&&
    Date.parse(selected.attempt.started_at)>=madridRefreshWindow(now);
  return {complete:true,historicalTemporalReceipts,edition,calendar,monitor:{current,level:displayedLevel},recovery:{eligibleByProof:recoveryEligible,level:displayedLevel},...counts()};
 }catch{return unknown();}
}
