import {POST as collect,readPersistedEdition} from "./app/api/data/route";
import {madridRefreshWindow} from "./lib/daily-refresh.mjs";

/** Triggered by the hosting scheduler, not by a visitor. The core owns its D1 lease. */
export async function refreshScheduledMacro(scheduledTime:number, origin:string,run=collect,now=Date.now()){
  const scheduled=new Date(scheduledTime);
  const localHour=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Madrid",hourCycle:"h23",hour:"2-digit"}).format(scheduled);
  const actualWindow=madridRefreshWindow(new Date(now));
  if(!["05","06"].includes(localHour)||scheduledTime<actualWindow||scheduledTime>now+5*60_000)
    return {status:"OUTSIDE_WINDOW"};
  const request=new Request(new URL("/api/macro/data",origin),{method:"POST",headers:{"X-ABCM-Update-Mode":"daily"}});
  const response=await run(request);
  const reply=await response.json() as {refreshResult?:string;requestedAt?:string};
  if(!response.ok)return {status:"FAILED",http:response.status,reason:reply.refreshResult??null};
  const verified=await readPersistedEdition(new Request(request.url));
  const durable=verified?await verified.json() as {requestedAt?:string;updateEvidence?:{lastAttempt?:{outcome?:string}}}:null;
  return {status:reply.requestedAt&&reply.requestedAt===durable?.requestedAt?"VERIFIED":"UNVERIFIED",
    requestedAt:durable?.requestedAt??null,outcome:durable?.updateEvidence?.lastAttempt?.outcome??null};
}
