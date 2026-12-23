// Optional development check only. No account, project credentials, user data,
// external writes, raw quotes in logs, retries, or scheduled traffic.
import {pathToFileURL} from 'node:url';
const endpoints=[
 ['CoinGecko','https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',v=>v?.bitcoin?.usd],
 ['CoinMarketCap','https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/listings/latest?start=1&limit=10&convert=USD',
  v=>Array.isArray(v?.data)?v.data.find(x=>x.id===1&&x.symbol==='BTC')?.quote?.USD?.price:null],
 ['CoinLore','https://api.coinlore.net/api/v2/price/?ids=bitcoin&vs=usd,eur',
  v=>v?.data?.bitcoin?.symbol==='BTC'&&Number(v.data.bitcoin.prices?.EUR)>0?Number(v.data.bitcoin.prices?.USD):null],
];
export async function inspectCryptoEndpoints(request=fetch){
 const checks=[];
 for(const [provider,url,read] of endpoints){
  try{
   const r=await request(url,{headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(6000)});
   if(!r.ok){await r.body?.cancel();checks.push({provider,status:'HTTP '+r.status});continue;}
   const value=read(await r.json());
   checks.push({provider,status:Number.isFinite(value)&&value>0?'PASS':'UNEXPECTED_RESPONSE'});
  }catch{ checks.push({provider,status:'UNAVAILABLE'}); }
 }
 return checks;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const checks=await inspectCryptoEndpoints();
 console.table(checks);
 if(checks.some(x=>x.status!=='PASS'))process.exitCode=1;
}
