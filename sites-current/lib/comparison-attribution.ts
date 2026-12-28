import type {ComponentComparison} from './daily-reading';
import {WEIGHTS} from './economics/registry';
import {weightedIndex,weightUnits} from './economics/index-math';

// A change decomposition is only meaningful with the same eligible component
// set and a reproduced score on both sides. Work in integer weight units.
export function comparisonAttribution(rows:readonly ComponentComparison[],beforeScore:number,afterScore:number){
 const keys=Object.keys(WEIGHTS);
 if(rows.length!==keys.length||keys.some(k=>!rows.some(r=>r.key===k))||
    rows.some(r=>r.weight!==WEIGHTS[r.key as keyof typeof WEIGHTS]||
       (r.before===null)!==(r.after===null)||
       [r.before,r.after].some(v=>v!==null&&(!Number.isInteger(v)||v<0||v>100))))return null;
 const before=weightedIndex(rows.map(r=>({weight:r.weight,score:r.before})));
 const after=weightedIndex(rows.map(r=>({weight:r.weight,score:r.after})));
 if(before.score===null||after.score===null||before.score!==beforeScore||after.score!==afterScore||before.units!==after.units)return null;
 const contributions=Object.fromEntries(rows.map(r=>[r.key,r.before===null||r.after===null?null:((r.after-r.before)*weightUnits(r.weight))/before.units]));
 const exactDelta=(after.numerator-before.numerator)/before.units;
 return {contributions,exactDelta,displayedDelta:afterScore-beforeScore,roundingDelta:afterScore-beforeScore-exactDelta,coveragePercent:before.units};
}
