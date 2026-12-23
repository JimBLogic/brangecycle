'use client';
import {useEffect,useState} from 'react';
import {SERIES,BY_KEY} from '../lib/economics/registry';
import {publicSeries} from '../lib/public-series';
import {COMPARISON_SIZE,readRadarComparison,type RadarComparisonPage} from '../lib/radar-comparison';
import type {Edition,Locale} from '../lib/economics/types';
import {unitText,say,link,dateText,num,stateText} from '../lib/routes';
export type RadarState={version:1;ids:string[];baseline:string|null;seenAt:string|null};
const KEY='brangecycle:radar';
const OPTIONS=SERIES.filter(s=>publicSeries(s.key));
const SHORTLIST=OPTIONS.filter(s=>['m2','fedFunds','cpi','gold'].includes(s.key));

function Comparison({locale:l,before,after,ids}:{locale:Locale;before:string;after:string;ids:string[]}){
 const [offset,setOffset]=useState(0);
 const [page,setPage]=useState<RadarComparisonPage|null>(null);
 const [error,setError]=useState('');
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  readRadarComparison(before,after,offset,controller.signal).then(result=>{
   if(!controller.signal.aborted)setPage(result);
  }).catch(reason=>{
   if(!controller.signal.aborted)setError(reason instanceof Error?reason.message:'READ_FAILED');
  });
  return ()=>controller.abort();
 },[before,after,offset,attempt]);
 function go(next:number){
  setPage(null);setError('');setOffset(next);setAttempt(n=>n+1);
 }
 if(error)return <div><p role="status">{error==='EDITION_NOT_FOUND'?
  say(l,'Una de las ediciones no está disponible. Conservamos tu referencia para que puedas volver a intentarlo.','One edition is unavailable. Your baseline is saved so you can retry.'):
  say(l,'No se pudo leer la comparación. Se desconoce si hubo cambios.','Comparison unavailable. It is unknown whether anything changed.')}</p>
  <button type="button" onClick={()=>go(offset)}>{say(l,'Reintentar','Retry')}</button></div>;
 if(!page)return <p role="status">{say(l,'Comparando las dos ediciones públicas…','Comparing both public editions…')}</p>;
 return <div>
  <p role="status">{say(l,'Cambios en todas las series públicas entre las dos ediciones','Changes across all public series between editions')} · {page.total}</p>
  {page.events.length>0&&<details open={offset>0}>
   <summary>{say(l,'Ver cambios','View changes')} · {offset+1}–{offset+page.events.length}</summary>
   <ol start={offset+1}>{page.events.map(event=>{
    const key=event.seriesId!;
    const label=BY_KEY[key]?.name[l]??key;
    const value=(v:number|string|null)=>typeof v==='number'?num(l,v):v??'—';
    return <li key={event.id}><strong>{label}</strong> {ids.includes(key)&&<span className="badge">{say(l,'En mi Radar','On my Radar')}</span>}
     <p>{stateText(l,event.kind)} · {dateText(l,event.date)} · {value(event.before)} → {value(event.after)} {typeof event.after==='number'&&BY_KEY[key]&&unitText(l,BY_KEY[key].unit)}</p>
    </li>;
   })}</ol>
   <div className="actions">
    {offset>0&&<button type="button" onClick={()=>go(offset-COMPARISON_SIZE)}>{say(l,'Página anterior','Previous page')}</button>}
    {page.hasMore&&offset<10000&&<button type="button" onClick={()=>go(offset+COMPARISON_SIZE)}>{say(l,'Página siguiente','Next page')}</button>}
   </div>
  </details>}
 </div>;
}
export function validateRadar(raw:unknown):RadarState{if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Invalid radar');const r=raw as RadarState;if(r.version!==1||!Array.isArray(r.ids)||r.ids.length>6||r.ids.some(k=>typeof k!=='string'||!Object.hasOwn(BY_KEY,k))||new Set(r.ids).size!==r.ids.length||!(r.baseline===null||typeof r.baseline==='string'&&/^bc-[a-f0-9]{24}$/.test(r.baseline))||!(r.seenAt===null||typeof r.seenAt==='string'&&Number.isFinite(Date.parse(r.seenAt))))throw new Error('Invalid radar');return {version:1,ids:r.ids.filter(publicSeries),baseline:r.baseline,seenAt:r.seenAt};}
export function Radar({locale,edition,compact=false}:{locale:Locale;edition:Pick<Edition,'id'|'observations'|'committedAt'>|null;compact?:boolean}){
 const [state,setState]=useState<RadarState>({version:1,ids:[],baseline:null,seenAt:null});const [available,setAvailable]=useState(true),[ready,setReady]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{const timer=setTimeout(()=>{try{const raw=localStorage.getItem(KEY);if(raw&&raw.length<8192)setState(validateRadar(JSON.parse(raw)));}catch{setAvailable(false);}setReady(true);},0);return ()=>clearTimeout(timer);},[]);
 useEffect(()=>{const sync=(event:StorageEvent)=>{if(event.key!==KEY&&event.key!==null)return;try{setState(event.newValue?validateRadar(JSON.parse(event.newValue)):{version:1,ids:[],baseline:null,seenAt:null});setMessage('');}catch{setMessage(say(locale,'Referencia de otra pestaña no válida.','Invalid baseline from another tab.'));}};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync);},[locale]);
 function save(next:RadarState){setState(next);try{localStorage.setItem(KEY,JSON.stringify(next));setAvailable(true);}catch{setAvailable(false);}}
 function toggle(key:string){if(state.ids.includes(key))save({...state,ids:state.ids.filter(x=>x!==key)});else if(state.ids.length<6)save({...state,ids:[...state.ids,key]});else setMessage(say(locale,'Puedes seguir hasta seis series.','You can follow up to six series.'));}
 function move(index:number,delta:number){const ids=[...state.ids],target=index+delta;if(target<0||target>=ids.length)return;[ids[index],ids[target]]=[ids[target],ids[index]];save({...state,ids});}
 function clear(){setState({version:1,ids:[],baseline:null,seenAt:null});try{localStorage.removeItem(KEY);}catch{}setMessage(say(locale,'Radar y fecha de visita borrados.','Radar and visit baseline cleared.'));}
 function exportRadar(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='brangecycle-radar.json';a.click();URL.revokeObjectURL(url);}
 return <section className="radar-panel"><div className="section-heading"><div><span className="eyebrow">{say(locale,'TU PUNTO DE VISTA','YOUR VIEWPOINT')}</span><h2>{say(locale,'Mi Radar','My Radar')}</h2></div><span className="badge">{say(locale,'Sólo en este navegador','Only in this browser')}</span></div><p>{say(locale,'Selecciona de dos a seis señales. Las series que eliges no se envían al servidor.','Choose two to six signals. Your chosen series are never sent to the server.')}</p>{!available&&<p className="notice">{say(locale,'Almacenamiento bloqueado: Radar disponible sólo durante esta sesión.','Storage blocked: Radar works only for this session.')}</p>}
 <div className="chip-list">{(compact?SHORTLIST:OPTIONS).map(s=><button key={s.key} className="chip" aria-pressed={state.ids.includes(s.key)} onClick={()=>toggle(s.key)}>{state.ids.includes(s.key)?'✓ ':'＋ '}{s.name[locale]}</button>)}</div>
 {!!state.ids.length&&<ol className="radar-list">{state.ids.map((id,i)=><li key={id}><div><a href={link(locale,'signals',BY_KEY[id].slug)}>{BY_KEY[id].name[locale]}</a><span>{num(locale,edition?.observations[id]?.value)} · {unitText(locale,BY_KEY[id].unit)}</span></div><small>{stateText(locale,edition?.observations[id]?.freshnessStatus??'UNAVAILABLE')}</small>{!compact&&<div><button disabled={i===0} onClick={()=>move(i,-1)} aria-label={say(locale,'Subir','Move up')+' '+BY_KEY[id].name[locale]}>↑</button><button disabled={i===state.ids.length-1} onClick={()=>move(i,1)} aria-label={say(locale,'Bajar','Move down')+' '+BY_KEY[id].name[locale]}>↓</button></div>}</li>)}</ol>}
 <div className="return-desk">
  <h3>{ready&&state.baseline?say(locale,'Desde tu última visita guardada','Since your saved visit'):say(locale,'Activa tu referencia local','Set your local baseline')}</h3>
  {state.baseline?<><p>{dateText(locale,state.seenAt,true)} · <code>{state.baseline}</code></p>
   {!edition?<p>{say(locale,'La edición actual todavía no está disponible. Se conserva tu referencia.','The current edition is unavailable. Your baseline is saved.')}</p>:
    state.baseline===edition.id?<p>{say(locale,'La edición actual coincide con tu referencia.','The current edition matches your saved baseline.')}</p>:
    <Comparison key={state.baseline+edition.id} locale={locale} before={state.baseline} after={edition.id} ids={state.ids}/>}
  </>:<p>{say(locale,'Guarda una edición para compararla con la próxima. La referencia se conserva en este navegador.','Save an edition to compare it with the next one. Your baseline stays in this browser.')}</p>}
  <a href={link(locale,'briefs')+'#changes'}>{say(locale,'Consultar el archivo editorial anterior','View the legacy editorial archive')}</a>
 </div>
 <div className="actions"><button className="button secondary" disabled={!edition||state.ids.length<2} onClick={()=>save({...state,baseline:edition!.id,seenAt:new Date().toISOString()})}>{say(locale,'Guardar esta edición como referencia','Save this edition as my baseline')}</button>{!compact&&<><button className="button secondary" onClick={exportRadar}>{say(locale,'Exportar Radar','Export Radar')}</button><label className="button secondary file-label">{say(locale,'Importar Radar','Import Radar')}<input type="file" accept="application/json,.json" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>8192)throw new Error();save(validateRadar(JSON.parse(await f.text())));setMessage(say(locale,'Radar importado.','Radar imported.'));}catch{setMessage(say(locale,'Archivo no válido; no se ha importado.','Invalid file; nothing was imported.'));}e.target.value='';}}/></label></>}<button className="text-button" onClick={clear}>{say(locale,'Restablecer mi Radar','Reset my Radar')}</button>{compact&&<a className="text-link" href={link(locale,'radar')}>{say(locale,'Personalizar','Customize')} ↗</a>}</div><p role="status">{message}</p></section>;
}
