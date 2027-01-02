import {getBindings} from './macro-core/db/runtime';
import {supportedSnapshot} from './macro-core/lib/snapshot-policy.mjs';
import {dailyReading,type BriefEdition} from './daily-reading';
import {publicSignal,verifiedHomeIndex} from './home-coverage';
import {PUBLIC_SERIES_KEYS,publicSeries} from './public-series';
import {calculatePublicModel} from './public-release';
import {BY_KEY} from './economics/registry';
import {validPoints} from './economics/integrity';
import {WEIGHTS} from './economics/registry';
import {weightedIndex} from './economics/index-math';
import {readVerifiedEditionCheck,type EditionCheck} from './public-reliability';
import type {Edition,Point} from './economics/types';

type Row={at:string;meta:string;latest:string;freshness:string;series?:string};
type BriefIndex={score:number|null;weightPercent:number;components?:Record<string,number|null>;latest?:Record<string,Point|null>}|null;

// Reconstruct the historical public score from only permitted stored raw
// observations at that edition's own cutoff. Do not copy model scores or
// readiness from the private engine; the historic public view is a replay.
export function reconstructPreviousIndex(row:Row,meta:{modelStatus?:string}):BriefIndex{
 if(!['complete','provisional'].includes(meta.modelStatus??'')||!row.series)return null;
 try{
  const cutoff=Date.parse(row.at);
  if(!Number.isFinite(cutoff))return null;
  const raw=JSON.parse(row.series);
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const series:Record<string,Point[]>={};
  for(const key of PUBLIC_SERIES_KEYS){
   const points=raw[key];
   if(points===undefined)continue;
   if(!Array.isArray(points)||points.length>10000)return null;
   // The auxiliary daily Treasury series uses billions of USD and has no
   // catalog row. Apply the same strict date and monotonic identity gates.
   const checked=BY_KEY[key]?validPoints(points,key,cutoff):points.map(p=>{
    if(!p||typeof p.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||
       !Number.isFinite(Date.parse(p.date))||new Date(p.date).toISOString().slice(0,10)!==p.date||
       Date.parse(p.date)>cutoff||typeof p.value!=='number'||!Number.isFinite(p.value)||p.value<=0)return null;
    return {date:p.date,value:p.value};
   });
   if(checked.length!==points.length||checked.some((p,i)=>!p||p.date!==points[i].date||(i>0&&p.date<=points[i-1].date)))return null;
   series[key]=checked as Point[];
  }
  const {model}=calculatePublicModel(series,false,cutoff);
  const components=Object.fromEntries(Object.keys(WEIGHTS).map(key=>[key,
   publicSignal(key)&&model.signalReady[key]===true&&Number.isInteger(model.scores[key])?
    model.scores[key]:null]));
  const {score,units}=weightedIndex(Object.entries(WEIGHTS).map(([key,weight])=>({weight,score:components[key]})));
  if(score!==model.scores.composite||units!==Math.round(model.availableWeight*100))return null;
  return {score,weightPercent:units,components,latest:Object.fromEntries(Object.entries(series).map(([k,points])=>[k,points.at(-1)??null]))};
 }catch{return null;}
}
function parse(row:Row|undefined,current?:BriefIndex):BriefEdition|null{
 if(!row)return null;
 try{
  const meta=JSON.parse(row.meta),latest=JSON.parse(row.latest),freshness=JSON.parse(row.freshness);
  if(!supportedSnapshot(meta)||!latest||Array.isArray(latest)||!Array.isArray(freshness))return null;
  const reading=current===undefined?reconstructPreviousIndex(row,meta):current;
  const index=reading?.score??null;
  const availableWeight=(reading?.weightPercent??0)/100;
  const modelStatus=index===null?'withheld':availableWeight===1?'complete':'provisional';
  return {at:row.at,index,components:reading?.components,meta:{sourcePolicyVersion:meta.sourcePolicyVersion,availableWeight,modelStatus},
    latest:Object.fromEntries(Object.entries(reading?.latest??latest).filter(([k,v])=>publicSeries(k)&&v!==null)),
    freshness:freshness.filter(f=>publicSeries(f.key))};
 }catch{return null;}
}
export async function readDailyReading(edition:Edition|null,now=Date.now(),before?:string,capturedVerification?:EditionCheck|null,capturedRaw?:Record<string,string>|null){
 if(!edition)return dailyReading(null,null,now);
 try{
  const at=edition.committedAt;
  const {db}=getBindings();
  const select=`SELECT requested_at AS at,
   provenance_json AS meta,metrics_json -> '$.latest' AS latest,metrics_json -> '$.freshness' AS freshness`;
  const currentQuery=capturedRaw===undefined?db.prepare(`${select} FROM macro_snapshots WHERE requested_at=? LIMIT 2`).bind(at).all<Row>():
   Promise.resolve({success:true,results:capturedRaw?[{at:capturedRaw.requested_at,meta:capturedRaw.provenance_json,latest:JSON.stringify(JSON.parse(capturedRaw.metrics_json).latest),freshness:JSON.stringify(JSON.parse(capturedRaw.metrics_json).freshness)}]:[]});
  const previousQuery=db.prepare(`${select},metrics_json -> '$.series' AS series
    FROM macro_snapshots WHERE requested_at<? ORDER BY requested_at DESC LIMIT 2`).bind(before&&before<at?before:at).all<Row>();
  // All live request paths supply the authoritative exact-edition proof. An
  // explicit null cannot trigger a second, possibly contradictory proof read.
  const [current,previous,verification]=await Promise.all([currentQuery,previousQuery,capturedVerification===undefined?readVerifiedEditionCheck(at,now):capturedVerification]);
  if(current.success!==true||current.results.length!==1||current.results[0]?.at!==at)return dailyReading(null,null,now);
  if(previous.success!==true||!Array.isArray(previous.results)||previous.results.length>2)throw new Error('BASELINE_READ_UNAVAILABLE');
  const verified=verifiedHomeIndex(edition);
  const currentIndex=verified?{...verified,components:Object.fromEntries(Object.keys(WEIGHTS).map(key=>[key,
   publicSignal(key)&&edition.model.signalReady[key]===true?edition.model.scores[key]:null])),latest:Object.fromEntries(Object.entries(edition.series).map(([k,points])=>[k,points.at(-1)??null]))}:null;
  // A requested timestamp is not a unique native row ID. Never choose a
  // historical baseline by storage/insertion order when two rows share it.
  const baseline=previous.results.length>0&&previous.results[0]?.at!==previous.results[1]?.at
    ?previous.results[0]:undefined;
  return dailyReading(parse(current.results[0],currentIndex),parse(baseline),now,verification);
 }catch(error){if(before)throw error;return dailyReading(null,null,now);}
}
