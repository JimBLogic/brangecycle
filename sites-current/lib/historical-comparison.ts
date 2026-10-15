import type {Point,Frequency} from './economics/types';
export function historicalComparison(points:Point[],frequency:Frequency){
 const ordered=[...points].filter(p=>Number.isFinite(p.value)).sort((a,b)=>a.date.localeCompare(b.date)),last=ordered.at(-1),previous=ordered.at(-2);
 if(!last||!previous)return null;
 const change=(before:Point)=>({before,after:last,absolute:last.value-before.value,percent:before.value>0&&last.value>=0?(last.value/before.value-1)*100:null});
 const target=Number(last.date.slice(0,4))-1+last.date.slice(4,7),annual=ordered.findLast(p=>p.date.slice(0,7)===target);
 return {frequency,lastTwo:change(previous),annual:annual?change(annual):null};
}
