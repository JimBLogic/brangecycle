import type {BitcoinReference} from '../lib/macro-core/app/data/coinlore';
import type {Locale} from '../lib/economics/types';
import {dateText,say} from '../lib/routes';

export function ReferencePrice({locale:l,quote}:{locale:Locale;quote:BitcoinReference|null}){
  const money=(currency:'EUR'|'USD',value:number)=>new Intl.NumberFormat(l==='es'?'es-ES':'en-GB',
    {style:'currency',currency,currencyDisplay:'code'}).format(value);
  return <section className="btc-units" aria-labelledby="btc-reference">
    <div><h2 id="btc-reference">{say(l,'Precio de referencia de 1 BTC','Reference price for 1 BTC')}</h2>
      <p>{say(l,'Lectura diaria independiente del índice.','Daily reading separate from the index.')} <a href="https://www.coinlore.com/cryptocurrency-data-api">{say(l,'Datos de CoinLore','Data provided by CoinLore')}</a></p>
    </div>
    {quote?<div><strong>{money('EUR',quote.eur)}</strong><br/><strong>{money('USD',quote.usd)}</strong>
      <p>{say(l,'Sincronización de la fuente','Source sync')} · <time dateTime={quote.syncedAt}>{dateText(l,quote.syncedAt,true)}</time> (Madrid)</p>
      <p>{say(l,'Última comprobación de esta cotización','Last check of this quote')} · <time dateTime={quote.checkedAt}>{dateText(l,quote.checkedAt,true)}</time> (Madrid)</p>
      <small>{say(l,'Referencia guardada, sin actualización en tiempo real.','Saved reference, not a live quote.')} · <a href="/api/bitcoin-reference">{say(l,'Ver JSON','View JSON')}</a></small></div>
      :<p>{say(l,'Sin referencia verificada en las últimas 36 horas.','No verified reference in the last 36 hours.')}</p>}
  </section>;
}
