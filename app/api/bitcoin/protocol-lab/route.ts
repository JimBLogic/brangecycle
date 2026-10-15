import {feeCost,issuanceAtHeight} from '../../../../lib/bitcoin/protocol-lab';
import {SECURITY_HEADERS} from '../../../../lib/http';

export const dynamic='force-dynamic';

/**
 * Original, deterministic educational Bitcoin arithmetic.
 * No provider calls, wallet addresses, authentication tokens, D1 or ABCM.
 * No live network/quote claims and no transaction broadcast.
 */
export async function GET(request:Request){
 try {
  if(request.url.length>2000)return invalid();
  const uri=new URL(request.url);
  const allowed=new Set(['height','vbytes','sat_per_vb']);
  for(const key of uri.searchParams.keys())if(!allowed.has(key))return invalid();
  for(const key of allowed)if(uri.searchParams.getAll(key).length>1)return invalid();
  const rawHeight=uri.searchParams.get('height');
  const rawVsize=uri.searchParams.get('vbytes');
  const rawRate=uri.searchParams.get('sat_per_vb');
  if(rawHeight===null&&rawVsize===null&&rawRate===null)return invalid();
  if((rawVsize===null)!==(rawRate===null))return invalid();
  let issuance:ReturnType<typeof issuanceAtHeight>|null=null;
  let fee:ReturnType<typeof feeCost>|null=null;
  if(rawHeight!==null){
   if(!/^(0|[1-9]\d{0,8})$/.test(rawHeight))return invalid();
   issuance=issuanceAtHeight(Number(rawHeight));
  }
  if(rawVsize!==null&&rawRate!==null){
   if(!/^[1-9]\d{0,6}$/.test(rawVsize))return invalid();
   fee=feeCost(Number(rawVsize),rawRate);
  }
  return Response.json({
   service:'BrangeCycle',
   kind:'DETERMINISTIC_BITCOIN_ARITHMETIC',
   version:'brangecycle-bitcoin-protocol-1',
   data:{issuance,fee},
   provenance:{
    source:'Bitcoin public consensus subsidy rules and supplied fee assumptions',
    sourceCode:'lib/bitcoin/protocol-lab.ts',
    networkObservation:false,
    fiatPriceObservation:false,
    warnings:[
     'Theoretical scheduled subsidy counts the unspendable genesis block; not circulating supply.',
     'Fee calculations are estimates based only on user-supplied vbytes and sat/vB, not transaction size or confirmation guarantees.',
     'This is educational protocol mathematics, not financial advice.'
    ]
   }
  },{headers:{...SECURITY_HEADERS,'Cache-Control':'private, max-age=3600'}});
 } catch {return invalid();}
}

function invalid(){
 return Response.json(
  {status:'INVALID_PARAMETERS',description:'Supply height and/or both vbytes and sat_per_vb within supported bounds.'},
  {status:400,headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'}}
 );
}

export async function POST(){return Response.json(
 {status:'READ_ONLY_ENDPOINT'},
 {status:405,headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'}}
);}
