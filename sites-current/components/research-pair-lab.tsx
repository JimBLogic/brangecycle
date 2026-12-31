'use client';
import {useMemo,useState} from 'react';
import {BY_KEY} from '../lib/economics/registry';
import type {Locale} from '../lib/economics/types';
import {num,say,link} from '../lib/routes';
import {publicSeries} from '../lib/public-series';
import {LAB_SERIES,comparePair,initialResearchPair,monthLabel,type LabKey,type MonthlyPoint,type Transform} from '../lib/research-pairs';
const difference=new Set<LabKey>(['fedFunds','creditSpread','yieldCurve','unemployment']);
const transform=(k:LabKey):Transform=>difference.has(k)?'diff':'pct';

export function ResearchPairLab({locale:l,series}:{locale:Locale;series:Partial<Record<LabKey,MonthlyPoint[]>>}){
 const [initial]=useState(()=>initialResearchPair(series));
 const [a,setA]=useState<LabKey>(initial[0]),[b,setB]=useState<LabKey>(initial[1]),[window,setWindow]=useState<24|36|60>(36);
 const restricted=!publicSeries(a)||!publicSeries(b);
 const result=useMemo(()=>comparePair(publicSeries(a)?series[a]??[]:[],publicSeries(b)?series[b]??[]:[],window,transform(a),transform(b)),[series,a,b,window]);
 const unit=(k:LabKey)=>difference.has(k)?say(l,'p. p.','pp'):'%';
 const axesMax=(key:'x'|'y')=>Math.max(1e-8,...result.rows.map(p=>Math.abs(p[key])));
 const maxX=axesMax('x'),maxY=axesMax('y');
 const selected=(field:'A'|'B',value:LabKey,other:LabKey,update:(value:LabKey)=>void)=><label>{say(l,'Serie','Series')} {field}<select value={value} onChange={e=>update(e.currentTarget.value as LabKey)}>{LAB_SERIES.map(k=><option disabled={k===other} value={k} key={k}>{BY_KEY[k].name[l]}{!publicSeries(k)?say(l,' · no publicada en la beta',' · not published in the beta'):!series[k]?.length?say(l,' · sin datos comparables',' · no comparable data'):''}</option>)}</select></label>;
 return <section className="lab-section" id="laboratorio" aria-labelledby="lab-title">
  <header><span className="eyebrow">{say(l,'SERIES · VENTANAS · PARES','SERIES · WINDOWS · PAIRS')}</span><h2 id="lab-title">{say(l,'Laboratorio de correlaciones','Correlation lab')}</h2><p>{say(l,'Elige dos series y calcula Pearson sobre sus cambios mensuales, no sobre sus niveles. Este cálculo exploratorio no modifica el índice.','Choose two series and calculate Pearson on monthly changes, not on levels. This exploratory calculation does not change the score.')}</p></header>
  {initial[0]==='m2'&&a==='m2'&&b==='gold'&&<p className="lab-note">{say(l,'M2 y oro son un ejemplo con datos comparables, no una recomendación ni una relación causal.','M2 and gold are an example with comparable data, not a recommendation or a causal relationship.')}</p>}
  <div className="lab-controls">
   {selected('A',a,b,setA)}{selected('B',b,a,setB)}
   <label>{say(l,'Ventana máxima','Maximum window')}<select value={window} onChange={e=>setWindow(Number(e.currentTarget.value) as 24|36|60)}>{[24,36,60].map(n=><option key={n} value={n}>{n} {say(l,'meses','months')}</option>)}</select></label>
  </div>
  <div className="lab-result" aria-live="polite">
    <strong>r = {num(l,result.r,3)}</strong><span>n = {result.rows.length} / {window}</span>
    <span>{result.first!==null&&result.final!==null?`${monthLabel(result.first)} → ${monthLabel(result.final)}`:say(l,'Sin periodo común','No shared date range')}</span>
  </div>
  {result.r===null?<p className="lab-note">{restricted?say(l,'No se calcula: una de las series no se publica en la beta mientras se revisan sus derechos de redistribución. Consulta la fuente original.','Not computed: one of the series is not published in the beta while redistribution rights are reviewed. Check its original source.'):result.rows.length<24?say(l,'Se necesitan al menos 24 pares de cambios válidos. No se rellenan huecos con ceros.','At least 24 valid pairs of changes are required. Missing data are not replaced with zero.'):say(l,'No se calcula: al menos una serie no tiene variación suficiente.','Not computed: at least one series has insufficient variation.')}</p>:<figure className="lab-scatter">
   <svg viewBox="0 0 360 180" role="img" aria-label={say(l,'Dispersión de cambios mensuales emparejados','Scatter plot of paired monthly changes')}>
    <path d="M16 90H344M180 12V168" stroke="currentColor" opacity=".45"/>
    {result.rows.map(p=><circle key={p.month} cx={180+154*p.x/maxX} cy={90-70*p.y/maxY} r={3.5} fill="currentColor"><title>{`${monthLabel(p.month)}: ${num(l,p.x)} ${unit(a)}, ${num(l,p.y)} ${unit(b)}`}</title></circle>)}
   </svg>
   <figcaption>X: {BY_KEY[a].name[l]} ({unit(a)}) · Y: {BY_KEY[b].name[l]} ({unit(b)})</figcaption>
  </figure>}
  <p className="lab-equation"><code>r = Σ[(xᵢ − x̄)(yᵢ − ȳ)] / √(Σ(xᵢ − x̄)² · Σ(yᵢ − ȳ)²)</code></p>
  <p>{say(l,'Meses cerrados; las series diarias se promedian si hay al menos 12 observaciones ese mes. Usamos Δ % para niveles positivos y Δ en puntos porcentuales para tipos y diferenciales. Cada cambio exige dos meses consecutivos; el resultado no establece causalidad.','Closed months only; daily series are averaged when that month contains at least 12 observations. Positive levels use percentage changes; rates and spreads use percentage-point changes. Each change requires consecutive months; correlation does not establish causation.')}</p>
  <p className="lab-source-links"><a href={link(l,'signals',BY_KEY[a].slug)}>{say(l,'Observación y fuente A','Observation and source A')}</a><a href={link(l,'signals',BY_KEY[b].slug)}>{say(l,'Observación y fuente B','Observation and source B')}</a></p>
  {result.rows.length>0&&<details><summary>{say(l,'Inspeccionar los pares usados','Inspect the input pairs')}</summary><div tabIndex={0} role="region" aria-label={say(l,'Tabla de pares','Pairs table')} className="table-wrap"><table><thead><tr><th scope="col">{say(l,'Mes','Month')}</th><th scope="col">Δ A ({unit(a)})</th><th scope="col">Δ B ({unit(b)})</th></tr></thead><tbody>{result.rows.slice().reverse().map(p=><tr key={p.month}><th scope="row">{monthLabel(p.month)}</th><td>{num(l,p.x,4)}</td><td>{num(l,p.y,4)}</td></tr>)}</tbody></table></div></details>}
 </section>;
}
