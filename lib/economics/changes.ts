import {BY_KEY} from './registry';
import type {Edition,ChangeEvent,EventKind} from './types';
export function diffEditions(before:Edition|null,after:Edition):ChangeEvent[]{
 if(!before)return [];
 const result:ChangeEvent[]=[];
 const add=(kind:EventKind,seriesId:string|null,b:number|string|null,a:number|string|null,date:string,importance:number)=>result.push({id:`${after.id}:${kind}:${seriesId??'model'}:${date}`,kind,seriesId,before:b,after:a,date,snapshotId:after.id,previousSnapshotId:before.id,importance,sourceUrl:seriesId?BY_KEY[seriesId]?.sourceUrl??null:null});
 if(before.modelVersion!==after.modelVersion||before.sourcePolicyVersion!==after.sourcePolicyVersion)add('MODEL_POLICY_CHANGE',null,before.modelVersion,after.modelVersion,after.committedAt,80);
 else if(before.model.regime!==after.model.regime)add('MODEL_REGIME_CHANGE',null,before.model.regime,after.model.regime,after.committedAt,75);
 for(const [key,o] of Object.entries(after.observations)){
  const old=before.observations[key];if(!old)continue;
  if(o.providerId!==old.providerId)add('SOURCE_FAILOVER',key,old.providerId,o.providerId,o.observationDate,20);
  if(old.errorCode&&!o.errorCode)add('SOURCE_RECOVERED',key,old.errorCode,null,o.observationDate,20);
  const oldDates=new Map((before.series[key]??[]).map(p=>[p.date,p.value]));
  for(const p of after.series[key]??[]){const oldVal=oldDates.get(p.date);if(oldVal!==undefined&&oldVal!==p.value)add('OFFICIAL_REVISION',key,oldVal,p.value,p.date,90);}
  if(o.value!==null&&(old.value===null||o.observationDate>old.observationDate)){
   add('NEW_OBSERVATION',key,old.value,o.value,o.observationDate,60);
   const def=BY_KEY[key];const delta=old.value===null?0:def.thresholdKind==='absolute'?Math.abs(o.value-old.value):old.value?Math.abs(o.value/old.value-1)*100:0;
   if(delta>=def.materialThreshold)add('MATERIAL_MOVE',key,old.value,o.value,o.observationDate,85);
  }
 }
 for(const d of after.model.sixForce.divergences)if(!before.model.sixForce.divergences.includes(d))add('DIVERGENCE',null,null,d,after.committedAt,65);
 return result.sort((a,b)=>b.importance-a.importance||a.id.localeCompare(b.id));
}
