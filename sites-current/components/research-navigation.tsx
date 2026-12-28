'use client';
import {useEffect,useRef} from 'react';
import {LABELS,link,say} from '../lib/routes';
import type {Locale} from '../lib/economics/types';
export const RESEARCH_GROUPS=[
 {id:'home',es:'Ahora',en:'Overview',pages:['home']},
 {id:'macro',es:'Macro',en:'Macro',pages:['macro','cycle','signals','history']},
 {id:'bitcoin',es:'Bitcoin',en:'Bitcoin',pages:['bitcoin']},
 {id:'learn',es:'Aprender',en:'Learn',pages:['learn']},
 {id:'tracking',es:'Radar',en:'Radar',pages:['radar','briefs']},
 {id:'trust',es:'Más',en:'More',pages:['status','method','sources','privacy','about','legal','changelog']},
] as const;
const MOBILE_PRIMARY=['home','macro','bitcoin','learn','radar'] as const;
const MOBILE_MORE=['cycle','history','briefs','status','method','sources','privacy','about','legal','changelog'] as const;
const mobileNames={home:['Ahora','Now'],macro:['Macro','Macro'],bitcoin:['Bitcoin','Bitcoin'],learn:['Aprender','Learn'],radar:['Radar','Radar']};
export function ResearchNavigation({locale,active,mobile=false}:{locale:Locale;active:string;mobile?:boolean}){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const close=()=>root.current?.querySelectorAll('details[open]').forEach(d=>d.removeAttribute('open'));
  const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))close();};
  const escape=(event:KeyboardEvent)=>{if(event.key!=='Escape')return;const disclosure=document.activeElement?.closest('details');close();if(disclosure&&root.current?.contains(disclosure))(disclosure.querySelector('summary') as HTMLElement|null)?.focus();};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
 },[]);
 const item=(key:string)=><a key={key} href={link(locale,key)} aria-current={active===key?'page':undefined}>{key==='signals'?say(locale,'Explorador de datos','Data explorer'):key==='briefs'?say(locale,'Cambios y artículos','Changes & articles'):LABELS[key][locale]}</a>;
 return <div ref={root} className={mobile?'research-mobile':'research-desktop'}>{mobile?
  <nav className="mobile-topbar" aria-label={say(locale,'Navegación móvil','Mobile navigation')}><div className="mobile-primary">{MOBILE_PRIMARY.map(key=><a key={key} href={link(locale,key)} aria-current={active===key?'page':undefined}>{mobileNames[key][locale==='es'?0:1]}</a>)}</div><a className="quick-change" href={link(locale,'home')+'#daily-brief-title'}>{say(locale,'Qué cambió','What changed')}</a><a className="quick-change" aria-current={active==='signals'?'page':undefined} href={link(locale,'signals')}>{say(locale,'Datos','Data')}</a><details className="mobile-more" data-active={MOBILE_MORE.some(page=>page===active)||undefined}><summary>{say(locale,'Más','More')} <span aria-hidden="true">⌄</span></summary><div className="nav-popover">{MOBILE_MORE.map(item)}</div></details></nav>:
  <nav className="research-nav" aria-label={say(locale,'Principal','Main navigation')}>{RESEARCH_GROUPS.map(group=>group.pages.length===1?<a key={group.id} href={link(locale,group.pages[0])} aria-current={active===group.pages[0]?'page':undefined}>{group[locale]}</a>:<details className="nav-disclosure" name="research-navigation" key={group.id} data-active={(group.pages as readonly string[]).includes(active)||undefined}><summary>{group[locale]} <span aria-hidden="true">⌄</span></summary><div className="nav-popover">{group.pages.map(item)}</div></details>)}</nav>
 }</div>;
}
