'use client';
import {createContext,useContext,useEffect,useId,useRef,useSyncExternalStore,type ReactNode} from 'react';
import {outsideDialog,readingOrigin} from './reading-origin';
import {flushSync} from 'react-dom';
import {say} from '../lib/routes';
import type {Locale} from '../lib/economics/types';

export type ReadingMode='simple'|'advanced';
export const MODE_KEY='brangecycle.reading-mode.v1';
const CHANGE='brangecycle-reading-mode';
let memory:ReadingMode|undefined;
export function parseReadingMode(value:unknown):ReadingMode{return value==='advanced'?'advanced':'simple';}
const serverMode=():ReadingMode=>'simple';
function readMode():ReadingMode{if(memory)return memory;try{return parseReadingMode(localStorage.getItem(MODE_KEY));}catch{return 'simple';}}
function subscribe(notify:()=>void){const storage=(e:StorageEvent)=>{if(e.key===null||e.key===MODE_KEY){memory=undefined;notify();}};const cleared=()=>{memory=undefined;notify();};window.addEventListener(CHANGE,notify);window.addEventListener('storage',storage);window.addEventListener('abcm:preferences-cleared',cleared);return ()=>{window.removeEventListener(CHANGE,notify);window.removeEventListener('storage',storage);window.removeEventListener('abcm:preferences-cleared',cleared);};}
function select(mode:ReadingMode){memory=mode;try{localStorage.setItem(MODE_KEY,mode);}catch{/* preference still works in this page */}window.dispatchEvent(new Event(CHANGE));}
const Context=createContext<ReadingMode>('simple');
export const useReadingMode=()=>useContext(Context);
export function ReadingModeProvider({children}:{children:ReactNode}){
 const mode=useSyncExternalStore(subscribe,readMode,serverMode);
 return <Context.Provider value={mode}>{children}</Context.Provider>;
}
export function ReadingModeControl({locale:l}:{locale:Locale}){
 const mode=useContext(Context);
 return <div className="reading-mode" role="group" aria-label={say(l,'Nivel de lectura','Reading depth')}>
  <button type="button" aria-pressed={mode==='simple'} onClick={()=>select('simple')}>Simple</button>
  <button type="button" aria-pressed={mode==='advanced'} onClick={()=>select('advanced')}>{say(l,'Avanzado','Advanced')}</button>
 </div>;
}
export function ReadingExperience({simple,advanced}:{simple:ReactNode;advanced:ReactNode}){
 const mode=useContext(Context);
 return <div data-reading-experience={mode}>{mode==='simple'?simple:advanced}</div>;
}
export function SwitchReading({locale:l,mode,label,targetId}:{locale:Locale;mode:ReadingMode;label?:string;targetId?:string}){
 function activate(){
  // Mount the new reading view before looking for its heading.
  flushSync(()=>select(mode));
  const target=targetId?document.getElementById(targetId):null;
  if(target){
   target.focus({preventScroll:true});
   target.scrollIntoView({block:'start',behavior:'auto'});
   return;
  }
  document.getElementById('main')?.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
 }
 return <button type="button" className="button secondary" onClick={activate}>{label??(mode==='advanced'?say(l,'Abrir mesa de investigación','Open research desk'):say(l,'Volver al resumen simple','Back to the simple overview'))}</button>;
}
export function DepthPanel({title,summary,id,children,className=''}:{title:ReactNode;summary?:ReactNode;id?:string;children:ReactNode;className?:string}){
 const mode=useContext(Context), panel=useRef<HTMLDetailsElement>(null), previous=useRef<ReadingMode|undefined>(undefined);
 useEffect(()=>{
  if(!panel.current||previous.current===mode)return;
  // Do not collapse a deep link revealed during hydration. An explicit mode change
  // after hydration follows the selected mode. A native summary can always be toggled.
  if(previous.current!==undefined||mode==='advanced')panel.current.open=mode==='advanced';
  previous.current=mode;
 },[mode]);
 return <details suppressHydrationWarning ref={panel} id={id} className={`reading-depth ${className}`}><summary><span className="depth-copy"><strong>{title}</strong>{summary&&<span>{summary}</span>}</span><span className="depth-sign" aria-hidden="true"/></summary><div className="depth-content">{children}</div></details>;
}
export type ExplainContent={title:string;definition:string;limit:string;sourceLabel:string;sourceHref:string;furtherLabel?:string;furtherHref?:string};
export function Explain({locale:l,content,label}:{locale:Locale;content:ExplainContent;label?:string}){
 const modal=useRef<HTMLDialogElement>(null), restore=useRef<(()=>void)|null>(null), id=useId(), navigated=useRef(false);
 function follow(e:React.MouseEvent<HTMLAnchorElement>){
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
  navigated.current=true;
  modal.current?.close();
  const url=new URL(e.currentTarget.href);
  if(url.pathname===location.pathname&&url.search===location.search&&url.hash){
   const target=document.getElementById(url.hash.slice(1));
   for(let el=target;el;el=el.parentElement){if(el instanceof HTMLDetailsElement)el.open=true;}
  }
 }
 return <><button className="explain-trigger" type="button" aria-haspopup="dialog" onClick={event=>{restore.current=readingOrigin(event.currentTarget);navigated.current=false;modal.current?.showModal();}} aria-label={`${label??say(l,'Entender','Understand')}: ${content.title}`}>{label??say(l,'¿Qué significa?','What does it mean?')}</button>
 <dialog className="reading-dialog" ref={modal} aria-labelledby={id} onClick={outsideDialog} onClose={()=>{if(!navigated.current)restore.current?.();restore.current=null;}}>
  <div className="reading-dialog-inner"><div className="reading-dialog-heading"><h2 id={id}>{content.title}</h2><form method="dialog"><button className="button secondary" type="submit">{say(l,'Cerrar','Close')}</button></form></div>
  <p>{content.definition}</p><p><strong>{say(l,'Qué no te dice: ','What it does not tell you: ')}</strong>{content.limit}</p>
  <p><a href={content.sourceHref} onClick={follow}>{content.sourceLabel}</a></p>{content.furtherHref&&<p><a href={content.furtherHref} onClick={follow}>{content.furtherLabel}</a></p>}</div>
 </dialog></>;
}
