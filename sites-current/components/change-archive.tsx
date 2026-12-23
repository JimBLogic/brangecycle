'use client';
import {useState,useEffect} from 'react';
import type {ChangeEvent,Locale} from '../lib/economics/types';
import {CHANGE_KINDS} from '../lib/change-query';
import {BY_KEY,SERIES} from '../lib/economics/registry';
import {dateText,num,say,stateText,link,unitText} from '../lib/routes';
import {publicSeries} from '../lib/public-series';
import {archivePage,ARCHIVE_PAGE_SIZE as PAGE} from '../lib/archive-page';
const PUBLIC_KINDS=CHANGE_KINDS.filter(k=>!['MODEL_REGIME_CHANGE','MODEL_POLICY_CHANGE','DIVERGENCE'].includes(k));
const PUBLIC_OPTIONS=SERIES.filter(s=>publicSeries(s.key));
function EventCard({event:e,locale:l}:{event:ChangeEvent;locale:Locale}){
 const d=e.seriesId?BY_KEY[e.seriesId]:null;
 const numeric=typeof e.before==='number'||typeof e.after==='number';
 return <article><span className="badge">{stateText(l,e.kind)}</span><h3>{d?.name[l]??stateText(l,e.kind)}</h3><p>{typeof e.before==='number'?num(l,e.before):e.before??'—'} → {typeof e.after==='number'?num(l,e.after):e.after??'—'} {d&&numeric&&unitText(l,d.unit)}</p><p className="muted">{say(l,'Periodo del evento','Event period')}: {dateText(l,e.date)}</p><small>{say(l,'Edición','Edition')}: <a href={`/api/snapshots/${e.snapshotId}`}><code>{e.snapshotId}</code></a></small>{d&&<p><a href={link(l,'signals',d.slug)}>{say(l,'Ver señal y contexto','See signal and context')} ↗</a></p>}{e.sourceUrl&&<a href={e.sourceUrl} target="_blank" rel="noopener noreferrer">{say(l,'Fuente original','Original source')} ↗</a>}</article>;
}
export function ChangeArchive({locale:l,initialEvents}:{locale:Locale;initialEvents:ChangeEvent[];reason?:string}){
 const [kind,setKind]=useState(''),[series,setSeries]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState('');
 const [offset,setOffset]=useState(0),[retry,setRetry]=useState(0);
 const params=new URLSearchParams({limit:String(PAGE),offset:String(offset)});
 for(const [k,v] of [['kind',kind],['series',series],['from',from],['to',to]])if(v)params.set(k,v);
 const query=params.toString();
 const [page,setPage]=useState(()=>({...archivePage(initialEvents),query,retry,failed:false}));
 const busy=page.query!==query||page.retry!==retry;
 useEffect(()=>{
  if(!busy)return;
  const controller=new AbortController();
  async function load(){
   try{
    const response=await fetch('/api/changes?'+query,{signal:controller.signal});
    if(!response.ok)throw new Error('READ_UNAVAILABLE');
    const data=await response.json() as {events:ChangeEvent[];hasMore:boolean;offset:number};
    if(!Array.isArray(data.events)||data.events.length>PAGE||typeof data.hasMore!=='boolean'||data.offset!==offset)throw new Error('INVALID_READ_RESPONSE');
    if(!controller.signal.aborted)setPage({query,retry,events:data.events,hasMore:data.hasMore,failed:false});
   }catch{
    if(!controller.signal.aborted)setPage({query,retry,events:[],hasMore:false,failed:true});
   }
  }
  void load();
  return ()=>controller.abort();
 },[busy,query,retry,offset]);
 const events=busy?[]:page.events;
 const error=!busy&&page.failed;
 const reset=()=>{setKind('');setSeries('');setFrom('');setTo('');setOffset(0);};
 return <div className="change-archive">
  <p className="notice">{say(l,'Archivo editorial anterior. Para comparar la edición pública actual con tu referencia, abre','Legacy editorial archive. To compare the current public edition with your saved baseline, open')} <a href={link(l,'radar')}>{say(l,'Mi Radar','My Radar')}</a>.</p>
  <div className="filter-bar archive-filters"><label>{say(l,'Tipo de cambio','Change type')}<select value={kind} onChange={e=>{setKind(e.target.value);setOffset(0);}}><option value="">{say(l,'Todos','All')}</option>{PUBLIC_KINDS.map(k=><option key={k} value={k}>{stateText(l,k)}</option>)}</select></label><label>{say(l,'Señal','Signal')}<select value={series} onChange={e=>{setSeries(e.target.value);setOffset(0);}}><option value="">{say(l,'Todas las señales','All signals')}</option>{PUBLIC_OPTIONS.map(s=><option value={s.key} key={s.key}>{s.name[l]}</option>)}</select></label><label>{say(l,'Desde el periodo','From event period')}<input type="date" value={from} max={to||undefined} onChange={e=>{setFrom(e.target.value);setOffset(0);}}/></label><label>{say(l,'Hasta el periodo','Through event period')}<input type="date" value={to} min={from||undefined} onChange={e=>{setTo(e.target.value);setOffset(0);}}/></label><button type="button" onClick={reset}>{say(l,'Restablecer','Reset')}</button></div>
  <p className="muted archive-caption">{say(l,'El periodo del evento puede ser histórico si se revisó una observación anterior. La edición enlazada conserva cuándo se detectó.','An event period can be historical when an older observation was revised. Its linked edition preserves when it was detected.')}</p>
  <p role="status" aria-live="polite">{error?say(l,'No se ha podido cargar el archivo con estos filtros.','The archive could not be loaded with these filters.'):(busy?say(l,'Cargando historial…','Loading history…'):`${events.length} ${say(l,'eventos en esta página','events on this page')}`)}</p>
  {error&&<button onClick={()=>setRetry(r=>r+1)}>{say(l,'Reintentar','Retry')}</button>}
  <div className="change-list" aria-busy={busy}>{events.map(e=><EventCard key={e.id} event={e} locale={l}/>)}</div>
  {!events.length&&!busy&&!error&&<p className="notice">{kind||series||from||to?say(l,'Ningún evento coincide con estos filtros. Restablécelos para ver el archivo.','No event matches these filters. Reset them to inspect the archive.'):say(l,'El archivo editorial anterior no contiene eventos públicos.','The legacy editorial archive contains no public events.')}</p>}
  <div className="actions archive-pagination"><button disabled={busy||offset===0} onClick={()=>setOffset(Math.max(0,offset-PAGE))}>{say(l,'Página anterior','Previous page')}</button><span>{say(l,'Página','Page')} {Math.floor(offset/PAGE)+1}</span><button disabled={busy||!page.hasMore||offset>=10000} onClick={()=>setOffset(offset+PAGE)}>{say(l,'Página siguiente','Next page')}</button></div>
 </div>;
}
