import {getStore} from '../../../../lib/server';
import {readResponse,errorResponse} from '../../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){const {id}=await params;if(!/^bc-[a-f0-9]{24}$/.test(id))return errorResponse('INVALID_SNAPSHOT_ID',400);try{const edition=await getStore().edition(id);if(!edition)return errorResponse('SNAPSHOT_NOT_FOUND',404);return readResponse(request,{historical:true,currentReading:false,edition},3600);}catch{return errorResponse('SNAPSHOT_UNAVAILABLE');}}
