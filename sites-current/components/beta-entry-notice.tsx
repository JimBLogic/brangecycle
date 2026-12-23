'use client';
import {useEffect,useRef} from 'react';
import {outsideDialog} from './reading-origin';
import {link,say} from '../lib/routes';
import type {Locale} from '../lib/economics/types';

export const BETA_NOTICE_KEY='brangecycle.beta-notice.dismissed.v1';
let dismissedOnPage=false;
function wasDismissed(){
 if(dismissedOnPage)return true;
 try{if(localStorage.getItem(BETA_NOTICE_KEY)==='1')return true;}catch{/* Storage may be disabled. */}
 try{return sessionStorage.getItem(BETA_NOTICE_KEY)==='1';}catch{return false;}
}
function rememberDismissal(){
 dismissedOnPage=true;
 try{localStorage.setItem(BETA_NOTICE_KEY,'1');return;}catch{/* Try this browser session instead. */}
 try{sessionStorage.setItem(BETA_NOTICE_KEY,'1');}catch{/* Closing never depends on storage. */}
}

export function BetaEntryNotice({locale:l}:{locale:Locale}){
 const dialog=useRef<HTMLDialogElement>(null), button=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  if(!wasDismissed()&&dialog.current&&!dialog.current.open&&typeof dialog.current.showModal==='function'){
   dialog.current.showModal();
   button.current?.focus();
  }
 },[]);
 function onClose(){
  rememberDismissal();
  const active=document.activeElement;
  if(!active||active===document.body||dialog.current?.contains(active))document.getElementById('main')?.focus({preventScroll:true});
 }
 return <dialog className="reading-dialog beta-entry-notice" ref={dialog} onClick={outsideDialog} onClose={onClose} aria-labelledby="beta-entry-title" aria-describedby="beta-entry-purpose">
  <div className="reading-dialog-inner">
   <p className="eyebrow">BrangeCycle</p>
   <h2 id="beta-entry-title">{say(l,'Beta pública','Public beta')}</h2>
   <p id="beta-entry-purpose"><strong>{say(l,'No es asesoramiento financiero.','Not financial advice.')}</strong> {say(l,'BrangeCycle es un proyecto educativo de investigación sobre Bitcoin y macroeconomía.','BrangeCycle is an educational research project about Bitcoin and macroeconomics.')}</p>
   <p>{say(l,'El índice público utiliza solo las series habilitadas. Conserva los pesos y el mínimo de cobertura del 70 %. S&P 500, VIX, Baa y el histórico BTC quedan fuera. La referencia de CoinLore se muestra aparte.','The public score uses only enabled series, keeping the weights and 70% coverage floor. S&P 500, VIX, Baa and historical BTC prices are excluded. The CoinLore reference is separate.')}</p>
   <div className="beta-entry-actions"><a href={link(l,'legal')}>{say(l,'Aviso legal y alcance','Legal notice and scope')}</a><form method="dialog"><button ref={button} className="button primary" type="submit">{say(l,'Cerrar aviso','Close notice')}</button></form></div>
  </div>
 </dialog>;
}
