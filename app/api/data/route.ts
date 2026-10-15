import {getStore} from '../../../lib/server';
import {serveEdition,applyChecks} from '../../../lib/economics/integrity';
import {readResponse,errorResponse} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{
 const started=performance.now();const s=getStore();const {edition:raw,checks,run}=await s.readState();const readMs=performance.now()-started;
 const validationStart=performance.now();const e=applyChecks(serveEdition(raw,Date.now(),run?.last_verified_at??null),checks);if(!e)return errorResponse('NO_VALID_EDITION');
 const {series:_series,...edition}=e;void _series;
 const response=await readResponse(request,{...edition,lastCheck:run},30);
 response.headers.set('Server-Timing',`read;dur=${readMs.toFixed(2)}, validate;dur=${(performance.now()-validationStart).toFixed(2)}`);
 return response;
}catch{return errorResponse('DATABASE_UNAVAILABLE');}}
export async function POST(){return errorResponse('READ_ONLY_ENDPOINT',405);}
