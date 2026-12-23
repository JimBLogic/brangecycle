import {MIN_INDEX_UNITS, roundedRatio, weightUnits} from './economics/index-math';
export type CoveredSignal={key:string;weight:number;score:number|null};
export const MIN_INDEX_WEIGHT=MIN_INDEX_UNITS/100;
export function packageScoreRange(score:number){
 if(!Number.isInteger(score)||score<0||score>100)throw new RangeError('score');
 return {lower:Math.max(0,score-.5),upper:Math.min(100,score+.5),upperIncluded:score===100};
}

// The public model's nominal weights are whole percentage points. For this
// diagnostic, retain that grid as integers so exact .5 cases round correctly.
const hundredths=(w:number):number|null=>{
 if(!Number.isFinite(w)||w<=0||w>1)return null;
 const n=weightUnits(w);
 return n>0&&Math.abs(w*100-n)<1e-8?n:null;
};
export function indexRobustness(rows:readonly CoveredSignal[]){
 if(new Set(rows.map(r=>r.key)).size!==rows.length)return null;
 const active=rows.filter((r):r is CoveredSignal&{score:number}=>r.score!==null);
 if(active.some(r=>!Number.isInteger(r.score)||r.score<0||r.score>100||hundredths(r.weight)===null))return null;
 const valid=active.map(r=>({...r,units:hundredths(r.weight)!}));
 const totalUnits=valid.reduce((s,r)=>s+r.units,0);
 const minimum=MIN_INDEX_UNITS;
 if(totalUnits<minimum||totalUnits>100)return null;
 const numerator=valid.reduce((s,r)=>s+r.score*r.units,0);
 const p=valid.reduce((s,r)=>s+Math.max(0,(r.score-50)*r.units),0)/totalUnits;
 const n=valid.reduce((s,r)=>s+Math.max(0,(50-r.score)*r.units),0)/totalUnits;
 const omissions=valid.map(r=>{
  const kept=totalUnits-r.units;
  return {key:r.key,weight:kept/100,score:kept<minimum?null:roundedRatio(numerator-r.score*r.units,kept)};
 });
 return {weight:totalUnits/100,unrounded:numerator/totalUnits,p,n,omissions,withheld:omissions.filter(r=>r.score===null).length};
}
