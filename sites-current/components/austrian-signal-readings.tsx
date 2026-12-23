import {AUSTRIAN_NOTES,ROBUSTNESS_CITATION,type Citation} from '../lib/austrian-sources';
import {COMPONENTS,contributionAnalysis,pick} from '../lib/market-interpretation';
import {BY_KEY,WEIGHTS} from '../lib/economics/registry';
import type {Edition,Locale} from '../lib/economics/types';
import {dateText,link,num,say} from '../lib/routes';
import type {observedReading} from '../lib/score-reading';
import {interpretationTrace} from '../lib/interpretation-trace';

function Quote({locale:l,citation:c}:{locale:Locale;citation:Citation}){
 return <div className="austrian-quote">
  <h4>{say(l,'Lo que escribió el autor','What the author wrote')}</h4>
  <blockquote cite={c.url} lang="en">“{c.original}”</blockquote>
  {l==='es'&&<p className="muted">Traducción de BrangeCycle: «{c.translation}».</p>}
  <p><cite><a href={c.url}>{c.author} · {c.work}</a></cite> · {pick(c.locator,l)}</p>
  <p>{pick(c.context,l)}</p>
 </div>;
}

// Called with the same edition already reconciled by IndexReading. A missing
// or invalid score can never produce a displayed per-signal contribution.
export function AustrianSignalReadings({locale:l,edition:e,live}:{locale:Locale;edition:Edition|null;live:ReturnType<typeof observedReading>}){
 const rows=live?contributionAnalysis(e).rows:[];
 const traced=live&&e?interpretationTrace(e):null;
 const keys=Object.keys(WEIGHTS) as Array<keyof typeof AUSTRIAN_NOTES>;
 const fmtDelta=(v:number)=>Math.abs(v)<0.005?num(l,0,2):`${v>0?'+':'−'}${num(l,Math.abs(v),2)}`;
 const positive=live?.positive,negative=live?.negative;
 return <section className="section austrian-readings" id="lecturas-austriacas" aria-labelledby="lecturas-austriacas-title">
  <h2 id="lecturas-austriacas-title">{say(l,'Diez señales desde la economía austriaca','Ten signals through Austrian economics')}</h2>
  <p>{say(l,'Cada ficha distingue el dato de la edición, lo que escribió el autor y lo que Brange propone comprobar. Las citas no son opiniones de estos autores sobre el índice ni sobre la economía de hoy.','Each card separates the edition’s data, what the author wrote and what Brange proposes testing. The quotes are not these authors’ views on the index or today’s economy.')}</p>
  {live?<p className="lab-note" data-role="austrian-live"><strong>{live.score}/100</strong> · {dateText(l,e?.committedAt,true)} · {say(l,`${live.used} de ${live.totalSignals} señales entraron en el cálculo.`,`${live.used} of ${live.totalSignals} signals entered the calculation.`)}
   {positive&&negative&&<> {say(l,'Las mayores desviaciones frente a 50 se contrarrestan: ','The largest deviations from 50 pull in opposite directions: ')}{positive.label} ({fmtDelta(positive.delta)}) · {negative.label} ({fmtDelta(negative.delta)}).</>}
   {positive?.key==='money'&&(negative?.key==='labour'||negative?.key==='production')&&<> {say(l,'Pregunta de esta edición: ¿el dinero adicional pasó a préstamos e inversión o quedó como liquidez mientras la actividad daba otra señal? Este desglose no resuelve esa pregunta.','Question for this edition: did additional money reach lending and investment, or stay as liquidity while activity pointed another way? This breakdown cannot settle that question.')}</>}</p>:
   <p className="lab-note">{say(l,'No hay una puntuación reconciliada. Las fichas muestran teoría y comprobaciones, no una lectura de hoy.','No reconciled score is available. The cards show theory and checks, not a reading of today.')}</p>}
  <div className="austrian-card-stack">
   {keys.map(key=>{
    const f=AUSTRIAN_NOTES[key],r=rows.find(row=>row.key===key);
    const available=r?.score!=null&&r.deviation!=null;
    const inputs=available&&traced?.[key]?.matches?traced[key].inputs:[];
    return <article className="austrian-card" key={key} id={`austriaco-${key}`} data-signal={key} data-included={available?'yes':'no'}>
     <details>
      <summary><span><strong>{pick(COMPONENTS[key].name,l)}</strong><small>{f.citation.author}</small></span><span className="austrian-status">{available?`${r.score}/100`:live?say(l,'No puntúa','Not scored'):say(l,'Solo teoría','Theory only')}</span></summary>
      <div className="austrian-card-body">
       <h4>{say(l,'Lo que sabemos de esta edición','What we know about this edition')}</h4>
       {available?<p>{say(l,'Subpuntuación','Signal score')} <strong>{r.score}/100</strong> · {say(l,'peso efectivo','effective weight')} {num(l,100*r.effectiveWeight,2)} % · {say(l,'desviación frente a 50','deviation from 50')} {fmtDelta(r.deviation!)} {say(l,'puntos','points')}. {say(l,'No es un cambio frente a ayer.','This is not a change from yesterday.')}</p>:
        <p>{live?say(l,'Esta señal quedó fuera del cálculo de la edición mostrada. No equivale a cero ni permite inferir su dirección.','This signal was excluded from the displayed edition’s calculation. That is not zero, and it tells us nothing about direction.'):say(l,'Sin desglose verificable de la edición.','No verified edition breakdown.')}</p>}
       {inputs.length>0?<ul className="austrian-inputs">{inputs.map(t=><li key={t.name}>
        {t.series==='fedFunds + cpi'?say(l,'Tipo real ex post (mes alineado)','Ex-post real rate (aligned month)'):
         BY_KEY[t.series]?<a href={link(l,'signals',BY_KEY[t.series].slug)}>{BY_KEY[t.series].name[l]}</a>:t.series}
        {t.start&&t.series!=='fedFunds + cpi'&&<> · {t.unit==='pp'?say(l,'cambio en puntos porcentuales','percentage-point change'):say(l,'variación del periodo','change over the period')}</>}
        {' · '}{num(l,t.value,3)} {t.unit==='pp'?say(l,'p. p.','pp'):t.unit}{' · '}{t.start?t.start+' → ':''}{t.end}
       </li>)}</ul>:
        <p className="lab-source-links">{COMPONENTS[key].inputs.map(k=><a key={k} href={link(l,'signals',BY_KEY[k].slug)}>{BY_KEY[k].name[l]}</a>)}</p>}
       <Quote locale={l} citation={f.citation}/>
       <h4>{say(l,'Lectura de Brange · hipótesis','Brange’s reading · hypothesis')}</h4>
       <p>{pick(f.application,l)}</p>
       <dl><dt>{say(l,'Qué le daría apoyo','What would support it')}</dt><dd>{pick(f.supports,l)}</dd>
        <dt>{say(l,'Qué la debilitaría','What would weaken it')}</dt><dd>{pick(f.weakens,l)}</dd></dl>
       <p><a href={f.check.url}>{pick(f.check.label,l)}</a> · {say(l,'fuente de contraste, no usada para recalcular aquí','cross-check source; not used to recalculate here')}</p>
      </div>
     </details>
    </article>;
   })}
   <article className="austrian-card" id="austriaco-robustness">
    <details><summary><span><strong>{say(l,'Robustez y límites del conocimiento','Robustness and the limits of knowledge')}</strong><small>{ROBUSTNESS_CITATION.author}</small></span></summary>
     <div className="austrian-card-body">
      <Quote locale={l} citation={ROBUSTNESS_CITATION}/>
      <h4>{say(l,'Cómo lo pone a prueba Brange','How Brange tests it')}</h4>
      <p>{say(l,'Quitamos una señal cada vez. Si el peso disponible queda por debajo del 70 %, no publicamos un índice alternativo. Superar ese umbral no demuestra la hipótesis austriaca.','We remove one signal at a time. If the remaining weight falls below 70%, no alternative score is published. Passing that threshold does not prove the Austrian hypothesis.')}</p>
      {live?.robustness&&<p>{say(l,`En esta edición, ${live.robustness.withheld} de ${live.used} comprobaciones quedan sin índice.`,`In this edition, ${live.robustness.withheld} of ${live.used} checks yield no score.`)} <a href="#robustez-edicion-summary">{say(l,'Ver las comprobaciones','See the checks')}</a></p>}
     </div>
    </details>
   </article>
  </div>
 </section>;
}
