import {POST as collect,readPersistedEdition} from "./app/api/data/route";
import {completedDaily,readRefreshEvidence} from "./db/refresh";
import {madridRefreshWindow} from "./lib/daily-refresh.mjs";

/** Triggered by the hosting scheduler, not by a visitor. The core owns its D1 lease. */
export async function refreshScheduledMacro(scheduledTime:number, origin:string,run=collect,now=Date.now()){
  const scheduled=new Date(scheduledTime);
  const localHour=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Madrid",hourCycle:"h23",hour:"2-digit"}).format(scheduled);
  const actualWindow=madridRefreshWindow(new Date(now));
  if(!["05","06"].includes(localHour)||scheduledTime<actualWindow||scheduledTime>now+5*60_000)
    return {status:"OUTSIDE_WINDOW"};
  const request=new Request(new URL("/api/macro/data",origin),{method:"POST",headers:{"X-ABCM-Update-Mode":"daily"}});
  const before=await readRefreshEvidence(now);
  if(before.dailyEvidenceUnavailable)return {status:"UNVERIFIED",dayClosed:false,currentEditionVerified:false};
  const closed=completedDaily(before,now);
  let returnedAt:string|undefined;
  if(!closed){
    const response=await run(request);
    const reply=await response.json() as {refreshResult?:string;requestedAt?:string};
    if(!response.ok)return {status:"FAILED",http:response.status,reason:reply.refreshResult??null};
    returnedAt=reply.requestedAt;
  }
  // HTTP success and matching timestamps can both describe a manual cooldown.
  // Read the original daily proof and the persisted edition independently.
  const verified=await readPersistedEdition(new Request(request.url));
  const durable=verified?.ok?await verified.json() as {requestedAt?:string}:null;
  const finished=Date.now();
  const evidence=await readRefreshEvidence(finished);
  const dayClosed=madridRefreshWindow(finished)===actualWindow&&completedDaily(evidence,finished);
  const currentEditionVerified=dayClosed&&!!durable?.requestedAt&&completedDaily(evidence,finished,durable.requestedAt);
  const confirmed=currentEditionVerified&&(closed||returnedAt===durable?.requestedAt);
  return {status:confirmed?"VERIFIED":"UNVERIFIED",dayClosed,currentEditionVerified,
    requestedAt:durable?.requestedAt??null,outcome:dayClosed?evidence.latestValidDaily?.outcome??null:null};
}
