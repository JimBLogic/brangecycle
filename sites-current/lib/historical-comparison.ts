import type {Point,Frequency} from './economics/types';
import {annualBase} from './economics/annual-base';

type Change={before:Point;after:Point;absolute:number;percent:number|null};
function referencePeriod(date:string,frequency:Frequency){
 const [year,month]=date.split('-').map(Number);
 return frequency==='monthly'?date.slice(0,7):frequency==='quarterly'?year+'-Q'+Math.ceil(month/3):date;
}
function canonicalPoint(p:Point){
 const stamp=typeof p?.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)?Date.parse(p.date):NaN;
 return Number.isFinite(stamp)&&new Date(stamp).toISOString().slice(0,10)===p.date&&Number.isFinite(p.value);
}
export function historicalComparison(points:Point[],frequency:Frequency){
 const ordered=[...points].filter(canonicalPoint).sort((a,b)=>a.date.localeCompare(b.date));
 if(ordered.length<2)return null;
 const groups=new Map<string,Point[]>();
 for(const p of ordered){
  const key=referencePeriod(p.date,frequency);
  const group=groups.get(key);
  if(group)group.push(p);else groups.set(key,[p]);
 }
 const periods=[...groups.values()],current=periods.at(-1),previous=periods.at(-2);
 const conflict=(group:Point[]|undefined)=>!!group&&group.some(p=>p.value!==group[0].value);
 const last=current?.at(-1),before=previous?.at(-1);
 if(!last)return null;
 const change=(p:Point):Change=>({before:p,after:last,absolute:last.value-p.value,percent:p.value>0&&last.value>=0?(last.value/p.value-1)*100:null});
 const ambiguous=conflict(current)||conflict(previous);
 const lastTwo=before&&!ambiguous?change(before):null;
 // The chart compares economic reference periods, not arbitrary labels.
 // Do not change the separate frozen model's annualBase policy. Daily chart
 // comparisons retain the established seven-day anniversary allowance.
 let candidate:Point|null=null;
 let annualConflict=conflict(current);
 if(!annualConflict){
  if(frequency==='monthly'||frequency==='quarterly'){
   const [year]=last.date.split('-').map(Number);
   const key=referencePeriod(String(year-1)+last.date.slice(4),frequency);
   const group=groups.get(key);
   annualConflict=conflict(group);
   if(group&&!annualConflict)candidate=group.find(p=>p.date.slice(4)===last.date.slice(4))??group.at(-1)??null;
  }else candidate=annualBase(ordered,true);
 }
 annualConflict ||= !!candidate&&ordered.some(p=>p.date===candidate?.date&&p.value!==candidate?.value);
 const annual=candidate&&!annualConflict?candidate:null;
 return {frequency,lastTwo,lastTwoReason:ambiguous?'conflicting-period' as const:before?'available' as const:'one-period' as const,annual:annual?change(annual):null,annualReason:annualConflict?'conflicting-period' as const:annual?'available' as const:'missing-period' as const};
}
