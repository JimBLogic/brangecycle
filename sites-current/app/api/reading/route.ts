import {publicEdition} from '../../../lib/public-release';
import {getStore} from '../../../lib/server';
import {readShared} from '../../../lib/shared-source';
import {errorResponse,readResponse} from '../../../lib/http';
import {readDailyReading} from '../../../lib/daily-reading-store';
import {validDay,editionDay,cutoff} from '../../../lib/compare-day';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const query=new URL(request.url).searchParams;
 const date=query.get('date')??'';
 if(!validDay(date))return errorResponse('INVALID_DATE',400);
 try{
  const view=await readShared(getStore());
  const current=view.provenance.mode==='BRANGE_NATIVE'?publicEdition(view.edition,view.lastCheck):null;
  if(!current||current.committedAt!==query.get('at'))return errorResponse('EDITION_CHANGED',409);
  if(date>=editionDay(current.committedAt))return errorResponse('INVALID_DATE',400);
  const reading=await readDailyReading(current,Date.now(),cutoff(date));
  return readResponse(request,reading,0);
 }catch{return errorResponse('DATABASE_UNAVAILABLE',503);}
}
