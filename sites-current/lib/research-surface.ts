import {env} from 'cloudflare:workers';
import {getBindings} from './macro-core/db/runtime';
import {captureCurrentEdition,visibleRowMatchesCapture} from '../research/prospective-integrity/scalable';
import {madridRefreshWindow} from './macro-core/lib/daily-refresh.mjs';
import type {EditionCheck} from './public-reliability';
import type {PublicFreshness} from './public-freshness';
import type {ProofStatus} from '../research/prospective-integrity/ProofNotice';
export type ResearchScope={status:ProofStatus;editionAt:string|null;checkAt:string|null;recoveryEligibleByProof:boolean};
export const researchReadOnly=()=> (env as unknown as Record<string,unknown>).BRANGE_R94_MODE==='local-read-only';
export const unavailableScope=(editionAt:string|null=null):ResearchScope=>({status:'unverified',editionAt,checkAt:null,recoveryEligibleByProof:false});
export async function readResearchScope(raw:unknown,editionAt:string,derived:boolean,now:number,legacy:EditionCheck|null):Promise<ResearchScope>{
 if(!raw)return unavailableScope(editionAt);
 if(derived)return {...unavailableScope(editionAt),status:'derived-recovered'};
 try{
  const c=await captureCurrentEdition(getBindings().db,editionAt,now);
  if(c.reason==='expired'&&c.level!=='unverified')return {...unavailableScope(editionAt),status:'expired'};
  if(!await visibleRowMatchesCapture(c,raw)||!legacy||legacy.editionAt!==editionAt||legacy.checkedAt!==c.checkAt)return unavailableScope(editionAt);
  return {status:c.level==='prospective-content-bound'?'content-bound':'legacy-temporal',editionAt,checkAt:c.checkAt,recoveryEligibleByProof:c.level==='prospective-content-bound'&&c.recoveryEligibleByProof};
 }catch{return unavailableScope(editionAt);}
}
export function researchFreshness(scope:ResearchScope,now:number):PublicFreshness{
 const checked=scope.status==='content-bound'||scope.status==='legacy-temporal';
 const checkedToday=checked&&scope.checkAt!==null&&Date.parse(scope.checkAt)>=madridRefreshWindow(now);
 return {lastCheckedAt:scope.checkAt,lastVerifiedAt:checked?scope.checkAt:null,lastAttemptAt:null,checkedToday,state:checked?'checked':scope.status==='expired'?'overdue':'unverified'};
}
