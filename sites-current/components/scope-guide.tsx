import {link,say} from '../lib/routes';
import type {Locale} from '../lib/economics/types';

function ScopeAtlas(){
 return <svg className="scope-atlas" viewBox="0 0 640 320" aria-hidden="true" focusable="false">
  <defs>
   <pattern id="field-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="var(--atlas-grid)" strokeWidth="1"/></pattern>
   <radialGradient id="field-wash"><stop stopColor="var(--atlas-glow)"/><stop offset="1" stopColor="var(--atlas-bg)" stopOpacity="0"/></radialGradient>
   <linearGradient id="field-scan" x2="0" y2="1"><stop stopColor="var(--atlas-ink)" stopOpacity=".17"/><stop offset="1" stopColor="var(--atlas-ink)" stopOpacity=".02"/></linearGradient>
  </defs>
  <rect width="640" height="320" fill="var(--atlas-bg)"/><ellipse cx="370" cy="145" rx="290" ry="180" fill="url(#field-wash)"/>
  <rect x="28" y="24" width="584" height="272" rx="7" fill="url(#field-grid)" stroke="var(--atlas-grid)"/>
  <path className="atlas-day" d="M28 178L99 115l38 23 48-50 71 42 57-76 66 64 41-15 58 45 68-41 66 51v138H28z" fill="var(--atlas-terrain)" opacity=".55"/>
  <g className="atlas-night" fill="none" stroke="var(--atlas-ink)" opacity=".37">
   <circle cx="472" cy="126" r="52"/><circle cx="472" cy="126" r="76" strokeDasharray="2 7"/>
   <path d="M472 35v180m-90-89h180M90 73h22m-11-11v22m430 117h18m-9-9v18"/>
  </g>
  <path d="M49 251L104 222l35 9 56-46 39 13 53-38 37 15 51-46v122z" fill="url(#field-scan)"/>
  <path d="M49 251L104 222l35 9 56-46 39 13 53-38 37 15 51-46" fill="none" stroke="var(--atlas-ink)" strokeWidth="4" strokeLinejoin="round"/>
  <path d="M375 129l48 16 42-49 35 52 46-38 51 9" fill="none" stroke="var(--atlas-fade)" strokeDasharray="5 9" strokeWidth="2"/>
  <path d="M375 43v234" stroke="var(--atlas-ink)" strokeDasharray="3 7"/>
  <circle cx="375" cy="129" r="25" fill="var(--atlas-bg)" stroke="var(--atlas-ink)" strokeWidth="2"/><circle cx="375" cy="129" r="8" fill="var(--atlas-ink)"/>
  <path d="M46 45h66m-66 10h34M535 276h58m-22-10h22" stroke="var(--atlas-fade)" strokeWidth="2"/>
 </svg>;
}
export function ScopeGuide({locale:l}:{locale:Locale}){
 const es=l==='es';
 return <div className="scope-guide">
  <header className="scope-hero">
   <div><span className="eyebrow">{say(l,'TRANSPARENCIA · BRANGECYCLE','TRANSPARENCY · BRANGECYCLE')}</span><h1>{say(l,'Alcance y límites','Scope and limits')}</h1>
   <p>{say(l,'BrangeCycle te ayuda a investigar el ciclo, no a decidir qué comprar. Así distinguimos lo observado, lo calculado y lo que solo es una hipótesis.','BrangeCycle helps you investigate the cycle, not decide what to buy. Here’s how we separate observations, calculations and hypotheses.')}</p>
   <div className="scope-links"><a className="button primary" href={link(l,'macro')}>{say(l,'Volver al monitor macro','Back to the macro monitor')}</a><a className="button secondary" href={link(l,'method')}>{say(l,'Ver metodología','Read the methodology')}</a></div></div>
   <figure><ScopeAtlas/><figcaption>{say(l,'Ilustración conceptual: del dato verificable a la hipótesis. No representa una serie real.','Conceptual illustration: from verifiable data to hypothesis. Not a real data series.')}</figcaption></figure>
  </header>
  <div className="scope-grid">
   {(es?[['Dato observado','Consulta la fuente y el periodo. Una fecha de revisión no pone al día una observación antigua.','sources','Ver fuentes'],['Resultado del modelo','La escala 0–100 describe presión según el modelo. No mide la probabilidad de una recesión ni predice el precio de Bitcoin.','cycle','Entender el índice'],['Hipótesis','Las lecturas son preguntas para contrastar. Una correlación no prueba causalidad ni justifica comprar o vender.','macro','Explorar el monitor']]:[['Observed data','Consult the source and observation period. A later check does not make an old observation current.','sources','Browse sources'],['Model output','The 0–100 scale describes pressure in the model. It does not measure recession probability or predict the price of Bitcoin.','cycle','Understand the score'],['Hypothesis','Readings are questions to test. Correlation does not prove causation or justify buying or selling.','macro','Explore the monitor']]).map(([title,desc,route,label])=><article key={route}><h2>{title}</h2><p>{desc}</p><a href={link(l,route)}>{label}</a></article>)}
  </div>
  <section className="scope-licenses reading"><h2>{say(l,'Licencias y atribución','Licensing and attribution')}</h2>
   <p>{say(l,'Los componentes de AustrianBusinessCycleMonitor conservan su aviso MIT original. La licencia del código no se extiende a series, textos o marcas citados.','Components from AustrianBusinessCycleMonitor retain their original MIT notice. The code license does not extend to datasets, texts or brands cited here.')}</p>
   <p>{say(l,'La beta no redistribuye S&P 500, VIX, Baa ni el histórico de Blockchain.com mientras se revisan sus derechos de uso. Las referencias enlazan a las obras originales; no las alojamos.','This beta does not redistribute S&P 500, VIX, Baa or Blockchain.com price history pending a rights review. References link to original works; we do not host them.')}</p>
   <p>{say(l,'La referencia diaria BTC en EUR y USD procede de','The daily BTC reference in EUR and USD comes from')} <a href="https://www.coinlore.com/cryptocurrency-data-api">CoinLore</a>. {say(l,'Está separada del índice y de las descargas.','It is separate from the index and downloads.')}</p>
   <p>{say(l,'Oro mensual: Banco Mundial, Commodity Markets Pink Sheet. Media en USD por onza troy, no cotización spot.','Monthly gold: The World Bank, Commodity Markets Pink Sheet. Mean in USD per troy ounce, not a spot quote.')} <a href="https://www.worldbank.org/en/research/commodity-markets">{say(l,'Fuente','Source')}</a> · <a href="https://www.worldbank.org/ext/en/legal/terms-conditions/datasets">{say(l,'Condiciones de los datos','Dataset terms')}</a></p>
   <p>{say(l,'El sitio está en beta pública. BrangeCycle es una marca de trabajo; no se afirma registro ni autorización comercial.','The site is in public beta. BrangeCycle is a working brand; registration or commercial clearance is not claimed.')}</p>
  </section>
 </div>;
}
