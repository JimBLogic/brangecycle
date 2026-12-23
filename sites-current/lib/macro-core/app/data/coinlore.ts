import {sourcePolicy} from './source-registry';
import {fetchUpstream} from './upstream';

const URL_BTC='https://api.coinlore.net/api/v2/price/?ids=bitcoin&vs=usd,eur';
const HOUR=3600000;
export const PUBLIC_BTC_REFERENCE_ID='public:coinlore:btc:usd-eur';
export type BitcoinReference={provider:'CoinLore';syncedAt:string;checkedAt:string;usd:number;eur:number};
const record=(o:unknown):Record<string,unknown>=>o && typeof o==='object' && !Array.isArray(o)?o as Record<string,unknown>:{};
const price=(v:unknown)=>{
  const n=typeof v==='string' && /^\d+(?:\.\d+)?$/.test(v)?Number(v):v;
  return typeof n==='number' && Number.isFinite(n) && n>0 && n<1e10?n:null;
};
const stamp=(v:unknown)=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(v)?Date.parse(v):NaN;

// Only explicitly attributed fields may leave the collector. No exchange,
// provider fallback, historical export, or feed into the macro score.
export function storedReference(raw:unknown,now=Date.now()):BitcoinReference|null {
  const v=record(raw), usd=price(v.usd),eur=price(v.eur);
  const synced=stamp(v.syncedAt),checked=stamp(v.checkedAt);
  if(v.provider!=='CoinLore'||usd===null||eur===null||
    !Number.isFinite(synced)||!Number.isFinite(checked)||checked>now+60000||
    synced>checked+60000||checked-synced>HOUR||now-synced>36*HOUR)return null;
  return {provider:'CoinLore',usd,eur,syncedAt:new Date(synced).toISOString(),checkedAt:new Date(checked).toISOString()};
}

export async function collectReference(request=fetchUpstream,clock=Date.now) {
  try {
    const r=await request(URL_BTC,{headers:{Accept:'application/json'}},sourcePolicy('coinlore'));
    if(!r.ok||!r.headers.get('content-type')?.toLowerCase().includes('application/json')){
      await r.body?.cancel();
      return null;
    }
    const root=record(await r.json()),btc=record(record(root.data).bitcoin);
    if(btc.id!=='90'||btc.symbol!=='BTC'||btc.nameid!=='bitcoin')return null;
    const prices=record(btc.prices),now=clock();
    return storedReference({provider:'CoinLore',syncedAt:record(root.meta).synced_at,
      checkedAt:new Date(now).toISOString(),usd:prices.USD,eur:prices.EUR},now);
  } catch {return null;}
}
