import {publicEdition} from '../../../lib/public-release';
import {getStore} from '../../../lib/server';
import {readSharedRequest} from '../../../lib/shared-source';
import {errorResponse,readCurrentResponse} from '../../../lib/http';
import {readDailyReading} from '../../../lib/daily-reading-store';
import {validDay,editionDay,cutoff} from '../../../lib/compare-day';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const query=new URL(request.url).searchParams;
 const date=query.get('date')??'';
 const previous=query.get('previous')==='1';
 if(query.getAll('previous').length>1||query.getAll('date').length>1||(previous?query.has('date'):!validDay(date)||query.has('previous')))return errorResponse('INVALID_DATE',400);
 try{
  const {view,now,verification}=await readSharedRequest(getStore(),{quote:false});
  const current=view?.provenance.mode==='BRANGE_NATIVE'?publicEdition(view.edition,view.lastCheck,now):null;
  if(!current||current.committedAt!==query.get('at'))return errorResponse('EDITION_CHANGED',409);
  if(!previous&&date>=editionDay(current.committedAt))return errorResponse('INVALID_DATE',400);
  const reading=await readDailyReading(current,now,previous?undefined:cutoff(date),verification);
  return readCurrentResponse(request,reading);
 }catch{return errorResponse('DATABASE_UNAVAILABLE',503);}
}
