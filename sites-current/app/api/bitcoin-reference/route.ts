import {readBitcoinReference} from '../../../lib/bitcoin-reference';
import {errorResponse,readResponse} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const reference=await readBitcoinReference();
 if(!reference)return errorResponse('SAVED_REFERENCE_UNAVAILABLE');
 return readResponse(request,{schema:'brange-bitcoin-reference-v1',scope:'saved-public-reference-not-live',
  provider:'CoinLore',usd:reference.usd,eur:reference.eur,syncedAt:reference.syncedAt,checkedAt:reference.checkedAt},0);
}
