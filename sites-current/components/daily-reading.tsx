import {BY_KEY} from '../lib/economics/registry';
import type {Locale} from '../lib/economics/types';
import type {DailyReading,Move} from '../lib/daily-reading';
import {dateText,link,num,say,unitText} from '../lib/routes';
import {SwitchReading} from './reading-mode';

const narratives:Record<string,[string,string]>={
 dollar:['Un dólar más fuerte puede coincidir con menos apetito por activos de riesgo; uno más débil, con lo contrario. La relación con BTC no es fija.','A stronger dollar can coincide with weaker demand for risk assets, and a weaker dollar with the reverse. The BTC relationship is not fixed.'],
 treasury10y:['Los tipos a largo plazo pueden alterar el atractivo relativo de los activos. El movimiento de un bono no dice cómo reaccionó Bitcoin.','Long-term rates can change the relative appeal of assets. A bond move alone does not tell us how Bitcoin reacted.'],
 creditSpread:['El diferencial ayuda a observar si el mercado pide más o menos compensación por prestar. Es una señal de crédito, no una causa probada del precio de BTC.','The spread helps show whether investors demand more or less compensation to lend. It is a credit signal, not a proven driver of BTC.'],
 m2:['El M2 mide dinero amplio en EE. UU. Puede orientar una tesis de liquidez a medio plazo, no explicar por sí solo un movimiento diario de Bitcoin.','M2 measures broad money in the US. It can inform a medium-term liquidity hypothesis, not explain a daily Bitcoin move by itself.'],
};
const empty:Record<string,[[string,string],[string,string]]>={
 missing:[['No hay una edición propia verificable','No verifiable native edition'],['No atribuimos ningún movimiento a la macro hasta poder comprobar la edición guardada.','We make no macro attribution until the stored edition can be verified.']],
 partial:[['Aún no hay datos para una lectura completa','There is not enough data for a complete reading'],['Hay una edición guardada, pero le faltan señales para calcular el índice. No usamos esas ausencias para explicar qué hizo Bitcoin.','An edition is saved, but it lacks enough inputs to calculate the score. Missing data cannot explain what Bitcoin did.']],
 stale:[['La última edición es anterior','The latest edition is older'],['No presentamos datos anteriores como una lectura de hoy. Las fechas siguen disponibles para consulta.','We do not present older data as today’s reading. The dates remain available for reference.']],
 baseline:[['Ya hay una edición de referencia','A baseline edition is ready'],['Falta una segunda edición compatible para afirmar qué cambió.','A second compatible edition is needed to say what changed.']],
 quiet:[['No se verificaron cambios materiales','No material changes verified'],['Las señales comparables no cruzaron sus umbrales de cambio. Comprobar el dato no significa que se haya publicado uno nuevo.','Comparable indicators did not cross their change thresholds. Checking a figure does not mean a new one was released.']],
 'not-comparable':[['No hay señales comparables entre ediciones','No comparable signals across editions'],['No interpretamos como tendencia un cambio de fuente o un dato que no se pudo comprobar.','A source change or an unverified observation is not interpreted as a trend.']],
};
function value(l:Locale,m:Move){
 const d=BY_KEY[m.key];const u=m.unit==='percent'?'%':d.unit==='%'?say(l,'p. p.','pp'):unitText(l,d.unit);
 return `${m.delta>0?'+':''}${num(l,m.delta,2)} ${u}`;
}
function sourceName(l:Locale,m:Move){
 const d=BY_KEY[m.key];
 if(m.source==='api'||m.source==='csv')return 'FRED · '+d.id;
 if(m.source==='eia')return 'EIA · RWTC';
 if(m.source==='cboe')return 'Cboe · '+d.id;
 if(m.source==='dbnomics')return 'DBnomics · '+d.name[l];
 if(m.source==='bls')return 'BLS · '+d.name[l];
 if(m.source==='fred-derived')return 'FRED · DBAA − DGS10';
 return d.producer;
}
export function DailyReadingPanel({locale:l,reading:r,advanced=false,controls,pending=false}:{locale:Locale;reading:DailyReading;advanced?:boolean;controls?:React.ReactNode;pending?:boolean}){
 const lead=r.lead,alt=r.opposition,copy=empty[r.state]??empty.missing;
 const versionable=lead&&!lead.revision;
 const thesis=versionable?narratives[lead.key]:null;
 const sameDirection=alt&&lead;
 return <section id="changes" className="daily-brief" aria-labelledby="daily-brief-title" data-brief-state={r.state}>
  <header className="daily-brief-head"><div><p className="eyebrow">{say(l,advanced?'BRANGECYCLE · EVIDENCIA':'BRANGECYCLE · EN 60 SEGUNDOS',advanced?'BRANGECYCLE · EVIDENCE':'BRANGECYCLE · IN 60 SECONDS')}</p><h2 id="daily-brief-title" tabIndex={-1}>{say(l,'Lo que cambió','What changed')}</h2></div>
  {r.at&&<p className="daily-brief-date">{say(l,'Edición guardada','Saved edition')} <time dateTime={r.at}>{dateText(l,r.at,true)}</time> · {say(l,'hora de Madrid','Madrid time')}</p>}</header>
  {r.verification?.outcome==='unchanged'&&r.verification.checkedAt!==r.at&&<p className="daily-brief-date" data-verified-unchanged="true">{say(l,'Última comprobación sin cambios','Latest check unchanged')}: <time dateTime={r.verification.checkedAt}>{dateText(l,r.verification.checkedAt,true)}</time>. {say(l,'La comparación utiliza la edición anterior guardada, no un movimiento nuevo de hoy.','The comparison uses the previously saved edition, not a new move today.')}</p>}
  {controls}
  {!pending&&<>
  {!controls&&r.baselineAt&&<p className="daily-brief-date daily-brief-baseline">{say(l,'Comparada con la edición del','Compared with the edition from')} <time dateTime={r.baselineAt}>{dateText(l,r.baselineAt,true)}</time> · {say(l,'hora de Madrid','Madrid time')}</p>}
  {lead?<dl className="daily-brief-grid">
   <div><dt>{say(l,'Qué observamos','What we observed')}</dt><dd><strong>{BY_KEY[lead.key].name[l]} · {value(l,lead)}</strong><small>{lead.revision?say(l,'Revisión del dato','Revision to the observation'):say(l,'Variación entre observaciones','Change across observations')} · <time dateTime={lead.after.date}>{dateText(l,lead.after.date)}</time></small></dd></div>
   <div><dt>{say(l,'Qué explicación encaja','Which explanation fits')}</dt><dd>{thesis?say(l,...thesis):lead.revision?say(l,'Se revisó un dato de un periodo anterior. No es un cambio nuevo en ese mercado.','A figure for an earlier period was revised. This is not a new market move.'):say(l,'Hay un cambio medible. Esta comparación no permite atribuirle un efecto sobre Bitcoin.','The change is measurable, but this comparison cannot attribute a Bitcoin move to it.')}</dd></div>
   <div><dt>{say(l,'Qué debilita esa lectura','What challenges that reading')}</dt><dd>{sameDirection?say(l,`BTC también se movió en la misma dirección (${value(l,alt)}) en esas fechas. No encaja con una relación inversa simple.`,`BTC moved in the same direction (${value(l,alt)}) on those dates. That does not fit a simple inverse relationship.`):say(l,'No hay un contraejemplo comparable verificado en esta edición. Eso no confirma la hipótesis ni convierte correlación en causa.','There is no verified, comparable counterexample in this edition. That does not establish the hypothesis or turn correlation into a cause.')}</dd></div>
  </dl>:<div className="daily-brief-empty"><h3>{r.state==='quiet'?(r.moves.length?say(l,'Sin cambios materiales en '+r.moves.length+' indicadores comparados','No material changes in '+r.moves.length+' compared indicators'):say(l,'No hay indicadores comparables','No comparable indicators')):say(l,...copy[0])}</h3><p>{r.state==='quiet'?say(l,'Esta comparación solo abarca los indicadores comparables del resumen, no todas las series publicadas. Una puntuación igual no implica que todos sus componentes sean iguales.','This comparison covers only comparable indicators in the brief, not all published series. An unchanged score does not imply all components are unchanged.'):say(l,...copy[1])}</p></div>}
  {advanced&&<div className="daily-brief-proof">
    {lead&&<><h3>{say(l,'Datos para reproducir la lectura','Data to reproduce this reading')}</h3><p>{say(l,'Comparamos la última observación de cada edición, de la misma fuente. Los umbrales separan movimientos materiales de ruido según cada serie.','We compare the latest observation in each edition from the same source. Each series has its own material-change threshold.')}</p>
    <ul className="daily-brief-moves">{[lead,...r.moves.filter(m=>m.key!==lead.key&&m.delta!==0)].slice(0,5).map(m=><li key={m.key}><a href={link(l,'signals',BY_KEY[m.key].slug)}>{BY_KEY[m.key].name[l]}</a><span>{num(l,m.before.value)} ({dateText(l,m.before.date)}) → {num(l,m.after.value)} ({dateText(l,m.after.date)}) · {value(l,m)} · {sourceName(l,m)}</span></li>)}</ul>
    <p>{say(l,'Fórmulas: variación relativa = (actual ÷ anterior − 1) × 100; variación absoluta = actual − anterior. Son observaciones, no señales de inversión.','Formulas: relative change = (new ÷ prior − 1) × 100; absolute change = new − prior. These are observations, not trading signals.')}</p></>}
    <details className="daily-brief-test"><summary>{say(l,'Hipótesis en preparación: BTC y M2 de EE. UU.','Proposed test: BTC and US M2')}</summary><p>{say(l,'Aún no ejecutada. Comparar si M2 mejora una referencia sin M2 en meses posteriores, con el desfase fijado antes, usando solo publicaciones disponibles en cada fecha. Si no mejora, la hipótesis no recibe apoyo. El laboratorio actual mide asociación, no predicción.','Not run yet. Test whether M2 improves on a baseline without M2 in later months. Fix the lag first and only use data published by each date. If it does not improve the baseline, the hypothesis is not supported. The current lab measures association, not prediction.')}</p><a href="#laboratorio">{say(l,'Ver laboratorio de correlaciones','Open correlation lab')}</a></details>
  </div>}
  <footer className="daily-brief-actions">{!advanced&&<SwitchReading locale={l} mode="advanced" targetId="daily-brief-title" label={say(l,'Ver evidencia','See the evidence')}/>}<a href={link(l,'briefs')+'#changes'}>{say(l,'Historial de cambios','Change archive')}</a><a href={link(l,'macro')}>{say(l,'Monitor macro','Macro monitor')}</a></footer>
 </>}
 </section>;
}
