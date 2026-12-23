import {env} from "cloudflare:workers";
import {POST as collect,readPersistedEdition,recoverPartialEdition} from './macro-core/app/api/data/route';
import {completedDaily,readRefreshEvidence} from './macro-core/db/refresh';
import {madridRefreshWindow} from './macro-core/lib/daily-refresh.mjs';
import {hasUsableIndex,isRecoveryWindow} from './macro-core/lib/recovery-policy.mjs';
import {readLatestMacroSnapshot} from './macro-core/db/runtime';

const ENDPOINT='https://brangecycle.jimblogic.chatgpt.site/api/macro/data';
type Attempt={id?:string;outcome?:string;mode?:string;snapshot_at?:string;provider_checked_at?:string;finished_at?:string;error_code?:string};
type Edition={requestedAt?:string;provenance?:{modelStatus?:string;availableWeight?:number};series?:Record<string,unknown[]>;derived?:{scores?:{composite?:number|null}};health?:{indicators?:Array<{indicator:string;status:string}>}};
const readEdition=async():Promise<Edition|null>=>{
 const response=await readPersistedEdition(new Request(ENDPOINT));
 return response?.ok?await response.json() as Edition:null;
};
export { isMacroOwner } from './operator-access';
const dependencies={collect,recover:recoverPartialEdition,readEdition,readRefreshEvidence,readLatestMacroSnapshot,now:Date.now};
export async function inspectNativeMacro(deps=dependencies){
 const now=deps.now();
 const [evidence,snapshot,edition]=await Promise.all([deps.readRefreshEvidence(),deps.readLatestMacroSnapshot(),deps.readEdition()]);
 const attempt=evidence.lastAttempt as Attempt|null;
 const stored=!!snapshot&&!!edition&&snapshot.requestedAt===edition.requestedAt;
 const persisted=stored&&!!attempt&&attempt.snapshot_at===edition.requestedAt&&!!attempt.provider_checked_at&&!!attempt.finished_at&&['published','unchanged'].includes(attempt.outcome??'');
 const boundary=madridRefreshWindow(now);
 const recoveryAt=Date.parse(evidence.lastRecoveryAt??'');
 const recoveryUsed=Number.isFinite(recoveryAt)&&recoveryAt>=boundary;
 const lastValidDaily=evidence.latestValidDaily;
 const lastDailyFinished=Date.parse(lastValidDaily?.finished_at??'');
 const lastDailyChecked=Date.parse(lastValidDaily?.provider_checked_at??'');
 const priorConfirmed=stored&&lastValidDaily?.snapshot_at===edition.requestedAt&&
  Number.isFinite(lastDailyChecked)&&lastDailyChecked<=lastDailyFinished&&lastDailyFinished>=boundary&&lastDailyFinished<=now;
 // A failed 06:00 recovery is still a failure, but cannot erase the separately verified 05:00 check.
 const checkedToday=completedDaily(evidence,now)&&(!!persisted||!!priorConfirmed);
 const modelStatus=stored?edition.provenance?.modelStatus??'withheld':'withheld';
 const availableWeight=stored?edition.provenance?.availableWeight??null:null;
 const series=stored?Object.values(edition.series??{}).filter(v=>Array.isArray(v)&&v.length>0).length:0;
 // Provider verification and coverage metadata are not evidence of a usable index.
 const coverageSufficient=stored&&hasUsableIndex(edition.provenance,edition.derived?.scores?.composite);
 const retryAt=evidence.nextAllowedAt??null;
 const cooling=retryAt!==null&&(!Number.isFinite(Date.parse(retryAt))||Date.parse(retryAt)>now);
 const recoveryEligible=checkedToday&&!!persisted&&!recoveryUsed&&!evidence.active&&!cooling&&isRecoveryWindow(now,env.MACRO_COMMISSION_AT_UTC)&&(modelStatus!=='complete'||series<20||!coverageSufficient);
 const seriesStatus=(stored?edition.health?.indicators??[]:[]).filter(row=>/^[a-zA-Z0-9_]{1,48}$/.test(row.indicator)).map(row=>({key:row.indicator,status:['HEALTHY','DEGRADED','STALE','UNAVAILABLE'].includes(row.status)?row.status:'UNKNOWN'}));
 return {
  verified:!!persisted,attemptId:attempt?.id??null,outcome:attempt?.outcome??null,mode:attempt?.mode??null,
  providerCheckedAt:persisted?attempt?.provider_checked_at??null:priorConfirmed?(lastValidDaily?.provider_checked_at??null):null,editionAt:stored?edition.requestedAt:null,
  checkedToday,recoveryEligible,recoveryUsed,coverageSufficient,retryAt,cooling,active:evidence.active,
  errorCode:attempt?.error_code??null,modelStatus,availableWeight,series,seriesStatus
 };
}
export async function checkNativeMacro(deps=dependencies){
 const before=await inspectNativeMacro(deps);
 const recover=before.recoveryEligible;
 if(before.checkedToday&&!recover&&(!isRecoveryWindow(deps.now(),env.MACRO_COMMISSION_AT_UTC)||before.recoveryUsed||before.modelStatus==='complete'&&before.series>=20))return {...before,status:'ALREADY_VERIFIED'};
 if(before.active||before.cooling)return {...before,status:'WAITING'};
 if(before.recoveryUsed&&!before.checkedToday)return {...before,status:'NOT_UPDATED'};
 if(before.checkedToday&&!recover)return {...before,status:'ALREADY_VERIFIED'};
 const response=await (recover?deps.recover:deps.collect)(new Request(ENDPOINT,{method:'POST',headers:{'X-ABCM-Update-Mode':'daily'}}));
 const payload=await response.json() as {requestedAt?:string;providerCheckedAt?:string;refreshResult?:string;errorCode?:string};
 const after=await inspectNativeMacro(deps);
 const newlyConfirmed=response.ok&&after.verified&&after.attemptId!==before.attemptId&&after.mode===(recover?'recovery':'daily')&&
  payload.requestedAt===after.editionAt&&payload.providerCheckedAt===after.providerCheckedAt&&payload.refreshResult===after.outcome;
 if(newlyConfirmed)return {...after,status:'VERIFIED'};
 if(after.checkedToday&&after.attemptId!==before.attemptId)return {...after,status:'ALREADY_VERIFIED'};
 return {...after,status:response.ok?'UNVERIFIED':'NOT_UPDATED',errorCode:payload.errorCode??after.errorCode};
}
