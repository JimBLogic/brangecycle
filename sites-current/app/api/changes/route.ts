import {archivePage} from '../../../lib/archive-page';
import {publicEvents,publicSeries} from '../../../lib/public-release';
import {getStore} from '../../../lib/server';
import {readResponse,errorResponse} from '../../../lib/http';
import {parseChangeQuery} from '../../../lib/change-query';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 let q;try{q=parseChangeQuery(new URL(request.url));}catch(e){return errorResponse(e instanceof Error?e.message:'INVALID_QUERY',400);}
 try{
  const store=getStore();if(q.since&&!await store.edition(q.since))return errorResponse('BASELINE_NOT_FOUND',404);
  if(q.seriesId&&!publicSeries(q.seriesId))return errorResponse('SERIES_NOT_IN_PUBLIC_BETA',404);
  const rows=await store.listEvents(q.limit+1,q.offset,q.kind,q.since,{...q,publicOnly:true});
  return readResponse(request,{...archivePage(publicEvents(rows),q.limit),archive:'editorial',limit:q.limit,offset:q.offset,filters:{kind:q.kind,series:q.seriesId,from:q.from,to:q.to}},30);
 }catch{return errorResponse('DATABASE_UNAVAILABLE');}
}
