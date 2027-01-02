import {researchReadOnly,researchFreshness,unavailableScope,type ResearchScope} from "../../../lib/research-surface";
import {readPersistedEdition} from "../../../lib/macro-core/app/api/data/route";
import {getBindings,readLatestMacroSnapshot} from '../../../lib/macro-core/db/runtime';
import {readPublicFreshness} from '../../../lib/public-freshness';
import {PUBLIC_MODEL} from '../../../lib/public-release';
import {errorResponse,SECURITY_HEADERS} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(){
 try{
  const {db}=getBindings();
  await db.prepare('SELECT 1 AS ok').first();
  if(researchReadOnly()){
   let scope:ResearchScope=unavailableScope(),now=Date.now();
   const response=await readPersistedEdition(new Request('https://brange.local/api/macro/data'),(_proof,at,value)=>{now=at;scope=value??unavailableScope();});
   const edition=response?.ok?await response.json() as {requestedAt?:string}:null;
   return Response.json({service:'BrangeCycle',audience:'public-beta',editionVariant:PUBLIC_MODEL,status:edition?'AVAILABLE':'AWAITING_EDITION',editionAt:edition?.requestedAt??null,freshness:researchFreshness(scope,now),integrity:scope},{status:edition?200:503,headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'}});
  }
  const [edition,freshness]=await Promise.all([readLatestMacroSnapshot(),readPublicFreshness()]);
  return Response.json({service:'BrangeCycle',audience:'public-beta',editionVariant:PUBLIC_MODEL,
    status:edition?'AVAILABLE':'AWAITING_EDITION',editionAt:edition?.requestedAt??null,freshness},{
    status:edition?200:503,headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'},
  });
 }catch{return errorResponse('DATABASE_UNAVAILABLE');}
}
