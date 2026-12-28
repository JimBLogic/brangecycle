'use client';
import {useState,useRef,useEffect} from 'react';
import {useReadingMode} from './reading-mode';
import {DailyReadingPanel} from './daily-reading';
import type {DailyReading} from '../lib/daily-reading';
import type {Locale} from '../lib/economics/types';
import {editionDay,priorDay,validDay} from '../lib/compare-day';
import {dateText,num,say} from '../lib/routes';
import {COMPONENTS,pick} from '../lib/market-interpretation';

const choices={previous:['Edición anterior','Previous edition'],day:['1 día','1 day'],week:['1 semana','1 week'],month:['1 mes','1 month'],custom:['Elegir fecha','Pick date']} as const;
type Choice=keyof typeof choices;
export function Comparison({locale:l,reading}:{locale:Locale;reading:DailyReading}){
 const advanced=useReadingMode()==='advanced';
 const [choice,select]=useState<Choice>('previous');
 const [date,setDate]=useState('');
 const [result,setResult]=useState<DailyReading|null>(reading);
 const [error,setError]=useState(0);
 const current=useRef<AbortController|null>(null);
 useEffect(()=>()=>current.current?.abort(),[]);
 const day=reading.at?editionDay(reading.at):'';
 async function choose(next:Choice,custom=''){
  current.current?.abort();
  select(next);setError(0);
  const target=next==='custom'?custom:next==='previous'?'':priorDay(day,next);
  setDate(target);
  if(next==='previous'){setResult(reading);return;}
  setResult(null);
  if(!validDay(target)||target>=day)return;
  const controller=current.current=new AbortController();
  try{
   const res=await fetch('/api/reading?'+new URLSearchParams({at:reading.at!,date:target}),{signal:controller.signal});
   if(!res.ok)throw res.status;
   const body=await res.json() as DailyReading;
   if(body.at!==reading.at)throw 409;
   if(!controller.signal.aborted)setResult(body);
  }catch(e){if(!controller.signal.aborted)setError(e===409?409:503);}
 }
 const controls=day&&!['stale','partial'].includes(reading.state)?<div className="period">
  <div className="period-label">{say(l,'Comparar la última edición con','Compare the latest edition with')}</div>
  <div className="period-options" role="group" aria-label={say(l,'Periodo de comparación','Comparison period')}>
   {(Object.keys(choices) as Choice[]).map(k=><button type="button" key={k} aria-pressed={choice===k} onClick={()=>choose(k,k==='custom'&&choice==='custom'?date:'')}>{choices[k][l==='es'?0:1]}</button>)}
  </div>
  {choice==='custom'&&<label>{say(l,'Fecha de referencia','Reference date')} <input type="date" min="2000-01-01" max={priorDay(day,'day')} value={date} onChange={e=>choose('custom',e.target.value)}/></label>}
  <div role="status">
   {error===409?<a href="">{say(l,'La edición ha cambiado. Recargar','Edition changed. Reload')}</a>:error?<button onClick={()=>choose(choice,date)}>{say(l,'Error de conexión · Reintentar','Connection error · Retry')}</button>:
    !result?<span>{!validDay(date)||date>=day?say(l,'Elige un día anterior a la edición.','Choose a date before this edition.'):say(l,'Comparando…','Comparing…')}</span>:
    result.baselineAt?<>{date&&editionDay(result.baselineAt)!==date&&<p>{say(l,'Sin edición el ','No edition on ')}{dateText(l,date)}. {say(l,'Usamos la anterior disponible.','Using the preceding available edition.')}</p>}
    <strong>{dateText(l,result.baselineAt,true)} → {dateText(l,result.at,true)} · Madrid</strong></>:
    date?<span>{say(l,'Sin edición compatible hasta el ','No compatible edition through ')}{dateText(l,date)}</span>:null}
  </div>
  {result?.previousScore!=null&&result.currentScore!=null&&<div className="period-score">
   <span>{say(l,'Índice','Score')} <b>{result.previousScore} → {result.currentScore}</b></span>
   <strong>{result.currentScore>result.previousScore?'+':''}{result.currentScore-result.previousScore} pt</strong>
   <small>{say(l,'Cobertura','Coverage')} {result.previousWeight==null?'—':num(l,100*result.previousWeight)} % → {result.currentWeight==null?'—':num(l,100*result.currentWeight)} %</small>
   {(result.previousWeight!==result.currentWeight||result.components?.some(c=>(c.before===null)!==(c.after===null)))&&<small>{say(l,'Ha cambiado el peso disponible. Parte de la diferencia puede deberse a la cobertura.','Available weight changed. Coverage can explain part of the difference.')}</small>}
  </div>}
  {result?.components&&<details className="period-components">
   <summary>{say(l,'Ver qué señales cambiaron','See which signals changed')}</summary>
   <p>{say(l,'La referencia se reconstruye con las observaciones guardadas y el método público actual en su fecha original. No es una copia del índice privado. El peso nominal no cambia; una señal ausente no equivale a cero.','The baseline is reconstructed from stored observations under today’s public method at its original date, not copied from the private score. Nominal weights are unchanged; a missing signal is not zero.')}</p>
   <div className="table-wrap"><table><thead><tr>{[say(l,'Señal','Signal'),say(l,'Peso','Weight'),say(l,'Antes','Before'),say(l,'Después','After'),say(l,'Cambio','Change')].map(t=><th key={t} scope="col">{t}</th>)}</tr></thead>
    <tbody>{result.components.map(c=><tr key={c.key}><th scope="row">{pick(COMPONENTS[c.key].name,l)}</th><td>{num(l,c.weight*100)} %</td><td>{c.before??'—'}</td><td>{c.after??'—'}</td><td>{c.before===null||c.after===null?'—':(c.after>c.before?'+':'')+(c.after-c.before)}</td></tr>)}</tbody></table></div>
  </details>}
 </div>:null;
 return <DailyReadingPanel locale={l} reading={result??reading} advanced={advanced} controls={controls} pending={!result}/>;
}
