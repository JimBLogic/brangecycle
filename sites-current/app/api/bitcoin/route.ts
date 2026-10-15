import {getStore} from '../../../lib/server';
import {readResponse,errorResponse} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{const q=await getStore().quote();return readResponse(request,{quote:q,status:q?.observedAt?Date.now()-Date.parse(q.observedAt)>15*60e3?'STALE':q.consensus.toUpperCase():'UNAVAILABLE'},0);}catch{return errorResponse('DATABASE_UNAVAILABLE');}}
