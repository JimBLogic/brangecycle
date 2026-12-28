import type {HistoricalLabReport,HistoricalLabRow} from './historical-lab';
import {WEIGHTS} from './economics/registry';

// Export only model outputs from the immutable, public retrospective report.
// No input values, personal identifiers, hidden private series or formula cells.
export function historicalLabCsv(report:HistoricalLabReport,rows:readonly HistoricalLabRow[]) {
 const keys=Object.keys(WEIGHTS);
 const csvCell=(value:string|number|null)=>value===null?'':typeof value==='number'?String(value):'"'+value.replaceAll('"','""')+'"';
 const fields=['month_end_utc','reconstructed_index_0_100','coverage_percent','model_version','mode','point_in_time','native_edition_utc','archive_edition_utc',...keys];
 const table=[fields.map(csvCell).join(',')];
 for(const row of rows){
  if(!report.rows.includes(row))throw Error('UNRECOGNIZED_HISTORICAL_ROW');
  table.push([row.date,row.score,Math.round(row.coverage*100),report.modelVersion,report.mode,'false',report.nativeEditionAt,report.archiveEditionAt,...keys.map(k=>row.signalScores[k])].map(csvCell).join(','));
 }
 return table.join('\r\n')+'\r\n';
}
