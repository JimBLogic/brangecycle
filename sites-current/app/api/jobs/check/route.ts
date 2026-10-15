import {env} from 'cloudflare:workers';
import {getStore} from '../../../../lib/server';
import {checkEconomy,checkBitcoin} from '../../../../lib/jobs';
import {errorResponse,SECURITY_HEADERS} from '../../../../lib/http';
import {readJobMode,JobRequestError} from '../../../../lib/job-request';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 // Protected twice: owner-private Sites dispatch plus a runtime flag disabled by default.
 // No provider URLs, credentials or economic inputs are accepted from callers.
 if(env.PRIVATE_JOBS_ENABLED!=='true')return errorResponse('PRIVATE_JOBS_DISABLED',403);
 if(request.headers.get('origin')&&request.headers.get('origin')!==new URL(request.url).origin)return errorResponse('CROSS_ORIGIN_WRITE_REJECTED',403);
 let mode;try{mode=await readJobMode(request);}catch(e){return e instanceof JobRequestError?errorResponse(e.message,e.status):errorResponse('INVALID_JOB',400);}
 try{const result=mode==='bitcoin'?await checkBitcoin(getStore()):await checkEconomy(getStore());return Response.json(result,{headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'}});}catch{return errorResponse('JOB_FAILED');}
}
