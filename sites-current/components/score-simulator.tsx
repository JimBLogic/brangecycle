'use client';
import {useEffect,useId,useState} from 'react';
import {getScoreReading,pointReading} from '../lib/score-reading';
import {buildCase,CASE_PROFILES,EDITORIAL,type CaseProfile} from '../lib/scenario-editorial';
import {pick} from '../lib/market-interpretation';
import {link,num,say} from '../lib/routes';
import {AUSTRIAN_PATHS} from '../lib/austrian-paths';
import type {Locale} from '../lib/economics/types';

function openSourceCard(target:string,focus=false){
 const robustness=target==='robustez-edicion-summary';
 if(!robustness&&(!Object.values(AUSTRIAN_PATHS).includes(target)||target===AUSTRIAN_PATHS.mixed))return;
 const element=document.getElementById(target);
 const details=robustness?element?.closest('details'):element?.querySelector('details');
 if(details){details.open=true;if(focus||robustness)details.querySelector('summary')?.focus({preventScroll:true});}
}

export function ScoreSimulator({locale:l,inCycle=false}:{locale:Locale;inCycle?:boolean}){
 const [value,setValue]=useState(50),[profile,setProfile]=useState<CaseProfile>('mixed'),id=useId(),r=getScoreReading(value,l),context=buildCase(value,profile,l);
 useEffect(()=>{
  if(!inCycle)return;
  const sync=()=>openSourceCard(window.location.hash.slice(1));
  sync();
  window.addEventListener('hashchange',sync);
  return ()=>window.removeEventListener('hashchange',sync);
 },[inCycle]);
 const example=value===100?'100':`${context.band*10}–${context.band*10+9}`; const fmt=(n:number)=>num(l,n,3);
 return <div className="score-simulator">
  <p>{say(l,'Elige un valor hipotético y un enfoque. La comprobación de cada punto es un ejercicio distinto, no una señal de que haya cambiado la economía.','Pick a hypothetical value and a focus. Each point has a different exercise; it is not evidence that the economy has changed.')}</p>
  <label htmlFor={id}>{say(l,'Puntuación simulada, no observada','Simulated score, not observed')}</label>
  <div className="simulation-controls"><button type="button" className="button secondary" onClick={()=>setValue(x=>Math.max(0,x-1))} disabled={value===0} aria-label={say(l,'Restar un punto','Decrease by one point')}>−1</button><input id={id} type="range" min="0" max="100" step="1" value={value} onChange={e=>setValue(e.currentTarget.valueAsNumber)}/><button type="button" className="button secondary" onClick={()=>setValue(x=>Math.min(100,x+1))} disabled={value===100} aria-label={say(l,'Sumar un punto','Increase by one point')}>+1</button></div>
  <label>{say(l,'Enfoque del escenario','Scenario focus')} <select value={profile} onChange={event=>setProfile(event.currentTarget.value as CaseProfile)}>{CASE_PROFILES.map(key=><option key={key} value={key}>{EDITORIAL[key].title[l==='es'?0:1]}</option>)}</select></label>
  <div className="simulation-result" aria-live="polite" data-scenario-id={context.id}>
   <strong>{value}/100</strong><span>{say(l,'Intervalo editorial','Editorial interval')} {example}</span><h3>{context.title}</h3><p>{pointReading(value,l)}</p><p>{context.question}</p><p><strong>{say(l,'Prueba concreta: ','Concrete check: ')}</strong>{context.action}</p>
   <p className="muted">{say(l,'Intervalo antes del redondeo','Pre-rounding interval')}: [{fmt(context.lower)}; {fmt(context.upper)}{context.upperIncluded?']':')'}</p>
   {context.illustration?<p>{say(l,'Ejemplo aritmético con cobertura completa','Arithmetic example with full coverage')}: {context.basis}: {fmt(context.illustration.group)} × {fmt(context.illustration.weight)} + {fmt(context.illustration.other)} × {fmt(1-context.illustration.weight)} ≈ {value}. {say(l,'Son medias de grupos hipotéticos; no son datos observados ni garantizan que las fórmulas puedan producir esos valores.','These are hypothetical group averages, not observed data or a guarantee that the formulas can produce those values.')}</p>:
    <p>{say(l,'Sensibilidad con cobertura completa: +1 punto en la señal IPC suma 0,09 al total si esa señal puede subir un punto entero. Ejemplo:','Full-coverage sensitivity: +1 CPI signal point adds 0.09 to the total if that signal can increase by a full point. Example:')} {fmt(context.rawExample)} → {fmt(context.perturbed)} · {say(l,'entero publicado','displayed integer')}: {context.beforeRound} → {context.afterRound}. {say(l,'No equivale a un punto porcentual de inflación.','This is not a one-percentage-point change in inflation.')}</p>}
  </div>
  <p><a href={(inCycle?'':link(l,'cycle'))+'#'+AUSTRIAN_PATHS[profile]} onClick={inCycle?event=>{
   if(profile==='mixed'||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
   const target=AUSTRIAN_PATHS[profile],card=document.getElementById(target);
   if(!card)return;
   event.preventDefault();
   const hash='#'+target;
   if(window.location.hash!==hash)window.history.pushState(window.history.state,'',hash);
   openSourceCard(target,true);
   card.scrollIntoView({block:'start'});
  }:undefined}>{say(l,'Consultar las fuentes de este enfoque','See sources for this focus')}</a> · {say(l,'las fichas separan la edición disponible de la simulación','the cards distinguish the available edition from the simulation')}</p>
  <details><summary>{say(l,'Contraste editorial complementario','Complementary editorial check')}</summary><p>{r.prompt}</p><dl><dt>{say(l,'Lectura austríaca complementaria: ','Complementary Austrian lens: ')}{r.lensName}</dt><dd>{pick(r.lens.hypothesis,l)}</dd>
  <dt>{say(l,'Qué podría contradecirla','What could contradict it')}</dt><dd>{pick(r.lens.weaken,l)}</dd></dl>
  <p><a href={r.source.url} target="_blank" rel="noopener noreferrer">{r.source.title}</a></p>
  <details><summary>{say(l,'Cita original y contexto','Original quote and context')}</summary><blockquote lang="en">“{r.quote.text}”</blockquote><p><a href={r.quote.url} target="_blank" rel="noopener noreferrer">{r.quote.author} · {r.quote.work}</a></p>
   <p>{r.quote.author==='F. A. Hayek'?say(l,'El pasaje habla del conocimiento disperso, no de un nivel del índice.','The passage concerns dispersed knowledge, not a level of this score.'):say(l,'Mises habla de un auge originado por expansión crediticia. Un valor del índice no demuestra que esa sea la causa.','Mises refers to a boom caused by credit expansion. A score does not establish that causal premise.')}</p>
  </details>
  </details>
  <p className="muted">{say(l,'Las preguntas e hipótesis son de BrangeCycle. Las citas no respaldan el índice ni recomiendan invertir.','The questions and hypotheses are BrangeCycle’s. The quotes do not endorse the index or give investment advice.')}</p>
 </div>;
}
