import {getStore} from '../../../lib/server';
import {serveEdition,applyChecks} from '../../../lib/economics/integrity';
import {verificationRecency} from '../../../lib/operations';
import {VERSION,MODEL_VERSION} from '../../../lib/economics/registry';
import {errorResponse,SECURITY_HEADERS} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(){try{const s=getStore();const [edition,run,checks]=await Promise.all([s.latest(),s.lastRun(),s.providerChecks()]);const lastVerifiedCheckAt=run?.last_verified_at??null;
 const e=applyChecks(serveEdition(edition,Date.now(),lastVerifiedCheckAt),checks);
 const recency=verificationRecency(lastVerifiedCheckAt);
 const lastOutcome=run?.status??'NOT_VERIFIED';
 const checkState=lastOutcome==='FAILED'?'FAILED':lastOutcome==='DEGRADED'?'DEGRADED':recency==='NO_SUCCESS'?'NOT_VERIFIED':recency;return Response.json({service:'BrangeCycle',release:VERSION,modelVersion:MODEL_VERSION,servedAt:new Date().toISOString(),audience:'owner-private',components:{frontend:'BUILT',api:'READY',database:'READY',observations:e?'AVAILABLE':'UNAVAILABLE',model:e?.status??'WITHHELD',sourceCheck:checkState},schedulerVerified:false,schedulerStatus:"BLOCKED_PLAN_TASK_LIMIT",schedulerNote:'Runtime clock freshness is separate from a proven scheduled invocation.',lastCompletedCheck:run,lastVerifiedCheckAt,latestJobOutcome:lastOutcome,lastEdition:e?{id:e.id,hash:e.contentHash,committedAt:e.committedAt,effectiveAsOf:e.effectiveAsOf,coverage:e.inputsCoverage}:null,providers:checks,macroUpstreamRequestsForThisRead:0},{headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'}});}catch{return errorResponse('DATABASE_UNAVAILABLE');}}
