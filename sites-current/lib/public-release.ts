import { referenceCalculation,type AcceptedCalculation } from '../vendor/abcm/model';
import type { ChangeEvent, Edition, ModelResult, Point } from './economics/types';
import {currentEditionCheckState} from './durable-refresh-proof';
import {hasSignalScores,MIN_INDEX_UNITS,weightedIndex} from './economics/index-math';
import { BY_KEY,WEIGHTS } from './economics/registry';
import type { Data } from './macro-core/app/monitor';

import {registerPublicTrace} from './interpretation-trace';
import {publicObservationMetadata} from './public-metadata';
import {PUBLIC_MODEL} from './public-series';
export {PUBLIC_MODEL};
// Official US series and World Bank monthly gold. No market data or
// third-party spreads until the actual data source authorizes public reuse.
import {PUBLIC_SERIES_KEYS as APPROVED,publicSeries} from './public-series';
export {publicSeries};
function restrict<T>(record: Record<string,T>) {
  return Object.fromEntries([...APPROVED].flatMap(key => Object.hasOwn(record,key) ? [[key,record[key]]] : []));
}
const point = (p:Point) => ({date:p.date,value:p.value});
function safeSeries(series:Record<string,Point[]>) {
  return Object.fromEntries(Object.entries(restrict(series)).map(([k,rows])=>[k,rows.map(point)]));
}
export function calculatePublicModel(series:Record<string,Point[]>,withhold:boolean, asOf:number, capture?:(accepted:AcceptedCalculation)=>void) {
  const inputs=Object.fromEntries([...APPROVED].map(key=>[key,series[key]??[]]));
  // The model expects empty arrays for unavailable inputs.
  Object.assign(inputs,{creditSpread:[],sp500:[],vix:[],bitcoin:[]});
  const result=referenceCalculation(inputs,series.treasuryDebt??[],[],null,asOf,capture);
  const model=result.model as ModelResult;
  return {model: applyHold(model,withhold), changes:result.changes};
}
function applyHold(model: ModelResult,withhold:boolean):ModelResult {
  if (!withhold) return model;
  return {...model,modelStatus:'withheld',modelInputsAvailable:0,modelReady:false,availableWeight:0,
    engineReady:Object.fromEntries(Object.keys(model.engineReady).map(k=>[k,false])),
    signalReady:Object.fromEntries(Object.keys(model.signalReady).map(k=>[k,false])),
    signals:model.signals.map(s=>({key:s.key,value:null})),regime:'mixed-transition',
    scores:Object.fromEntries(Object.keys(model.scores).map(k=>[k,null]))};
}
export function publicEvents(events:ChangeEvent[]):ChangeEvent[] {
  return events.filter(e=>e.seriesId!==null&&publicSeries(e.seriesId)).map(e=>({
    id:e.id,kind:e.kind,seriesId:e.seriesId,date:e.date,before:e.before,after:e.after,
    snapshotId:e.snapshotId,previousSnapshotId:e.previousSnapshotId,importance:e.importance,
    sourceUrl:BY_KEY[e.seriesId!]?.sourceUrl??null,
  }));
}
export function publicEdition(e:Edition|null,lastCheck?:string|null,now=Date.now()):Edition|null {
  if (!e) return null;
  // Explicit null means no verified check, never substitute the snapshot clock.
  const checked=lastCheck===undefined ? e.checkedAt : lastCheck;
  const current=currentEditionCheckState(checked,now,lastCheck===undefined?undefined:e.committedAt)==='current';
  const measured=measuredPartial(e.model.availableWeight,e.model.scores,e.model.signalReady);
  return projectEdition(e,now,!current||(e.status==='WITHHELD'&&!measured));
}
// A pinned reading uses the observation cut-off, never the reader's clock.
// Older editions are reconstructions under the stated public policy.
export function publicHistoricalEdition(e:Edition|null):Edition|null {
  if(!e)return null;
  const cutoff=Date.parse(e.checkedAt);
  if(!Number.isFinite(cutoff)||!Number.isFinite(Date.parse(e.committedAt)))return null;
  if(Object.entries(e.series).some(([key,points])=>publicSeries(key)&&points.some(p=>!(Date.parse(p.date)<=cutoff))))return null;
  return projectEdition(e,cutoff);
}
function measuredPartial(weight:number|undefined,scores:Record<string,unknown>,ready?:Record<string,boolean>) {
  // A measured weight below the publication floor differs from missing
  // verification. A technical hold clears scores and therefore cannot pass.
  if(typeof weight!=='number'||!Number.isFinite(weight)||scores.composite!==null||
    !hasSignalScores(scores,ready))return false;
  const rows=Object.entries(WEIGHTS).map(([key,w])=>({weight:w,score:ready?.[key]===true?scores[key] as number:null}));
  if(rows.some(({score})=>score!==null&&(!Number.isInteger(score)||score<0||score>100)))return false;
  const measured=weightedIndex(rows);
  return measured.units>0&&measured.units<MIN_INDEX_UNITS&&Math.abs(weight-measured.availableWeight)<1e-6;
}
function projectEdition(e:Edition|null,asOf:number,hold=e?.status==='WITHHELD'):Edition|null {
  if(!e)return null;
  const series=safeSeries(e.series);
  let accepted:AcceptedCalculation|undefined;
  const {model}=calculatePublicModel(series,hold,asOf,value=>{accepted=value;});
  const projected:Edition={id:e.id,schemaVersion:e.schemaVersion,modelVersion:PUBLIC_MODEL,
    sourcePolicyVersion:PUBLIC_MODEL,checkedAt:e.checkedAt,committedAt:e.committedAt,
    effectiveAsOf:Object.values(series).map(s=>s.at(-1)?.date??'').sort().at(-1)??'',
    contentHash:'',inputsCoverage:{available:model.modelInputsAvailable,total:model.modelInputsTotal,usableWeight:model.availableWeight},
    status:model.modelStatus.toUpperCase() as Edition['status'],observations:Object.fromEntries(Object.entries(restrict(e.observations)).map(([key,o])=>[key,publicObservationMetadata(key,o)])),series,model,
    sourceChecks:[],events:structuredClone(publicEvents(e.events)),previousSnapshotId:e.previousSnapshotId};
  if(accepted)registerPublicTrace(projected,accepted);
  return projected;
}
export function publicMacro(d:Data) {
  return projectMacro(d,d.provenance.modelStatus==='withheld',Date.now());
}
// All current native public entry points use this stricter projection. Do not
// expose internal refresh logs, just the same rights-filtered reading.
export function publicNativeMacro(d:Data,now=Date.now()) {
  const measured=measuredPartial(d.provenance.availableWeight,d.derived.scores,d.provenance.signalReady);
  const hold=currentEditionCheckState(d.updateEvidence?.lastValidProviderQueryAt,now,d.requestedAt)!=='current'||
    !!d.provenance.modelWithheldReason||(d.provenance.modelStatus==='withheld'&&!measured);
  return projectMacro(d,hold,now);
}
function projectMacro(d:Data,hold:boolean,now:number) {
  const series=safeSeries(d.series),{model,changes}=calculatePublicModel(series,hold,now);
  const publicHealth=(d.health?.indicators??[]).filter(row=>publicSeries(row.indicator));
  const available=publicHealth.length ? publicHealth.filter(row=>row.status==='HEALTHY').length
    : d.freshness.filter(row=>publicSeries(row.key)&&row.status==='live'&&!row.error).length;
  return {
    editionVariant:PUBLIC_MODEL,observedAt:d.observedAt,requestedAt:d.requestedAt,refreshMode:d.refreshMode,
    cache:d.cache?{generatedAt:d.cache.generatedAt,validUntil:d.cache.validUntil,nextDailyAt:d.cache.nextDailyAt,
      ttlSeconds:d.cache.ttlSeconds,editionTtlSeconds:d.cache.editionTtlSeconds,mode:d.cache.mode}:undefined,
    series,latest:Object.fromEntries(Object.entries(series).map(([k,s])=>[k,s.at(-1)??null])),
    bitcoin:{price:null,change24h:null,marketCap:null,supply:null,stockToFlow:null,blockHeight:null,
      hashRate:null,difficulty:null,feeFast:null,feeHour:null},
    derived:{changes,scores:model.scores,regime:model.regime,
      correlations:model.correlations,correlationEvidence:model.correlationEvidence,ratios:model.ratios,
      ratioEvidence:model.ratioEvidence,sixForce:model.sixForce},
    freshness:d.freshness.filter(f=>publicSeries(f.key)).map(f=>({
      key:f.key,id:f.id,observedAt:f.observedAt,status:f.status,error:f.error?'SOURCE_UNAVAILABLE':null,source:f.source,
    })),
    provenance:{fred:'Official macroeconomic series',bitcoinPrice:'not-in-public-beta',bitcoinNetwork:'not-in-public-beta',
      fredTotal:publicHealth.length||d.freshness.filter(f=>publicSeries(f.key)).length,fredAvailable:available,
      mode:d.provenance.mode,modelStatus:model.modelStatus,availableWeight:model.availableWeight,modelReady:model.modelReady,
      modelInputsAvailable:model.modelInputsAvailable,modelInputsTotal:model.modelInputsTotal,engineReady:model.engineReady,signalReady:model.signalReady},
  };
}
