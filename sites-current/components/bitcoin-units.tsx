'use client';
import {useId, useState} from 'react';
import type {Locale} from '../lib/economics/types';
import {say} from '../lib/routes';

type Unit = 'btc' | 'sats';

// Shift the decimal point as text. Never round a fractional satoshi or use a price feed.
export function convertBitcoinUnits(raw: string, from: Unit, locale: Locale): string | null {
  const value = raw.trim();
  if (!value) return '';
  if (from === 'btc') {
    if (!/^(?:\d{1,8}(?:[.,]\d{0,8})?|[.,]\d{1,8})$/.test(value)) return null;
    const [whole, fraction = ''] = value.split(/[.,]/);
    return (whole + fraction.padEnd(8, '0')).replace(/^0+(?=\d)/, '');
  }
  if (!/^\d{1,16}$/.test(value)) return null;
  const padded = value.padStart(9, '0');
  const whole = padded.slice(0, -8).replace(/^0+(?=\d)/, '');
  const fraction = padded.slice(-8).replace(/0+$/, '');
  return fraction ? whole + (locale === 'es' ? ',' : '.') + fraction : whole;
}

export function BitcoinUnits({locale:l}:{locale:Locale}) {
  const id = useId();
  const [{unit, raw}, setAmount] = useState<{unit:Unit;raw:string}>({unit:'btc', raw:'1'});
  const converted = convertBitcoinUnits(raw, unit, l);
  const error = converted === null;
  const correction = unit === 'btc'
    ? say(l,'Usa hasta ocho cifras enteras y ocho decimales, sin separar los miles.','Use up to eight whole digits and eight decimals, with no thousands separators.')
    : say(l,'Escribe un número entero de hasta 16 cifras, sin separadores.','Enter a whole number of up to 16 digits without separators.');
  function amountField(key:Unit, label:string) {
    return <label>{label}
      <input id={id+key} type="text" inputMode={key==='btc'?'decimal':'numeric'} autoComplete="off"
        value={unit===key ? raw : converted ?? ''} aria-invalid={unit===key && error}
        aria-describedby={id+'-hint'+(unit===key && error?' '+id+'-result':'')}
        onChange={event=>setAmount({unit:key, raw:event.currentTarget.value})}/>
    </label>;
  }
  return <section className="btc-units" aria-labelledby={id+'-title'}>
    <div>
      <h2 id={id+'-title'}>{say(l,'Bitcoin y satoshis','Bitcoin and satoshis')}</h2>
      <p id={id+'-hint'}>{say(l,'Un bitcoin se divide en 100 millones de satoshis. Escribe en cualquiera de los dos campos. El cálculo se hace en tu dispositivo.','One bitcoin contains 100 million satoshis. Type in either field. The calculation runs on your device.')}</p>
    </div>
    <div>
      <div className="btc-unit-fields">
        {amountField('btc','Bitcoin (BTC)')}
        {amountField('sats','Satoshis (sats)')}
      </div>
      <output id={id+'-result'} htmlFor={id+'btc '+id+'sats'} aria-live="polite" aria-atomic="true" className={error?'btc-unit-error':''}>
        {error ? correction : converted ? converted+(unit==='btc'?(converted==='1'?' sat':' sats'):' BTC') : ''}
      </output>
      <div className="btc-unit-examples" role="group" aria-label={say(l,'Ejemplos de conversión','Conversion examples')}>
        <button type="button" className="chip" onClick={()=>setAmount({unit:'sats',raw:'1'})}>1 sat</button>
        <button type="button" className="chip" onClick={()=>setAmount({unit:'sats',raw:'100000'})}>100 000 sats</button>
        <button type="button" className="chip" onClick={()=>setAmount({unit:'btc',raw:'1'})}>1 BTC</button>
      </div>
    </div>
  </section>;
}
