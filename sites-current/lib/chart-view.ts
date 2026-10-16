import type {Frequency,Locale,Observation,Point,SeriesDefinition} from './economics/types';
import {cleanChartPoints,commonNormalized} from './chart-scale';
export const NORMALIZED_UNIT='index · common period = 100';
export type ChartDatum=Point&{originalDate:string;originalValue:number};
export type ChartSeries={definition:SeriesDefinition;observation?:Observation;points:ChartDatum[]};
export type ChartView={series:ChartSeries[];normalized:boolean;range:string;frequency:Frequency;unit:string};
type Input={definition:SeriesDefinition;points:Point[];observation?:Observation};
export function chartRange(points:Point[],range:string){
 const ordered=cleanChartPoints(points),last=ordered.at(-1);if(!last||range==='max')return ordered;
 const years=Number(range.replace('y',''));if(![1,5,10].includes(years))return ordered;
 const cutoff=new Date(last.date),month=cutoff.getUTCMonth();cutoff.setUTCFullYear(cutoff.getUTCFullYear()-years);
 // A leap-day anniversary ends on February 28 in a non-leap year.
 if(cutoff.getUTCMonth()!==month)cutoff.setUTCDate(0);
 return ordered.filter(p=>Date.parse(p.date)>=cutoff.getTime());
}
export function chartPeriod(date:string,frequency:Frequency){
 return frequency==='monthly'?date.slice(0,7)+'-01':frequency==='quarterly'?date.slice(0,4)+'-'+String(Math.floor((Number(date.slice(5,7))-1)/3)*3+1).padStart(2,'0')+'-01':date;
}
export function buildChartView(input:Input,range='max',comparison?:Input):ChartView{
 const points=chartRange(input.points,range),aligned=comparison?.definition.frequency===input.definition.frequency?commonNormalized(points,comparison.points,input.definition.frequency):null;
 if(aligned&&comparison){const series=[input,comparison].map((source,index)=>({definition:source.definition,observation:source.observation,points:aligned.pairs.map((pair,i)=>{const original=index===0?pair.a:pair.b;return {date:chartPeriod(pair.a.date,input.definition.frequency),value:(index===0?aligned.a:aligned.b)[i].value,originalDate:original.date,originalValue:original.value};})}));return {series,range,normalized:true,frequency:input.definition.frequency,unit:NORMALIZED_UNIT};}
 return {series:[{...input,points:points.map(p=>({...p,originalDate:p.date,originalValue:p.value}))}],range,normalized:false,frequency:input.definition.frequency,unit:input.definition.unit};
}
export function chartSegmentsForFrequency(points:Point[],frequency:Frequency){
 const segments:Point[][]=[];let current:Point[]=[];const period=(d:string)=>Number(d.slice(0,4))*12+Number(d.slice(5,7))-1;
 for(const point of points){const previous=current.at(-1);const gap=previous&&(frequency==='monthly'?period(point.date)-period(previous.date)>1:frequency==='quarterly'?Math.floor(period(point.date)/3)-Math.floor(period(previous.date)/3)>1:Date.parse(point.date)-Date.parse(previous.date)>8*864e5);if(gap){segments.push(current);current=[];}current.push(point);}
 if(current.length)segments.push(current);return segments;
}
export function formatChartPeriod(locale:Locale,date:string,frequency:Frequency){
 if(frequency==='quarterly')return (locale==='es'?'T':'Q')+(Math.floor((Number(date.slice(5,7))-1)/3)+1)+' '+date.slice(0,4);
 return new Intl.DateTimeFormat(locale==='es'?'es-ES':'en-GB',{timeZone:'UTC',year:'numeric',month:'short',...(frequency==='monthly'?{}:{day:'numeric' as const})}).format(new Date(date));
}
export function frequencyText(locale:Locale,frequency:Frequency){return ({daily:['Diaria','Daily'],monthly:['Mensual','Monthly'],quarterly:['Trimestral','Quarterly'],intraday:['Intradía','Intraday']} as const)[frequency][locale==='es'?0:1];}
export function differenceUnit(unit:string){return unit==='%'||unit==='% annualized'?'percentage points':unit;}
export function csvCell(value:unknown){
 if(typeof value==='number')return Number.isFinite(value)?String(value):'';
 let text=String(value??'');if(/^[=+\-@\t\r]/.test(text))text="'"+text;
 return /[",\r\n]/.test(text)?'"'+text.replaceAll('"','""')+'"':text;
}
export function chartViewCsv(view:ChartView,snapshotId:string){
 if(!/^bc-[a-f0-9]{24}$/.test(snapshotId))throw new Error('A reproducible edition is required');
 if(view.series.some(s=>!s.definition.download))throw new Error('Redistribution rights pending');
 const rows:unknown[][]=[['observation_date','value','unit','source_url','edition_id','series_key','source_series_id','provider_id','provider_series_id','plot_period','original_value','original_unit','transformation','base_observation_date','base_value','frequency','validation_status','freshness_status','source_checked_at']];
 for(const s of view.series)for(const p of s.points)rows.push([p.originalDate,p.value,view.unit,s.observation?.sourceUrl??s.definition.sourceUrl,snapshotId,s.definition.key,s.definition.id,s.observation?.providerId??'',s.observation?.providerSeriesId??s.definition.id,p.date,p.originalValue,s.definition.unit,view.normalized?'original_value / base_value * 100':'identity',view.normalized?s.points[0]?.originalDate:'',view.normalized?s.points[0]?.originalValue:'',view.frequency,s.observation?.validationStatus??'NOT_SUPPLIED',s.observation?.freshnessStatus??'NOT_SUPPLIED',s.observation?.checkedAt??'']);
 return rows.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
