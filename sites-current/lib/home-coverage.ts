import {cache} from 'react';
import {MIN_INDEX_UNITS,weightUnits} from './economics/index-math';
import type {Edition,Locale} from './economics/types';
import {COMPONENTS,contributionAnalysis,pick} from './market-interpretation';
import {publicSeries} from './public-series';
import {PUBLIC_MODEL} from './public-release';
import {interpretationTrace} from './interpretation-trace';

export type HomeCoverage = {
  score:number|null;
  weightPercent:number;
  missing:{key:string;name:string;weightPercent:number}[];
  readyCount:number;
  totalCount:number;
  editionAt:string;
};

export const publicSignal=(key:string)=>COMPONENTS[key].inputs.every(publicSeries);

// Reuse the same verification within this server render for both reading modes
// and the daily brief. The live edition is never replaced with an archived one.
export const verifiedHomeIndex=cache((edition:Edition|null)=>{
  if(!edition||edition.modelVersion!==PUBLIC_MODEL||edition.sourcePolicyVersion!==PUBLIC_MODEL||
     !Number.isFinite(Date.parse(edition.committedAt))||!Number.isFinite(Date.parse(edition.checkedAt)))return null;
  const {model,inputsCoverage}=edition;
  const {rows,availableWeight,valid,score}=contributionAnalysis(edition);
  const weightPercent=weightUnits(availableWeight);
  if(!weightPercent||[inputsCoverage.usableWeight,model.availableWeight].some(
    w=>!Number.isFinite(w)||Math.abs(w-availableWeight)>1e-6
  ))return null;

  // Below the threshold, only report coverage when the component evidence
  // survives and both the edition and the model explicitly withhold the score.
  if(weightPercent<MIN_INDEX_UNITS){
    if(edition.status!=='WITHHELD'||model.modelStatus!=='withheld'||model.scores.composite!==null)return null;
  }else if(!valid||score===null)return null;

  const trace=interpretationTrace(edition);
  for(const row of rows){
    if(row.score===null){
      if(model.signalReady[row.key]!==false||model.scores[row.key]!==null)return null;
    }else if(!publicSignal(row.key)||!trace[row.key]?.matches)return null;
  }
  const missing=rows.filter(row=>row.score===null);
  if(missing.reduce((sum,row)=>sum+weightUnits(row.weight),weightPercent)!==100)return null;
  return {score,weightPercent,missing,readyCount:rows.length-missing.length,totalCount:rows.length,editionAt:edition.committedAt};
});

export function homeCoverage(edition:Edition|null,locale:Locale):HomeCoverage|null {
  const reading=verifiedHomeIndex(edition);
  if(!reading)return null;
  return {...reading,missing:reading.missing.map(({key,weight})=>({
    key,name:pick(COMPONENTS[key].name,locale),weightPercent:weightUnits(weight)
  }))};
}
