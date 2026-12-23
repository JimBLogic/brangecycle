'use client';
import type {Locale} from '../lib/economics/types';
import type {EvidenceRow} from '../lib/reading-evidence';
import {seriesTopic,concepts} from '../content/concepts';
import {say} from '../lib/routes';
import {signalNames} from '../lib/signal-method-display';
import {TraceCard} from './component-audit';
import {useReadingMode} from './reading-mode';

export function SignalRole({locale:l,series,rows}:{locale:Locale;series:string;rows:EvidenceRow[]}){
 const advanced=useReadingMode()==='advanced',i=l==='es'?0:1;
 const item=concepts[seriesTopic[series]];
 if(!item)return null;
 return <section className="signal-audit">
  <h2>{say(l,'Papel en el índice','Role in the score')}</h2>
  {!rows.length?<p>{series==='federalDebt'?say(l,'Esta edición utiliza la deuda diaria del Tesoro para medir el impulso fiscal.','This edition uses daily Treasury debt to measure fiscal impulse.'):say(l,'Esta serie aporta contexto y no recibe un peso directo en el índice.','This series provides context and has no direct weight in the score.')}</p>:
  <p>{say(l,'Componentes que usan esta serie','Components using this series')} · {rows.map(r=>signalNames[r.key][i]).join(' · ')}</p>}
  {rows.length>0&&<p>{say(l,'El peso corresponde al componente completo. Una misma serie puede intervenir en más de un cálculo.','Weights apply to whole components. A single series can feed multiple calculations.')}</p>}
  <p><strong>{say(l,'Perspectiva austríaca','Austrian perspective')} · </strong>{item.austrian[i]}</p>
  <p><strong>Bitcoin · </strong>{item.bitcoin[i]}</p>
  <p><strong>{say(l,'Límite','Limit')} · </strong>{item.limit[i]}</p>
  {advanced&&<>
   <p><strong>{say(l,'Nota técnica','Technical note')} · </strong>{item.technical[i]}</p>
   <div className="signal-traces">{rows.map(row=><TraceCard key={row.key} locale={l} row={row}/>)}</div>
  </>}
 </section>;
}
