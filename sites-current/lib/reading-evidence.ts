import {cache} from 'react';
import {WEIGHTS} from './economics/registry';
import type {Edition} from './economics/types';
import {verifiedHomeIndex} from './home-coverage';
import {interpretationTrace} from './interpretation-trace';
import {contributionAnalysis,COMPONENTS} from './market-interpretation';
import {indexRobustness} from './index-robustness';
import {publicSeries} from './public-series';

export type Signal=keyof typeof WEIGHTS;

// Only a compact projection crosses the server/client boundary. This view
// never computes a replacement score or falls back to an older edition.
export const readingEvidence=cache((edition:Edition|null)=>{
 const verified=verifiedHomeIndex(edition);
 const live=verified?.score!=null?edition:null;
 const analysis=contributionAnalysis(live);
 const trace=live?interpretationTrace(live):null;
 const robustness=live?indexRobustness(analysis.rows):null;
 return analysis.rows.map(row=>{
  const key=row.key as Signal;
  const audit=trace?.[key];
  const windowInfo=edition?.calculationWindows?.[key];
  const checked=live&&audit?.matches&&row.score!==null&&windowInfo?.status==='verified';
  const daily=key==='fiscalImpulse'&&checked&&audit.inputs[0].series==='treasuryDebt';
  const sources=daily?['treasuryDebt']:COMPONENTS[key].inputs;
  const observations=checked?sources.filter(publicSeries).map(series=>{
   const o=live.observations[series];
   const term=audit.inputs.find(t=>t.series===series);
   const aligned=audit.inputs.find(t=>t.series==='fedFunds + cpi');
   const matching=live.series[series]?.filter(p=>term?p.date===term.end:aligned?.window.operandMonths?.cpiCurrent===p.date.slice(0,7))??[];
   const p=matching.length===1?matching[0]:undefined;
   const linked=o?.validationStatus==='VALID'&&o.value===p?.value&&o.observationDate===p?.date;
   const ms=Date.parse(live.calculationAsOf??live.checkedAt)-Date.parse(linked?o.periodEnd:p?.date??'');
   return {series,value:p?.value??null,date:p?.date??null,ageDays:Number.isFinite(ms)&&ms>=0?Math.floor(ms/864e5):null,
    releasedAt:linked?o.releasedAt:null,checkedAt:linked?o.checkedAt:null,status:linked?o.freshnessStatus:null};
  }):[];
  const windowStatus=!COMPONENTS[key].inputs.every(publicSeries)?'policy-withheld':!live?(edition&&edition.model.scores.composite!==null&&edition.status!=='WITHHELD'?'unverified':'edition-withheld'):checked?'verified':windowInfo?.status==='component-withheld'?'component-withheld':'unverified';
  return {...row,key,sources,observations,windowStatus,windowReasons:windowStatus==='component-withheld'?(windowInfo?.reasons??[]):[],raw:checked?audit.raw:null,inputs:checked?audit.inputs:[],
   omission:robustness?.omissions.find(o=>o.key===key)??null};
 });
});
export type EvidenceRow=ReturnType<typeof readingEvidence>[number];
