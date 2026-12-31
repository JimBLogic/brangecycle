'use client';
import {useState,useRef,useEffect,useCallback} from 'react';
import {useReadingMode} from './reading-mode';
import {DailyReadingPanel} from './daily-reading';
import type {DailyReading} from '../lib/daily-reading';
import type {Locale} from '../lib/economics/types';
import {editionDay,priorDay,validDay} from '../lib/compare-day';
import {dateText,num,say} from '../lib/routes';
import {COMPONENTS,pick} from '../lib/market-interpretation';
import {comparisonAttribution} from '../lib/comparison-attribution';
import {defaultComparison,parseReadingComparison,resolveReadingComparison,readingComparisonQuery,READING_LOCATION_EVENT,type ComparisonSelection,type ComparisonChoice} from '../lib/reading-comparison-location';

const choices={previous:['Edición anterior','Previous edition'],day:['1 día','1 day'],week:['1 semana','1 week'],month:['1 mes','1 month'],custom:['Elegir fecha','Pick date']} as const;
type Choice=ComparisonChoice;
type CurrentModel={score:number|null;weight:number};
// A different baseline may be absent without changing the current reading.
// Compare the exact source proof and known current projection, not the state
// of those historical rows. An unverified/expired current reading cannot be
// combined with the already-rendered page.
export function sameCurrentReading(initial:DailyReading,next:DailyReading,model?:CurrentModel){
 const a=initial.verification,b=next.verification;
 if(!initial.at||next.at!==initial.at||!a||!b||a.editionAt!==initial.at||b.editionAt!==next.at||a.checkedAt!==b.checkedAt||a.outcome!==b.outcome)return false;
 if(!['baseline','changed','quiet','not-comparable'].includes(next.state))return false;
 const score=model?model.score:initial.currentScore,weight=model?model.weight:initial.currentWeight;
 // A baseline-only response has no comparable present/prior numeric fields.
 // Any result claiming a comparison must nevertheless carry a numeric current
 // score and weight; missing fields are not an acceptable identity match.
 if(next.state!=='baseline'&&(!Number.isFinite(next.currentScore)||!Number.isFinite(next.currentWeight)))return false;
 if(model&&(score===null||!Number.isFinite(score)||!Number.isFinite(weight)))return false;
 if(next.currentScore!==null&&score!==null&&next.currentScore!==score)return false;
 if(next.currentWeight!==undefined&&weight!==undefined&&next.currentWeight!==weight)return false;
 return true;
}
export function Comparison({locale:l,reading,initialSelection=defaultComparison,currentModel}:{locale:Locale;reading:DailyReading;initialSelection?:ComparisonSelection;currentModel?:CurrentModel}){
 const advanced=useReadingMode()==='advanced';
 const [choice,select]=useState<Choice>(initialSelection.choice);
 const [date,setDate]=useState(initialSelection.date);
 const [result,setResult]=useState<DailyReading|null>(reading);
 const [error,setError]=useState(0);
 const current=useRef<AbortController|null>(null);
 const day=reading.at?editionDay(reading.at):'';
 const choose=useCallback(async(next:Choice,custom='',record=true)=>{
  current.current?.abort();
  select(next);setError(0);
  const target=next==='custom'?custom:next==='previous'?'':priorDay(day,next);
  setDate(target);
  const valid=next==='previous'||validDay(target)&&target<day;
  if(record&&valid){
   const url=location.pathname+readingComparisonQuery({choice:next,date:target})+'#daily-brief-title';
   if(url!==location.pathname+location.search+location.hash){
    history.pushState(history.state,'',url);
    window.dispatchEvent(new Event(READING_LOCATION_EVENT));
   }
  }
  setResult(null);
  if(!valid||!reading.at)return;
  const controller=current.current=new AbortController();
  try{
   const query=new URLSearchParams({at:reading.at,...(next==='previous'?{previous:'1'}:{date:target})});
   const res=await fetch('/api/reading?'+query,{signal:controller.signal,cache:'no-store'});
   if(!res.ok)throw res.status;
   const body=await res.json() as DailyReading;
   if(!sameCurrentReading(reading,body,currentModel))throw 409;
   if(!controller.signal.aborted)setResult(body);
  }catch(e){if(!controller.signal.aborted)setError(e===409?409:503);}
 },[day,reading,currentModel]);
 useEffect(()=>{
  const sync=()=>{
   const state=resolveReadingComparison(parseReadingComparison(location.search),day);
   void choose(state.choice,state.date,false);
  };
  window.addEventListener('popstate',sync);
  return ()=>{window.removeEventListener('popstate',sync);current.current?.abort();};
 },[choose,day]);
 const attribution=result?.components&&typeof result.previousScore==='number'&&typeof result.currentScore==='number'?comparisonAttribution(result.components,result.previousScore,result.currentScore):null;
 const signed=(n:number|null|undefined)=>n==null?'—':(n>0?'+':'')+num(l,n,2);
 const controls=day&&!['stale','partial'].includes(reading.state)?<div className="period">
  <div className="period-label">{say(l,'Comparar la última edición con','Compare the latest edition with')}</div>
  <div className="period-options" role="group" aria-label={say(l,'Periodo de comparación','Comparison period')}>
   {(Object.keys(choices) as Choice[]).map(k=><button type="button" key={k} aria-pressed={choice===k} onClick={()=>choose(k,k==='custom'&&choice==='custom'?date:'')}>{choices[k][l==='es'?0:1]}</button>)}
  </div>
  {choice==='custom'&&<label>{say(l,'Fecha de referencia','Reference date')} <input type="date" min="2000-01-01" max={priorDay(day,'day')} value={date} onChange={e=>choose('custom',e.target.value)}/></label>}
  <div role="status">
   {error===409?<a href="" onClick={e=>{e.preventDefault();window.location.reload();}}>{say(l,'La edición ha cambiado. Recargar','Edition changed. Reload')}</a>:error?<button onClick={()=>choose(choice,date)}>{say(l,'Error de conexión · Reintentar','Connection error · Retry')}</button>:
    !result?<span>{!validDay(date)||date>=day?say(l,'Elige un día anterior a la edición.','Choose a date before this edition.'):say(l,'Comparando…','Comparing…')}</span>:
    result.baselineAt?<>{date&&editionDay(result.baselineAt)!==date&&<p>{say(l,'Sin edición el ','No edition on ')}{dateText(l,date)}. {say(l,'Usamos la anterior disponible.','Using the preceding available edition.')}</p>}
    <strong>{dateText(l,result.baselineAt,true)} → {dateText(l,result.at,true)} · Madrid</strong></>:
    date?<span>{say(l,'Sin edición compatible hasta el ','No compatible edition through ')}{dateText(l,date)}</span>:null}
  </div>
  {result?.previousScore!=null&&result.currentScore!=null&&<div className="period-score">
   <span>{say(l,'Índice','Score')} <b>{result.previousScore} → {result.currentScore}</b></span>
   <strong>{result.currentScore>result.previousScore?'+':''}{result.currentScore-result.previousScore} pt</strong>
   <small>{say(l,'Referencia histórica recalculada · Cobertura','Reconstructed historical baseline · Coverage')} {result.previousWeight==null?'—':num(l,100*result.previousWeight)} % → {result.currentWeight==null?'—':num(l,100*result.currentWeight)} %</small>
   {(result.previousWeight!==result.currentWeight||result.components?.some(c=>(c.before===null)!==(c.after===null)))&&<small>{say(l,'Ha cambiado el conjunto de señales disponibles. Parte de la diferencia puede deberse a la cobertura.','The set of available signals changed. Coverage can explain part of the difference.')}</small>}
  </div>}
  {result?.components&&<details className="period-components">
   <summary>{say(l,'Ver qué señales cambiaron','See which signals changed')}</summary>
   <p>{say(l,'La referencia se reconstruye con las observaciones guardadas y el método público actual en su fecha original. No es una copia del índice privado. El peso nominal no cambia; una señal ausente no equivale a cero.','The baseline is reconstructed from stored observations under today’s public method at its original date, not copied from the private score. Nominal weights are unchanged; a missing signal is not zero.')}</p>
   {attribution&&<p className="comparison-attribution"><strong>{say(l,'Cambio real del índice sin redondear','Unrounded score change')}: {signed(attribution.exactDelta)} pt.</strong> {say(l,'El índice publicado se redondea una vez al final.','The published score is rounded only at the end.')} {say(l,'Cambio mostrado','Displayed change')}: {signed(attribution.displayedDelta)} pt.</p>}
   <div className="table-wrap" role="region" aria-label={say(l,'Comparación de componentes del índice','Score component comparison')} tabIndex={0}><table><thead><tr>{[say(l,'Señal','Signal'),say(l,'Peso','Weight'),say(l,'Antes','Before'),say(l,'Después','After'),say(l,'Cambio','Change'),...(attribution?[say(l,'Aporte al cambio del índice','Contribution to score change')]:[])].map(t=><th key={t} scope="col">{t}</th>)}</tr></thead>
    <tbody>{result.components.map(c=><tr key={c.key}><th scope="row">{pick(COMPONENTS[c.key].name,l)}</th><td>{num(l,c.weight*100)} %</td><td>{c.before??'—'}</td><td>{c.after??'—'}</td><td>{c.before===null||c.after===null?'—':(c.after>c.before?'+':'')+(c.after-c.before)}</td>{attribution&&<td>{signed(attribution.contributions[c.key])}</td>}</tr>)}</tbody></table></div>
  </details>}
 </div>:null;
 return <DailyReadingPanel locale={l} reading={result??{...reading,verification:null}} advanced={advanced} controls={controls} pending={!result}/>;
}
