import results from '../lib/predictive-results.json';
import type {Locale} from '../lib/economics/types';
import {say} from '../lib/routes';

export function PredictiveValidation({locale}:{locale:Locale}) {
  const {index,slope}=results;
  const t=(es:string,en:string)=>say(locale,es,en);
  const number=new Intl.NumberFormat(locale,{minimumFractionDigits:3,maximumFractionDigits:3});
  const title=t('¿Anticipa el índice los cambios del paro?','Can the index anticipate changes in unemployment?');
  const comparable=index.status==='ok' && slope.status==='ok' &&
    index.test.n===slope.test.n && index.test.start===slope.test.start &&
    index.test.end===slope.test.end && index.omittedOrigins.join()===slope.omittedOrigins.join();
  const models=[
    [t('Sin cambio','No change'),index.baseline],
    [t('Índice público','Public index'),index.model],
    [t('Curva 10–2 años','10Y–2Y spread'),slope.model]
  ] as const;
  return <section className="reading validation-study" id="validation" aria-labelledby="study-title">
    <span className="eyebrow">{t('Prueba retrospectiva · EE. UU.','Retrospective test · United States')}</span>
    <h2 id="study-title">{title}</h2>
    {!comparable ? <p>{t('Faltan datos comparables.','Comparable observations are missing.')}</p> : <>
      <p><strong>{index.model.mae>=index.baseline.mae
        ? t('El índice no mejoró la referencia en esta prueba.','The index did not beat the baseline in this test.')
        : t('El índice redujo el error medio en esta muestra.','The index lowered mean error in this sample.')}</strong>{' '}
        {t('Comparamos el cambio de la tasa de paro a 12 meses con una previsión sencilla de cambio cero.','We compared the 12-month change in unemployment with a simple forecast of zero change.')}</p>
      <table>
        <caption>{t('Error en puntos porcentuales · menos es mejor','Error in percentage points · lower is better')}</caption>
        <thead><tr><th scope="col">{t('Modelo','Model')}</th><th scope="col">MAE</th><th scope="col">RMSE</th></tr></thead>
        <tbody>{models.map(([name,metric])=><tr key={name}><th scope="row">{name}</th><td>{number.format(metric.mae)}</td><td>{number.format(metric.rmse)}</td></tr>)}</tbody>
      </table>
      <p>{t('El MAE mide el error absoluto medio. El RMSE penaliza más los errores grandes.','MAE is mean absolute error. RMSE gives larger errors more weight.')}</p>
      <details>
        <summary>{t('Muestra, cálculo y límites','Sample, calculation and limitations')}</summary>
        <p>{t('Ajustamos dos regresiones lineales por separado. Para el índice usamos','We fitted two separate linear regressions. For the index we used')} {index.train.n} {t('meses','months')} ({index.train.start} – {index.train.end}){t(' y para la curva',' and for the spread')} {slope.train.n} ({slope.train.start} – {slope.train.end}). {t('El último resultado usado para ajustar fue el de octubre de 2022.','The last outcome used for fitting was October 2022.')}</p>
        <p>{t('Evaluación fuera de muestra','Holdout evaluation')} · {index.test.n} {t('fechas de partida','forecast origins')} ({index.test.start} – {index.test.end}). {t('Resultados hasta septiembre de 2026. Se excluyó octubre de 2024 porque falta el dato de paro de octubre de 2025.','Outcomes through September 2026. October 2024 was omitted because October 2025 unemployment is missing.')}</p>
        <p>{t('Al inicio de cada mes se usa la curva media del mes anterior. Para reconstruir el índice se dejan siete días de margen en las series diarias, se usan meses hasta dos meses atrás y se esperan 90 días tras el cierre trimestral.','At each month’s start the spread uses the previous month’s mean. The reconstructed index lags daily data by seven days, monthly observations by two months and quarterly data by 90 days after quarter-end.')}</p>
        <p>{slope.extrapolated} {t('de las pendientes evaluadas quedan fuera del rango de ajuste. Las ventanas se solapan y los datos están revisados. La prueba no reproduce las publicaciones originales ni demuestra capacidad para anticipar recesiones o el precio de Bitcoin.','tested spreads lie outside the training range. Windows overlap and the data are revised. This test does not reproduce original releases or establish an ability to anticipate recessions or Bitcoin prices.')}</p>
        <p>{t('Muestra archivada','Archived sample')} · {index.asOf} · {index.policy}</p>
        <p><a href="https://fred.stlouisfed.org/series/UNRATE">FRED · UNRATE</a> · <a href="https://fred.stlouisfed.org/series/T10Y2Y">FRED · T10Y2Y</a></p>
      </details>
    </>}
  </section>;
}
