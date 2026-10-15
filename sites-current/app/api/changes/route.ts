import {getStore} from '../../../lib/server';
import {readResponse,errorResponse} from '../../../lib/http';
import {parseChangeQuery} from '../../../lib/change-query';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 let q;try{q=parseChangeQuery(new URL(request.url));}catch(e){return errorResponse(e instanceof Error?e.message:'INVALID_QUERY',400);}
 try{
  const store=getStore();if(q.since&&!await store.edition(q.since))return errorResponse('BASELINE_NOT_FOUND',404);
  const rows=await store.listEvents(q.limit+1,q.offset,q.kind,q.since,q);
  return readResponse(request,{events:rows.slice(0,q.limit),hasMore:rows.length>q.limit,limit:q.limit,offset:q.offset,filters:{kind:q.kind,series:q.seriesId,from:q.from,to:q.to}},30);
 }catch{return errorResponse('DATABASE_UNAVAILABLE');}
}
