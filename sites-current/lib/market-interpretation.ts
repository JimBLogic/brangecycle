import type {Edition,Locale} from './economics/types';
import {WEIGHTS} from './economics/registry';
export const INTERPRETATION_VERSION='austrian-readings-1.1';
type Pair=readonly [string,string];
export const pick=(p:Pair,l:Locale)=>p[l==='es'?0:1];
export const COMPONENTS:Record<string,{name:Pair;inputs:string[];formula:string}>={
 money:{name:['Expansión monetaria','Money expansion'],inputs:['m2'],formula:'clamp(50 + M2 YoY × 6)'},
 monetaryStance:{name:['Orientación monetaria','Monetary stance'],inputs:['fedFunds','cpi'],formula:'clamp(45 − Δrate YoY × 8 − ex-post real-rate × 3)'},
 creditRisk:{name:['Tensión crediticia','Credit stress'],inputs:['creditSpread','vix'],formula:'clamp(15 + Baa spread × 17 + VIX × 0.9)'},
 termStructure:{name:['Estructura de tipos','Term structure'],inputs:['yieldCurve'],formula:'clamp(35 + max(0, −10Y/2Y spread) × 35)'},
 production:{name:['Producción','Production'],inputs:['industrialProduction','capacityUtilization'],formula:'clamp(45 − production YoY × 6 − Δcapacity YoY × 5)'},
 labour:{name:['Empleo','Labour'],inputs:['unemployment'],formula:'clamp(35 + Δunemployment YoY × 25)'},
 consumerPrices:{name:['Precios al consumo','Consumer prices'],inputs:['cpi'],formula:'clamp(25 + CPI YoY × 12)'},
 resourcesFx:{name:['Energía y dólar','Energy and dollar'],inputs:['oil','dollar'],formula:'clamp(40 + oil 90D % × 0.55 − dollar 90D % × 0.65)'},
 debtBurden:{name:['Carga de deuda','Debt burden'],inputs:['debtToGdp'],formula:'clamp(35 + max(0, debt/GDP − 80) × 0.75)'},
 fiscalImpulse:{name:['Impulso fiscal','Fiscal impulse'],inputs:['federalDebt'],formula:'clamp(35 + debt YoY × 3)'}
};
export const SOURCES={
 mises:{title:'Ludwig von Mises · The Function of Prices, Wage Rates, and Interest Rates (1946)',url:'https://mises.org/online-book/causes-economic-crisis-and-other-essays-and-after-great-depression/5-trade-cycle-and-credit-expansion-economic-consequences-cheap-money-1946/iii-function-prices-wage-rates-and-interest-rates'},
 hayek:{title:'F. A. Hayek · The Use of Knowledge in Society (1945)',url:'https://www.econlib.org/library/Essays/hykKnw.html'},
 rothbard:{title:'Murray N. Rothbard · Man, Economy, and State, §8.2: The Effect of Net Investment',url:'https://mises.org/online-book/man-economy-and-state-power-and-market/8-production-entrepreneurship-and-change/2-effect-net-investment'}
};
export const LENSES=[
 {id:'money',name:['Dinero y coordinación temporal','Money and intertemporal coordination'] as Pair,keys:['money','monetaryStance'],source:'mises' as const,
 theory:['Mises relaciona el cálculo empresarial con precios y tipos de interés. La pregunta es si los proyectos pueden sostenerse con recursos y ahorro disponibles.','Mises connects entrepreneurial calculation to prices and interest rates. The question is whether available resources and saving can sustain projects.'] as Pair,
 hypothesis:['Si la expansión monetaria y una orientación monetaria más expansiva dominan la composición, conviene investigar inversión sensible a tipos y su financiación. M2 por sí solo no demuestra crédito artificial ni malinversión.','If money expansion and a more expansionary monetary stance dominate the composition, investigate rate-sensitive investment and its financing. M2 alone does not establish artificial credit or malinvestment.'] as Pair,
 confirm:['Contrastar la secuencia entre dinero, crédito e inversión; hacen falta ahorro, préstamos y composición sectorial de inversión, que este índice no mide.','Cross-check the sequence of money, credit and investment; saving, lending and investment composition are needed and are not measured by this index.'] as Pair,
 alternative:['Mayor demanda de dinero, cambios regulatorios o inversión financiada con ahorro podrían explicar parte del patrón.','Higher money demand, regulatory changes or saving-funded investment could explain part of the pattern.'] as Pair,
 weaken:['La hipótesis pierde apoyo si no hay expansión crediticia previa o si ahorro e inversión evolucionan de forma compatible.','The hypothesis weakens without preceding credit expansion or when saving and investment evolve consistently.'] as Pair},
 {id:'credit',name:['Crédito y refinanciación','Credit and refinancing'] as Pair,keys:['creditRisk','termStructure'],source:'mises' as const,
 theory:['El marco misesiano plantea revisar la rentabilidad de proyectos cuando cambian las condiciones financieras; no identifica automáticamente toda contracción como corrección de un auge.','The Misesian framework calls for reassessing project profitability when financing conditions change; it does not automatically identify every contraction as a boom correction.'] as Pair,
 hypothesis:['Si diferenciales, volatilidad e inversión de curva sostienen la lectura, la hipótesis a contrastar es dificultad de financiación y reajuste de proyectos. El índice mezcla precios de mercado con una señal de plazos.','If spreads, volatility and curve inversion underpin the reading, test financing difficulty and project adjustment. The index combines market prices with a maturity signal.'] as Pair,
 confirm:['Buscar persistencia en Baa, VIX y curva; contrastar después impagos, condiciones bancarias y vencimientos, no incluidos aquí.','Look for persistence in Baa, VIX and the curve; then cross-check defaults, bank lending standards and maturities, not included here.'] as Pair,
 alternative:['Primas por plazo, noticias puntuales o aversión al riesgo pueden mover estas señales sin una contracción general del crédito.','Term premia, isolated news or risk aversion can move these signals without a general credit contraction.'] as Pair,
 weaken:['Diferenciales estables, crédito accesible y ausencia de deterioro real debilitan una lectura de reajuste crediticio.','Stable spreads, accessible credit and no real-economy deterioration weaken a credit-adjustment reading.'] as Pair},
 {id:'real',name:['Capital, producción y empleo','Capital, production and employment'] as Pair,keys:['production','labour'],source:'rothbard' as const,
 theory:['Rothbard distingue ahorro, inversión y reasignación de factores entre etapas productivas. Un agregado industrial no permite observar por sí solo esa estructura.','Rothbard distinguishes saving, investment and factor reallocation across production stages. An industrial aggregate cannot reveal that structure by itself.'] as Pair,
 hypothesis:['Si producción, capacidad y empleo explican los puntos, examinar un posible reajuste de recursos. Para hablar de malinversión hay que demostrar la conexión con decisiones previas y financiación.','If production, capacity and employment explain the points, examine possible resource adjustment. Malinvestment requires evidence connecting earlier decisions and financing.'] as Pair,
 confirm:['Contrastar producción y capacidad interanuales con variación del paro; añadir inversión por sectores, productividad y movilidad laboral.','Cross-check annual production and capacity changes with unemployment changes; add sectoral investment, productivity and labour mobility.'] as Pair,
 alternative:['Productividad, demografía, huelgas o shocks de oferta pueden producir señales parecidas sin el mecanismo de ciclo crediticio.','Productivity, demographics, strikes or supply shocks can produce similar signals without a credit-cycle mechanism.'] as Pair,
 weaken:['Producción y empleo resistentes o pérdidas concentradas en un shock sectorial debilitan la lectura de reajuste general.','Resilient production and employment or losses concentrated in a sectoral shock weaken a broad adjustment interpretation.'] as Pair},
 {id:'prices',name:['Precios relativos y restricción fiscal','Relative prices and fiscal constraints'] as Pair,keys:['consumerPrices','resourcesFx','debtBurden','fiscalImpulse'],source:'hayek' as const,
 theory:['Hayek explica el papel informativo de los precios y los límites del conocimiento agregado. Aplicar esa cautela aquí exige separar inflación, energía, divisas y financiación pública.','Hayek explains the informational role of prices and the limits of aggregate knowledge. Applying that caution here requires separating inflation, energy, currencies and public financing.'] as Pair,
 hypothesis:['Si precios y deuda explican los puntos, contrastar costes, poder adquisitivo y necesidades de financiación. La conexión fiscal es una aplicación editorial de este sitio, no un diagnóstico de Hayek.','If prices and debt explain the points, cross-check costs, purchasing power and financing needs. The fiscal connection is this site’s editorial application, not a diagnosis by Hayek.'] as Pair,
 confirm:['Separar IPC interanual, petróleo y dólar de deuda/PIB y crecimiento de deuda; añadir servicio de deuda, vencimientos y expectativas.','Separate annual CPI, oil and dollar movements from debt/GDP and debt growth; add debt service, maturities and expectations.'] as Pair,
 alternative:['Oferta energética, tipos de cambio, efectos base y denominador del PIB pueden explicar el resultado sin monetización de deuda.','Energy supply, exchange rates, base effects and the GDP denominator can explain the result without debt monetization.'] as Pair,
 weaken:['Desinflación persistente y menores necesidades de refinanciación debilitan la hipótesis; deuda alta por sí sola no demuestra insolvencia.','Persistent disinflation and lower refinancing needs weaken the hypothesis; high debt alone does not establish insolvency.'] as Pair}
];
export function contributionAnalysis(edition:Edition|null){
 const model=edition?.model;
 const rows=Object.entries(WEIGHTS).map(([key,weight])=>{const value=model?.scores[key];const available=model?.signalReady[key]===true&&typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=100;return {key,weight,score:available?value:null,effectiveWeight:0,points:null as number|null,deviation:null as number|null};});
 const availableWeight=rows.reduce((s,r)=>s+(r.score===null?0:r.weight),0);
 for(const row of rows)if(row.score!==null&&availableWeight>0){row.effectiveWeight=row.weight/availableWeight;row.points=row.score*row.effectiveWeight;row.deviation=(row.score-50)*row.effectiveWeight;}
 const total=rows.reduce((s,r)=>s+(r.points??0),0),score=model?.scores.composite;
 const valid=!!edition&&edition.status!=='WITHHELD'&&model?.modelStatus!=='withheld'&&availableWeight>=.7-1e-9&&typeof score==='number'&&Number.isFinite(score)&&Math.round(total)===score&&Math.abs(availableWeight-(model?.availableWeight??0))<1e-6;
 return {valid,rows,availableWeight,total,score:valid?score:null,rounding:valid?score-total:null};
}
export function scenario(score:number,lensId:string,locale:Locale){
 if(!Number.isInteger(score)||score<0||score>100)throw new RangeError('Score must be an integer from 0 to 100');
 const lens=LENSES.find(l=>l.id===lensId);if(!lens)throw new RangeError('Unknown lens');
 const groupWeight=lens.keys.reduce((sum,key)=>sum+WEIGHTS[key as keyof typeof WEIGHTS],0);
 const lift=Math.min(20,100-score,score*(1-groupWeight)/groupWeight);
 const groupScore=score+lift,otherScore=score-lift*groupWeight/(1-groupWeight);
 const illustration={groupWeight,groupScore,otherScore,groupPoints:groupScore*groupWeight,otherPoints:otherScore*(1-groupWeight),total:score};
 const f=(n:number)=>new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(n);
 const prefix=locale==='es'?`Un ${score}/100 puede componerse, a modo de ejemplo, con este grupo en ${f(groupScore)}/100 y el resto en ${f(otherScore)}/100: ${f(illustration.groupPoints)} + ${f(illustration.otherPoints)} = ${score} puntos. Es una composición aritmética hipotética, con cobertura completa; no son datos observados ni se garantiza que las fórmulas originales puedan producir exactamente ese vector.`:`For illustration, ${score}/100 can comprise this group at ${f(groupScore)}/100 and the rest at ${f(otherScore)}/100: ${f(illustration.groupPoints)} + ${f(illustration.otherPoints)} = ${score} points. This is a hypothetical arithmetic composition with full coverage; it is neither observed data nor a guarantee that the original formulas can produce this exact vector.`;
 const boundary=score===0||score===100?(locale==='es'?' En este extremo, todos los componentes disponibles deben quedar cerca del mismo límite para redondear al agregado; las cuatro lecturas no representan cuatro composiciones radicalmente distintas.':' At this boundary, all available components must lie near the same limit to round to the aggregate; the four readings are not four radically different compositions.'):'';
 return {id:`${score}-${lens.id}`,score,lens:lens.id,illustration,title:pick(lens.name,locale),summary:prefix+' '+pick(lens.hypothesis,locale)+boundary,confirmation:pick(lens.confirm,locale),alternative:pick(lens.alternative,locale),weakening:pick(lens.weaken,locale),source:SOURCES[lens.source]};
}
export function scenarioCatalogue(locale:Locale){return Array.from({length:31},(_,i)=>LENSES.map(l=>scenario(i+40,l.id,locale))).flat();}
