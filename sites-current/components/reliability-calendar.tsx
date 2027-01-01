import type {Reliability} from '../lib/public-reliability';
import type {Locale} from '../lib/economics/types';
import {dateText,say} from '../lib/routes';

const labels={
 published:['Edición publicada','Edition published'],unchanged:['Sin cambios, comprobada','Unchanged, verified'],
 incomplete:['Intento sin cierre verificado','Attempt without verified completion'],
 'no-record':['Sin registro verificable','No verifiable record'],pending:['Ventana abierta','Window open'],
} as const;
const shortLabels={
 published:['Publicada','Published'],unchanged:['Sin cambios','Unchanged'],
 incomplete:['Sin cierre','Incomplete'],'no-record':['Sin registro','No record'],pending:['Abierta','Open'],
} as const;

export function ReliabilityCalendar({locale:l,data:r}:{locale:Locale;data:Reliability|null}){
 return <section id="reliability" className="reading reliability-calendar" aria-labelledby="reliability-title">
  <h2 id="reliability-title">{say(l,'Fiabilidad de los últimos 28 días','Reliability over the last 28 days')}</h2>
  {!r?<p role="status">{say(l,'El registro no se pudo leer de forma completa. No interpretamos un error de lectura como un fallo de las fuentes.','The log could not be read completely. A read error is not evidence of provider failure.')}</p>:<>
   <div className="reliability-totals">
    <div><strong>{r.verified}/28</strong><span>{say(l,'Cierres verificados','Verified windows')}</span></div>
    <div><strong>{r.onTime}/28</strong><span>{say(l,'Antes de las 06:00','Before 06:00')}</span></div>
    <div><strong>{r.streak}</strong><span>{say(l,'Cierres consecutivos','Consecutive verified windows')}</span></div>
   </div>
   <p>{say(l,'Cada ventana empieza a las 05:00 de Madrid/Menorca. Una comprobación sin cambios también cuenta si hay evidencia guardada; una edición nueva no es necesaria.','Each window starts at 05:00 Madrid/Menorca time. An unchanged check counts when durable evidence exists; a new edition is not required.')}</p>
   <p>{say(l,'Registro consultado','Log read at')}: <time dateTime={r.asOf}>{dateText(l,r.asOf,true)}</time> ({say(l,'hora de Menorca','Menorca time')}). {say(l,'La fiabilidad mide cierres, no la cobertura del modelo.','Reliability measures completed windows, not model coverage.')}</p>
   {r.windows.at(-1)?.verifiedAttempts===0&&Date.parse(r.asOf)>=Date.parse(r.windows.at(-1)!.from)+3600000&&<p role="status">{say(l,'Plazo de las 06:00 superado; cierre pendiente.','06:00 target missed; verified completion pending.')}</p>}
   <ol className="reliability-grid" aria-label={say(l,'Calendario de comprobaciones','Check calendar')}>
    {r.windows.map(w=><li key={w.date} data-window-state={w.state}>
     <time dateTime={w.date}>{w.date.slice(8,10)}/{w.date.slice(5,7)}</time>
     <span aria-label={say(l,labels[w.state][0],labels[w.state][1])}>{say(l,shortLabels[w.state][0],shortLabels[w.state][1])}</span>
     {w.verifiedAttempts>0&&<small>{w.onTime?say(l,'Antes de 06:00','Before 06:00'):say(l,'Después de 06:00','After 06:00')}</small>}
    </li>)}
   </ol>
   <p>{say(l,`Publicadas: ${r.published} · Sin cambios: ${r.unchanged} · Intentos incompletos: ${r.incomplete} · Sin registro: ${r.noRecord} · Ventana abierta: ${r.pending}.`,`Published: ${r.published} · Unchanged: ${r.unchanged} · Incomplete: ${r.incomplete} · No record: ${r.noRecord} · Open: ${r.pending}.`)}</p>
   <details><summary>{say(l,'Evidencia por fecha','Evidence by date')}</summary><div className="table-wrap" role="region" aria-label={say(l,'Evidencia de comprobaciones por fecha','Check evidence by date')} tabIndex={0}><table>
    <thead><tr>{[say(l,'Ventana','Window'),say(l,'Resultado','Result'),say(l,'Intentos verificados / total','Verified / total attempts'),say(l,'Primer cierre','First completion'),say(l,'Edición de referencia','Referenced edition')].map(t=><th key={t} scope="col">{t}</th>)}</tr></thead>
    <tbody>{[...r.windows].reverse().map(w=><tr key={w.date}><th scope="row">{w.date}</th><td>{say(l,labels[w.state][0],labels[w.state][1])}</td><td>{w.verifiedAttempts}/{w.attempts}</td><td>{dateText(l,w.firstCompletedAt,true)}</td><td>{dateText(l,w.latestEditionAt,true)}</td></tr>)}</tbody>
   </table></div></details>
   {r.ignoredMalformed>0&&<p role="status">{say(l,'Algunos registros no tenían fechas válidas y se excluyeron.','Some records had invalid timestamps and were excluded.')}</p>}
   <p>{say(l,'Este calendario comprueba la coherencia de los registros guardados: una sola edición por marca temporal exacta y guardado anterior o igual al cierre. El registro histórico se vincula por fecha, no por una huella criptográfica del contenido. No acredita la identidad del disparador ni una auditoría independiente de cada proveedor. Sin registro no significa que la economía no haya cambiado.','This calendar checks consistency of stored records: one edition per timestamp, saved no later than completion. Historical receipts are timestamp-linked, not bound to a cryptographic content digest. This does not establish trigger identity or independent validation of every provider. No record does not mean the economy was unchanged.')}</p>
  </>}
  <a href="/api/reliability">{say(l,'Ver evidencia JSON','View JSON evidence')}</a>
 </section>;
}
