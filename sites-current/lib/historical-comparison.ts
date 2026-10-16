import type {Point,Frequency} from './economics/types';
import {cleanChartPoints} from './chart-scale';
export function historicalComparison(points:Point[],frequency:Frequency){
 const ordered=cleanChartPoints(points),last=ordered.at(-1),previous=ordered.at(-2);
 if(!last||!previous)return null;
 const change=(before:Point)=>({before,after:last,absolute:last.value-before.value,percent:before.value>0&&last.value>=0?(last.value/before.value-1)*100:null});
 const period=(date:string)=>frequency==='quarterly'?Math.floor((Number(date.slice(5,7))-1)/3):date.slice(5,7);
 const targetYear=Number(last.date.slice(0,4))-1,annual=ordered.findLast(p=>Number(p.date.slice(0,4))===targetYear&&period(p.date)===period(last.date));
 return {frequency,lastTwo:change(previous),annual:annual?change(annual):null};
}
