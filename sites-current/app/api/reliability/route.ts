import {readPublicReliability} from '../../../lib/public-reliability';
import {errorResponse,readResponse} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const reliability=await readPublicReliability();
 return reliability?readResponse(request,reliability,0):errorResponse('RELIABILITY_UNAVAILABLE');
}
