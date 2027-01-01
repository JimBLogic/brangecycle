import type {Locale} from '../lib/economics/types';
import {dateText,say} from '../lib/routes';

export type FreshnessView = {
  lastCheckedAt: string | null;
  lastVerifiedAt?: string | null;
  lastAttemptAt: string | null;
  checkedToday: boolean;
  state: 'checked' | 'partial' | 'checking' | 'overdue' | 'unverified' | 'unavailable';
};

const copy = {
  checked: ['Comprobación registrada', 'Check recorded'],
  partial: ['Último intento incompleto', 'Latest attempt incomplete'],
  checking: ['Comprobación en curso', 'Check in progress'],
  overdue: ['Comprobación pendiente: sin verificación en 24 h', 'Check overdue: no verification in 24 h'],
  unverified: ['Aún no consta una comprobación', 'No verified check recorded yet'],
  unavailable: ['Registro temporalmente no disponible', 'Check log temporarily unavailable'],
} as const;

export function FreshnessStatus({locale:l,check,editionAt,compact=false}:{
  locale:Locale;
  check:FreshnessView;
  editionAt?:string|null;
  compact?:boolean;
}){
  const valid = (value:string|null|undefined) =>
    typeof value==='string' && Number.isFinite(Date.parse(value)) ? value : null;
  const checkedAt=valid(check.lastCheckedAt), attemptAt=valid(check.lastAttemptAt), savedAt=valid(editionAt);
  const verifiedAt=check.lastVerifiedAt===undefined?checkedAt:valid(check.lastVerifiedAt);
  const state=check.state==='checked'&&!verifiedAt?'unverified':check.state;
  const lastDifferentAttempt=attemptAt&&(!checkedAt||Date.parse(attemptAt)>Date.parse(checkedAt))
    && state!=='checked';
  const label=say(l,'Comprobaciones registradas de las fuentes','Recorded source checks');
  const stamp=(at:string) => <time dateTime={at}>{dateText(l,at,true)}</time>;
  return <aside id={compact?'snapshot-status':undefined} className={compact?'snapshot-status freshness-status':'reading freshness-status'} data-freshness-state={state} aria-label={label}>
    <strong>{say(l,copy[state][0],copy[state][1])}</strong>
    <p>{say(l,'Última comprobación de fuentes','Last source check')}: {checkedAt?stamp(checkedAt):say(l,'sin hora verificada','no verified time')}
      {verifiedAt&&verifiedAt!==checkedAt&&<> · {say(l,'Última verificación con edición guardada','Last verification with stored edition')}: {stamp(verifiedAt)}</>}
      {lastDifferentAttempt&&<> · {say(l,'Último intento','Last attempt')}: {stamp(attemptAt)}</>}
      {savedAt&&<> · {say(l,'Edición guardada','Saved edition')}: {stamp(savedAt)}</>}
      {(checkedAt||lastDifferentAttempt||savedAt)&&<> ({say(l,'hora de Menorca','Menorca time')})</>}
    </p>
    <p className="freshness-window" data-window={check.checkedToday&&verifiedAt&&state!=='unverified'?'verified':'not-verified'}>{check.checkedToday&&verifiedAt&&state!=='unverified'
      ?say(l,'Ventana diaria (desde las 05:00): comprobación completada.','Daily window (since 05:00): check completed.')
      :say(l,'Ventana diaria (desde las 05:00): aún sin cierre verificado.','Daily window (since 05:00): no verified completion yet.')}
    </p>
    {check.checkedToday&&verifiedAt&&(state==='partial'||state==='checking')&&<p>{say(l,'La ventana diaria ya tiene una comprobación verificada; el estado del último intento se informa por separado.','The daily window already has a verified check; the latest attempt has its own status.')}</p>}
    <p className="freshness-explanation" data-freshness-clocks><strong>{say(l,'Periodo observado','Observation period')}</strong>: {say(l,'mes, trimestre o día al que corresponde cada dato.','the month, quarter or day each observation describes.')} <strong>{say(l,'Comprobación de fuentes','Source check')}</strong>: {say(l,'cuándo se consultaron las fuentes.','when the sources were queried.')} <strong>{say(l,'Edición guardada','Saved edition')}</strong>: {say(l,'cuándo se guardó esa versión de los datos.','when that version of the data was saved.')}</p>
    <p>{say(l,'Una comprobación puede confirmar los mismos datos sin crear una edición nueva. Cada dato sigue el calendario de su fuente.','A check can confirm the same data without creating a new edition. Each observation follows its source’s release calendar.')}</p>
    <p>{say(l,'El registro muestra comprobaciones guardadas y su coherencia temporal; no autentica el contenido ni la identidad del disparador. El cierre diario no verifica por sí solo la edición exacta que ves; el estado del índice se muestra por separado.','The log records checks and their temporal consistency; it does not authenticate content or trigger identity. A daily closure does not by itself verify the exact edition you see; the score status is shown separately.')}</p>
    <a href={`/${l}/${l==='es'?'estado-datos':'data-status'}#reliability`}>{say(l,'Ver calendario de fiabilidad','View reliability calendar')}</a>
  </aside>;
}
