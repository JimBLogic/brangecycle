'use client';
import {createContext,useContext,useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {concepts,groupNames,groups,referencesFor,reviewed,seriesTopic,type Topic,type Group} from '../content/concepts';
import {say} from '../lib/routes';
import type {Locale} from '../lib/economics/types';
import {outsideDialog,readingOrigin,sheetGesture} from './reading-origin';
import {useReadingMode} from './reading-mode';

type Request = {locale:Locale;topic:Topic;macro?:boolean;restore:()=>void};
const Guide = createContext<((request:Request)=>void)|null>(null);

// The dialog stays outside both halves of ReadingExperience so a change of
// depth cannot discard the current topic or its history.
export function ConceptProvider({children}:{children:ReactNode}){
 const [request,open]=useState<Request|null>(null);
 return <Guide.Provider value={open}>{children}
  {request&&<ConceptPanel {...request} onDismiss={()=>open(null)}/>}
 </Guide.Provider>;
}

type Trigger={locale:Locale;topic:Topic;label?:string;macro?:boolean;className?:string};
export function Term({locale:l,topic,label,macro=false,className=''}:Trigger){
 const open=useContext(Guide);
 const [local,setLocal]=useState<Request|null>(null);
 const item=concepts[topic],i=l==='es'?0:1;
 const title=item.title[i], name=label??title;
 const hintId=useId();
 const hint=item.definition[i].split(/(?<=\.)\s(?!UU\.)/)[0];
 return <>
  <button type="button" className={'concept-trigger '+className} data-topic={topic} aria-haspopup="dialog"
   title={hint} aria-describedby={hintId} aria-label={name===title?title:name+' · '+title}
   onClick={event=>(open??setLocal)({topic,locale:l,macro,restore:readingOrigin(event.currentTarget)})}>
   <span aria-hidden="true" className="concept-info">i</span>{name}
  </button>
  <span hidden id={hintId}>{hint}</span>
  {!open&&<ConceptPanel locale={l} topic={topic} macro={macro} restore={local?.restore} onDismiss={()=>setLocal(null)}/>}
 </>;
}

export function SignalTerm({locale:l,series}:{locale:Locale;series:string}){
 const topic=seriesTopic[series];
 return topic?<Term locale={l} topic={topic}/>:null;
}

// Pointer capture stays on the grip. The document and the rest of the sheet
// keep their native scrolling, selection and pinch-to-zoom behaviour.
function SheetGrip({locale:l}:{locale:Locale}){
 const start=useRef<{x:number;y:number;id:number}|null>(null);
 const ignoreClick=useRef(false);
 function reset(button:HTMLButtonElement){
  button.closest('dialog')?.style.removeProperty('--pull');
  start.current=null;
 }
 return <button type="button" className="sheet-grip" aria-label={say(l,'Desliza hacia abajo o toca para cerrar','Swipe down or tap to close')}
  onPointerDown={e=>{
   if(!e.isPrimary||e.button!==0)return;
   ignoreClick.current=false;
   start.current={x:e.clientX,y:e.clientY,id:e.pointerId};
   e.currentTarget.setPointerCapture(e.pointerId);
  }}
  onPointerMove={e=>{
   if(start.current?.id!==e.pointerId)return;
   const distance=Math.max(0,Math.min(e.clientY-start.current.y,120));
   e.currentTarget.closest('dialog')?.style.setProperty('--pull',distance+'px');
  }}
  onPointerUp={e=>{
   const point=start.current;
   if(!point||point.id!==e.pointerId)return;
   const gesture=sheetGesture(e.clientX-point.x,e.clientY-point.y);
   ignoreClick.current=gesture!=='tap';
   reset(e.currentTarget);
   if(gesture==='dismiss')e.currentTarget.closest('dialog')?.close();
  }}
  onLostPointerCapture={e=>{if(start.current?.id===e.pointerId)reset(e.currentTarget);}}
  onClick={e=>{if(!e.detail||!ignoreClick.current)e.currentTarget.closest('dialog')?.close();}}
 ><span aria-hidden="true"/></button>;
}

function TechnicalNote({locale,body,expanded}:{locale:Locale;body:string;expanded:boolean}){
 const [show,setShow]=useState(expanded);
 return <details className="concept-technical" open={show} onToggle={event=>setShow(event.currentTarget.open)}>
  <summary>{say(locale,'Nota técnica','Technical note')}</summary>{show&&<p>{body}</p>}
 </details>;
}

type Step={topic:Topic;scroll:number;returnTo?:Topic};
function ConceptPanel({locale:l,topic,restore,macro,onDismiss}:Omit<Request,'restore'>&{restore?:()=>void;onDismiss:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null);
 const [trail,setTrail]=useState<Step[]>([{topic,scroll:0}]);
 const id=useId(),mode=useReadingMode(),advanced=mode==='advanced';
 const index=l==='es'?0:1,step=trail[trail.length-1],item=concepts[step.topic];
 const navigating=useRef(false);
 useLayoutEffect(()=>{
  const dialog=ref.current;
  if(!restore||!dialog)return;
  if(!dialog.open)dialog.showModal();
  const previous=step.returnTo&&dialog.querySelector<HTMLButtonElement>('button[data-related="'+step.returnTo+'"]');
  dialog.scrollTop=step.scroll;
  if(previous){
   previous.focus({preventScroll:true});
   const box=previous.getBoundingClientRect(),panel=dialog.getBoundingClientRect();
   if(box.top<panel.top+60||box.bottom>panel.bottom)previous.scrollIntoView({block:'nearest',behavior:'instant'});
  }else heading.current?.focus({preventScroll:true});
 },[restore,step]);
 function jump(next:Topic){
  const scroll=ref.current?.scrollTop??0;
  setTrail([...trail.slice(-15,-1),{...step,scroll,returnTo:next},{topic:next,scroll:0}]);
 }
 function dismiss(){
  if(!navigating.current)restore?.();
  navigating.current=false;
  setTrail([{topic,scroll:0}]);
  onDismiss();
 }
 function follow(event:React.MouseEvent<HTMLAnchorElement>){
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
  const url=new URL(event.currentTarget.href);
  if(url.origin!==location.origin)return;
  navigating.current=true;
  ref.current?.close();
  if(url.pathname===location.pathname&&url.hash){
   const target=document.getElementById(url.hash.slice(1));
   for(let el=target;el;el=el.parentElement)if(el instanceof HTMLDetailsElement)el.open=true;
  }
 }
 return <dialog className="concept-panel" aria-labelledby={id} ref={ref} onClose={dismiss}
  onClick={outsideDialog}>
  <div className="concept-inner">
   <div className="concept-tools">
    {trail.length>1&&<button type="button" className="concept-back" onClick={()=>setTrail(trail.slice(0,-1))}>{say(l,'Volver','Back')}</button>}
    <SheetGrip locale={l}/>
    <form method="dialog"><button className="concept-close" type="submit">{say(l,'Cerrar','Close')} <span aria-hidden="true">×</span></button></form>
   </div>
   <div className="concept-body">
    <h2 id={id} ref={heading} tabIndex={-1}>{item.title[index]}</h2>
    <p>{item.definition[index]}</p>
    <TechnicalNote key={step.topic+mode} locale={l} body={item.technical[index]} expanded={advanced}/>
    <div className="concept-example"><h3>{say(l,'Ejemplo','Example')}</h3><p>{item.example[index]}</p></div>
    <h3>{say(l,'Lectura austríaca','Austrian perspective')}</h3><p>{item.austrian[index]}</p>
    <h3>Bitcoin</h3><p>{item.bitcoin[index]}</p>
    <h3>{say(l,'Límite de la lectura','Limit of this reading')}</h3><p>{item.limit[index]}</p>
    <div className="concept-sources">{referencesFor(step.topic,l,macro).map(([name,url])=>
     <a key={url} href={url} onClick={follow} {...(url.startsWith('https:')?{target:'_blank',rel:'noopener noreferrer'}:{})}>{name}</a>)}</div>
    <h3>{say(l,'Conceptos relacionados','Related concepts')}</h3>
    <div className="concept-options">{item.related.map(key=><button key={key} data-related={key} type="button" onClick={()=>jump(key)}>{concepts[key].title[index]}</button>)}</div>
    <small>{say(l,'Revisión editorial','Editorial review')} · <time dateTime={reviewed}>{reviewed}</time></small>
   </div>
  </div>
 </dialog>;
}

export function GuideShelf({locale:l,initial='macro',macro=false}:{locale:Locale;initial?:Group;macro?:boolean}){
 const [group,setGroup]=useState<Group>(initial);
 const [all,setAll]=useState(false);
 const [mobileOpen,setMobileOpen]=useState(false);
 const mode=useReadingMode(),id=useId(),i=l==='es'?0:1;
 const list=groups[group],advanced=mode==='advanced';
 return <section className="guide-shelf" aria-labelledby={id} data-depth={mode}>
  <div className="guide-heading">
   <h2 id={id}>{advanced?say(l,'Notas de investigación','Research notes'):say(l,'Entiende las señales','Understand the signals')}</h2>
   <div role="group" aria-labelledby={id} className="guide-groups">
    {(Object.keys(groups) as Group[]).map(g=><button key={g} type="button" aria-pressed={g===group}
     onClick={()=>{setGroup(g);setAll(false);}}>{groupNames[g][i]}</button>)}
   </div>
  </div>
  <div role="group" aria-labelledby={id} className="guide-mobile">
   {(Object.keys(groups) as Group[]).map(g=><button key={g} type="button" aria-controls={id+'-topics'}
    aria-expanded={mobileOpen&&group===g} onClick={()=>{
     setMobileOpen(!mobileOpen||group!==g);
     setGroup(g);
     setAll(false);
    }}>{groupNames[g][i]}<span aria-hidden="true">{mobileOpen&&group===g?'−':'+'}</span></button>)}
  </div>
  <div className="guide-topics" id={id+'-topics'} data-mobile-open={mobileOpen}>
  <div className="concept-options">
   {list.slice(0,all?list.length:4).map(topic=><Term key={topic} locale={l} topic={topic} macro={macro}/>)}
   {list.length>4&&<button type="button" className="concept-more" aria-expanded={all} onClick={()=>setAll(!all)}>
    {all?say(l,'Ver menos','Show fewer'):say(l,'Ver '+(list.length-4)+' más','Show '+(list.length-4)+' more')}</button>}
  </div>
  {advanced&&<p className="guide-insight"><strong>{concepts[list[0]].title[i]}</strong> {concepts[list[0]].technical[i]}</p>}
  </div>
 </section>;
}
