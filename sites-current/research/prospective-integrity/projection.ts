/** Research adapter only: not imported by any active route.
 * Capture one exact raw edition and project the same evidence into four
 * UI/API consumers. No writes or provider calls, even on missing evidence.
 */
import {
  readExactSnapshotRow,readSnapshotProofContext,verifyMacroSnapshotProof,
  type SnapshotProofLevel,type ExactSnapshotRead,
} from '../../../research/prospective-integrity/reader/lib/prospective-snapshot-proof';
import {canonicalRefreshStamp,currentEditionCheckState,verifyDurableRefresh,type RefreshProofRow} from '../../lib/durable-refresh-proof';
import {projectReliability} from '../../lib/public-reliability';
import {madridRefreshWindow} from '../../lib/macro-core/lib/daily-refresh.mjs';
import type {ProofStatus} from './ProofNotice';
type Attempt=RefreshProofRow&{id:string;started_at:string;finished_at:string|null;provider_checked_at:string|null;snapshot_at:string|null;outcome:string;mode:string;snapshot_exists:number};
type DB=Parameters<typeof readExactSnapshotRow>[0];
const CAP=64;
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
 const unknown=()=>({complete:false,edition:absent(),calendar:null,monitor:{current:false,level:'unverified' as const},recovery:{eligibleByProof:false,level:'unverified' as const},sourceRowsRead:0});
 if(canonicalRefreshStamp(editionAt)===null||typeof editionAt!=='string'||!Number.isFinite(now))return unknown();
 // This prototype uses a stricter cap than the existing public 28-day service.
 // More than 64 attempts is explicitly incomplete, not sampled success.
 const end=new Date(now).toISOString();
 const cutoff=new Date(madridRefreshWindow(now)-30*86400000).toISOString();
 try{
  const result=await db.prepare(`SELECT id,started_at,finished_at,provider_checked_at,snapshot_at,outcome,mode,0 AS snapshot_exists
     FROM macro_refresh_attempts WHERE mode IN ('daily','recovery') AND started_at>=? AND started_at<=?
     ORDER BY started_at DESC,id DESC LIMIT ?`).bind(cutoff,end,CAP+1).all<Attempt>();
  if(result.success!==true||!Array.isArray(result.results)||result.results.length>CAP)return unknown();
  const exactReads=new Map<string,Promise<ExactSnapshotRead>>();
  const accepted:Array<{attempt:Attempt;level:SnapshotProofLevel}>=[];
  const temporalRows:Attempt[]=[];
  for(const a of result.results){
   if(!a||typeof a.id!=='string'||canonicalRefreshStamp(a.started_at)===null)return unknown();
   let level:SnapshotProofLevel='unverified';
   if(a.snapshot_at&&canonicalRefreshStamp(a.snapshot_at)!==null&&['published','unchanged'].includes(a.outcome)){
    if(!exactReads.has(a.snapshot_at))exactReads.set(a.snapshot_at,readExactSnapshotRow(db,a.snapshot_at));
    const exact=await exactReads.get(a.snapshot_at)!;
    if(exact.state==="unavailable")return unknown();
    if(reference(a,exact,now)){
      const context=await readSnapshotProofContext(db,a);
      if(context.activation.state==="unavailable"||context.editionMarked===null||context.editionConflicted===null)return unknown();
      level=await verifyMacroSnapshotProof({context,attempt:a,referenceVerified:true,exact});
    }
   }
   temporalRows.push({...a,snapshot_exists:level==='unverified'?0:1});
   accepted.push({attempt:a,level});
  }
  const calendar=projectReliability(temporalRows,now);
  const selected=accepted.filter(x=>x.level!=='unverified'&&x.attempt.snapshot_at===editionAt)
   .sort((a,b)=>Date.parse(b.attempt.provider_checked_at!)-Date.parse(a.attempt.provider_checked_at!))[0];
  const newest=accepted[0];
  if(!selected)return {complete:true,edition:absent(),calendar,monitor:{current:false,level:'unverified' as const},recovery:{eligibleByProof:false,level:'unverified' as const},sourceRowsRead:exactReads.size};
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
  const recoveryEligible=current&&newest?.attempt.id===selected.attempt.id&&Date.parse(selected.attempt.started_at)>=madridRefreshWindow(now);
  return {complete:true,edition,calendar,monitor:{current,level:displayedLevel},recovery:{eligibleByProof:recoveryEligible,level:displayedLevel},sourceRowsRead:exactReads.size};
 }catch{return unknown();}
}
