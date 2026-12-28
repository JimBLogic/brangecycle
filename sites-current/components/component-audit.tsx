'use client';
import {useId,useState} from 'react';
import {BY_KEY} from '../lib/economics/registry';
import type {Locale} from '../lib/economics/types';
import type {Signal,EvidenceRow} from '../lib/reading-evidence';
import {signalNames,formulas} from '../lib/signal-method-display';
import {dateText,link,num,say,stateText,unitText} from '../lib/routes';
import {Term} from './concept-guide';
import {useReadingMode} from './reading-mode';
import {seriesTopic} from '../content/concepts';

const direction:Record<Signal,[string,string]>={
 money:['Un crecimiento más rápido de M2 eleva esta señal.','Faster M2 growth raises this component.'],
 monetaryStance:['Bajadas de tipos y un tipo real más bajo elevan la señal.','Rate cuts and a lower real rate raise this component.'],
 creditRisk:['Un diferencial más amplio o más volatilidad elevan la señal. La beta excluye ambas entradas.','A wider spread or higher volatility raises this component. Both inputs are excluded from the beta.'],
 termStructure:['Una inversión más profunda de la curva eleva la señal.','Deeper curve inversion raises this component.'],
 production:['Menos crecimiento industrial o menor utilización de capacidad elevan la señal.','Slower industrial growth or falling capacity utilisation raises this component.'],
 labour:['Una subida interanual del paro eleva la señal.','A year-on-year rise in unemployment raises this component.'],
 consumerPrices:['Más inflación interanual eleva la señal de precios.','Higher annual inflation raises the price component.'],
 resourcesFx:['El petróleo al alza y el dólar a la baja elevan la señal.','Rising oil or a weaker dollar raises this component.'],
 debtBurden:['La deuda sobre PIB empieza a sumar presión adicional al superar el 80 %.','Debt/GDP starts adding pressure above 80%.'],
 fiscalImpulse:['Un aumento más rápido de la deuda federal eleva la señal.','Faster federal debt growth raises this component.']
};
const signed=(l:Locale,value:number|null)=>value===null?'—':(value>0?'+':'')+num(l,value,2);
function seriesLabel(l:Locale,key:string){
 if(key==='treasuryDebt')return say(l,'Deuda diaria del Tesoro','Daily Treasury debt');
 if(key==='fedFunds + cpi')return say(l,'Tipo real ex post','Ex-post real rate');
 return BY_KEY[key].name[l];
}

// Only label the variables in the existing display formula. Evaluation,
// rounding and the result all come from the verified model trace.
const variables:Record<Signal,[string,string,string?][]> = {
 money:[['M2 YoY','M2 interanual']],
 monetaryStance:[['Δrate YoY','Δtipo interanual'],['ex-post real-rate proxy','tipo real ex post']],
 creditRisk:[['Baa spread','diferencial Baa'],['VIX','VIX']],
 termStructure:[['10Y/2Y spread','(10 años − 2 años)','(10Y − 2Y)']],
 production:[['production YoY','producción interanual'],['Δcapacity YoY','Δutilización interanual']],
 labour:[['Δunemployment YoY','Δparo interanual']],
 consumerPrices:[['CPI YoY','IPC interanual']],
 resourcesFx:[['oil 90D %','petróleo 90 días %'],['dollar 90D %','dólar 90 días %']],
 debtBurden:[['debt/GDP','deuda/PIB']],
 fiscalImpulse:[['debt YoY','deuda interanual']]
};
function Formula({locale:l,row:r}:{locale:Locale;row:EvidenceRow}){
 let rule=formulas[r.key],worked=rule;
 const terms=variables[r.key];
 const ready=r.raw!==null&&terms.length===r.inputs.length&&terms.every(([token],j)=>rule.includes(token)&&r.inputs[j].value!==null);
 terms.forEach(([token,es,en],j)=>{
  rule=rule.replace(token,l==='es'?es:en??token);
  if(ready)worked=worked.replace(token,'('+num(l,r.inputs[j].value,5)+')');
 });
 const local=(text:string)=>l==='es'?text.replace('max(0, ','máx(0, ').replace(/(\d)\.(\d)/g,'$1,$2'):text;
 return <>
  <code>{local(rule)}</code>
  {ready&&<details><summary>{say(l,'Sustituir los valores','Substitute the inputs')}</summary>
   <code>{local(worked)} → {r.score}/100</code>
   <p className="trace-caption">{say(l,'Se muestran hasta cinco decimales. El modelo usa la precisión original.','Inputs shown to five decimal places. The model uses original precision.')}</p>
  </details>}
 </>;
}

export function TraceCard({locale:l,row:r}:{locale:Locale;row:EvidenceRow}){
 const i=l==='es'?0:1;
 return <div className="trace-card">
  <h4>{signalNames[r.key][i]}</h4>
  <p>{direction[r.key][i]}</p>
  <Formula locale={l} row={r}/>
  <p className="trace-caption">{say(l,'clamp redondea y acota a 0–100. Δ indica una diferencia en puntos porcentuales.','clamp rounds and bounds to 0–100. YoY compares with a year earlier. Δ denotes a difference.')}</p>
  <dl className="trace-values">
   <div><dt>{say(l,'Peso base','Base weight')}</dt><dd>{num(l,r.weight*100)} %</dd></div>
   {r.score!==null&&<>
    <div><dt>{say(l,'Peso efectivo','Effective weight')}</dt><dd>{num(l,r.effectiveWeight*100,3)} %</dd></div>
    <div><dt>{say(l,'Sin redondear','Raw result')}</dt><dd>{num(l,r.raw,4)}</dd></div>
    <div><dt>{say(l,'Puntuación','Score')}</dt><dd>{r.score}/100</dd></div>
    <div><dt>{say(l,'Aporte al nivel','Level contribution')}</dt><dd>{num(l,r.points,3)} pt</dd></div>
    <div><dt>{say(l,'Desvío frente a 50','Deviation from 50')}</dt><dd>{signed(l,r.deviation)} pt</dd></div>
   </>}
  </dl>
  {r.score===null?<p>{say(l,'Sin aporte verificable. Se muestra la regla de cálculo.','No verifiable contribution. Only the rule is shown.')}</p>:<>
   <h5>{say(l,'Entradas de la fórmula','Formula inputs')}</h5>
   {r.inputs.map(t=><p key={t.name}>{seriesLabel(l,t.series)} · <b>{num(l,t.value,5)} {unitText(l,t.unit)}</b><br/>
    <span className="trace-caption">{[t.start,t.end].filter(Boolean).join(' – ')}</span></p>)}
   {r.omission&&<p className="trace-test"><strong>{say(l,'Al retirar esta señal','Removing this component')}</strong><br/>
    {num(l,100*r.omission.weight)} % {say(l,'de peso restante','weight remaining')} · {r.omission.score===null?say(l,'índice retenido por debajo del 70 %','score withheld below 70%'):r.omission.score+'/100'}
   </p>}
   <details><summary>{say(l,'Últimos datos y fechas','Latest observations and dates')}</summary>
    {r.observations.map(o=><div key={o.series} className="trace-source"><strong>{seriesLabel(l,o.series)}</strong>
     <p>{num(l,o.value,5)} {unitText(l,o.series==='treasuryDebt'?'USD billions':BY_KEY[o.series].unit)} · {dateText(l,o.date)}</p>
     {o.status&&<p>{stateText(l,o.status)}</p>}
     {o.ageDays!==null&&<p>{o.checkedAt?say(l,'Días desde el fin del periodo al verificar','Days since period end at verification'):say(l,'Días desde la observación al verificar','Days since observation at verification')} · {o.ageDays}</p>}
     <p>{say(l,'Publicación oficial','Official release')} · {o.releasedAt?dateText(l,o.releasedAt,true):say(l,'sin fecha confirmada','date unconfirmed')}</p>
     {o.checkedAt&&<p>{say(l,'Comprobación','Checked')} · {dateText(l,o.checkedAt,true)}</p>}
    </div>)}
    <p>{say(l,'Las entradas transformadas pueden usar un mes común anterior al último dato de cada serie.','Transformed inputs may use a common month earlier than the latest reading of each series.')}</p>
   </details>
  </>}
  <div className="trace-links">
   <Term locale={l} topic={seriesTopic[r.sources[0]]}/>
   {r.sources.map(key=><a key={key} href={key==='treasuryDebt'?'https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/debt-to-the-penny':link(l,'signals',BY_KEY[key].slug)}>{seriesLabel(l,key)}</a>)}
  </div>
 </div>;
}

export function ComponentAudit({locale:l,rows}:{locale:Locale;rows:EvidenceRow[]}){
 const advanced=useReadingMode()==='advanced';
 const [chosen,choose]=useState<Signal|null>(null);
 const titleId=useId(),traceId=useId(),i=l==='es'?0:1;
 const largest=rows.reduce((a,b)=>Math.abs(a.deviation??0)>=Math.abs(b.deviation??0)?a:b);
 const scale=Math.max(1,...rows.map(v=>v.deviation===null?0:Math.abs(v.deviation)));
 const baseScale=Math.max(...rows.map(v=>v.weight*100));
 const selected=rows.find(r=>r.key===chosen)??largest;
 const live=rows.some(r=>r.score!==null);
 if(!advanced)return <details className="simple-components"><summary>{say(l,'¿Qué hace subir cada señal?','What makes each component rise?')}</summary>
  {rows.map(r=><div key={r.key}><strong>{signalNames[r.key][i]}</strong>
   <p>{direction[r.key][i]}</p><Term locale={l} topic={seriesTopic[r.sources[0]]}/></div>)}
 </details>;
 return <section className="component-audit" aria-labelledby={titleId}>
  <h3 id={titleId}>{live?say(l,'Qué se compensa en el índice','What offsets what in the score'):say(l,'Cómo se ponderan las señales','How the components are weighted')}</h3>
  <p>{live?say(l,'Desvío en puntos respecto a 50. El signo indica la dirección del aporte al nivel actual. Para medir cambios necesitas otra edición.','Point deviation from 50. Signs show direction at the current level. Measuring change requires a second edition.'):say(l,'Pesos originales del modelo. Sin una edición verificada solo puedes examinar las reglas.','Original model weights. Without a verified edition you can inspect the rules only.')}</p>
  <div className="trace-layout">
   {live&&<div className="mobile-offsets">{[1,-1].map(sign=>{
     const row=rows.filter(x=>sign*(x.deviation??0)>0).sort((a,b)=>sign*((b.deviation??0)-(a.deviation??0)))[0];
     return row&&<button type="button" key={row.key} aria-pressed={selected.key===row.key} onClick={()=>choose(row.key)}>{signalNames[row.key][i]} <b>{signed(l,row.deviation)} pt</b></button>;
    })}</div>}
   <label className="trace-select">{say(l,'Examinar una señal','Inspect a component')}
    <select value={selected.key} onChange={event=>choose(event.target.value as Signal)}>
     {rows.map(r=><option key={r.key} value={r.key}>{signalNames[r.key][i]} · {live?(r.score===null?say(l,'Fuera','Excluded'):signed(l,r.deviation)):num(l,r.weight*100)+' %'}</option>)}
    </select>
   </label>
   <div role="group" aria-labelledby={titleId} className="trace-bars">
    {rows.map(r=>{
     const x=live?r.deviation:r.weight*100;
     const span=Math.abs(x??0)/(live?scale:baseScale)*(live?48:100);
     return <button type="button" key={r.key} aria-pressed={selected.key===r.key} aria-controls={traceId} onClick={()=>choose(r.key)}>
      <span>{signalNames[r.key][i]}</span><b>{live?(x===null?say(l,'Fuera','Excluded'):signed(l,x)):num(l,x)+' %'}</b>
      <span className="trace-track" aria-hidden="true" data-split={live}><span data-negative={(x??0)<0} style={{width:span+'%',left:(live?50-((x??0)<0?span:0):0)+'%'}}/></span>
     </button>;
    })}
   </div>
   <div id={traceId} className="trace-detail">
    <span role="status" className="trace-announcement">{signalNames[selected.key][i]} · {direction[selected.key][i]}</span>
    <TraceCard key={selected.key} row={selected} locale={l}/>
   </div>
  </div>
 </section>;
}
