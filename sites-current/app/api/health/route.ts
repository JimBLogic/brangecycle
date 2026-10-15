import {getStore} from '../../../lib/server';
import {serveCurrent} from '../../../lib/economics/integrity';
import {VERSION,MODEL_VERSION} from '../../../lib/economics/registry';
import {getOperations} from '../../../lib/operations';
import {errorResponse,SECURITY_HEADERS} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(){try{const s=getStore();const [ops,raw,run,checks]=await Promise.all([getOperations(s),s.latest(),s.lastRun(),s.providerChecks()]);const e=serveCurrent(raw,checks,run);return Response.json({service:'BrangeCycle',release:VERSION,modelVersion:MODEL_VERSION,servedAt:ops.servedAt,audience:'owner-private',components:{frontend:'BUILT',api:'READY',database:'READY',observations:e?'AVAILABLE':'UNAVAILABLE',model:e?.status??'WITHHELD',sourceCheck:ops.verification},schedulerVerified:false,schedulerStatus:ops.automation.state,schedulerNote:'Autonomous trigger not activated. Existing weekly QA supervises read-only.',lastCompletedCheck:run,lastEdition:ops.latestEdition,providers:checks.map(c=>({...c,errorCode:c.errorCode&&/^[A-Z0-9_:.-]{1,80}$/.test(c.errorCode)?c.errorCode:c.errorCode?'SOURCE_ERROR':null})),operations:ops,macroUpstreamRequestsForThisRead:0},{headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'}});}catch{return errorResponse('DATABASE_UNAVAILABLE');}}
