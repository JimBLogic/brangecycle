'use client';
import {useState,useEffect,useMemo,useSyncExternalStore} from 'react';
import {useReadingMode} from './reading-mode';
import {DailyReadingPanel} from './daily-reading';
import type {DailyReading} from '../lib/daily-reading';
import type {Locale} from '../lib/economics/types';
import {editionDay,priorDay,validDay} from '../lib/compare-day';
import {dateText,num,say} from '../lib/routes';
import {COMPONENTS,pick} from '../lib/market-interpretation';
import {comparisonAttribution} from '../lib/comparison-attribution';
import {defaultComparison,parseReadingComparison,resolveReadingComparison,readingComparisonQuery,READING_LOCATION_EVENT,readReadingLocation,subscribeReadingLocation,readingSelectionKey,type ComparisonSelection,type ComparisonChoice} from '../lib/reading-comparison-location';

const choices={previous:['Edición anterior','Previous edition'],day:['1 día','1 day'],week:['1 semana','1 week'],month:['1 mes','1 month'],custom:['Elegir fecha','Pick date']} as const;
type Choice=ComparisonChoice;
type CurrentModel={score:number|null;weight:number};
// A different baseline may be absent without changing the current reading.
// Compare the exact source proof and known current projection, not the state
// of those historical rows. An unverified/expired current reading cannot be
// combined with the already-rendered page.
type ReadingIdentity=Pick<DailyReading,'at'|'verification'|'currentScore'|'currentWeight'>;
export function sameCurrentReading(initial:ReadingIdentity,next:DailyReading,model?:CurrentModel){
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
type LoadState={key:string;generation:number;result:DailyReading|null;error:number};
export function Comparison({locale:l,reading,initialSelection=defaultComparison,currentModel}:{locale:Locale;reading:DailyReading;initialSelection?:ComparisonSelection;currentModel?:CurrentModel}){
 const advanced=useReadingMode()==='advanced';
 const {at,currentScore,currentWeight}=reading;
 const day=at?editionDay(at):'';
 const proofEdition=reading.verification?.editionAt,proofChecked=reading.verification?.checkedAt,proofOutcome=reading.verification?.outcome;
 const hasModel=currentModel!==undefined,modelScore=currentModel?.score??null,modelWeight=currentModel?.weight??0;
 const pinnedScore=hasModel?modelScore:currentScore,pinnedWeight=hasModel?modelWeight:currentWeight;
 // Depend on exact identity primitives, not on server object identity. A
 // router restore can recreate equivalent props while a request is pending.
 // Baseline-only SSR props may omit comparison numbers; when a current model
 // is supplied, use that authority rather than aborting on baseline changes.
 const pinned=useMemo<ReadingIdentity>(()=>({at,currentScore:pinnedScore,currentWeight:pinnedWeight,verification:proofEdition&&proofChecked&&proofOutcome?{editionAt:proofEdition,checkedAt:proofChecked,outcome:proofOutcome}:null}),[at,pinnedScore,pinnedWeight,proofEdition,proofChecked,proofOutcome]);
 const model=useMemo<CurrentModel|undefined>(()=>hasModel?{score:modelScore,weight:modelWeight}:undefined,[hasModel,modelScore,modelWeight]);
 const canCompare=!!day&&!['stale','partial'].includes(reading.state);
 const identity=JSON.stringify([at,proofEdition,proofChecked,proofOutcome,hasModel,pinnedScore,pinnedWeight,canCompare]);
 const serverSelection=resolveReadingComparison(initialSelection,day);
 const serverSearch=readingComparisonQuery(serverSelection);
 const search=useSyncExternalStore(subscribeReadingLocation,readReadingLocation,()=>serverSearch);
 const selection=resolveReadingComparison(parseReadingComparison(search),day);
 const {choice,date}=selection;
 const selectionKey=readingSelectionKey(selection);
 const key=identity+selectionKey,serverKey=identity+readingSelectionKey(serverSelection);
 // The SSR result is valid only for its own URL and pinned current identity.
 // A client-only history restore may retain a stale server tree: invalidate
 // the old result during render, before an effect can run or paint it.
 const [load,setLoad]=useState<LoadState>(()=>({key:serverKey,generation:0,result:reading,error:0}));
 const [draft,setDraft]=useState<string|null>(null);
 const resetting=load.key!==key;
 if(resetting){
  setLoad({key,generation:load.generation+1,result:null,error:0});
  if(draft!==null)setDraft(null);
 }
 const result=canCompare?(resetting?null:load.result):reading;
 const error=resetting?0:load.error;
 const pending=canCompare&&!resetting&&result===null&&error===0;
 const generation=load.generation;
 useEffect(()=>{
  if(!pending||!pinned.at)return;
  const controller=new AbortController();
  const pathname=window.location.pathname;
  const stillSelected=()=>!controller.signal.aborted&&window.location.pathname===pathname&&
   readingSelectionKey(resolveReadingComparison(parseReadingComparison(readReadingLocation()),day))===selectionKey;
  const settle=(result:DailyReading|null,error:number)=>{
   if(!stillSelected())return;
   setLoad(current=>current.key===key&&current.generation===generation?{...current,result,error}:current);
  };
  void (async()=>{
   try{
    const query=new URLSearchParams({at:pinned.at!,...(choice==='previous'?{previous:'1'}:{date})});
    const res=await fetch('/api/reading?'+query,{signal:controller.signal,cache:'no-store'});
    if(!res.ok)throw res.status;
    const body=await res.json() as DailyReading;
    if(!sameCurrentReading(pinned,body,model))throw 409;
    settle(body,0);
   }catch(e){settle(null,e===409?409:503);}
  })();
  return ()=>controller.abort();
 },[pending,key,generation,choice,date,day,selectionKey,pinned,model]);
 function commit(next:Choice,custom=''){
  const target=next==='custom'?custom:next==='previous'?'':priorDay(day,next);
  if(next!=='previous'&&(!validDay(target)||target>=day))return false;
  const url=location.pathname+readingComparisonQuery({choice:next,date:target})+'#daily-brief-title';
  if(url!==location.pathname+location.search+location.hash){
   history.pushState(history.state,'',url);
   window.dispatchEvent(new Event(READING_LOCATION_EVENT));
  }
  // Re-selecting the same valid period is an explicit no-store recheck,
  // without adding a duplicate history entry or changing the comparison.
  if(readingSelectionKey({choice:next,date:target})===selectionKey)retry();
  return true;
 }
 function choose(next:Choice){
  if(next==='custom'){
   if(choice==='custom'&&draft===null){commit('custom',date);return;}
   setDraft(choice==='custom'?draft??date:'');return;
  }
  setDraft(null);commit(next);
 }
 function chooseDate(value:string){
  // An incomplete custom choice is a local draft, never a URL or request.
  if(validDay(value)&&value<day&&commit('custom',value))setDraft(null);else setDraft(value);
 }
 const showDate=draft!==null||choice==='custom';
 const invalidDraft=draft!==null&&(!validDay(draft)||draft>=day);
 const retry=()=>setLoad(current=>current.key===key?{...current,generation:current.generation+1,result:null,error:0}:current);
 const attribution=result?.components&&typeof result.previousScore==='number'&&typeof result.currentScore==='number'?comparisonAttribution(result.components,result.previousScore,result.currentScore):null;
 const signed=(n:number|null|undefined)=>n==null?'—':(n>0?'+':'')+num(l,n,2);
 const controls=day&&!['stale','partial'].includes(reading.state)?<div className="period">
  <div className="period-label">{say(l,'Comparar la última edición con','Compare the latest edition with')}</div>
  <div className="period-options" role="group" aria-label={say(l,'Periodo de comparación','Comparison period')}>
   {(Object.keys(choices) as Choice[]).map(k=><button type="button" key={k} aria-pressed={choice===k} aria-expanded={k==='custom'?showDate:undefined} onClick={()=>choose(k)}>{choices[k][l==='es'?0:1]}</button>)}
  </div>
  {showDate&&<label>{say(l,'Fecha de referencia','Reference date')} <input type="date" min="2000-01-01" max={priorDay(day,'day')} value={draft??date} onChange={e=>chooseDate(e.target.value)}/></label>}
  {invalidDraft&&<p role="status">{say(l,'Elige un día anterior a la edición. La comparación actual no cambia.','Choose a date before this edition. The current comparison stays unchanged.')}</p>}
  <div role="status">
   {error===409?<a href="" onClick={e=>{e.preventDefault();window.location.reload();}}>{say(l,'La edición ha cambiado. Recargar','Edition changed. Reload')}</a>:error?<button onClick={retry}>{say(l,'Error de conexión · Reintentar','Connection error · Retry')}</button>:
    !result?<span>{say(l,'Comparando…','Comparing…')}</span>:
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
 return <DailyReadingPanel locale={l} reading={result??{...reading,state:'baseline',verification:null,baselineAt:null,moves:[],lead:null,opposition:null,components:null,previousScore:null,currentScore:null,previousWeight:undefined,currentWeight:undefined}} advanced={advanced} controls={controls} pending={!result}/>;
}
