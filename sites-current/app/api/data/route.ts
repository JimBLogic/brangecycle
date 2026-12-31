import {publicEdition} from '../../../lib/public-release';
import {getStore} from '../../../lib/server';
import {readShared} from '../../../lib/shared-source';
import {readResponse,errorResponse} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{
 const started=performance.now();const s=getStore();const view=await readShared(s);const readMs=performance.now()-started;
 const validationStart=performance.now();const e=publicEdition(view.edition,view.provenance.mode==='BRANGE_NATIVE'?view.lastCheck:null);if(!e)return errorResponse('NO_VALID_EDITION');
 const {series:_series,...edition}=e;void _series;
 const response=await readResponse(request,{...edition,lastCheck:view.lastCheck,sharedSource:{mode:view.provenance.mode,sourceEditionAt:view.provenance.sourceEditionAt}},30);
 response.headers.set('Server-Timing',`read;dur=${readMs.toFixed(2)}, validate;dur=${(performance.now()-validationStart).toFixed(2)}`);
 return response;
}catch{return errorResponse('DATABASE_UNAVAILABLE');}}
export async function POST(){return errorResponse('READ_ONLY_ENDPOINT',405);}
