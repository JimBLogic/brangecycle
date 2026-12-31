import type {Locale} from '../lib/economics/types';
import {MIN_INDEX_UNITS,weightUnits} from '../lib/economics/index-math';
import {WEIGHTS} from '../lib/economics/registry';
import {publicSignal,type HomeCoverage} from '../lib/home-coverage';
import {dateText,link,say} from '../lib/routes';

// Public policy limits the eligible weight independently of today's observations.
export const PUBLIC_MAX_WEIGHT=Object.entries(WEIGHTS).reduce((sum,[key,weight])=>sum+(publicSignal(key)?weightUnits(weight):0),0);

// Describe what an omission prevents us from reading. Its direction is unknown.
const limits:Record<string,[string,string]>={
  money:['La variación anual de M2 queda fuera de esta lectura.','This reading excludes annual M2 growth.'],
  monetaryStance:['El índice no capta el cambio de tipos de la Fed ni el tipo real.','The score misses changes in the Fed rate and the real rate.'],
  creditRisk:['Sin el diferencial Baa y el VIX, el índice puede pasar por alto tensiones en el crédito empresarial.','Without the Baa spread and the VIX, the score may miss signs of stress in corporate credit.'],
  termStructure:['Una inversión de la curva a 10 y 2 años no afectaría a esta lectura.','An inversion of the 10-year and 2-year yield curve would not affect this reading.'],
  production:['El índice puede pasar por alto una caída de la producción industrial o del uso de capacidad.','The score may miss a drop in industrial output or capacity utilisation.'],
  labour:['Un repunte del paro no se reflejaría en esta lectura.','This reading would miss a rise in unemployment.'],
  consumerPrices:['El IPC interanual no aporta su señal directa de presión sobre los precios.','Annual CPI inflation does not contribute its direct measure of price pressure.'],
  resourcesFx:['El índice no recoge el efecto conjunto del petróleo y el dólar.','The score excludes the combined effect of oil and the dollar.'],
  debtBurden:['La lectura fiscal pierde la referencia de la deuda sobre el PIB.','The fiscal reading lacks the debt-to-GDP ratio.'],
  fiscalImpulse:['El crecimiento anual de la deuda federal queda fuera del cálculo.','The calculation excludes annual federal debt growth.']
};

export function HomeCoveragePanel({locale:l,coverage:c}:{locale:Locale;coverage:HomeCoverage|null}){
  const state=!c?'unavailable':c.score===null?'withheld':c.missing.length?'partial':'complete';
  const percent=(n:number)=>n+say(l,' %','%');
  const atPublicMaximum=state==='partial'&&c?.weightPercent===PUBLIC_MAX_WEIGHT;
  return <section className="home-coverage" aria-labelledby="home-coverage-title"
    data-home-coverage={state} data-home-score={c?.score??undefined} data-home-weight={c?.weightPercent} data-home-public-max={PUBLIC_MAX_WEIGHT}>
    <h2 id="home-coverage-title" tabIndex={-1}>{say(l,'Índice de presión experimental','Experimental pressure score')}</h2>
    {!c?<div className="coverage-empty">
      <strong>{say(l,'Sin puntuación actual verificable','No verifiable current score')}</strong>
      <p>{say(l,'Índice retenido. No se muestra una cobertura actual sin evidencia verificable. No significa que todas las fuentes carezcan de datos.','Score withheld. No current coverage is shown without verifiable evidence. This does not mean every source lacks data.')}</p>
      <a href={link(l,'status')}>{say(l,'Ver el estado de los datos','Check data status')} →</a>
    </div>:<>
      <div className="coverage-metrics">
        <div className="coverage-score">{c.score===null?say(l,'Índice retenido','Score withheld'):<>{c.score}<span>/100</span></>}</div>
        <div className="coverage-weight">
          <span>{c.score===null?say(l,'Cobertura: peso disponible','Coverage: available weight'):say(l,'Cobertura: peso utilizado','Coverage: weight used')}</span>
          <strong>{percent(c.weightPercent)}</strong>
          <small><span className="coverage-minimum-key" aria-hidden="true"/>{say(l,'Mínimo para calcular el índice','Minimum coverage for a score')} · {percent(MIN_INDEX_UNITS)}</small>
          <small>{PUBLIC_MAX_WEIGHT<100&&<span className="coverage-maximum-key" aria-hidden="true"/>}{say(l,'Máximo público por política','Public maximum under policy')} · {percent(PUBLIC_MAX_WEIGHT)}</small>
          {state==='partial'&&<small>{say(l,'Margen sobre el mínimo','Margin above minimum')} · {c.weightPercent-MIN_INDEX_UNITS} pp</small>}
          <div className="coverage-track" aria-hidden="true"><div style={{width:c.weightPercent+'%'}}/><span className="coverage-minimum" style={{insetInlineStart:MIN_INDEX_UNITS+'%'}}/>{PUBLIC_MAX_WEIGHT<100&&<span className="coverage-maximum" style={{insetInlineStart:PUBLIC_MAX_WEIGHT+'%'}}/>}</div>
        </div>
      </div>
      <div className="coverage-status" data-policy-limit={atPublicMaximum?true:undefined}>
        <strong>{state==='withheld'?say(l,'Peso insuficiente','Insufficient weight'):atPublicMaximum?say(l,'Máxima cobertura pública','Maximum public coverage'):state==='partial'?say(l,'Cobertura parcial','Partial coverage'):say(l,'Cobertura completa','Full coverage')}</strong>
        <span>{c.readyCount}{say(l,' de ',' of ')}{c.totalCount}{say(l,' señales',' signals')}</span>
      </div>
      <p>{say(l,'La cobertura indica cuánto peso original está disponible. El mínimo de peso es un requisito, no garantiza un índice verificable. No mide la confianza estadística ni la proporción de series visibles.','Coverage shows how much of the original weight is available. The minimum weight is a requirement, not a guarantee of a verifiable score. It does not measure statistical confidence or the share of visible series.')}</p>
      {PUBLIC_MAX_WEIGHT<100&&<p>{say(l,`El ${percent(PUBLIC_MAX_WEIGHT)} es el máximo bajo la política actual de la beta; parte del peso queda excluido por derechos de redistribución, no necesariamente por un fallo de la fuente.`,`${percent(PUBLIC_MAX_WEIGHT)} is the maximum under the current beta policy; some weight is excluded by redistribution rights, not necessarily by a source failure.`)}</p>}
      {c.missing.length>0&&<div className="coverage-limits">
        <h3>{say(l,'Qué queda fuera','What is missing')}</h3>
        <ul>{c.missing.map(({key,name,weightPercent})=>
          <li key={key} data-missing-signal={key} data-missing-reason={publicSignal(key)?'input':'policy'}>
            <strong>{name} · {percent(weightPercent)}</strong>
            <small className="coverage-reason">{publicSignal(key)?say(l,'Entradas no utilizables','Inputs not usable'):say(l,'Exclusión por política pública','Excluded by public policy')}</small>
            <p>{say(l,...limits[key])}</p>
          </li>)}</ul>
        {c.score!==null&&<p>{say(l,'Las señales disponibles ganan peso en proporción a su peso original. Las ausentes no cuentan como cero.','Available signals gain weight in proportion to their original weights. Missing signals do not count as zero.')}</p>}
      </div>}
      <p className="coverage-date">{say(l,'Edición del ','Edition of ')}<time dateTime={c.editionAt}>{dateText(l,c.editionAt,true)}</time></p>
      <p>{say(l,'El índice mide presión macroeconómica. No estima la probabilidad de recesión.','The score measures macroeconomic pressure. It does not estimate the probability of recession.')}</p>
    </>}
  </section>;
}
