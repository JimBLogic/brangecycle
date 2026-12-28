import { calculatePublicModel, PUBLIC_MODEL } from './public-release';
import { PUBLIC_SERIES_KEYS } from './public-series';
import { BY_KEY, WEIGHTS } from './economics/registry';
import { MIN_INDEX_UNITS } from './economics/index-math';
import type { Point } from './economics/types';
import manifest from './archive-manifest.json';

type Series = Readonly<Record<string, readonly Point[]>>;
type MutableSeries = Record<string, Point[]>;
export type HistoricalLabRow = {
  date: string; score: number | null; coverage: number; signalScores: Record<string, number | null>;
  missingSignals: string[]; modelStatus: string; regime: string | null;
  modelInputsAvailable: number; modelInputsTotal: number; lastObservationDates: Record<string, string | null>;
  lastObservationValues: Record<string,number|null>;
};
export type HistoricalSeriesCoverage = {nativeCount:number;archiveCount:number;combinedCount:number;first:string|null;last:string|null};
export type HistoricalLabReport = {
  mode: 'retrospective-revised-data'; pointInTime: false; publicationDatesKnown: false; modelVersion: string;
  nativeEditionAt: string; archiveEditionAt: string; minimumCoverage: number;
  rows: HistoricalLabRow[]; seriesCoverage: Record<string,HistoricalSeriesCoverage>;
  firstScoredDate: string | null; lastScoredDate: string | null;
};
export type HistoricalLabInput = {nativeSeries:Series;archiveSeries:Series;nativeEditionAt:string;archiveEditionAt:string;from?:string;to?:string};
const keys = [...PUBLIC_SERIES_KEYS];
const signalKeys = Object.keys(WEIGHTS);
const MAX_ROWS = 30_000;
const MAX_MONTHS = 600;
function strictDate(date:string) {
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<'1900-01-01') throw new Error('INVALID_HISTORICAL_DATE');
  const t=Date.parse(date);if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date)throw new Error('INVALID_HISTORICAL_DATE');
  return t;
}
function strictEdition(stamp:string) {
  if(typeof stamp!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(stamp))throw new Error('INVALID_HISTORICAL_EDITION');
  const t=Date.parse(stamp);if(!Number.isFinite(t)||new Date(t).toISOString()!==stamp)throw new Error('INVALID_HISTORICAL_EDITION');return t;
}
const endOfDay=(date:string)=>strictDate(date)+86_400_000-1;
function periodOf(key:string,date:string) {
  strictDate(date);const [year,month,day]=date.split('-').map(Number);
  const frequency=key==='treasuryDebt'?'daily':BY_KEY[key]?.frequency;
  if(frequency==='monthly') {
    const end=new Date(Date.UTC(year,month,0));
    if(day!==1&&day!==end.getUTCDate())throw new Error('INVALID_HISTORICAL_PERIOD:'+key);
    return {start:date.slice(0,7)+'-01',end:end.toISOString().slice(0,10)};
  }
  if(frequency==='quarterly') {
    if(day!==1||![1,4,7,10].includes(month))throw new Error('INVALID_HISTORICAL_PERIOD:'+key);
    return {start:date,end:new Date(Date.UTC(year,month+2,0)).toISOString().slice(0,10)};
  }
  if(frequency!=='daily')throw new Error('INVALID_HISTORICAL_FREQUENCY:'+key);
  return {start:date,end:date};
}
function validateRows(key:string,rows:readonly Point[],vintage:number):Point[] {
  if(!Array.isArray(rows)||rows.length>MAX_ROWS)throw new Error('INVALID_HISTORICAL_SERIES:'+key);
  const definition=BY_KEY[key];let previous='';
  const min=key==='treasuryDebt'?0:definition.min,max=key==='treasuryDebt'?1e12:definition.max;
  return rows.map(p=>{
    const {start}=periodOf(key,p.date);
    if(start<=previous||Date.parse(p.date)>vintage||typeof p.value!=='number'||!Number.isFinite(p.value)||p.value<min||p.value>max)throw new Error('INVALID_HISTORICAL_OBSERVATION:'+key);
    previous=start;return {date:p.date,value:p.value};
  });
}
export function mergeHistoricalSeries(native:Series,archive:Series,nativeEditionAt:string,archiveEditionAt:string) {
  const nativeVintage=strictEdition(nativeEditionAt),archiveVintage=strictEdition(archiveEditionAt);
  if(archiveEditionAt!==manifest.edition||archiveVintage>nativeVintage)throw new Error('INCOMPATIBLE_HISTORICAL_EDITION');
  const series:MutableSeries={},seriesCoverage:Record<string,HistoricalSeriesCoverage>={};
  for(const key of keys) {
    const current=validateRows(key,native[key]??[],nativeVintage);
    const old=Object.hasOwn(manifest.series,key)?validateRows(key,archive[key]??[],archiveVintage):[];
    if(old.some(p=>periodOf(key,p.date).end>='2015-01-01'))throw new Error('INVALID_ARCHIVE_RANGE:'+key);
    const first=current[0]&&periodOf(key,current[0].date).start;
    // Same rule as chart history: native owns every period from its first point onwards, even gaps.
    const prepend=first?old.filter(p=>periodOf(key,p.date).start<first):[];
    const points=[...prepend,...current];series[key]=points;
    seriesCoverage[key]={nativeCount:current.length,archiveCount:prepend.length,combinedCount:points.length,first:points[0]?.date??null,last:points.at(-1)?.date??null};
  }
  return {series,seriesCoverage};
}
export function seriesThroughPeriodEnd(series:Series,date:string):MutableSeries {
  strictDate(date);
  return Object.fromEntries(keys.map(key=>[key,(series[key]??[]).filter(p=>periodOf(key,p.date).end<=date).map(p=>({date:p.date,value:p.value}))]));
}
function monthEnds(from:string,to:string):string[] {
  strictDate(from);strictDate(to);if(from>to)throw new Error('INVALID_HISTORICAL_RANGE');
  const [year,month]=from.split('-').map(Number);const result:string[]=[];
  for(let offset=0;offset<=MAX_MONTHS;offset++) {
    const date=new Date(Date.UTC(year,month+offset,0)).toISOString().slice(0,10);
    if(date>to)return result;
    if(offset===MAX_MONTHS)throw new Error('HISTORICAL_RANGE_TOO_LARGE');
    if(date>=from)result.push(date);
  }
  return result;
}
export function buildHistoricalLab(input:HistoricalLabInput):HistoricalLabReport {
  const {nativeEditionAt,archiveEditionAt}=input;
  const {series,seriesCoverage}=mergeHistoricalSeries(input.nativeSeries,input.archiveSeries,nativeEditionAt,archiveEditionAt);
  const nativeVintage=strictEdition(nativeEditionAt);
  const vintageDate=nativeEditionAt.slice(0,10),from=input.from??'2000-01-01',to=input.to??vintageDate;
  strictDate(to);if(to>vintageDate)throw new Error('HISTORICAL_RANGE_AFTER_EDITION');
  // Precompute economic period ends once. This also handles gold and other
  // monthly series not covered by the live FRED freshness helper.
  const dated=Object.fromEntries(keys.map(key=>[key,series[key].map(p=>({point:p,end:periodOf(key,p.date).end}))]));
  const rows:HistoricalLabRow[]=[];
  for(const date of monthEnds(from,to)) {
    const asOf=endOfDay(date);
    if(asOf>nativeVintage)continue;
    const truncated:MutableSeries={};
    for(const key of keys){
      const entries=dated[key];let lo=0,hi=entries.length;while(lo<hi){const middle=(lo+hi)>>>1;if(entries[middle].end<=date)lo=middle+1;else hi=middle;}
      truncated[key]=series[key].slice(0,lo);
    }
    const {model}=calculatePublicModel(truncated,false,asOf);
    const signalScores=Object.fromEntries(signalKeys.map(key=>[key,model.scores[key]??null]));
    rows.push({date,score:model.scores.composite??null,coverage:model.availableWeight,signalScores,
      missingSignals:signalKeys.filter(k=>signalScores[k]===null),modelStatus:model.modelStatus,regime:model.scores.composite!==null?model.regime:null,
      modelInputsAvailable:model.modelInputsAvailable,modelInputsTotal:model.modelInputsTotal,
      lastObservationDates:Object.fromEntries(keys.map(k=>[k,truncated[k].at(-1)?.date??null])),
      lastObservationValues:Object.fromEntries(keys.map(k=>[k,truncated[k].at(-1)?.value??null]))});
  }
  const scored=rows.filter(r=>r.score!==null);
  return {mode:'retrospective-revised-data',pointInTime:false,publicationDatesKnown:false,modelVersion:PUBLIC_MODEL,
    nativeEditionAt,archiveEditionAt,minimumCoverage:MIN_INDEX_UNITS/100,rows,seriesCoverage,
    firstScoredDate:scored[0]?.date??null,lastScoredDate:scored.at(-1)?.date??null};
}
