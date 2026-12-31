import type {TraceTerm} from './interpretation-trace';
import type {Locale} from './economics/types';
import {BY_KEY} from './economics/registry';
import {publicSeries} from './public-series';
import {num,say,unitText} from './routes';

// Strict presentation allowlist. Combined real-rate terms are permitted only
// for their two public series; an unknown kind or source is not disclosed.
export const publicTraceTerm=(t:TraceTerm)=>t.series==='fedFunds + cpi'
 ? publicSeries('fedFunds')&&publicSeries('cpi') : publicSeries(t.series);

export function windowStatusText(l:Locale,status:string){
 switch(status){
  case 'policy-withheld':return say(l,'Entradas no publicadas en esta beta. Solo se muestra la regla.','Inputs not published in this beta. Only the rule is shown.');
  case 'edition-withheld':return say(l,'Sin índice actual verificable. Solo se muestra la regla.','No verifiable current score. Only the rule is shown.');
  case 'component-withheld':return say(l,'Sin comparación válida admitida para esta señal.','No eligible comparison for this component.');
  case 'unverified':return say(l,'La reproducción de entradas no se ha verificado. Solo se muestra la regla.','Input reconstruction has not been verified. Only the rule is shown.');
  case 'verified':return say(l,'Entradas verificadas de esta edición.','Verified inputs for this edition.');
  default:return say(l,'Sin aporte verificable. Se muestra la regla de cálculo.','No verifiable contribution. Only the rule is shown.');
 }
}
export function windowReasonText(l:Locale,reason:string){
 switch(reason){
  case 'missing-current':return say(l,'Falta la observación actual.','The current observation is missing.');
  case 'input-ineligible':return say(l,'Una entrada no cumple las condiciones de admisión.','An input is not eligible.');
  case 'missing-comparator':return say(l,'No hay una base de comparación válida.','No valid comparison baseline.');
  case 'zero-base':return say(l,'La base cero impide una variación relativa.','A zero baseline prevents a relative change.');
  case 'stale-aligned-month':return say(l,'El último mes común supera el límite de actualidad.','The latest common month exceeds the age limit.');
  case 'no-common-month':return say(l,'No hay un mes común válido para el tipo nominal y el IPC.','No valid common month for the nominal rate and CPI.');
  case 'unavailable':return say(l,'La evidencia necesaria no está disponible.','Required evidence is unavailable.');
  default:return '';
 }
}

// Consume the exact model-chosen window. Do not select points or calculate
// dates here, and never reconstruct or display a restricted operand.
export function traceTermDisplay(l:Locale,t:TraceTerm,digits=5){
 if(!publicTraceTerm(t)||t.window?.reason!=='available'||t.value===null||!Number.isFinite(t.value))return null;
 const w=t.window;
 const source=t.series==='fedFunds + cpi'?say(l,'Tipo real ex post','Ex-post real rate'):t.series==='treasuryDebt'?say(l,'Deuda diaria del Tesoro','Daily Treasury debt'):BY_KEY[t.series]?.name[l];
 if(!source)return null;
 const unit=t.unit==='pp'?say(l,'puntos porcentuales','percentage points'):unitText(l,t.unit);
 const dates=t.start&&t.end?`${t.start} → ${t.end}`:t.end;
 const value=`${num(l,t.value,digits)} ${unit}`.trim();
 switch(w.kind){
  case 'latest':return {label:`${source} · ${say(l,'último dato utilizado','latest input')}`,value,period:t.end?`${say(l,'Fecha de observación','Observation date')}: ${t.end}`:'',note:''};
  case 'annual-reference-month':return {label:`${source} · ${say(l,'interanual','year on year')}`,value,period:`${say(l,'Etiquetas de las observaciones','Observation labels')}: ${dates??'—'}`,note:BY_KEY[t.series]?.frequency==='quarterly'?say(l,'Mismo trimestre del año anterior; la fecha etiqueta el inicio del trimestre.','Same quarter a year earlier; the date labels the start of the quarter.'):say(l,'Mismo mes de referencia del año anterior. No exige el mismo día exacto.','Same reference month a year earlier. The exact day need not match.')};
  case 'annual-anniversary':return {label:`${source} · ${say(l,'interanual diaria','daily year on year')}`,value,period:`${say(l,'Fechas utilizadas','Dates used')}: ${dates??'—'}`,note:`${say(l,'Aniversario objetivo','Target anniversary')}: ${w.nominalTarget??'—'} · ${say(l,'Intervalo real','Actual interval')}: ${w.actualDays??'—'} ${say(l,'días','days')}${(w.lagDays??0)>0?` · ${w.lagDays} ${say(l,'días antes del aniversario','days before the anniversary')}`:''}`};
  case 'prior-at-or-before-90d':return {label:`${source} · ${say(l,'referencia nominal de 90 días','nominal 90-day lookback')}`,value,period:`${say(l,'Fechas utilizadas','Dates used')}: ${dates??'—'}`,note:`${say(l,'Fecha de corte nominal','Nominal cutoff')}: ${w.nominalTarget??'—'} · ${say(l,'Intervalo real','Actual interval')}: ${w.actualDays??'—'} ${say(l,'días naturales','calendar days')}${(w.lagDays??0)>0?` · ${w.lagDays} ${say(l,'días antes del corte; no equivale a una variación exacta de 90 días','days before cutoff; not an exact 90-day change')}`:''}`};
  case 'aligned-month':return {label:`${source} · ${say(l,'mes común','common month')}`,value,period:w.operandMonths?`${say(l,'Tipo nominal','Nominal rate')} ${w.operandMonths.fedFunds} · ${say(l,'IPC actual','Current CPI')} ${w.operandMonths.cpiCurrent} · ${say(l,'IPC base','Base CPI')} ${w.operandMonths.cpiBase}`:'',note:say(l,'Meses de referencia, no fechas diarias; tipo nominal menos inflación interanual, ex post.','Reference months, not daily dates; nominal rate minus year-on-year inflation, ex post.')};
  default:return null;
 }
}
