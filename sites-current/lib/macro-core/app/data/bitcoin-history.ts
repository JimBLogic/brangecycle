import {bitcoinHistoryPoints,retainHistory} from '../../lib/observation-integrity.mjs';
import {fetchUpstream,getUpstreamHealth} from './upstream';

type Point={date:string;value:number};
const DAY_MS=86_400_000;
const ORIGIN='https://api.blockchain.info/charts/market-price';
export const BTC_HISTORY_PROVIDER='Blockchain.com Charts';
const windowUrl=(window:'30days'|'5years')=>`${ORIGIN}?timespan=${window}&format=json&sampled=false`;

const transport={request:fetchUpstream,health:getUpstreamHealth};
type Transport=Pick<typeof transport,'request'|'health'>;

function usable(points:Point[],previous:Point[],now:number) {
 const last=points.at(-1), former=previous.at(-1);
 const age=last?now-Date.parse(last.date):NaN;
 return age>=0 && age<3*DAY_MS && (!former || last!.date>=former.date);
}

/** Keep the same daily USD history contract. Spot and public projection are separate. */
export async function collectBitcoinHistory(previous:Point[], now=Date.now(), deps:Transport=transport) {
 const span=previous.length>=365 && Date.parse(previous.at(-1)!.date)-Date.parse(previous[0].date)>=365*DAY_MS
   && now-Date.parse(previous.at(-1)!.date)>=0 && now-Date.parse(previous.at(-1)!.date)<26*DAY_MS;
 const windows:('30days'|'5years')[]=span?['30days']:['5years','30days'];
 let refreshed:Point[]=[];
 for (const window of windows) {
  const id=`blockchain-history-${window}`;
  try {
   const response=await deps.request(windowUrl(window),{headers:{Accept:'application/json'}},{id,timeoutMs:5000,maxAttempts:1});
   if(!response.ok){
    await response.body?.cancel();
    // Never use another query as a way to bypass access or rate restrictions.
    if(![500,502,503,504,408].includes(response.status) || response.headers.has('retry-after'))break;
    continue;
   }
   const points:Point[]=bitcoinHistoryPoints(await response.json(),now);
   if(usable(points,previous,now)){refreshed=points;break;}
  } catch {
   const kind=deps.health().find(item=>item.id===id)?.failureKind;
   if(kind!=='timeout'&&kind!=='network')break;
  }
 }
 const points:Point[]=retainHistory(refreshed,previous);
 return {points,source:refreshed.length?BTC_HISTORY_PROVIDER:points.length?`${BTC_HISTORY_PROVIDER} · last-known-good`:'unavailable'};
}
