import {historicalComparison} from '../lib/historical-comparison';
import type {Point,SeriesDefinition,Locale} from '../lib/economics/types';
import {say,num,dateText,unitText} from '../lib/routes';

export function HistoricalComparison({points,definition:d,locale:l}:{points:Point[];definition:SeriesDefinition;locale:Locale}){
 const c=historicalComparison(points,d.frequency);
 if(!c)return null;
 const unit=unitText(l,d.unit);
 const deltaUnit=d.unit==='%'||d.unit==='% annualized'?say(l,'p. p.','pp'):unit;
 const delta=(change:typeof c.lastTwo)=>`Δ ${num(l,change.absolute)} ${deltaUnit}`+
  (d.thresholdKind==='percent'&&change.percent!==null?` (${num(l,change.percent)}%)`:'');
 return <details className="historical-comparison">
  <summary>{say(l,'Comparar observaciones · no requiere dos ediciones','Compare observations · no second edition needed')}</summary>
  <p>{say(l,'Últimas dos observaciones oficiales guardadas, en unidades originales. Las series con ajustes estacionales conservan esos ajustes.','Last two stored official observations, in original units. Seasonally adjusted series retain those adjustments.')}</p>
  <p>{dateText(l,c.lastTwo.before.date)}: {num(l,c.lastTwo.before.value)} {unit} → {dateText(l,c.lastTwo.after.date)}: {num(l,c.lastTwo.after.value)} {unit}. {delta(c.lastTwo)}</p>
  {d.frequency!=='daily'&&c.annual&&<p>{d.frequency==='quarterly'?say(l,'Frente al mismo trimestre del año anterior','Against the same quarter last year'):say(l,'Frente al mismo mes del año anterior','Against the same month last year')}: {dateText(l,c.annual.before.date)} → {dateText(l,c.annual.after.date)}: {delta(c.annual)}</p>}
  <p>{say(l,'Usa los intervalos y la tabla de la gráfica para otras fechas. Una revisión puede cambiar esta comparación. Consulta la edición JSON para fijar el resultado.','Use chart intervals and the data table for other dates. A revision can change this comparison. Use the edition JSON to pin the result.')}</p>
 </details>;
}
