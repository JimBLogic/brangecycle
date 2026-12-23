import {getBindings,readLatestMacroSnapshot} from '../../../lib/macro-core/db/runtime';
import {readPublicFreshness} from '../../../lib/public-freshness';
import {PUBLIC_MODEL} from '../../../lib/public-release';
import {errorResponse,SECURITY_HEADERS} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(){
 try{
  const {db}=getBindings();
  await db.prepare('SELECT 1 AS ok').first();
  const [edition,freshness]=await Promise.all([readLatestMacroSnapshot(),readPublicFreshness()]);
  return Response.json({service:'BrangeCycle',audience:'public-beta',editionVariant:PUBLIC_MODEL,
    status:edition?'AVAILABLE':'AWAITING_EDITION',editionAt:edition?.requestedAt??null,freshness},{
    status:edition?200:503,headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'},
  });
 }catch{return errorResponse('DATABASE_UNAVAILABLE');}
}
