import {WEIGHTS} from './economics/registry';

export type CompositionSignal=keyof typeof WEIGHTS;
export const COMPOSITION_SIGNALS=Object.keys(WEIGHTS) as CompositionSignal[];
const INTEGER_WEIGHTS=Object.fromEntries(COMPOSITION_SIGNALS.map(k=>[k,Math.round(100*WEIGHTS[k])])) as Record<CompositionSignal,number>;

// These two floors follow unconditionally from the eligible component formulas.
// Other constraints, including joint macroeconomic feasibility, are not tested.
export const KNOWN_FLOORS={termStructure:35,debtBurden:35} as const;
const floorFor=(signal:CompositionSignal)=>Object.hasOwn(KNOWN_FLOORS,signal)?KNOWN_FLOORS[signal as keyof typeof KNOWN_FLOORS]:0;
export const MIN_FULL_TOTAL=COMPOSITION_SIGNALS.reduce((s,k)=>s+INTEGER_WEIGHTS[k]*floorFor(k),0);
export const FULL_COVERAGE_FLOOR=Math.floor((50+MIN_FULL_TOTAL)/100);
export const COMPOSITION_COUNT=100*COMPOSITION_SIGNALS.length;
const roundFraction=(n:number,d:number)=>Math.floor((2*n+d)/(2*d));

export function composeIndex(target:number,focus:CompositionSignal){
 if(!Number.isInteger(target)||target<0||target>100)throw new RangeError('Score outside 0–100');
 if(!Object.hasOwn(INTEGER_WEIGHTS,focus))throw new RangeError('Unknown model signal');
 const weight=INTEGER_WEIGHTS[focus];
 // At 0..6 relax the known floors for explicitly arithmetic-only examples.
 // At 7..99 the nine non-focus signals share one fraction of their range
 // from their lower bound to 100. Choose the integer focus first; rounding
 // the other nine then has less than half a point of impact on the total.
 const respectFloors=target>=FULL_COVERAGE_FLOOR;
 const lower=(signal:CompositionSignal)=>respectFloors?floorFor(signal):0;
 const minimum=respectFloors?MIN_FULL_TOTAL:0;
 const focusFloor=lower(focus),otherBase=minimum-weight*focusFloor;
 const otherRange=100*(100-weight)-otherBase;
 const targetHundredths=100*target;
 let selected=target;
 let remaining=0;
 if(target>0&&target<100){
  const balancedFocus=focusFloor+Math.floor((100-focusFloor)*(targetHundredths-minimum)/(10000-minimum));
  const maxFocus=Math.floor((targetHundredths-otherBase)/weight);
  selected=Math.min(100,maxFocus,balancedFocus+25);
  remaining=targetHundredths-selected*weight-otherBase;
 }else if(target===100){
  // At the ceiling, make just the focus lag as far as the inclusive
  // 99.50 cutoff permits. This is not a 'leading' signal.
  selected=100-Math.floor(50/weight);
  remaining=otherRange;
 }
 const equivalent=focusFloor+roundFraction((100-focusFloor)*remaining,otherRange);
 const rows=COMPOSITION_SIGNALS.map(signal=>{
  const w=INTEGER_WEIGHTS[signal],floor=lower(signal);
  const value=signal===focus?selected:floor+roundFraction((100-floor)*remaining,otherRange);
  return {signal,weight:w,value,points:w*value/100,weightedHundredths:w*value};
 });
 const numerator=rows.reduce((sum,row)=>sum+row.weightedHundredths,0);
 const score=Math.floor((numerator+50)/100);
 const violates=rows.filter(row=>row.value<floorFor(row.signal)).map(row=>row.signal);
 const others=rows.filter(row=>row.signal!==focus).map(row=>row.value);
 return {id:target===0?'zero':target+'-'+focus,focus,target,weight,selected,equivalent,
  restMin:Math.min(...others),restMax:Math.max(...others),numerator,total:numerator/100,score,rows,violates};
}

export function parseCompositionQuery(search:string){
 const params=new URLSearchParams(search);
 const raw=params.get('puntos');
 if(raw===null||!/^(?:100|[1-9]?[0-9])$/.test(raw))return null;
 const score=Number(raw),requested=params.get('senal'),against=params.get('comparar');
 const isSignal=(k:string|null):k is CompositionSignal=>k!==null&&Object.hasOwn(INTEGER_WEIGHTS,k);
 const focus=isSignal(requested)?requested:'money';
 return {score,focus,comparison:score>0&&isSignal(against)&&against!==focus?against:'' as const};
}
