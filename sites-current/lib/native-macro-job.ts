import {researchReadOnly,researchFreshness,unavailableScope,type ResearchScope} from "./research-surface";
import {env} from "cloudflare:workers";
import {POST as collect,readPersistedEdition,recoverPartialEdition} from './macro-core/app/api/data/route';
import {completedDaily,latestAttemptVerified,readRefreshEvidence} from './macro-core/db/refresh';
import {madridRefreshWindow} from './macro-core/lib/daily-refresh.mjs';
import {hasUsableIndex,isRecoveryWindow} from './macro-core/lib/recovery-policy.mjs';
import {readLatestMacroSnapshot} from './macro-core/db/runtime';
import {hasExactEditionProofReadback,type EditionProofReadback,type RefreshProofRow} from './durable-refresh-proof';

const ENDPOINT='https://brangecycle.jimblogic.chatgpt.site/api/macro/data';
type Attempt=RefreshProofRow & {id?:string;outcome?:string;mode?:string;snapshot_at?:string;provider_checked_at?:string;finished_at?:string;error_code?:string};
type Edition=EditionProofReadback&{provenance?:{modelStatus?:string;availableWeight?:number;modelWithheldReason?:string};series?:Record<string,unknown[]>;derived?:{scores?:{composite?:number|null}};health?:{indicators?:Array<{indicator:string;status:string}>}};
const readEdition=async():Promise<Edition|null>=>{
 const response=await readPersistedEdition(new Request(ENDPOINT));
 return response?.ok?await response.json() as Edition:null;
};
export { isMacroOwner } from './operator-access';
const dependencies={collect,recover:recoverPartialEdition,readEdition,readRefreshEvidence,readLatestMacroSnapshot,now:()=>Date.now()};
export async function inspectNativeMacro(deps=dependencies){
 if(researchReadOnly()){
  let scope:ResearchScope=unavailableScope(),now=deps.now();
  const response=await readPersistedEdition(new Request(ENDPOINT),(_proof,at,value)=>{now=at;scope=value??unavailableScope();});
  const edition=response?.ok?await response.json() as Edition:null;
  const freshness=researchFreshness(scope,now),stored=!!edition&&scope.editionAt===edition.requestedAt;
  const series=stored?Object.values(edition!.series??{}).filter(v=>Array.isArray(v)&&v.length>0).length:0;
  return {verified:stored&&scope.status==='content-bound',attemptId:null,outcome:null,mode:null,providerCheckedAt:scope.checkAt,editionAt:scope.editionAt,
   dayClosed:freshness.checkedToday,currentEditionVerified:stored&&freshness.checkedToday,dailyEvidenceUnavailable:!scope.checkAt,editionProofUnavailable:!scope.checkAt,checkedToday:freshness.checkedToday,
   recoveryEligible:false,recoveryUsed:false,futureRecovery:false,coverageSufficient:stored&&hasUsableIndex(edition!.provenance,edition!.derived?.scores?.composite),retryAt:null,cooling:false,active:false,
   errorCode:null,modelStatus:edition?.provenance?.modelStatus??'withheld',availableWeight:edition?.provenance?.availableWeight??null,series,seriesStatus:[],integrity:scope};
 }
 const now=deps.now();
 const [evidence,snapshot,edition]=await Promise.all([deps.readRefreshEvidence(now),deps.readLatestMacroSnapshot(),deps.readEdition()]);
 const attempt=evidence.lastAttempt as Attempt|null;
 const stored=!!snapshot&&!!edition&&!!edition.requestedAt&&snapshot.requestedAt===edition.requestedAt;
 const boundary=madridRefreshWindow(now);
 const recoveryAt=Date.parse(evidence.lastRecoveryAt??'');
 const recoveryUsed=Number.isFinite(recoveryAt)&&recoveryAt>=boundary&&recoveryAt<=now;
 const futureRecovery=evidence.futureRecovery===true||recoveryAt>now;
 const dayClosed=completedDaily(evidence,now);
 const currentEditionVerified=stored&&completedDaily(evidence,now,snapshot.requestedAt);
 const persisted=currentEditionVerified&&latestAttemptVerified(evidence,now,snapshot.requestedAt);
 const checkedToday=currentEditionVerified;
 const dailyEvidenceUnavailable=evidence.dailyEvidenceUnavailable===true;
 const modelStatus=stored?edition.provenance?.modelStatus??'withheld':'withheld';
 // Missing readback of an exact proof is a persistence fault, not evidence
 // that the saved model needs another provider query.
 const editionProofUnavailable=stored&&(edition.provenance?.modelWithheldReason==='edition-unverified'||
  currentEditionVerified&&!hasExactEditionProofReadback(edition,snapshot.requestedAt,evidence.latestValidDaily,now));
 const availableWeight=stored?edition.provenance?.availableWeight??null:null;
 const series=stored?Object.values(edition.series??{}).filter(v=>Array.isArray(v)&&v.length>0).length:0;
 // Provider verification and coverage metadata are not evidence of a usable index.
 const coverageSufficient=stored&&hasUsableIndex(edition.provenance,edition.derived?.scores?.composite);
 const retryAt=evidence.nextAllowedAt??null;
 const cooling=retryAt!==null&&(!Number.isFinite(Date.parse(retryAt))||Date.parse(retryAt)>now);
 const recoveryEligible=checkedToday&&!!persisted&&!editionProofUnavailable&&!recoveryUsed&&!futureRecovery&&!evidence.active&&!cooling&&isRecoveryWindow(now,env.MACRO_COMMISSION_AT_UTC)&&(modelStatus!=='complete'||series<20||!coverageSufficient);
 const seriesStatus=(stored?edition.health?.indicators??[]:[]).filter(row=>/^[a-zA-Z0-9_]{1,48}$/.test(row.indicator)).map(row=>({key:row.indicator,status:['HEALTHY','DEGRADED','STALE','UNAVAILABLE'].includes(row.status)?row.status:'UNKNOWN'}));
 return {
  verified:!!persisted&&!editionProofUnavailable,attemptId:attempt?.id??null,outcome:attempt?.outcome??null,mode:attempt?.mode??null,
  providerCheckedAt:currentEditionVerified?evidence.latestValidDaily?.provider_checked_at??null:null,
  editionAt:stored?edition.requestedAt:null,
  dayClosed,currentEditionVerified,dailyEvidenceUnavailable,editionProofUnavailable,checkedToday,recoveryEligible,recoveryUsed,futureRecovery,coverageSufficient,retryAt,cooling,active:evidence.active,
  errorCode:editionProofUnavailable&&dayClosed?'persistence_unconfirmed':attempt?.error_code??null,modelStatus,availableWeight,series,seriesStatus
 };
}
export async function checkNativeMacro(deps=dependencies){
 const before=await inspectNativeMacro(deps);
 if(researchReadOnly())return {...before,status:"RESEARCH_READ_ONLY"};
 // A manual successor cannot reopen a proven day or inherit its verification.
 if(before.dailyEvidenceUnavailable||(before.dayClosed&&(!before.currentEditionVerified||before.editionProofUnavailable)))
  return {...before,status:'UNVERIFIED'};
 const recover=before.recoveryEligible;
 if(before.checkedToday&&!recover&&(!isRecoveryWindow(deps.now(),env.MACRO_COMMISSION_AT_UTC)||before.recoveryUsed||before.modelStatus==='complete'&&before.series>=20))return {...before,status:'ALREADY_VERIFIED'};
 if(before.active||before.cooling)return {...before,status:'WAITING'};
 if(before.recoveryUsed&&!before.checkedToday)return {...before,status:'NOT_UPDATED'};
 if(before.checkedToday&&!recover)return {...before,status:'ALREADY_VERIFIED'};
 const response=await (recover?deps.recover:deps.collect)(new Request(ENDPOINT,{method:'POST',headers:{'X-ABCM-Update-Mode':'daily'}}));
 const payload=await response.json() as {requestedAt?:string;providerCheckedAt?:string;refreshResult?:string;errorCode?:string};
 const after=await inspectNativeMacro(deps);
 if(after.dayClosed&&after.editionProofUnavailable)return {...after,status:'UNVERIFIED'};
 const newlyConfirmed=response.ok&&after.verified&&after.attemptId!==before.attemptId&&after.mode===(recover?'recovery':'daily')&&
  payload.requestedAt===after.editionAt&&payload.providerCheckedAt===after.providerCheckedAt&&payload.refreshResult===after.outcome;
 if(newlyConfirmed)return {...after,status:'VERIFIED'};
 if(after.checkedToday&&after.attemptId!==before.attemptId)return {...after,status:'ALREADY_VERIFIED'};
 return {...after,status:response.ok?'UNVERIFIED':'NOT_UPDATED',errorCode:payload.errorCode??after.errorCode};
}
