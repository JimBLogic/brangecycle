import {getStore} from '../../../lib/server';
import {getOperations} from '../../../lib/operations';
import {errorResponse,SECURITY_HEADERS} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(request:Request){const raw=new URL(request.url).searchParams.get('offset')??'0';if(!/^\d{1,5}$/.test(raw)||Number(raw)>10000)return errorResponse('INVALID_OFFSET',400);try{return Response.json(await getOperations(getStore(),Number(raw)),{headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'}});}catch{return errorResponse('DATABASE_UNAVAILABLE');}}
