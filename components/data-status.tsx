import {SERIES} from '../lib/economics/registry';
import {comparisonReason,lastJobSummary,verificationRecency} from '../lib/operations';
import type {LatestJob,JobHistoryRow,EditionHistoryRow} from '../lib/operations';
import type {Edition,Locale,ProviderCheck,ChangeEvent} from '../lib/economics/types';
import {say,dateText,link,stateText} from '../lib/routes';

type Props={locale:Locale;edition:Edition|null;run:LatestJob|null;runs:JobHistoryRow[];editions:EditionHistoryRow[];checks:ProviderCheck[];events:ChangeEvent[];now:number;historyUnavailable?:boolean};
const label=(l:Locale,state:string|null)=>{
 const names:Record<string,[string,string]>={COMPLETED:['Completada','Completed'],DEGRADED:['Parcial','Degraded'],FAILED:['Fallida','Failed'],RUNNING:['En proceso','Running']};
 return state&&names[state]?names[state][l==='es'?0:1]:say(l,'Sin resultado verificable','No verified outcome');
};
const frequency=(l:Locale,f:string)=>f==='daily'?say(l,'Diaria','Daily'):f==='monthly'?say(l,'Mensual','Monthly'):f==='quarterly'?say(l,'Trimestral','Quarterly'):f;
function explanation(l:Locale,code:ReturnType<typeof comparisonReason>){
 switch(code){
  case 'NO_EDITION':return say(l,'Todavía no existe una primera edición válida para comparar.','No validated initial edition is available yet.');
  case 'BASELINE_ONLY':return say(l,'Sólo existe una edición guardada: es el punto de partida. Puedes comparar las observaciones históricas dentro de cada serie aunque no haya otra edición.','Only one edition exists: it is the baseline. Historical observations within each series can still be compared.');
  case 'NO_RECENT_VERIFICATION':return say(l,'No hay eventos registrados y la última verificación completa no es reciente. No podemos asegurar que las fuentes no hayan cambiado.','No events are recorded and there is no recent fully successful check. We cannot claim that sources are unchanged.');
  case 'UNCHANGED':return say(l,'Hay más de una edición, pero no hay nuevos eventos económicos registrados en el historial disponible.','More than one edition exists, but no additional economic events are recorded in the available history.');
  case 'EVENTS':return say(l,'Existen cambios verificados. Consulta la comparación y las fuentes en Análisis.','Verified changes are available. Review comparisons and their sources in Briefs.');
 }
}
function summary(l:Locale,run:LatestJob|null){
 if(!run)return say(l,'No hay comprobaciones completadas registradas. No podemos afirmar que el sistema esté recopilando datos.','There are no recorded completed checks, so data collection cannot be confirmed.');
 if(run.status==='FAILED')return say(l,'La última comprobación falló. Conservamos las observaciones anteriores sin presentarlas como nuevas.','The latest check failed. Earlier observations are kept without presenting them as new.');
 if(run.status==='DEGRADED')return say(l,'La última comprobación fue parcial: una o más fuentes no pudieron verificarse completamente.','The latest check was partial: one or more sources could not be fully verified.');
 if(run.status==='COMPLETED'&&(!run.upstream_requests||!run.snapshot_id))return say(l,'La ejecución terminó, pero no existe evidencia suficiente de consultas a proveedores y una edición persistida. No se acredita una verificación completa.','The job finished, but there is insufficient evidence of upstream requests and a persisted edition. A full source verification is not established.');
 if(run.status==='COMPLETED'&&lastJobSummary(run).unchanged)return say(l,'Las fuentes se comprobaron y no hubo novedades que requirieran una nueva edición. La comprobación sí quedó guardada.','Sources were checked and no change required a new edition. The verification itself was saved.');
 if(run.status==='COMPLETED')return say(l,'Hay una comprobación completada. La fecha de la última edición económica es un dato diferente.','A completed check is stored. The latest economic edition has its own separate date.');
 return say(l,'Consulta el resultado de la última ejecución antes de interpretar los datos.','Check the latest job outcome before interpreting these observations.');
}

export function DataStatus({locale:l,edition,run,runs,editions,checks,events,now,historyUnavailable=false}:Props){
 const verifiedAt=run?.last_verified_at??null;
 const recency=verificationRecency(verifiedAt,now);
 const reason=historyUnavailable?null:comparisonReason({editionCount:editions.length,eventCount:events.length,lastVerifiedAt:verifiedAt,now});
 const lastEvent=events[0]??null;
 const detail=lastJobSummary(run);
 const facts=[
  [say(l,'Actualización automática','Automatic updates'),say(l,'Desactivada por límite de tareas','Disabled by task limit')],
  [say(l,'Última ejecución terminada','Last finished run'),dateText(l,run?.completed_at,true)+' · '+label(l,run?.status??null)],
  [say(l,'Última verificación completa','Last fully successful check'),dateText(l,verifiedAt,true)+' · '+(recency==='RECENT'?say(l,'Reciente','Recent'):recency==='WARNING'?say(l,'Próxima a vencer','Due soon'):recency==='OVERDUE'?say(l,'Atrasada','Overdue'):say(l,'Sin éxito verificable','No verified success'))],
  [say(l,'Última edición guardada','Last saved edition'),dateText(l,edition?.committedAt,true)],
  [say(l,'Fecha asociada al último evento','Date associated with last event'),lastEvent?dateText(l,lastEvent.date):say(l,'Ninguno registrado','None recorded')],
  [say(l,'Próximo chequeo automático','Next automatic check'),say(l,'No está programado; las 12:00 son sólo el horario propuesto','Not scheduled; 12:00 is only the proposed time')]
 ];
 return <div className="data-operations">
  <section className="section" aria-labelledby="data-status-summary">
   <span className="eyebrow">{say(l,'COMPROBACIONES REALES · NO SIMULADAS','REAL CHECKS · NO SIMULATION')}</span>
   <h2 id="data-status-summary">{say(l,'¿Está funcionando la recopilación?','Is data collection running?')}</h2>
   <p className="notice" role="status">{historyUnavailable&&say(l,'El historial de D1 no está disponible; los datos ausentes no significan que nunca se hayan guardado. ','The D1 history is unavailable; missing records do not mean none were ever saved. ')}{historyUnavailable&&!run?say(l,'No se ha podido determinar el estado de las verificaciones.','The verification status could not be determined.'):summary(l,run)} {recency==='OVERDUE'&&say(l,'La última verificación completa supera las 24 horas.','The last complete verification is over 24 hours old.')}</p>
   <dl className="operations-facts">{facts.map(([term,value])=><div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
   {runs.some(r=>r.status==='RUNNING'&&!r.completed_at)&&<p className="notice">{say(l,'Existe una ejecución registrada como RUNNING; no se puede asegurar que siga activa.','A run is recorded as RUNNING, but it may no longer be active.')}</p>}
   <p className="muted">{say(l,'Una comprobación satisfactoria no significa que el organismo haya publicado un dato nuevo. No creamos ediciones ficticias para llenar el historial.','A successful check does not mean the original publisher released a new observation. We do not create fake editions to fill the archive.')}</p>
  </section>
  <section className="section" aria-labelledby="data-status-comparisons">
   <h2 id="data-status-comparisons">{say(l,'¿Por qué no hay comparaciones nuevas?','Why are there no new comparisons?')}</h2>
   <p>{historyUnavailable?say(l,'No se puede determinar el motivo hasta recuperar la lectura del historial D1.','The cause cannot be determined until D1 history reads recover.'):explanation(l,reason!)}</p>
   <p className="muted">{say(l,'Comprobar una fuente, guardar una edición y registrar una novedad son operaciones diferentes.','Checking a source, saving an edition and recording an economic change are separate operations.')}</p>
   <div className="actions"><a className="button secondary" href={link(l,'briefs')+'#changes'}>{say(l,'Historial de cambios','Change history')} ↗</a><a className="button secondary" href={link(l,'signals')}>{say(l,'Series históricas','Historical series')} ↗</a></div>
  </section>
  <section className="reading section" aria-labelledby="data-status-how">
   <h2 id="data-status-how">{say(l,'Cómo funciona BrangeCycle','How BrangeCycle works')}</h2>
   <ol>
    <li><strong>{say(l,'Consultar','Fetch')}</strong> — {say(l,'Un job protegido contacta a proveedores económicos. Abrir esta página no solicita datos nuevos a esos proveedores.','A protected job contacts economic providers. Opening this page does not fetch fresh upstream data.')}</li>
    <li><strong>{say(l,'Validar','Validate')}</strong> — {say(l,'Se verifican unidades, fechas y consistencia; los fallos quedan registrados.','Units, dates and consistency are checked; failures are recorded.')}</li>
    <li><strong>{say(l,'Guardar','Store')}</strong> — {say(l,'Cloudflare D1 conserva las ejecuciones y comprobaciones, incluso si la edición no cambia.','Cloudflare D1 stores runs and checks, even when the edition does not change.')}</li>
    <li><strong>{say(l,'Comparar','Compare')}</strong> — {say(l,'La web lee las ediciones guardadas y distingue novedades, revisiones y cambios metodológicos.','The Site reads saved editions and distinguishes new observations, revisions and methodology changes.')}</li>
   </ol>
   <details><summary>{say(l,'¿Dónde quedan almacenados los datos?','Where are data stored?')}</summary><p>{say(l,'Cloudflare D1 es la base privada e independiente de BrangeCycle. GitHub guarda código y pruebas, no sustituye la base de datos.','Cloudflare D1 is BrangeCycle’s separate private database. GitHub stores source and tests, not the live database.')}</p><p><code>job_runs</code>, <code>provider_checks</code>, <code>editions</code>, <code>latest_pointer</code>, <code>observation_vintages</code>, <code>change_events</code>, <code>bitcoin_quotes</code>, <code>brief_revisions</code>, <code>job_leases</code>.</p></details>
   <details><summary>{say(l,'¿Hace demasiadas peticiones?','Does it make too many requests?')}</summary><p>{say(l,'El límite del código revisado es de 32 intentos a proveedores por trabajo macro; las visitas habituales leen D1 con caché y no ejecutan la ingesta. No hay coste real de hosting verificado para mostrar.','The reviewed code allows 32 upstream request attempts per macro job. Normal visits read cached D1 records and do not trigger ingestion. Actual hosting costs have not been verified.')}</p><p>{say(l,'Última ejecución:','Latest run:')} <strong>{run?.upstream_requests??'—'}</strong> {say(l,'peticiones;','requests;')} <strong>{detail.providerCount??'—'}</strong> {say(l,'registros de comprobación;','check records;')} <strong>{detail.failedCount??'—'}</strong> {say(l,'fallidos.','failed.')}</p></details>
  </section>
  <section className="section" aria-labelledby="data-status-history">
   <h2 id="data-status-history">{say(l,'Comprobaciones registradas','Recorded source checks')}</h2>
   {runs.length?<div className="table-wrap" role="region" tabIndex={0} aria-label={say(l,'Historial de ejecuciones','Run history')}><table><thead><tr><th>{say(l,'Inicio','Started')}</th><th>{say(l,'Estado','Outcome')}</th><th>{say(l,'Peticiones','Requests')}</th><th>{say(l,'Edición','Edition')}</th></tr></thead><tbody>{runs.map(r=><tr key={r.id}><td>{dateText(l,r.started_at,true)}</td><td>{label(l,r.status)}{r.status==='COMPLETED'&&lastJobSummary(r).unchanged?' · '+say(l,'Sin cambios','No changes'):''}</td><td>{r.upstream_requests}</td><td>{r.snapshot_id?<a href={'/api/snapshots/'+encodeURIComponent(r.snapshot_id)}>{r.snapshot_id.slice(0,13)}…</a>:'—'}</td></tr>)}</tbody></table></div>:<p className="notice">{historyUnavailable?say(l,'No se ha podido consultar el historial de ejecuciones.','Run history could not be read.'):say(l,'No se han guardado ejecuciones.','No runs are stored.')}</p>}
   <h2>{say(l,'Ediciones guardadas','Saved editions')}</h2>
   {editions.length?<div className="table-wrap" role="region" tabIndex={0} aria-label={say(l,'Ediciones guardadas','Saved editions')}><table><thead><tr><th>{say(l,'Guardada','Committed')}</th><th>{say(l,'ID','ID')}</th><th>{say(l,'Estado','Stored status')}</th></tr></thead><tbody>{editions.map(e=><tr key={e.id}><td>{dateText(l,e.committed_at,true)}</td><td><a href={'/api/snapshots/'+encodeURIComponent(e.id)}>{e.id.slice(0,16)}…</a></td><td>{stateText(l,e.status)}</td></tr>)}</tbody></table></div>:<p className="notice">{historyUnavailable?say(l,'No se ha podido consultar el historial de ediciones.','Edition history could not be read.'):say(l,'Todavía no hay ediciones.','There are no saved editions yet.')}</p>}
   <p className="muted">{say(l,'Estas tablas muestran sólo las entradas recientes, no el historial completo.','These tables show recent entries only, not the full archive.')}</p>
  </section>
  <section className="section" aria-labelledby="data-status-series">
   <h2 id="data-status-series">{say(l,'Estado de las veinte series','Status of the twenty series')}</h2>
   <p>{say(l,'Una observación mensual puede continuar siendo válida sin cambiar hoy. La fecha de observación es distinta de la de comprobación.','A monthly observation can remain valid without changing today. The observation date is different from the check date.')}</p>
   <div className="table-wrap" role="region" tabIndex={0} aria-label={say(l,'Estado de indicadores','Indicator status')}><table><thead><tr><th>{say(l,'Indicador','Indicator')}</th><th>{say(l,'Frecuencia','Frequency')}</th><th>{say(l,'Observación','Observation')}</th><th>{say(l,'Comprobación de serie','Series check')}</th><th>{say(l,'Estado','Status')}</th></tr></thead><tbody>{SERIES.map(d=>{
    const o=edition?.observations[d.key],check=checks.find(c=>c.providerId==='observation:'+d.key);
    return <tr key={d.key}><th scope="row"><a href={link(l,'signals',d.slug)}>{d.name[l]}</a></th><td>{frequency(l,d.frequency)}</td><td>{dateText(l,o?.observationDate)}</td><td>{check?dateText(l,check.checkedAt,true)+' · '+(check.success?say(l,'Válida','Valid'):say(l,'Error','Error')):'—'}</td><td>{stateText(l,o?.freshnessStatus??'UNAVAILABLE')}<details><summary>{say(l,'Detalle','Details')}</summary><p>{say(l,'Distribuidor:','Provider:')} <code>{o?.providerId??'—'}</code> · <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer">{d.producer} ↗</a></p><p>{say(l,'Último éxito de la serie:','Latest verified series check:')} {dateText(l,o?.lastSuccessfulCheckAt,true)}. {say(l,'Respaldo:','Fallback:')} {o?.fallbackRole??'—'}. {say(l,'Error:','Error:')} {check?.errorCode??o?.errorCode??'—'}.</p></details></td></tr>;
   })}</tbody></table></div>
   <p><a href="/api/health">{say(l,'Abrir diagnóstico técnico JSON','Open technical JSON diagnostics')} ↗</a></p>
  </section>
 </div>;
}
