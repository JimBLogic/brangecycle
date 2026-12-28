import type {Locale} from '../lib/economics/types';
import {dateText,say} from '../lib/routes';

export type FreshnessView = {
  lastCheckedAt: string | null;
  lastVerifiedAt?: string | null;
  lastAttemptAt: string | null;
  checkedToday: boolean;
  state: 'checked' | 'partial' | 'checking' | 'overdue' | 'unverified';
};

const copy = {
  checked: ['Comprobación registrada', 'Check recorded'],
  partial: ['Último intento incompleto', 'Latest attempt incomplete'],
  checking: ['Comprobación en curso', 'Check in progress'],
  overdue: ['Comprobación pendiente: sin verificación en 24 h', 'Check overdue: no verification in 24 h'],
  unverified: ['Aún no consta una comprobación', 'No verified check recorded yet'],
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
  const label=say(l,'Comprobación automática de las fuentes','Automatic source checks');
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
    <p>{say(l,'La comprobación es automática, no en tiempo real. La fecha de cada dato depende del calendario de su fuente.','Checks run automatically, not in real time. Each observation date follows its source’s release calendar.')}</p>
  </aside>;
}
