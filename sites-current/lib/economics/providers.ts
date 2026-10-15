import {parseFredCsv,parseCboeCsv,alignedDifference} from '../../vendor/abcm/series-quality.mjs';
import {bitcoinHistoryPoints,treasuryDebtPoints} from '../../vendor/abcm/observation-integrity.mjs';
import {resolveBitcoinConsensus} from '../../vendor/abcm/bitcoin-consensus.mjs';
import {validVenueObservation} from '../../vendor/abcm/bitcoin-provider.mjs';
import {SERIES,BY_KEY} from './registry';
import {sha256,validPoints} from './integrity';
import {parseWorldBankGoldWorkbook} from './gold';
import type {ProviderCheck,Intake,Point,Quote} from './types';
import {unzipSync,strFromU8} from 'fflate';
const HOSTS=new Set(['fred.stlouisfed.org','api.db.nomics.world','api.bls.gov','thedocs.worldbank.org','cdn-api.cboe.com','api.fiscaldata.treasury.gov','api.blockchain.info','api.exchange.coinbase.com','api.kraken.com']);
export function allowedUrl(raw:string){const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||!HOSTS.has(u.hostname)||(u.port&&u.port!=='443'))throw new Error('UPSTREAM_NOT_ALLOWED');return u;}
export function retryAfter(value:string|null,now=Date.now()){if(!value)return 0;const n=Number(value);return Number.isFinite(n)?Math.max(0,n*1000):Math.max(0,Date.parse(value)-now)||0;}
export class Transport {
 checks:ProviderCheck[]=[];attempts=0;
 constructor(private fetcher:typeof fetch=fetch,private limit=32,private previousCircuits:Record<string,{failures:number;checkedAt:string}>={}){}
 async body(url:string,providerId:string,seriesKeys:string[],kind:'json'|'csv'|'xlsx',init:RequestInit={}):Promise<Uint8Array|null>{
  allowedUrl(url);const checkedAt=new Date().toISOString();const start=performance.now();let status:number|null=null,errorCode:string|null=null,body:Uint8Array|null=null,attempts=0;
  const prior=this.previousCircuits[providerId];if(prior&&prior.failures>=2&&Date.now()-Date.parse(prior.checkedAt)<5*60e3)errorCode='CIRCUIT_OPEN';
  while(!errorCode&&attempts<2){
   if(this.attempts>=this.limit){errorCode='REQUEST_BUDGET';break;}attempts++;this.attempts++;
   const abort=new AbortController();const timeout=setTimeout(()=>abort.abort(),12000);
   try{
    const response=await this.fetcher(url,{...init,headers:{Accept:kind==='json'?'application/json':kind==='csv'?'text/csv':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',...init.headers},redirect:'manual',signal:abort.signal});status=response.status;
    if(!response.ok){await response.body?.cancel();if([429,503,502,504,500,408].includes(status)&&attempts<2){const wait=retryAfter(response.headers.get('retry-after'));if(wait>1500){errorCode=`HTTP_${status}_RETRY_DEFERRED`;break;}await new Promise(resolve=>setTimeout(resolve,Math.max(wait,150)+Math.random()*150));continue;}errorCode=`HTTP_${status}`;break;}
    if(Number(response.headers.get('content-length'))>8*1024*1024)throw new Error('BODY_TOO_LARGE');
    const reader=response.body?.getReader();if(!reader)throw new Error('EMPTY_BODY');const parts:Uint8Array[]=[];let size=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8*1024*1024)throw new Error('BODY_TOO_LARGE');parts.push(value);}}catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
    const bytes=new Uint8Array(size);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length;}
    const text=new TextDecoder().decode(bytes.slice(0,256)).trim();if(/^<!doctype|^<html|^<head/i.test(text))throw new Error('UNEXPECTED_HTML');
    if(kind==='json')JSON.parse(new TextDecoder().decode(bytes));if(kind==='xlsx'&&(bytes[0]!==80||bytes[1]!==75))throw new Error('INVALID_XLSX');
    body=bytes;break;
   }catch(e){errorCode=abort.signal.aborted?'TIMEOUT':e instanceof Error?e.message:'NETWORK_ERROR';}
   finally{clearTimeout(timeout);}
  }
  this.checks.push({id:crypto.randomUUID(),providerId,seriesKeys,checkedAt,success:body!==null,errorCode,attempts,latencyMs:Math.round(performance.now()-start),bodyHash:body?await sha256(body):null,status});return body;
 }
 async json(url:string,id:string,keys:string[],init:RequestInit={}){const b=await this.body(url,id,keys,'json',init);return b?JSON.parse(new TextDecoder().decode(b)):null;}
 async csv(url:string,id:string,keys:string[]){const b=await this.body(url,id,keys,'csv');return b?new TextDecoder().decode(b):null;}
}
const DBN:Record<string,[string,string,string]>={m2:['FED','H6_H6_M2','M2.M'],fedFunds:['FED','H15','RIFSPFF_N.M'],treasury10y:['FED','H15','RIFLGFCY10_N.B'],treasury2y:['FED','H15','RIFLGFCY02_N.B'],dollar:['FED','H10','JRXWTFB_N.B'],industrialProduction:['FED','G17_IP_MAJOR_INDUSTRY_GROUPS','IP.B50001.S'],capacityUtilization:['FED','G17_CAPUTL','CAPUTL.B50001.S'],oil:['EIA','PET','RWTC.D']};
export function parseFredTransport(bytes:Uint8Array):Record<string,Point[]>{
 if(bytes[0]===80&&bytes[1]===75){
  const files=unzipSync(bytes,{filter:f=>f.name.endsWith('.csv')&&f.originalSize<=8*1024*1024});
  if(Object.values(files).reduce((n,b)=>n+b.length,0)>12*1024*1024)throw new Error('ARCHIVE_TOO_LARGE');
  return Object.assign({},...Object.values(files).map(b=>parseFredCsv(strFromU8(b))));
 }
 const text=new TextDecoder().decode(bytes);if(!/^\uFEFF?(DATE|observation_date),/.test(text))throw new Error('INVALID_FRED_CSV');return parseFredCsv(text);
}
export async function collectQuote(t=new Transport()):Promise<Quote>{
 const [cb,kr]=await Promise.all([t.json('https://api.exchange.coinbase.com/products/BTC-USD/ticker','coinbase',['bitcoinSpot']),t.json('https://api.kraken.com/0/public/Ticker?pair=XBTUSD','kraken',['bitcoinSpot'])]);
 const observations=[];const a=validVenueObservation({source:'coinbase',price:cb?.price,observedAt:cb?.time});
 if(a&&Date.now()-Date.parse(a.observedAt)<=15*60e3)observations.push({...a,timestampMeaning:'venue trade time'});
 const ticker=kr?.error?.length?null:kr?.result?Object.values(kr.result)[0] as {c?:string[]}:null;
 const b=validVenueObservation({source:'kraken',price:ticker?.c?.[0],observedAt:new Date().toISOString()});if(b)observations.push({...b,timestampMeaning:'retrieval time; venue ticker provides no trade timestamp'});
 return {...resolveBitcoinConsensus(observations),observations,checkedAt:new Date().toISOString()} as Quote;
}
export async function collectIntake(t=new Transport()):Promise<Intake>{
 const checkedAt=new Date().toISOString();const series:Record<string,Point[]>={};const providers:Record<string,string>={};
 const defs=SERIES.filter(s=>!['gold','bitcoin'].includes(s.key));
 const batch=await t.body(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${defs.map(d=>d.id).join(',')}&cosd=2015-01-01`,'fred-csv',defs.map(d=>d.key),'csv');
 let parsed:Record<string,Point[]>={};try{if(batch)parsed=parseFredTransport(batch);}catch{/* Application-invalid content never supplies observations. */}
 const select=(key:string,p:Point[],provider:string)=>{try{const v=validPoints(p,key);if(v.length&&(!series[key]?.length||v.at(-1)!.date>=series[key].at(-1)!.date)){series[key]=v;providers[key]=provider;}}catch{t.checks.push({id:crypto.randomUUID(),providerId:provider,seriesKeys:[key],checkedAt,success:false,errorCode:'INVALID_OBSERVATION',attempts:0,latencyMs:0,bodyHash:null,status:null});}};
 for(const d of defs)select(d.key,(parsed[d.id]??[]).filter((p:Point)=>p.date>='2015-01-01'),'fred-csv');
 // Official multi-frequency downloads can omit requested series; fill only missing IDs.
 const omitted=defs.filter(d=>!series[d.key]?.length);let individualCursor=0;
 await Promise.all(Array.from({length:Math.min(3,omitted.length)},async()=>{while(individualCursor<omitted.length){const d=omitted[individualCursor++];const bytes=await t.body(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${d.id}&cosd=2015-01-01`,'fred-'+d.key,[d.key],'csv');if(bytes){try{const values=parseFredTransport(bytes);select(d.key,(values[d.id]??[]).filter(p=>p.date>='2015-01-01'),'fred-csv');}catch{/* Invalid body is not promoted. */}}}}));
 // Four bounded fallback workers. No alternate units or annual fiscal substitution.
 const missing=Object.entries(DBN).filter(([key])=>!series[key]?.length||Date.now()-Date.parse(series[key].at(-1)!.date)>BY_KEY[key].maxAgeDays*864e5);
 let cursor=0;await Promise.all(Array.from({length:Math.min(4,missing.length)},async()=>{while(cursor<missing.length){const [key,[provider,dataset,code]]=missing[cursor++];const p=await t.json(`https://api.db.nomics.world/v22/series/${provider}/${dataset}/${code}?observations=1`,'dbnomics-'+key,[key]);const doc=p?.series?.docs?.[0];const points:Point[]=[];if(doc?.period&&doc?.value)for(let i=0;i<doc.period.length;i++){const raw=String(doc.period[i]);const date=/^\d{4}-\d{2}$/.test(raw)?raw+'-01':raw.slice(0,10);const value=typeof doc.value[i]==='number'?doc.value[i]:Number(doc.value[i]);if(Number.isFinite(value)&&date>='2015-01-01'&&doc.value[i]!=='NA'&&doc.value[i]!==null)points.push({date,value});}select(key,points,'dbnomics/'+provider);}}));
 const needsLabour=!series.cpi?.length||!series.unemployment?.length;
 const labour=needsLabour?await t.json('https://api.bls.gov/publicAPI/v1/timeseries/data/','bls',['cpi','unemployment'],{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({seriesid:['CUSR0000SA0','LNS14000000'],startyear:String(new Date().getUTCFullYear()-2),endyear:String(new Date().getUTCFullYear())})}):null;
 for(const [key,id] of [['cpi','CUSR0000SA0'],['unemployment','LNS14000000']]){if(labour?.status==='REQUEST_SUCCEEDED'){const row=labour.Results?.series?.find((s:{seriesID:string})=>s.seriesID===id);select(key,(row?.data??[]).filter((p:{period:string;value:string})=>/^M(0[1-9]|1[0-2])$/.test(p.period)&&p.value.trim()!==''&&Number.isFinite(Number(p.value))).map((p:{year:string;period:string;value:string})=>({date:`${p.year}-${p.period.slice(1)}-01`,value:Number(p.value)})),'bls');}}
 if(!series.yieldCurve?.length&&series.treasury10y&&series.treasury2y)select('yieldCurve',alignedDifference(series.treasury10y,series.treasury2y),'derived/FED');
 const goldUrl='https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx';
 const gold=await t.body(goldUrl,'worldbank-pink-sheet',['gold'],'xlsx');if(gold){try{select('gold',parseWorldBankGoldWorkbook(gold.buffer as ArrayBuffer),'worldbank-pink-sheet');}catch{/* invalid workbook stays unavailable */}}
 // Context rights are not cleared for commercial redistribution; private analysis only.
 await Promise.all(['VIX','SPX'].map(async code=>{const key=code==='VIX'?'vix':'sp500';if(series[key]?.length&&Date.now()-Date.parse(series[key].at(-1)!.date)<14*864e5)return;const text=await t.csv(`https://cdn-api.cboe.com/api/global/us_indices/daily_prices/${code}_History.csv`,'cboe-'+code,[key]);if(text)select(key,parseCboeCsv(text,code),'cboe');}));
 const [debt,hist,quote]=await Promise.all([
  t.json('https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/debt_to_penny?filter=record_date:gte:2015-01-01&sort=record_date&page%5Bsize%5D=10000','treasury',['treasuryDebt']),
  t.json('https://api.blockchain.info/charts/market-price?timespan=5years&format=json&sampled=true','blockchain-charts',['bitcoin']),collectQuote(t)
 ]);
 select('bitcoin',bitcoinHistoryPoints(hist),'blockchain-charts');
 const debtPoints=treasuryDebtPoints(debt);if(debtPoints.length&&debtPoints.every((p:Point)=>p.value>0&&p.value<1e7&&Date.parse(p.date)<=Date.now()))series.treasuryDebt=debtPoints;
 for(const d of SERIES){const points=series[d.key]??[];t.checks.push({id:crypto.randomUUID(),providerId:'observation:'+d.key,selectedProvider:providers[d.key],seriesKeys:[d.key],checkedAt:new Date().toISOString(),success:points.length>0,errorCode:points.length?null:'NO_VALID_OBSERVATION',attempts:0,latencyMs:0,bodyHash:points.length?await sha256(JSON.stringify(points)):null,status:null});}
 return {series,providers,checks:t.checks,quote,checkedAt};
}
