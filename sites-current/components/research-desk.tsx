import {HomeCoveragePanel} from './home-hero';
import {homeCoverage} from '../lib/home-coverage';
import {publicSeries} from '../lib/public-series';
import {IndexReading} from './index-reading';
import {BY_KEY, WEIGHTS, MODEL_VERSION} from '../lib/economics/registry';
import type {Edition,Locale} from '../lib/economics/types';
import {dateText,link,num,say,stateText,unitText} from '../lib/routes';
import {inputKeys,signalNames,formulaText} from '../lib/signal-method-display';
import {readingEvidence} from '../lib/reading-evidence';
import {traceTermDisplay,windowStatusText,windowReasonText} from '../lib/trace-display';
import {LAB_SERIES,monthlyMeans,type LabKey,type MonthlyPoint} from '../lib/research-pairs';
import {ResearchPairLab} from './research-pair-lab';
import {SwitchReading} from './reading-mode';
import {StatusStrip} from './status';
const lenses=[
 {name:'F. A. Hayek',label:['Ciclo austríaco y estructura de capital','Austrian cycle and capital structure'],
 mechanism:['Una expansión monetaria vía crédito puede cambiar los precios relativos y orientar inversión hacia proyectos de maduración más larga.','A monetary expansion through credit may change relative prices and steer investment towards longer-maturity projects.'],
 examine:['Busca una secuencia: condiciones de financiación más laxas, cambios en inversión por sectores y después tensiones en costes o financiación. Contrastaría tipos, diferencial Baa y producción; para sectores hacen falta datos de inversión.','Look for a sequence: easier financing, a shift in investment across sectors, then cost or funding pressure. Compare rates, the Baa spread and output; sector-level investment needs separate data.'],
 weak:['Un cambio industrial previo al crédito o explicado por una perturbación de oferta debilita esa secuencia. El monitor no observa el tipo natural ni identifica malinversión.','An industrial shift that precedes easier credit or is explained by a supply shock weakens that sequence. The monitor observes neither the natural rate nor malinvestment.'],
 source:'Monetary Theory and the Trade Cycle',url:'https://mises.org/library/book/monetary-theory-and-trade-cycle',series:['fedFunds','creditSpread','industrialProduction']},
 {name:'Hyman P. Minsky',label:['Hipótesis de inestabilidad financiera','Financial instability hypothesis'],
 mechanism:['Durante la estabilidad, puede aumentar la financiación que depende de refinanciar el principal, o incluso de endeudarse para cubrir intereses. La fragilidad está en los balances.','During stable periods financing may increasingly depend on rolling over principal or even borrowing to cover interest. The fragility lies in balance sheets.'],
 examine:['Contrasta si el diferencial Baa repunta después de un periodo tranquilo y si coinciden problemas de refinanciación. Se necesitan vencimientos, apalancamiento y flujos de caja para comprobar el mecanismo.','Check whether the Baa spread rises after a quiet period and whether refinancing troubles coincide. Testing the mechanism requires maturities, leverage and cash flows.'],
 weak:['Un diferencial que sube sin deterioro de refinanciación no basta. La volatilidad no clasifica los balances como cubiertos, especulativos o Ponzi.','A widening spread without weaker refinancing evidence is not enough. Volatility does not classify balance sheets as hedge, speculative or Ponzi finance.'],
 source:'The Financial Instability Hypothesis',url:'https://www.levyinstitute.org/publications/the-financial-instability-hypothesis/',series:['creditSpread','vix']},
 {name:'Milton Friedman & Anna J. Schwartz',label:['Contracción monetaria y actividad','Monetary contraction and activity'],
 mechanism:['Su estudio histórico de 1929–33 examina cómo la contracción del dinero y las crisis bancarias amplificaron la caída de actividad y precios.','Their historical study of 1929–33 examines how monetary contraction and banking crises amplified falling activity and prices.'],
 examine:['Contrasta cambios en dinero, precios y producción y sus fechas. Para saber si domina ese mecanismo, comprueba también historia bancaria y política monetaria del episodio.','Compare the changes and timing in money, prices and production. To identify the mechanism, also look at banking history and monetary policy during the episode.'],
 weak:['Que dinero y producción caigan juntos no distingue causa de respuesta. M2 contemporáneo no equivale automáticamente al agregado histórico de los autores.','Money and output falling together does not distinguish cause from response. Today’s M2 is not automatically equivalent to the authors’ historical aggregate.'],
 source:'The Great Contraction, 1929–33',url:'https://www.nber.org/books-and-chapters/great-contraction-1929-33',series:['m2','cpi','industrialProduction']},
] as const;
const board=['bitcoin','m2','creditSpread','yieldCurve','fedFunds','cpi','industrialProduction','gold'];
export function ResearchDesk({locale:l,edition:e,historical}:{locale:Locale;edition:Edition|null;historical?:Edition|null}){
 const i=l==='es'?0:1, cutoff=e?.checkedAt.slice(0,10)??'', evidence=readingEvidence(e);
 const months:Partial<Record<LabKey,MonthlyPoint[]>>={};
 if(e)for(const k of LAB_SERIES)if(publicSeries(k))months[k]=monthlyMeans(e.series[k]??[],cutoff,BY_KEY[k].frequency==='daily'?'daily':'monthly');
 return <div className="research-desk">
  <header className="lab-hero">
   <div><span className="eyebrow">{say(l,'BRANGECYCLE · MODO AVANZADO','BRANGECYCLE · ADVANCED MODE')}</span><h2 id="research-desk-title" tabIndex={-1}>{say(l,'Mesa de investigación','Research desk')}</h2><p>{say(l,'Comprueba qué mueve el índice, compara series y pon explicaciones rivales a prueba.','Audit what drives the score, compare series and put competing explanations to the test.')}</p><SwitchReading locale={l} mode="simple"/></div>
   <div className="lab-coverage"><HomeCoveragePanel locale={l} coverage={homeCoverage(e,l)}/><small>{MODEL_VERSION}</small></div>
  </header>
  <nav className="lab-nav" aria-label={say(l,'Mesa de investigación','Research desk')}><a href="#laboratorio">{say(l,'Correlaciones','Correlations')}</a><a href="#replicar">{say(l,'Fórmulas y pesos','Formulas and weights')}</a><a href="#hipotesis">{say(l,'Teorías en contraste','Competing theories')}</a><a href="#observaciones">{say(l,'Datos y fuentes','Data and sources')}</a></nav>
  <StatusStrip locale={l} edition={e}/>
  {!e&&<p className="lab-note" role="status">{say(l,'No hay una edición verificada disponible para esta vista. Puedes auditar fórmulas y fuentes; los resultados empíricos quedan en blanco.','No verified edition is available in this view. You can audit formulas and sources; empirical results are withheld.')}</p>}
  <IndexReading locale={l} edition={e} historical={historical}/><ResearchPairLab locale={l} series={months}/>
  <section id="replicar" className="lab-section" aria-labelledby="calc-title">
   <header><span className="eyebrow">{say(l,'AUDITORÍA DEL MODELO','MODEL AUDIT')}</span><h2 id="calc-title">{say(l,'De diez señales a una puntuación','From ten signals to one score')}</h2><p>{say(l,'Se limita y redondea cada componente a 0–100. El compuesto es la media ponderada de las señales admitidas si representan al menos el 70 % del peso original.','Each component is bounded and rounded to 0–100. The composite is the weighted mean of admitted signals if they represent at least 70% of the original weight.')}</p></header>
   <p className="lab-equation"><code>S = round(Σ[wᵢ × sᵢ] / Σ[wᵢ])</code></p>
   <p>{say(l,'Ejemplo didáctico, no observado: si M2 crece un 4 % interanual, la señal de dinero da 50 + 6 × 4 = 74. Con todo el peso disponible, aporta 10,36 puntos (74 × 0,14) antes del redondeo final.','Illustrative, not observed: if M2 grows 4% year over year, the money signal gives 50 + 6 × 4 = 74. At full coverage it adds 10.36 points (74 × 0.14) before final rounding.')}</p>
   <div className="formula-grid">{Object.entries(WEIGHTS).map(([k,w])=>{
    const row=evidence.find(r=>r.key===k), admitted=row?.windowStatus==='verified'&&row.score!==null;
    return <article className="lab-formula" key={k}><h3>{signalNames[k][i]}</h3><span>{say(l,'Peso base','Base weight')} {num(l,w*100,0)} % {admitted&&row.points!=null?('· '+say(l,'Aporte','Contribution')+' '+num(l,row.points,2)) :''}</span><code>{formulaText(l,k)}</code>
    <p>{say(l,'Puntuación comprobada','Verified component')}: <strong>{num(l,admitted?row.score:null,0)}</strong></p>
    {admitted?<ul className="lab-inputs">{row.inputs.map(t=>{const input=traceTermDisplay(l,t,4);return input?<li key={t.name}>{input.label}: {input.value}<br/><small>{input.period}{input.note&&<><br/>{input.note}</>}</small></li>:null;})}</ul>:row&&<><p>{windowStatusText(l,row.windowStatus)}</p>{row.windowReasons.map(reason=>{const message=windowReasonText(l,reason);return message?<small key={reason}>{message}</small>:null;})}</>}
    <div className="lab-source-links">{k==='fiscalImpulse'&&admitted&&row.inputs[0]?.series==='treasuryDebt'?<a href="https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/debt-to-the-penny">{say(l,'Deuda diaria del Tesoro','Daily Treasury debt')}</a>:inputKeys[k].map(input=><a key={input} href={link(l,'signals',BY_KEY[input].slug)}>{BY_KEY[input].name[l]}</a>)}</div></article>;
   })}</div>
   <p><a href={link(l,'cycle')+'#market-reading'}>{say(l,'Ver trazas, cobertura y escenarios del modelo','See model traces, coverage and scenarios')}</a></p>
  </section>
  <section id="hipotesis" className="lab-section" aria-labelledby="theory-title">
   <header><span className="eyebrow">{say(l,'MECANISMO · CONTRASTE · LÍMITES','MECHANISM · TEST · LIMITS')}</span><h2 id="theory-title">{say(l,'Tres lecturas del ciclo, no tres predicciones','Three readings of the cycle, not three forecasts')}</h2><p>{say(l,'Las obras son de sus autores; las pruebas propuestas son de BrangeCycle. No atribuimos a nadie una opinión sobre los datos actuales.','The works are by their authors; the proposed checks are BrangeCycle’s. No opinion about current data is attributed to the authors.')}</p></header>
   <div className="lab-theory-grid">{lenses.map(x=><article className="lab-theory" key={x.name}><span>{x.name}</span><h3>{x.label[i]}</h3><dl><dt>{say(l,'Mecanismo','Mechanism')}</dt><dd>{x.mechanism[i]}</dd><dt>{say(l,'Qué examinar','What to examine')}</dt><dd>{x.examine[i]}</dd><dt>{say(l,'Qué debilitaría la lectura','What would weaken it')}</dt><dd>{x.weak[i]}</dd></dl><div className="lab-source-links">{x.series.map(k=><a href={link(l,'signals',BY_KEY[k].slug)} key={k}>{BY_KEY[k].name[l]}</a>)}</div><p><a href={x.url} target="_blank" rel="noopener noreferrer">{x.source}</a></p></article>)}</div>
  </section>
  <section id="observaciones" className="lab-section" aria-labelledby="board-title"><header><h2 id="board-title">{say(l,'Últimas observaciones de la edición','Latest observations in the edition')}</h2><p>{say(l,'No son cotizaciones en directo. Cada fila mantiene su fecha, unidad, proveedor y estado.','These are not live prices. Each row retains its own date, unit, provider and status.')}</p></header>
    <div tabIndex={0} role="region" aria-label={say(l,'Observaciones de la edición','Edition observations')} className="table-wrap">
      <table><thead><tr>{[say(l,'Serie','Series'),say(l,'Observación','Observation'),say(l,'Fecha','Date'),say(l,'Estado','Status'),say(l,'Fuente','Source')].map(col=><th key={col} scope="col">{col}</th>)}</tr></thead><tbody>{board.map(k=>{const s=BY_KEY[k], published=publicSeries(k), o=published?e?.observations[k]:undefined;return <tr key={k} data-observation-visibility={published?'public':'restricted'}><th scope="row"><a href={link(l,'signals',s.slug)}>{s.name[l]}</a></th><td>{o?.value==null?'—':`${num(l,o.value,3)} ${unitText(l,s.unit)}`}</td><td>{o?.value==null?'—':dateText(l,o?.observationDate)}</td><td>{published?stateText(l,o?.freshnessStatus??'UNAVAILABLE'):say(l,'No publicada en la beta','Not published in the beta')}</td><td><a href={o?.sourceUrl||s.sourceUrl} target="_blank" rel="noopener noreferrer">{o?.providerId||s.producer}</a></td></tr>;})}</tbody></table>
    </div>
    <p className="lab-source-links"><a href={link(l,'macro')}>{say(l,'Abrir el monitor completo','Open the full monitor')}</a><a href={link(l,'learn')+'#biblioteca'}>{say(l,'Consultar la biblioteca','Browse the library')}</a></p>
  </section>
  <p className="lab-note">{say(l,'Investigación educativa. Ni las correlaciones ni el índice son señales de inversión.','Educational research. Neither correlations nor the score are investment signals.')}</p>
 </div>;
}
