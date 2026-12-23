import type {Locale} from '../lib/economics/types';
import {DepthPanel} from './reading-mode';
import {say,link} from '../lib/routes';
export const FEATURES:Record<string,[string,string,string]>={home:['Localiza lo que cambió y comprueba cuándo se revisaron las fuentes.','Find what changed and check when sources were verified.','status'],cycle:['Inspecciona cómo diez señales ponderadas forman un índice experimental; no es una probabilidad ni una predicción.','Inspect how ten weighted signals form an experimental index; it is neither a probability nor a prediction.','method'],signals:['Busca un indicador, compara fechas y abre su serie original; basta una edición para explorar su historia.','Find an indicator, compare dates and open its original series; one edition is enough to explore its history.','sources'],bitcoin:['Explora las reglas de Bitcoin y consulta las fuentes externas de precios y datos de red.','Explore Bitcoin’s rules and external sources for prices and network data.','signals'],briefs:['Los artículos requieren revisión editorial; el archivo de cambios registra diferencias verificadas sin aprobar artículos automáticamente.','Articles require editorial review; the change archive records verified differences without automatically approving articles.','learn'],radar:['Guarda hasta seis señales y una edición de referencia en este navegador; después compara lo ocurrido desde ella.','Save up to six signals and a baseline edition in this browser; then compare changes since that edition.','status'],learn:['Aprende con dos recorridos, practica preguntas y contrasta los conceptos con datos y fuentes.','Follow two learning tracks, practise questions and compare concepts against data and sources.','signals'],method:['Reproduce pesos, fórmulas y límites del índice antes de interpretarlo.','Reproduce the index weights, formulas and limitations before interpreting it.','cycle'],sources:['Encuentra al productor de cada serie, su frecuencia y sus restricciones de reutilización.','Find each series producer, frequency and reuse restrictions.','status'],privacy:['Conoce qué preferencias quedan solo en tu navegador y cómo restablecerlas.','Understand which preferences remain in your browser and how to reset them.','radar'],about:['Conoce el proyecto independiente y los límites de lo que afirma.','Learn about the independent project and the limits of its claims.','method']};
export function FeatureHelp({locale:l,page}:{locale:Locale;page:string}){const f=FEATURES[page];if(!f)return null;return <DepthPanel className="feature-help" title={say(l,'¿Para qué sirve esta sección?','What is this section for?')}><p>{say(l,f[0],f[1])}</p><a href={link(l,f[2])}>{say(l,'Siguiente paso','Next step')} ↗</a> · <a href={link(l,'status')+'#how-it-works'}>{say(l,'Cómo llegan los datos','How data arrives')}</a> · <a href={link(l,'status')+'#glossary'}>{say(l,'Glosario','Glossary')}</a></DepthPanel>;}
const TERMS=[
 ['Snapshot / edición','Copia inmutable de datos y modelo guardada cuando hay diferencias verificadas.','Immutable copy of data and model saved when verified differences exist.'],
 ['Observación / Observation','Valor de una serie referido a una fecha o periodo; no es la hora de descarga.','Series value for a date or period; not its download time.'],
 ['Revisión / Revision','El proveedor cambia un valor de un periodo anterior. Conservamos el antes, el después y la detección.','The provider changes a past period value. Before, after and detection are retained.'],
 ['Comparación / Comparison','Puede ser entre fechas de una serie, entre ediciones, o desde tu referencia local; son operaciones distintas.','Can compare dates within a series, editions, or your local baseline; these are different operations.'],
 ['Provisional','Índice calculado con parte de las entradas; no indica certeza.','Index calculated from partial inputs; not a measure of certainty.'],
 ['Cobertura / Coverage','Entradas y peso original que pueden utilizarse. El peso disponible no es confianza estadística.','Usable inputs and original weight. Available weight is not statistical confidence.'],
 ['Dato antiguo / Stale','Observación fuera del umbral documentado de su frecuencia; distinto de una comprobación atrasada.','Observation outside its documented frequency threshold; different from an overdue check.'],
 ['Proveedor / Provider','Servicio del que se obtiene la observación; puede redistribuir datos de otro productor.','Service supplying an observation; may redistribute another producer’s data.'],
 ['Respaldo / Fallback','Fuente equivalente o último dato conocido, identificado; no es un valor inventado.','Equivalent source or labelled last-known-good value; not an invented value.'],
 ['Señal / Signal','Transformación definida de uno o varios indicadores; su puntuación no es un hecho económico independiente.','Defined transformation of indicators; its score is not an independent economic fact.'],
 ['Pilar / Domain','Agrupación analítica de señales relacionadas.','Analytical grouping of related signals.'],
 ['Régimen / Model regime','Etiqueta experimental asignada por reglas del modelo; no diagnóstico oficial.','Experimental label assigned by model rules; not an official diagnosis.'],
 ['Change Intelligence','Archivo de diferencias verificadas y sus fuentes; no implica un artículo revisado.','Archive of verified differences and sources; not necessarily a reviewed article.'],
 ['Referencia Radar / Radar baseline','Edición que eliges guardar localmente para futuras comparaciones. Otro navegador no la conoce.','Edition you explicitly save locally for later comparisons. Another browser does not know it.'],
 ['Correlación / Correlation','Relación estadística en una ventana definida; no demuestra causalidad ni predice por sí sola.','Statistical relationship over a defined window; does not establish causation or predict on its own.']
];
export function Glossary({locale:l}:{locale:Locale}){return <section className="reading section" id="glossary"><h2>{say(l,'Glosario breve','Short glossary')}</h2><dl>{TERMS.map(([term,es,en])=><div key={term}><dt><strong>{term}</strong></dt><dd>{say(l,es,en)}</dd></div>)}</dl></section>;}

export function PublicDataGuide({locale:l}:{locale:Locale}){
 return <>
  <section className="reading section" id="how-it-works">
   <h2>{say(l,'Cómo llegan los datos','How data arrives')}</h2>
   <ol>
    <li>{say(l,'El servidor consulta las fuentes. Cada serie conserva la fecha de la observación y su propia frecuencia de publicación.','The server checks the sources. Each series retains its observation date and release frequency.')}</li>
    <li>{say(l,'Una comprobación puede confirmar los datos anteriores. La hora de consulta y la fecha de la edición guardada pueden ser distintas.','A check may confirm previous observations. The check time and the date of the saved edition can differ.')}</li>
    <li>{say(l,'La beta recalcula el índice con las series autorizadas. Si las señales verificadas cubren menos del 70 % del peso, se retiene la puntuación.','The beta recalculates the score from approved series. The score is withheld when verified signals cover less than 70% of the weight.')}</li>
   </ol>
   <a href={link(l,'sources')}>{say(l,'Consultar las fuentes','Review sources')}</a>
  </section>
  <Glossary locale={l}/>
 </>;
}
