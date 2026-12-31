import {SERIES} from '../lib/economics/registry';
import type {Edition,Locale,Point} from '../lib/economics/types';
import {publicSeries} from '../lib/public-release';
import {dateText,link,num,say,unitText} from '../lib/routes';

type CatalogState='restricted'|'missing'|'stale'|'retained'|'available';
const CATALOG_STATES:readonly CatalogState[]=['available','stale','retained','missing','restricted'];
type PublicValues={latest:Record<string,Point|null>;freshness:readonly {key:string;status:string;error:string|null}[]};
export function RestrictedSeriesNotice({locale:l,sourceUrl,bitcoin=false}:{locale:Locale;sourceUrl:string;bitcoin?:boolean}){
 return <aside className="reading notice"><strong>{say(l,'No publicada en la beta','Not published in the beta')}</strong>
  <p>{bitcoin?say(l,'La cotización y el histórico diario son distintos. La referencia de CoinLore está en Bitcoin. El histórico de Blockchain.com se consulta en origen.','The CoinLore reference is on the Bitcoin page. The separate daily history is available at Blockchain.com.'):say(l,'Esta serie se identifica aquí, pero sus cifras no se redistribuyen mientras se revisan los permisos.','This series is documented here, but its values are not redistributed while permissions are reviewed.')}</p>
  <a href={sourceUrl}>{say(l,'Consultar la fuente original','Check the original source')}</a>
 </aside>;
}

export function SeriesAvailability({locale:l,edition,macro}:{locale:Locale;edition?:Edition|null;macro?:PublicValues|null}){
 const rows=SERIES.map<{d:(typeof SERIES)[number];state:CatalogState;value:number|null;period:string|null}>(d=>{
  if(!publicSeries(d.key))return {d,state:'restricted',value:null,period:null};
  const o=edition?.observations[d.key],pt=macro?.latest[d.key];
  const f=macro?.freshness.find(x=>x.key===d.key);
  const value=typeof pt?.value==='number'?pt.value:o?.value;
  if(typeof value!=='number'||!Number.isFinite(value))return {d,state:'missing',value:null,period:null};
  const date=pt?.date??o?.observationDate;
  const month=d.frequency==='monthly'&&date;
  const quarter=d.frequency==='quarterly'&&date;
  const period=month?date.slice(0,7):quarter?`${date.slice(0,4)} · ${l==='es'?'T':'Q'}${Math.ceil(Number(date.slice(5,7))/3)}`:dateText(l,date);
  const stale=f?.status==='stale'||o?.freshnessStatus==='STALE';
  const retained=!!f?.error||f?.status==='last-known-good'||o?.freshnessStatus==='OLD'||o?.fallbackRole==='LAST_KNOWN_GOOD';
  return {d,state:stale?'stale':retained?'retained':'available',value,period};
 });
 const copy:Record<CatalogState,[string,string]>={restricted:['No publicada en la beta','Not published in the beta'],missing:['Sin dato guardado','No saved observation'],stale:['Dato fuera de plazo','Stale observation'],retained:['Dato válido conservado','Retained valid observation'],available:['Dato disponible','Observation available']};
 const counts=Object.fromEntries(CATALOG_STATES.map(state=>[state,rows.filter(row=>row.state===state).length])) as Record<CatalogState,number>;
 const first=['bitcoin','federalDebt','debtToGdp','gold','sp500','vix','creditSpread'];
 const rank=(k:string)=>first.includes(k)?first.indexOf(k):-1+first.length+1;
 rows.sort((a,b)=>rank(a.d.key)-rank(b.d.key));
 return <section id="todas-las-series" className="reading series-availability" aria-labelledby="all-series-title">
  <h2 id="all-series-title">{say(l,'Todas las series','All series')}</h2>
  <p>{say(l,`${rows.length} series catalogadas · ${rows.filter(r=>r.value!==null).length} con dato visible. Si falta un dato o no se publica en la beta, puedes ir a su fuente.`,`${rows.length} catalogued series · ${rows.filter(r=>r.value!==null).length} with visible data. If a value is missing or not published in the beta, you can go to its source.`)}</p>
  <dl className="series-summary" aria-label={say(l,'Resumen del estado de las series','Series status summary')}>
   {CATALOG_STATES.map(state=><div key={state} data-catalog-category={state}><dt>{say(l,copy[state][0],copy[state][1])}</dt><dd>{counts[state]}</dd></div>)}
  </dl>
  <p>{say(l,'Estos recuentos clasifican las series por estado, no el peso del índice. Las series no publicadas se excluyen por política de redistribución, no por un fallo de la fuente.','These counts classify series by status, not index weight. Unpublished series are excluded by redistribution policy, not because a source failed.')}</p>
  <p data-series-legend>{say(l,'Conservado: se muestra el último dato válido disponible. Fuera de plazo: se ha superado el límite de antigüedad de esa frecuencia; prevalece aunque sea un dato conservado. Sin dato guardado: no se muestra ningún valor.','Retained: the last valid available observation is shown. Stale: the age limit for its frequency has passed; this state takes precedence even for a retained observation. No saved observation: no value is shown.')}</p>
  <a className="series-summary-link" href={link(l,'cycle')}>{say(l,'Ver el peso y los componentes del índice','See index weight and components')}</a>
  <ul>{rows.map(({d,state,value,period})=><li key={d.key} data-series={d.key} data-series-state={state}>
   <a className="series-title" href={link(l,'signals',d.slug)}>{d.name[l]}</a>
   <span className="badge">{say(l,copy[state][0],copy[state][1])}</span>
   <small data-series-frequency={d.frequency}>{say(l,'Frecuencia','Frequency')}: {({daily:say(l,'Diaria','Daily'),monthly:say(l,'Mensual','Monthly'),quarterly:say(l,'Trimestral','Quarterly'),intraday:say(l,'Intradía','Intraday')})[d.frequency]}</small>
   {value!==null&&<span><strong>{num(l,value)}</strong> {unitText(l,d.unit)}{period&&<> · {period}</>}</span>}
   <a href={d.sourceUrl} aria-label={say(l,`Fuente original: ${d.name.es}`,`Original source: ${d.name.en}`)}>{say(l,'Fuente original','Original source')}</a>
  </li>)}</ul>
 </section>;
}
