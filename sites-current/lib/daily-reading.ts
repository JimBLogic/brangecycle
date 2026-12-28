import {BY_KEY} from './economics/registry';

export const BRIEF_KEYS=['dollar','treasury10y','creditSpread','m2','cpi','unemployment','oil','sp500','vix','bitcoin'] as const;
export type BriefKey=typeof BRIEF_KEYS[number];
type Datum={date:string;value:number};
type Provenance={modelStatus?:string;availableWeight?:number;sourcePolicyVersion?:string};
type Freshness={key:string;source?:string;status?:string};
export type BriefEdition={at:string;index:number|null;meta:Provenance;latest:Partial<Record<BriefKey,Datum>>;freshness:Freshness[]};
export type Move={key:BriefKey;before:Datum;after:Datum;delta:number;unit:'percent'|'native';source:string;material:boolean;revision:boolean};
const isoDay=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
function comparable(key:BriefKey,old:BriefEdition,next:BriefEdition):Move|null{
 const before=old.latest[key],after=next.latest[key], rule=BY_KEY[key];
 const f0=old.freshness.find(x=>x.key===key),f1=next.freshness.find(x=>x.key===key);
 if(!before||!after||!isoDay(before.date)||!isoDay(after.date)||before.date>old.at.slice(0,10)||after.date>next.at.slice(0,10)||after.date<before.date||!finite(before.value)||!finite(after.value))return null;
 if(!f0?.source||f0.source!==f1?.source||f0.status!=='live'||f1.status!=='live')return null;
 const absolute=rule.thresholdKind==='absolute';
 if(!absolute&&before.value<=0)return null;
 const delta=absolute?after.value-before.value:(after.value/before.value-1)*100;
 return {key,before,after,delta,unit:absolute?'native':'percent',source:f1.source,material:Math.abs(delta)+1e-10>=rule.materialThreshold,revision:before.date===after.date&&after.value!==before.value};
}
export function dailyReading(current:BriefEdition|null,previous:BriefEdition|null,now=Date.now()){
 const base={at:current?.at??null,baselineAt:null as string|null,moves:[] as Move[],lead:null as Move|null,opposition:null as Move|null};
 if(!current)return {...base,state:'missing' as const};
 const age=now-Date.parse(current.at);
 if(!Number.isFinite(age)||age<0||age>36*3600000)return {...base,state:'stale' as const};
 if(!finite(current.index)||!['complete','provisional'].includes(current.meta.modelStatus??'')||!finite(current.meta.availableWeight)||current.meta.availableWeight<0.7)return {...base,state:'partial' as const};
 if(!previous||Date.parse(previous.at)>=Date.parse(current.at)||!Number.isFinite(Date.parse(previous.at))||!finite(previous.index)||!current.meta.sourcePolicyVersion||current.meta.sourcePolicyVersion!==previous.meta.sourcePolicyVersion)return {...base,state:'baseline' as const};
 const moves=BRIEF_KEYS.flatMap(key=>{const v=comparable(key,previous,current);return v?[v]:[];});
 const ranked=moves.filter(move=>move.material).sort((a,b)=>Math.abs(b.delta)/BY_KEY[b.key].materialThreshold-Math.abs(a.delta)/BY_KEY[a.key].materialThreshold);
 const lead=ranked.find(m=>m.key!=='bitcoin')??ranked[0]??null;
 // One declared test: broad dollar and BTC, same pair of daily closes; not intended
 // as a causal model. Avoid mixing a revision, monthly M2 or different dates.
 const btc=moves.find(m=>m.key==='bitcoin');
 const opposition=lead?.key==='dollar'&&!lead.revision&&btc&&!btc.revision&&
   btc.before.date===lead.before.date&&btc.after.date===lead.after.date&&btc.before.date!==btc.after.date&&
   btc.delta!==0&&Math.sign(btc.delta)===Math.sign(lead.delta)?btc:null;
 return {at:current.at,baselineAt:previous.at,previousScore:previous.index,currentScore:current.index,previousWeight:previous.meta.availableWeight,currentWeight:current.meta.availableWeight,moves,lead,opposition,state:lead?'changed' as const:moves.length?'quiet' as const:'not-comparable' as const};
}
export type DailyReading=ReturnType<typeof dailyReading>;
