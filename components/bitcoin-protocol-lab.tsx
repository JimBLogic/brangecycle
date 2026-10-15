'use client';
import {useState} from 'react';
import {feeCost,issuanceAtHeight} from '../lib/bitcoin/protocol-lab';
import {num,say} from '../lib/routes';
import type {Locale} from '../lib/economics/types';

type Verdict<T>={value:T|null;error:string|null};
function guarded<T>(fn:()=>T):Verdict<T>{
 try{return {value:fn(),error:null};}
 catch(e){return {value:null,error:e instanceof Error?e.message:'INVALID_INPUT'};}
}
function validHeight(raw:string):number{
 if(!/^(0|[1-9]\d{0,8})$/.test(raw))throw new RangeError('INVALID_HEIGHT');
 return Number(raw);
}
function validVbytes(raw:string):number{
 if(!/^[1-9]\d{0,6}$/.test(raw))throw new RangeError('INVALID_VBYTES');
 return Number(raw);
}
/**
 * Portable isolated component for Sites migration.
 * No API calls, local storage, trackers, secrets, wallets, timers or background work.
 * Default example is a HISTORICAL test fixture, never a live block.
 */
export function BitcoinProtocolLab({locale:l}:{locale:Locale}){
 const [height,setHeight]=useState('840000');
 const [vbytes,setVbytes]=useState('141');
 const [rate,setRate]=useState('2.5');
 const issuance=guarded(()=>issuanceAtHeight(validHeight(height)));
 const cost=guarded(()=>feeCost(validVbytes(vbytes),rate));
 const subsidy=issuance.value?Number(issuance.value.subsidySats)/100_000_000:null;
 return <section className="bc-lab section" aria-labelledby="bc-lab-title" data-feature="bitcoin-protocol-lab">
  <div className="bc-lab-head">
   <div>
    <span className="eyebrow">{say(l,'LABORATORIO · MATEMÁTICAS DEL PROTOCOLO','LAB · PROTOCOL MATHEMATICS')}</span>
    <h2 id="bc-lab-title">{say(l,'Bitcoin, sin intermediarios de datos','Bitcoin, without data intermediaries')}</h2>
    <p>{say(l,'Calcula emisión y comisiones con reglas verificables. Son ejemplos que eliges tú, no valores en directo.','Calculate issuance and fees from verifiable rules. You choose the examples; these are not live network readings.')}</p>
   </div>
   <span className="bc-lab-tag">{say(l,'CÁLCULO LOCAL · SIN API','LOCAL MATH · NO API')}</span>
  </div>
  <div className="bc-lab-columns">
   <div className="bc-lab-module">
    <label htmlFor="bc-lab-height">{say(l,'Altura de bloque · ejemplo histórico','Block height · historical example')}</label>
    <input id="bc-lab-height" inputMode="numeric" type="text" value={height} onChange={v=>setHeight(v.target.value.slice(0,10))} aria-invalid={!issuance.value}/>
    {issuance.value?<div className="bc-lab-results" aria-live="polite">
      <div><span>{say(l,'Subsidio de este bloque','Block subsidy')}</span><strong>{num(l,subsidy,8)} BTC</strong></div>
      <div><span>{say(l,'Bloques hasta el próximo ajuste de subsidio','Blocks to next subsidy adjustment')}</span><strong>{issuance.value.blocksUntilNextHalving===null?say(l,'Fin de emisión programada','No further scheduled issuance'):num(l,issuance.value.blocksUntilNextHalving,0)}</strong></div>
      <div><span>{say(l,'BTC emitidos teóricos hasta el bloque','Theoretically minted BTC through this block')}</span><strong>{num(l,Number(BigInt(issuance.value.issuedSatsIncludingGenesis))/100_000_000,8)}</strong></div>
    </div>:<p role="status" className="bc-lab-invalid">{say(l,'Introduce una altura entera válida (0–100.000.000).','Enter a valid whole-number height (0–100,000,000).')}</p>}
    <p className="bc-lab-footnote">{say(l,'La emisión teórica cuenta la recompensa génesis, que no puede gastarse; no representa BTC circulantes ni accesibles. El halving se expresa en bloques, nunca como fecha garantizada.','Theoretical issuance counts the unspendable genesis reward; it is not circulating or accessible BTC. Halving is measured in blocks, never a guaranteed date.')}</p>
   </div>
   <div className="bc-lab-module">
    <div className="bc-lab-fields">
     <label htmlFor="bc-lab-vbytes">{say(l,'Tamaño supuesto · vbytes','Assumed size · vbytes')}
      <input id="bc-lab-vbytes" inputMode="numeric" type="text" value={vbytes} onChange={v=>setVbytes(v.target.value.slice(0,8))} aria-invalid={!cost.value}/>
     </label>
     <label htmlFor="bc-lab-rate">{say(l,'Tarifa supuesta · sat/vB','Assumed rate · sat/vB')}
      <input id="bc-lab-rate" inputMode="decimal" type="text" value={rate} onChange={v=>setRate(v.target.value.slice(0,14))} aria-invalid={!cost.value}/>
     </label>
    </div>
    <div className="bc-lab-presets" role="group" aria-label={say(l,'Tarifas de ejemplo','Example fee rates')}>
     {['1','2.5','5','10'].map(r=><button type="button" key={r} className="chip" aria-pressed={rate===r} onClick={()=>setRate(r)}>{r} sat/vB</button>)}
    </div>
    {cost.value?<div className="bc-lab-results" aria-live="polite">
      <div><span>{say(l,'Coste matemático estimado','Estimated mathematical fee')}</span><strong>{num(l,Number(cost.value.estimatedTotalFeeSats),0)} sats</strong></div>
      <div><span>{say(l,'Equivalente Bitcoin','Bitcoin equivalent')}</span><strong>{cost.value.estimatedTotalFeeBtc} BTC</strong></div>
    </div>:<p role="status" className="bc-lab-invalid">{say(l,'Introduce vbytes enteros y sat/vB positivos con hasta tres decimales.','Enter positive whole vbytes and a positive sat/vB rate with up to three decimals.')}</p>}
    <p className="bc-lab-footnote">{say(l,'No consulta mempool ni recomienda comisiones. El tamaño real depende de tus entradas, salidas y scripts; ningún cálculo garantiza confirmación.','This does not query the mempool or recommend a fee. Actual size depends on inputs, outputs and scripts; no calculation guarantees confirmation.')}</p>
   </div>
  </div>
  <details className="bc-lab-method"><summary>{say(l,'Cómo verificarlo · fórmulas y límites','How to verify · formulas and limits')}</summary>
   <p>{say(l,'Subsidio = 50 BTC dividido por dos cada 210.000 bloques, truncado al satoshi entero. El coste = redondeo superior de (vbytes × sat/vB). No usamos cotizaciones de exchanges, ni accedemos a nodos, ni guardamos tus entradas.','Subsidy = 50 BTC halved every 210,000 blocks and truncated to whole satoshis. Fee cost = ceil(vbytes × sat/vB). No exchange quote, node request, or stored personal input is involved.')}</p>
   <p><a href="https://github.com/bitcoin/bitcoin" target="_blank" rel="noopener noreferrer">Bitcoin Core · {say(l,'reglas verificables','verifiable rules')} ↗</a> · <a href="https://bitcoin.org/bitcoin.pdf" target="_blank" rel="noopener noreferrer">{say(l,'Documento original de Bitcoin','Bitcoin whitepaper')} ↗</a></p>
  </details>
  <p className="bc-lab-disclaimer">{say(l,'Herramienta educativa. Sin asesoramiento financiero, sin sugerencias de compra ni indicaciones de tarifa de red actual.','Educational tool. No financial advice, trading suggestion, or claim about current network fees.')} <span>Don’t trust. Verify.</span></p>
 </section>;
}
