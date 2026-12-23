'use client';
import {useEffect,useRef,useState,type ComponentProps} from 'react';
import {say} from '../lib/routes';
import type {CompositionExplorer} from './composition-explorer';
type Props=ComponentProps<typeof CompositionExplorer>;
export function DeferredComposition(props:Props){
 const {locale:l}=props;
 const anchor=useRef<HTMLDivElement>(null),loading=useRef(false);
 const [View,setView]=useState<typeof CompositionExplorer|null>(null),[failed,setFailed]=useState(false);
 const load=useRef<()=>void>(()=>{});
 useEffect(()=>{
  let active=true;
  const outer=anchor.current?.closest('details');
  const begin=()=>{
   if(loading.current)return;
   loading.current=true;setFailed(false);
   void import('./composition-explorer').then(m=>{if(active)setView(()=>m.CompositionExplorer);},()=>{loading.current=false;if(active)setFailed(true);});
  };
  load.current=begin;
  const onToggle=()=>{if(outer?.open)begin();};
  const sync=()=>{
   if(!outer)return;
   const hash=window.location.hash;
   if(/^#austriaco-[A-Za-z]+$/.test(hash)){
    const card=document.getElementById(hash.slice(1));
    const quote=card?.classList.contains('austrian-card')?card.querySelector('details'):null;
    if(quote)quote.open=true;
   }
   if(hash==='#ejercicios-indice'){
    outer.open=true;
    const exercises=document.getElementById('ejercicios-indice')?.closest('details');
    if(exercises)exercises.open=true;
   }
   if(hash==='#composiciones-1000'){
    outer.open=true;begin();
    anchor.current?.scrollIntoView({block:'start',behavior:'instant'});
   }else if(outer.open){begin();}
  };
  outer?.addEventListener('toggle',onToggle);
  window.addEventListener('hashchange',sync);
  sync();
  return()=>{active=false;loading.current=false;outer?.removeEventListener('toggle',onToggle);window.removeEventListener('hashchange',sync);};
 },[]);
 return <div id="composiciones-1000" ref={anchor}>
  {View?<View {...props}/>:failed?<p className="comp-loading">{say(l,'El comparador no se pudo cargar.','The comparison could not load.')} <button type="button" className="button secondary" onClick={()=>load.current()}>{say(l,'Reintentar','Retry')}</button></p>:<p className="comp-loading" role="status">{say(l,'Abriendo el comparador…','Opening the comparison…')}</p>}
 </div>;
}
