import {getBindings} from './macro-core/db/runtime';
import {supportedSnapshot} from './macro-core/lib/snapshot-policy.mjs';
import {dailyReading,type BriefEdition} from './daily-reading';
import {publicSignal,verifiedHomeIndex} from './home-coverage';
import {publicSeries} from './public-series';
import {WEIGHTS} from './economics/registry';
import {weightedIndex} from './economics/index-math';
import type {Edition} from './economics/types';

type Row={at:string;scores:string;meta:string;latest:string;freshness:string};
type BriefIndex={score:number|null;weightPercent:number}|null;

// Only eligibility is needed for the previous edition. Use its saved component
// scores and readiness flags instead of fetching its entire time series.
function previousIndex(row:Row,meta:{modelStatus?:string;signalReady?:Record<string,boolean>}):BriefIndex{
 if(!['complete','provisional'].includes(meta.modelStatus??''))return null;
 const scores=JSON.parse(row.scores);
 const {score,units}=weightedIndex(Object.entries(WEIGHTS).map(([key,weight])=>{
  const value=scores[key];
  const usable=publicSignal(key)&&meta.signalReady?.[key]===true&&Number.isInteger(value)&&value>=0&&value<=100;
  return {weight,score:usable?value:null};
 }));
 return {score,weightPercent:units};
}
function parse(row:Row|undefined,current?:BriefIndex):BriefEdition|null{
 if(!row)return null;
 try{
  const meta=JSON.parse(row.meta),latest=JSON.parse(row.latest),freshness=JSON.parse(row.freshness);
  if(!supportedSnapshot(meta)||!latest||Array.isArray(latest)||!Array.isArray(freshness))return null;
  const reading=current===undefined?previousIndex(row,meta):current;
  const index=reading?.score??null;
  const availableWeight=(reading?.weightPercent??0)/100;
  const modelStatus=index===null?'withheld':availableWeight===1?'complete':'provisional';
  return {at:row.at,index,meta:{sourcePolicyVersion:meta.sourcePolicyVersion,availableWeight,modelStatus},
    latest:Object.fromEntries(Object.entries(latest).filter(([k])=>publicSeries(k))),
    freshness:freshness.filter(f=>publicSeries(f.key))};
 }catch{return null;}
}
export async function readDailyReading(edition:Edition|null,now=Date.now(),before?:string){
 if(!edition)return dailyReading(null,null,now);
 try{
  const at=edition.committedAt;
  const {db}=getBindings();
  const select=`SELECT requested_at AS at,
   scores_json AS scores, provenance_json AS meta,
   metrics_json -> '$.latest' AS latest, metrics_json -> '$.freshness' AS freshness
   FROM macro_snapshots`;
  const data=before?await db.prepare(`SELECT * FROM (${select} WHERE requested_at=? LIMIT 1)
    UNION ALL SELECT * FROM (${select} WHERE requested_at<? ORDER BY requested_at DESC LIMIT 1)
    ORDER BY at DESC`).bind(at,before).all<Row>():
   await db.prepare(`${select} WHERE requested_at<=? ORDER BY requested_at DESC LIMIT 2`).bind(at).all<Row>();
  if(data.results[0]?.at!==at)return dailyReading(null,null,now);
  return dailyReading(parse(data.results[0],verifiedHomeIndex(edition)),parse(data.results[1]),now);
 }catch(error){if(before)throw error;return dailyReading(null,null,now);}
}
