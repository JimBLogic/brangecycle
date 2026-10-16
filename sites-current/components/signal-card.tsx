import {useId} from 'react';
import {cleanChartPoints,dateTicks,formatAxisTick} from '../lib/chart-scale';
import {chartSegmentsForFrequency,formatChartPeriod,frequencyText} from '../lib/chart-view';
import type {Locale,Observation,SeriesDefinition,Point,Frequency} from '../lib/economics/types';
import {unitText,link,num,dateText,say,stateText} from '../lib/routes';
export function MiniChart({points=[],frequency='daily',locale='en',unit='',name=''}:{points?:Point[];frequency?:Frequency;locale?:Locale;unit?:string;name?:string}){
 const id=useId(),p=cleanChartPoints(points).slice(-36);if(p.length<2)return null;
 const vals=p.map(point=>point.value),lo=Math.min(...vals),hi=Math.max(...vals),span=hi-lo||1,first=p[0].date,last=p.at(-1)!.date;
 const x=(date:string)=>58+(Date.parse(date)-Date.parse(first))/(Date.parse(last)-Date.parse(first))*248,y=(value:number)=>78-(value-lo)*62/span;
 return <figure className="spark-figure"><svg className="spark" viewBox="0 0 320 114" role="img" aria-labelledby={id}>
 <title id={id}>{name}. {unitText(locale,unit)}. {dateText(locale,first)} – {dateText(locale,last)}. {say(locale,'Escala ajustada. Datos completos en Ver evidencia.','Fitted scale. Full data in Explore evidence.')}</title>
 {[hi,lo].map((value,i)=><g key={i}><line x1="58" x2="306" y1={i===0?16:78} y2={i===0?16:78} className="chart-gridline"/><text x="50" y={i===0?20:82} textAnchor="end" className="mini-axis">{formatAxisTick(value,(hi-lo||Math.abs(hi)*.1||1)/2,locale)}</text></g>)}
 {chartSegmentsForFrequency(p,frequency).map((segment,i)=><path key={i} d={segment.map((point,j)=>(j?'L':'M')+x(point.date)+','+y(point.value)).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.8"/>)}
 {p.map(point=><circle key={point.date} cx={x(point.date)} cy={y(point.value)} r="1.8" fill="currentColor"/>)}
 {dateTicks(p,3).map((point,i,ticks)=><text key={point.date} x={x(point.date)} y="105" textAnchor={i===0?'start':i===ticks.length-1?'end':'middle'} className="mini-axis">{formatChartPeriod(locale,point.date,frequency)}</text>)}
 </svg><figcaption>{frequencyText(locale,frequency)} · {unitText(locale,unit)} · {say(locale,'escala ajustada','fitted scale')} · UTC</figcaption></figure>;
}
export function SignalCard({locale,definition,observation,points}:{locale:Locale;definition:SeriesDefinition;observation?:Observation;points?:Point[]}){return <article className="signal-card"><div className="card-kicker"><span>{definition.producer}</span><span className={'badge '+(observation?.freshnessStatus?.toLowerCase()??'')}>{stateText(locale,observation?.freshnessStatus??'UNAVAILABLE')}</span></div><h3><a href={link(locale,'signals',definition.slug)}>{definition.name[locale]}</a></h3><div className="signal-number">{num(locale,observation?.value,6)}<span>{unitText(locale,definition.unit)}</span></div><MiniChart points={points} frequency={definition.frequency} locale={locale} unit={definition.unit} name={definition.name[locale]}/><p className="observation">{say(locale,'Observación','Observation')} <time dateTime={observation?.observationDate}>{dateText(locale,observation?.observationDate)}</time></p><a className="text-link" href={link(locale,'signals',definition.slug)}>{say(locale,'Ver evidencia','Explore evidence')} <span aria-hidden="true">↗</span></a></article>}
