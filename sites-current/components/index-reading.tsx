import {ComponentAudit} from './component-audit';
import {readingEvidence} from '../lib/reading-evidence';
import {DepthPanel} from './reading-mode';
import {observedReading} from '../lib/score-reading';
import {COMPONENTS,pick} from '../lib/market-interpretation';
import type {Edition,Locale} from '../lib/economics/types';
import {BY_KEY} from '../lib/economics/registry';
import {dateText,link,num,say} from '../lib/routes';
import {ScoreSimulator} from './score-simulator';
import {AustrianSignalReadings} from './austrian-signal-readings';
import {AUSTRIAN_NOTES} from '../lib/austrian-sources';
import {COMPOSITION_SIGNALS} from '../lib/index-compositions';
import {DeferredComposition} from './deferred-composition';

export function IndexReading({locale:l,edition:e,historical,expandSimulator=false,showAustrianReadings=false}:{locale:Locale;edition:Edition|null;historical?:Edition|null;expandSimulator?:boolean;showAustrianReadings?:boolean}){
 const live=observedReading(e,l);
 const archived=!live&&e?.id===historical?.id?observedReading(historical??null,l):null;
 return <section className="section index-reading" id="lectura-indice" aria-labelledby="index-reading-title">
  <h2 id="index-reading-title" tabIndex={-1}>{say(l,'Qué nos permite decir el índice','What the score lets us say')}</h2>
  {!live?<div className="lab-note index-unavailable"><strong>{say(l,'Sin puntuación actual verificable','No verifiable current score')}</strong>
  <p>{!e?say(l,'No hay una edición disponible. La ausencia de datos no equivale a cero ni indica que el ciclo esté en calma.','No edition is available. Missing evidence is not zero and does not mean the cycle is calm.'):say(l,`Hay una edición guardada del ${dateText(l,e.committedAt)}, pero su verificación, cobertura o cálculo no permite una lectura actual. Un dato antiguo no se convierte en una opinión sobre hoy.`,`An edition was saved on ${dateText(l,e.committedAt)}, but its verification, coverage or calculation does not support a current reading. An old result is not a view of today.`)}</p>
  <a href={link(l,'status')}>{say(l,'Ver la salud de los datos','See data health')}</a></div>:<div className="index-observed">
   <p><strong>{live.score}/100</strong> · {say(l,'Edición','Edition')} {dateText(l,e?.committedAt,true)} · {say(l,'Peso original utilizable','Usable original weight')} {num(l,live.weight*100,0)} %</p>
   <p>{live.reading.point} {say(l,'Un punto por sí solo no cambia el diagnóstico.','One point alone does not change the diagnosis.')}</p>
   <DepthPanel title={say(l,"Comprobar el cálculo","Check the calculation")}><p className="index-equation"><strong>{say(l,'Cómo sale: ','How it is calculated: ')}</strong><span>{num(l,live.weightedSum,4)} ÷ {num(l,live.weight,2)} = {num(l,live.total,4)} → {live.score}/100</span> · {say(l,`${live.used} de ${live.totalSignals} señales con dato; las demás no puntúan como cero.`,`${live.used} of ${live.totalSignals} signals have data; the others do not score as zero.`)}</p>
   {live.cpiWindow&&live.cpiWindow.months!==12&&<p className="notice">{say(l,`Matiz del IPC: ${live.cpiWindow.start} → ${live.cpiWindow.end} (${live.cpiWindow.months} meses). La ventana observada no coincide con los 12 meses previstos. Revisa las fechas antes de comparar.`,`CPI caveat: ${live.cpiWindow.start} → ${live.cpiWindow.end} (${live.cpiWindow.months} months). This window differs from the intended 12 months. Check dates before comparing.`)}</p>}
   </DepthPanel>
   {live.positive&&live.negative&&<p><strong>{say(l,'Qué empuja en cada dirección: ','What pulls in each direction: ')}</strong>{live.positive.label} (+{num(l,live.positive.delta,2)}) · {live.negative.label} ({num(l,live.negative.delta,2)}). {say(l,'Son desviaciones ponderadas respecto a 50, no cambios frente a ayer.','These are weighted deviations from 50, not changes since yesterday.')}</p>}
   {live.robustness&&<details className="index-robustness" id={showAustrianReadings?'robustez-edicion':undefined}><summary id={showAustrianReadings?'robustez-edicion-summary':undefined}>{say(l,'Robustez de esta edición · retirar una señal','Robustness of this edition · remove one signal')}</summary>
    <p>{say(l,`En ${live.robustness.withheld} de ${live.used} pruebas, la cobertura cae por debajo del 70 % y no se calcula un índice alternativo.`,`In ${live.robustness.withheld} of ${live.used} checks, coverage drops below 70% and no alternative score is calculated.`)}</p>
    <p>{say(l,'Aportes respecto a 50, antes de compensarse: ','Contributions relative to 50, before offsets: ')}+{num(l,live.robustness.p,2)} · −{num(l,live.robustness.n,2)}. {say(l,'No son cambios respecto a ayer.','These are not changes since yesterday.')}</p>
    <ul>{live.robustness.omissions.map(r=><li key={r.key}>{pick(COMPONENTS[r.key].name,l)} · {say(l,'queda un','remaining weight')} {num(l,100*r.weight,1)}% · {r.score===null?say(l,'sin índice','no score'):`${r.score}/100`}</li>)}</ul>
   </details>}
   {live.leader&&Math.abs(live.leader.delta)>1e-8?<p><strong>{say(l,'Mayor desviación ponderada respecto a la referencia 50: ','Largest weighted deviation from the 50 reference: ')}</strong>{live.leader.label} ({live.leader.delta>0?'+':''}{num(l,live.leader.delta,2)} {say(l,'puntos','points')}). {live.lens&&<>{say(l,'Si se mantiene, esta es una hipótesis para contrastar, no una causa probada: ','If it persists, this is a hypothesis to test, not a proven cause: ')}{pick(live.lens.hypothesis,l)}</>}</p>:<p>{say(l,'No hay una desviación dominante respecto a la referencia 50.','No deviation dominates relative to the 50 reference.')}</p>}
   {live.leader&&<p className="lab-source-links">{live.leader.inputs.map(k=>k==='treasuryDebt'?<a key={k} href="https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/" target="_blank" rel="noopener noreferrer">{say(l,'Deuda diaria del Tesoro','Daily Treasury debt')}</a>:BY_KEY[k]&&<a key={k} href={link(l,'signals',BY_KEY[k].slug)}>{BY_KEY[k].name[l]}</a>)}<a href={link(l,'cycle')+'#market-reading'}>{say(l,'Ver todas las señales, fórmulas y fuentes','See all signals, formulas and sources')}</a></p>}
  </div>}
  <ComponentAudit locale={l} rows={readingEvidence(e)}/>
  {archived&&<aside className="index-archived">
   <strong>{say(l,'Puntuación histórica, no actual','Historical score, not current')}: {archived.score}/100</strong>
   <p>{say(l,'Edición del','Edition dated')} {dateText(l,historical?.committedAt,true)} · {say(l,'Peso disponible entonces','Available weight at the time')} {num(l,archived.weight*100,0)} %. {say(l,'No se utiliza para interpretar el ciclo de hoy.','This is not used to interpret today’s cycle.')}</p>
   <a href={`/api/snapshots/${historical!.id}`}>{say(l,'Ver edición archivada','See archived edition')}</a>
  </aside>}
  <p className="lab-source-links"><a href={(showAustrianReadings?'':link(l,'cycle'))+'#lecturas-austriacas'}>{say(l,'Ver la lectura austriaca de cada señal y sus citas','See each signal’s Austrian reading and quotations')}</a></p>
  {!showAustrianReadings&&<p className="lab-source-links"><a href={link(l,'cycle')+'#composiciones-1000'}>{say(l,'Comparar las 1.000 composiciones hipotéticas','Compare the 1,000 hypothetical compositions')}</a></p>}
  {showAustrianReadings?<details className="score-simulation-panel" id="simulador-indice" open={expandSimulator||undefined}><summary>{say(l,'Simular cómo se forma una puntuación','Simulate how a score is built')}</summary>
   <DeferredComposition locale={l} inCycle={showAustrianReadings} items={COMPOSITION_SIGNALS.map(key=>({key,name:pick(COMPONENTS[key].name,l),author:AUSTRIAN_NOTES[key].citation.author,question:pick(AUSTRIAN_NOTES[key].application,l)}))}/>
   <details className="comp-practice"><summary>{say(l,'Practicar: 707 ejercicios originales (7 enfoques)','Practise: 707 original exercises (7 focuses)')}</summary><div id="ejercicios-indice"><ScoreSimulator locale={l} inCycle={showAustrianReadings}/></div></details>
  </details>:<details className="score-simulation-panel" id="simulador-indice" open={expandSimulator||undefined}><summary>{say(l,'Practicar: 707 ejercicios originales (7 enfoques)','Practise: 707 original exercises (7 focuses)')}</summary><ScoreSimulator locale={l}/></details>}
  {showAustrianReadings&&<AustrianSignalReadings locale={l} edition={e} live={live}/>}
 </section>;
}
