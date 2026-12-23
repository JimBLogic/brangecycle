'use client';
import {useEffect,useId,useMemo,useState} from 'react';
import {COMPOSITION_COUNT,FULL_COVERAGE_FLOOR,MIN_FULL_TOTAL,composeIndex,parseCompositionQuery,type CompositionSignal} from '../lib/index-compositions';
import type {Locale} from '../lib/economics/types';
import {link,num,say} from '../lib/routes';
import {compositionQuestion} from '../lib/composition-questions';
import {COMPOSITION_LOCATION_EVENT} from './locale-link';
type Item={key:CompositionSignal;name:string;author:string;question:string};
type Composition=ReturnType<typeof composeIndex>;

function OptionGroup({locale:l,items,omit}:{locale:Locale;items:Item[];omit?:CompositionSignal}){
 const names=Object.fromEntries(items.map(item=>[item.key,item.name]));
 const group=(keys:CompositionSignal[])=>keys.filter(key=>key!==omit).map(key=><option key={key} value={key}>{names[key]}</option>);
 return <>
 <optgroup label={say(l,'Dinero y financiación','Money and financing')}>{group(['money','monetaryStance','creditRisk','termStructure'])}</optgroup>
 <optgroup label={say(l,'Economía real','Real economy')}>{group(['production','labour'])}</optgroup>
 <optgroup label={say(l,'Precios y recursos','Prices and resources')}>{group(['consumerPrices','resourcesFx'])}</optgroup>
 <optgroup label={say(l,'Sector público','Public sector')}>{group(['debtBurden','fiscalImpulse'])}</optgroup>
 </>;
}

function CaseSummary({item,reading:r,locale:l,inCycle,tag}:{item:Item;reading:Composition;locale:Locale;inCycle:boolean;tag:string}){
 const f=(v:number)=>num(l,v,2);
 const sign=(v:number)=>v>=0?'+'+f(v):'−'+f(-v);
 const relative=(r.selected-r.equivalent)*r.weight/100;
 const testQuestion=compositionQuestion(r)[l==='es'?0:1];
 const rest=r.restMin===r.restMax?String(r.restMin):`${r.restMin}–${r.restMax}`;
 return <article className="comp-example" data-composition-id={r.id}>
  <h4>{tag} · {item.name}</h4>
  <div className="comp-totals"><strong>{f(r.total)} → {r.score}/100</strong><small>{say(l,'Antes y después del redondeo','Before and after rounding')}</small></div>
  <p>{say(l,'Señal destacada','Focus signal')} <strong>{r.selected}</strong> · {say(l,'otras nueve','other nine')} <strong>{rest}</strong>.{' '}
   {say(l,`Si esta señal siguiera el mismo reparto que las demás (subíndice ${r.equivalent}), el total exacto cambiaría ${sign(-relative)} puntos.`,`If this signal followed the same allocation as the others (subscore ${r.equivalent}), the exact total would move by ${sign(-relative)} points.`)}
  </p>
  {r.target===100&&<p className="muted">{say(l,'En el extremo superior, esta es la única señal que queda por debajo de 100. El total aún redondea a 100.','At the upper bound, this is the only signal under 100. The total still rounds to 100.')}</p>}
  {r.target<100&&r.selected===100&&<p className="muted">{say(l,'La señal destacada está en el tope de la escala. La cifra no permite saber qué pasaría por encima.','The focus signal is at the scale ceiling. The figure cannot show what would happen above it.')}</p>}
  <p><strong>{say(l,'Lectura austriaca para contrastar','Austrian reading to test')}:</strong> {item.question}</p>
  <p><strong>{say(l,'Comprueba','Check')}:</strong> {testQuestion}</p>
  <p><a href={(inCycle?'':link(l,'cycle'))+'#austriaco-'+r.focus} onClick={inCycle?event=>{
   if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
   const dest=document.getElementById('austriaco-'+r.focus),panel=dest?.querySelector('details');
   if(!dest||!panel)return;
   event.preventDefault();
   const hash='#'+dest.id;
   if(window.location.hash!==hash){window.history.pushState(window.history.state,'',hash);window.dispatchEvent(new Event(COMPOSITION_LOCATION_EVENT));}
   panel.open=true;
   panel.querySelector('summary')?.focus({preventScroll:true});
   dest.scrollIntoView({block:'start'});
  }:undefined}>{item.author} · {say(l,'obra, cita y contraste','work, quotation and cross-check')}</a></p>
  {r.violates.length>0&&<p className="comp-floor">{say(l,'Ejercicio solo aritmético: alguna señal queda por debajo del mínimo de su fórmula.','Arithmetic exercise only: at least one signal is below its formula’s floor.')}</p>}
 </article>;
}

export function CompositionExplorer({locale:l,items,inCycle=false}:{locale:Locale;items:Item[];inCycle?:boolean}){
 const id=useId(),[score,setScore]=useState(50),[focus,setFocus]=useState<CompositionSignal>('money'),[comparison,setComparison]=useState<CompositionSignal|''>(''),[linked,setLinked]=useState(false);
 useEffect(()=>{
  if(!inCycle)return;
  const sync=()=>{
   const state=parseCompositionQuery(window.location.search);
   if(state){setScore(state.score);setFocus(state.focus);setComparison(state.comparison);}
   if(state||window.location.hash==='#composiciones-1000'||window.location.hash==='#ejercicios-indice'){
    const outer=document.getElementById('simulador-indice') as HTMLDetailsElement|null;
    if(outer)outer.open=true;
    if(window.location.hash==='#ejercicios-indice'){
     const practice=document.getElementById('ejercicios-indice')?.closest('details');
     if(practice)practice.open=true;
    }
   }
  };
  sync();
  window.addEventListener('popstate',sync);
  return ()=>window.removeEventListener('popstate',sync);
 },[inCycle]);
 const a=composeIndex(score,focus),b=comparison&&comparison!==focus&&score>0?composeIndex(score,comparison):null;
 const names=Object.fromEntries(items.map(item=>[item.key,item.name]));
 const params=new URLSearchParams({puntos:String(score),senal:focus});
 if(b)params.set('comparar',b.focus);
 const shareUrl=link(l,'cycle')+'?'+params+'#composiciones-1000';
 const item=(key:CompositionSignal)=>items.find(i=>i.key===key)!;
 const numbers=useMemo(()=>new Intl.NumberFormat(l,{maximumFractionDigits:2}),[l]);
 const f=(v:number)=>numbers.format(v);
 const record=(value:number,key:CompositionSignal,other:CompositionSignal|'')=>{
  if(!inCycle)return;
  const query=new URLSearchParams({puntos:String(value),senal:key});
  if(other&&value>0&&other!==key)query.set('comparar',other);
  const url=link(l,'cycle')+'?'+query+'#composiciones-1000';
  if(location.pathname+location.search+location.hash!==url){
   history.replaceState(history.state,'',url);
   window.dispatchEvent(new Event(COMPOSITION_LOCATION_EVENT));
  }
 };
 const applyScore=(value:number,commit=true)=>{setScore(value);setLinked(false);if(commit)record(value,focus,comparison);};
 const applyComparison=(key:CompositionSignal|'')=>{setComparison(key);setLinked(false);record(score,focus,key);};
 const changeFocus=(key:CompositionSignal)=>{
  setLinked(false);
  if(key===comparison)setComparison(focus);
  setFocus(key);
  record(score,key,key===comparison?focus:comparison);
 };
 const clamps=(r:Composition)=>r.violates.map(k=>names[k]).join(', ');
 return <section className="comp-explorer" aria-labelledby={id+'-heading'}>
  <h3 id={id+'-heading'}>{say(l,`${num(l,COMPOSITION_COUNT,0)} maneras de formar el índice`,`${num(l,COMPOSITION_COUNT,0)} ways to build the score`)}</h3>
  <p>{say(l,'Elige un número del 1 al 100 y cuál de las diez señales se distingue. Compara dos repartos que redondean al mismo valor. El 0 se muestra aparte.','Pick a number from 1 to 100 and which of ten signals stands apart. Compare two mixes that round to the same score. Zero is shown separately.')}</p>
  <p className="comp-badge">{say(l,'Simulación · sin datos reales · 100 % del peso disponible','Simulation · not observed data · 100% weight available')}</p>
  <label htmlFor={id+'-value'}>{say(l,'Puntuación simulada para comparar','Simulated score to compare')}</label>
  <div className="comp-range">
   <button type="button" className="button secondary" onClick={()=>applyScore(Math.max(0,score-1))} disabled={score===0} aria-label={say(l,'Bajar un punto en composiciones','Lower composition score by one point')}>−1</button>
   <input type="range" id={id+'-value'} min="0" max="100" step="1" aria-valuetext={score+'/100'} value={score} onChange={e=>applyScore(e.currentTarget.valueAsNumber,false)} onPointerUp={e=>record(e.currentTarget.valueAsNumber,focus,comparison)} onKeyUp={e=>record(e.currentTarget.valueAsNumber,focus,comparison)} onBlur={e=>record(e.currentTarget.valueAsNumber,focus,comparison)}/>
   <button type="button" className="button secondary" onClick={()=>applyScore(Math.min(100,score+1))} disabled={score===100} aria-label={say(l,'Subir un punto en composiciones','Raise composition score by one point')}>+1</button>
   <output htmlFor={id+'-value'}>{score}/100</output>
  </div>
  {score>0&&<div className="comp-pickers">
   <label>{say(l,'Señal para la composición A','Composition A focus')}<select value={focus} onChange={e=>changeFocus(e.currentTarget.value as CompositionSignal)}><OptionGroup locale={l} items={items}/></select></label>
   <label>{say(l,'Comparar con una composición B','Compare with composition B')}<select value={comparison} onChange={e=>applyComparison(e.currentTarget.value as CompositionSignal|'')}><option value="">{say(l,'Sin comparación','No comparison')}</option><OptionGroup locale={l} items={items} omit={focus}/></select></label>
  </div>}
  {score>0?<div className="comp-examples">
   <CaseSummary item={item(focus)} reading={a} locale={l} inCycle={inCycle} tag="A"/>
   {b&&<CaseSummary item={item(b.focus)} reading={b} locale={l} inCycle={inCycle} tag="B"/>}
  </div>:<p className="lab-note" data-composition-id="zero">{say(l,'0/100 · Caso aparte: los diez subíndices se colocan en cero. No representa ausencia de datos ni puede obtenerse así con todas las fórmulas activas.','0/100 · Separate case: all ten subscores are set to zero. This does not represent missing data and cannot be reached this way with all formulas active.')}</p>}
  {b&&<p className="lab-note" role="status">{say(l,`A y B redondean a ${score}/100. Sin redondear, sus totales están a ${f(Math.abs(a.numerator-b.numerator)/100)} puntos de distancia.`,`A and B round to ${score}/100. Before rounding, their totals differ by ${f(Math.abs(a.numerator-b.numerator)/100)} points.`)}</p>}
  <details className="comp-arithmetic"><summary>{say(l,'Ver las diez señales y sus aportes','See all ten signals and their contributions')}</summary>
   <p className="comp-mobile-table-help">{say(l,'Desliza la tabla para ver todos los aportes.','Scroll the table sideways to see every contribution.')}</p>
   <div className="table-wrap comp-table" role="region" aria-label={say(l,'Tabla de aportes simulados','Simulated contributions table')} tabIndex={0}>
   <table><caption>{say(l,'Puntos = subíndice × peso. Los aportes se suman sin redondear.','Points = subscore × weight. Contributions are summed without rounding.')}</caption>
    <thead><tr><th scope="col">{say(l,'Señal','Signal')}</th><th scope="col">{say(l,'Peso','Weight')}</th><th scope="col">{say(l,'Subíndice A','Subscore A')}</th><th scope="col">{say(l,'Puntos A','Points A')}</th>{b&&<><th scope="col">{say(l,'Subíndice B','Subscore B')}</th><th scope="col">{say(l,'Puntos B','Points B')}</th></>}</tr></thead>
    <tbody>{a.rows.map((r,i)=><tr key={r.signal}><th scope="row">{names[r.signal]}</th><td>{r.weight}%</td><td>{r.value}</td><td>{f(r.points)}</td>{b&&<><td>{b.rows[i].value}</td><td>{f(b.rows[i].points)}</td></>}</tr>)}</tbody>
    <tfoot><tr><th scope="row">{say(l,'Total exacto','Exact total')}</th><td>100%</td><td></td><td>{f(a.total)}</td>{b&&<><td></td><td>{f(b.total)}</td></>}</tr></tfoot>
   </table></div>
   {a.violates.length>0&&<p>A: {say(l,'por debajo del mínimo en','below the floor for')} {clamps(a)}.</p>}
   {b&&b.violates.length>0&&<p>B: {say(l,'por debajo del mínimo en','below the floor for')} {clamps(b)}.</p>}
  </details>
  {score<FULL_COVERAGE_FLOOR&&<p className="lab-note">{say(l,`Con cobertura completa, curva y deuda/PIB ya aportan como mínimo ${num(l,MIN_FULL_TOTAL/100,2)} puntos entre ambas. Por eso los valores inferiores a ${FULL_COVERAGE_FLOOR} solo sirven aquí como ejemplos aritméticos.`,`With full coverage, the curve and debt/GDP alone contribute at least ${num(l,MIN_FULL_TOTAL/100,2)} points. That makes scores below ${FULL_COVERAGE_FLOOR} arithmetic examples only.`)}</p>}
  <p><a href={shareUrl} onClick={event=>{
   if(!inCycle||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   record(score,focus,comparison);
   setLinked(true);
  }}>{say(l,'Guardar esta comparación en el enlace','Save this comparison in the link')}</a>{linked&&<span role="status"> · {say(l,'Enlace listo en la barra de direcciones','Link ready in the address bar')}</span>}</p>
  <details className="comp-arithmetic"><summary>{say(l,'Cómo se ordenaron las 1.000 composiciones','How the 1,000 compositions are organised')}</summary>
   <p>{say(l,'Se ordenan primero por puntuación, luego por grupo (financiación, economía real, precios y sector público) y señal destacada. En cada caso se fija esa señal y se reparte el resto entre las nueve con una regla común. Al llegar al 100, se destaca la que queda por debajo del máximo.','Cases are organised by score, then by group (financing, real economy, prices and the public sector) and focus signal. Each case fixes that one signal and distributes the remaining weight across the other nine using a common rule. At 100, the focus is the one signal below the maximum.')}</p>
   <p>{say(l,'Estas son diez composiciones de ejemplo por puntuación, no todas las formas de obtenerla. Cada ficha aporta una prueba distinta según el canal y el tipo de ejemplo.','These are ten sample compositions per score, not every way to reach it. Each card includes a check that depends on the channel and the kind of example.')}</p>
  </details>
  <p className="muted">{say(l,'El simulador combina subíndices, no genera datos macroeconómicos. Aunque el total sea correcto y no se detecte un mínimo incumplido, eso no demuestra que esa combinación se pueda observar ni que el índice pronostique el ciclo.','The simulator combines subscores; it does not generate macroeconomic data. Even a correct total with no detected floor violation does not show that the combination is observable or that the score forecasts the cycle.')}</p>
 </section>;
}
