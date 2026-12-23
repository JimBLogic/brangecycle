import {fredObservationUrl,fredRequestInit,readFredHistory} from "./macro-core/app/data/fred-rest";
import {boundedBody} from './macro-core/lib/upstream-policy.mjs';

/** Fixed official-provider diagnostic, read-only. Never includes the URL, secret or raw errors. */
export async function probeFredM2(secret:string|undefined,request=fetch,now=Date.now()){
 const base={provider:'FRED',series:'M2SL',testedAt:new Date(now).toISOString()};
 if(!secret)return {...base,status:'NOT_CONFIGURED'};
 if(!/^[a-z0-9]{32}$/.test(secret))return {...base,status:'INVALID_KEY_FORMAT'};
 const url=fredObservationUrl('M2SL',secret,{sort_order:'desc',limit:'5'});
 let response:Response;
 try{
  response=await request(url,{...fredRequestInit,redirect:'manual',signal:AbortSignal.timeout(8000)});
 }catch(error){
  return {...base,status:error instanceof Error&&['TimeoutError','AbortError'].includes(error.name)?'TIMEOUT':'TRANSPORT_FAILED'};
 }
 const http=response.status;
 if(http<200||http>=300){
  let providerHint:string|null=null;
  try{
   const body=JSON.parse(new TextDecoder().decode(await boundedBody(response,16384)));
   if(typeof body?.error_message==='string'&&/api[_ -]?key|not registered|api key/i.test(body.error_message))providerHint='KEY_REJECTED';
  }catch{/* An HTML or malformed error is not proof of a rejected key. */}
  return {...base,http,status:http===429?'RATE_LIMITED':providerHint??(http===401||http===403?'ACCESS_DENIED':http>=300&&http<400?'REDIRECT_REFUSED':'PROVIDER_HTTP_ERROR')};
 }
 try{
  const body=JSON.parse(new TextDecoder().decode(await boundedBody(response,65536))) as {observations?:Array<{date?:string;value?:string}>};
  if(!Array.isArray(body.observations))return {...base,http,status:'INVALID_RESPONSE'};
  const points=body.observations.filter(o=>typeof o?.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(o.date)&&Number.isFinite(Date.parse(o.date))&&Date.parse(o.date)<=now&&new Date(o.date).toISOString().slice(0,10)===o.date&&typeof o.value==='string'&&/^\d+(?:\.\d+)?$/.test(o.value)&&Number(o.value)>0&&Number(o.value)<100000);
  return {...base,http,status:points.length?'VERIFIED':'NO_VALID_OBSERVATION',validPoints:points.length,latestObservation:points.map(o=>o.date!).sort().at(-1)??null};
 }catch{return {...base,http,status:'INVALID_RESPONSE'};}
}

/** Privileged, read-only verification of the exact production history transport. */
export async function probeFredCollection(secret:string|undefined){
 if(!secret || !/^[a-z0-9]{32}$/.test(secret))return probeFredM2(secret);
 const m2=await readFredHistory('M2SL',secret);
 const daily=m2.points.length ? await readFredHistory('DGS10',secret) : null;
 const summary=(item:Awaited<ReturnType<typeof readFredHistory>>|null)=>item&&({points:item.points.length,firstObservation:item.points[0]?.date??null,latestObservation:item.points.at(-1)?.date??null,error:item.error});
 return {provider:'FRED',mode:'collection-history-read-only',status:m2.points.length&&daily?.points.length?'VERIFIED':'NOT_VERIFIED',m2:summary(m2),treasury10y:summary(daily)};
}
