import type {Point,Frequency} from './economics/types';
import {annualBase} from './economics/annual-base';
export function historicalComparison(points:Point[],frequency:Frequency){
 const ordered=[...points].filter(p=>Number.isFinite(p.value)).sort((a,b)=>a.date.localeCompare(b.date)),last=ordered.at(-1),previous=ordered.at(-2);
 if(!last||!previous)return null;
 const change=(before:Point)=>({before,after:last,absolute:last.value-before.value,percent:before.value>0&&last.value>=0?(last.value/before.value-1)*100:null});
 const annual=annualBase(ordered,frequency==='daily'||frequency==='intraday');
 return {frequency,lastTwo:change(previous),annual:annual?change(annual):null};
}
