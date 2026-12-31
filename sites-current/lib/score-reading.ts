import type {Edition,Locale} from './economics/types';
import {COMPONENTS,LENSES,SOURCES,pick,contributionAnalysis} from './market-interpretation';
import {verifiedHomeIndex} from './home-coverage';
import {interpretationTrace} from './interpretation-trace';
import {indexRobustness} from './index-robustness';

type Pair=readonly [string,string];
type LensId=typeof LENSES[number]['id'];
// The bracket selects an editorial investigation, never an economic regime.
// Every entry contributes a different hypothesis or evidence check.
const focus:readonly (readonly [LensId,string,string])[]=[
 ['credit','Comprueba si un valor extremo obedece a varios componentes en el mínimo o a una edición incompleta.','Check whether the extreme comes from several components at their floor or from incomplete evidence.'],
 ['money','Distingue una caída de M2 de una caída de préstamos: no son el mismo canal.','Distinguish a fall in M2 from a fall in lending: they measure different channels.'],
 ['real','Busca si la producción cae en una sola industria o de forma generalizada.','Look for whether output is falling in one sector or across industries.'],
 ['prices','Distingue caída del IPC de desaceleración de la inflación: el nivel de precios puede seguir subiendo.','Distinguish a fall in CPI from slowing inflation: the price level can still rise.'],
 ['credit','Revisa si el diferencial Baa se estrecha porque baja la prima corporativa o porque sube la referencia del Tesoro.','Check whether the Baa spread narrows because corporate yields fall or Treasury yields rise.'],
 ['money','Compara crecimiento monetario nominal con inflación: la demanda de saldos reales podría haber cambiado.','Compare nominal money growth with inflation: demand for real balances may have shifted.'],
 ['real','Contrasta capacidad utilizada y producción: pueden divergir si cambia la capacidad disponible.','Compare capacity use and output: they can diverge if available capacity changes.'],
 ['credit','Busca si el VIX bajo convive con un diferencial Baa persistente: calma bursátil no es financiación barata.','Check if low VIX coexists with a persistent Baa spread: equity calm is not cheap financing.'],
 ['prices','Compara deuda nominal y deuda/PIB para ver si el cambio nace del numerador o del denominador.','Compare nominal debt with debt/GDP to distinguish numerator from denominator effects.'],
 ['real','Antes de leer el paro, contrasta participación y horas trabajadas: una tasa baja no las sustituye.','Before interpreting unemployment, check labour participation and hours: a low rate is no substitute.'],
 ['money','Contrasta el nivel del tipo oficial con su cambio interanual: una pausa no es un recorte.','Compare the policy rate level with its annual change: a pause is not a cut.'],
 ['credit','Descompón la pendiente en tipos a dos y diez años: el mismo diferencial puede nacer en cualquiera de los extremos.','Split the curve into two- and ten-year yields: the same spread can originate at either end.'],
 ['real','Comprueba si la producción resiste porque se reponen inventarios o porque crece la demanda final.','Check whether output holds up because of inventory restocking or stronger final demand.'],
 ['prices','Separa moderación del petróleo y fortaleza del dólar antes de atribuir el resultado a un único shock.','Separate weaker oil from a stronger dollar before attributing the result to one shock.'],
 ['money','Revisa el mismo mes del año anterior: un efecto base puede cambiar M2 interanual sin alterar el ritmo reciente.','Check the same month a year ago: a base effect can move annual M2 without changing recent momentum.'],
 ['credit','Compara varias observaciones de Baa: un cierre puntual puede esconder un aumento persistente previo.','Compare several Baa observations: one close can obscure an earlier persistent increase.'],
 ['real','Contrasta producción y capacidad una vez aislado un sector grande: un promedio puede ocultar dispersión.','Compare output and utilisation after isolating a large sector: an average can hide dispersion.'],
 ['prices','Examina si la desinflación de bienes se refleja en servicios antes de generalizar la lectura del IPC.','Check whether goods disinflation extends to services before generalising from CPI.'],
 ['money','Comprueba el periodo que comparten inflación y tipo nominal: mezclar fechas desfigura el tipo real ex post.','Check the periods shared by inflation and nominal rates: mixing dates distorts the ex-post real rate.'],
 ['credit','Distingue un repunte del VIX de una ampliación de Baa: volatilidad de acciones y coste relativo de crédito pueden moverse separados.','Distinguish rising VIX from widening Baa: equity volatility and relative credit costs can move separately.'],
 ['real','Comprueba si se deteriora primero la utilización de capacidad o el empleo. El orden ayuda a formular una hipótesis, no a demostrarla.','Check whether utilisation or employment deteriorates first. The sequence informs a hypothesis but does not prove it.'],
 ['prices','Contrasta si el IPC anual cambia por el último mes o por el mes que desaparece de la comparación.','Check whether annual CPI changes because of the latest month or the month dropping from the comparison.'],
 ['money','Contrasta M2 con préstamos bancarios y ahorro: más depósitos no prueban una expansión del crédito a proyectos nuevos.','Compare M2 with bank lending and saving: more deposits do not establish credit expansion into new projects.'],
 ['credit','Si la curva deja de estar invertida, comprueba si el tramo corto cae o el largo sube antes de llamarlo alivio.','If the curve uninverts, check whether short yields fell or long yields rose before calling it relief.'],
 ['real','Investiga si mejora la producción mientras empeora el empleo: productividad y horas pueden explicar la divergencia.','Investigate rising output with weaker employment: productivity and hours may explain the divergence.'],
 ['prices','Busca compensaciones: un total cercano a 50 puede ocultar presiones en precios y alivio en otras señales.','Look for offsets: a total near 50 can hide price pressure and relief elsewhere.'],
 ['money','Si el dinero suma puntos, contrasta qué ocurre con la inversión sensible a tipos en lugar de extrapolar a Bitcoin.','If money adds points, compare rate-sensitive investment instead of extrapolating to Bitcoin.'],
 ['credit','Si el crédito suma puntos, comprueba si persisten Baa y VIX y si también se endurecen las condiciones bancarias.','If credit adds points, check whether Baa and VIX stay elevated and bank standards tighten too.'],
 ['real','Si la producción suma presión pero el empleo no, compara nuevos pedidos y horas antes de asumir un retraso del paro.','If output adds pressure but jobs do not, compare new orders and hours before assuming a lag in unemployment.'],
 ['prices','Si petróleo y dólar divergen, compara precios de importación antes de concluir transmisión al IPC.','If oil and the dollar diverge, compare import prices before inferring CPI transmission.'],
 ['money','Examina si la expansión de dinero coincide con aumento de ahorro o con financiación más fácil sin más ahorro.','Check whether monetary expansion coincides with more saving or easier financing without it.'],
 ['credit','Contrasta el diferencial Baa con vencimientos próximos: el coste marginal y el coste promedio de la deuda pueden divergir.','Compare the Baa spread with near-term maturities: marginal versus average borrowing costs can diverge.'],
 ['real','Si caen capacidad y producción juntas, contrasta inventarios y pedidos para distinguir oferta y demanda.','If utilisation and output fall together, compare inventories and orders to distinguish supply from demand.'],
 ['prices','Si la deuda aporta presión, separa el crecimiento de deuda del gasto en intereses y el calendario de vencimientos.','If debt adds pressure, separate debt growth from interest expenses and maturity schedules.'],
 ['money','Contrasta el tipo real ex post con expectativas de inflación: no mide el tipo real esperado ni el tipo natural.','Compare the ex-post real rate with inflation expectations: it measures neither the expected real rate nor the natural rate.'],
 ['credit','Contrasta una ampliación conjunta de Baa y la curva con impagos efectivos: las primas también reflejan anticipaciones.','Compare joint moves in Baa and the curve with actual defaults: premia can reflect expectations too.'],
 ['real','Contrasta cierres y reaperturas de capacidad antes de atribuir una reasignación de capital a decisiones del auge anterior.','Check capacity closures and reopenings before linking capital reallocation to decisions made during the prior boom.'],
 ['prices','Con inflación persistente, cruza energía, servicios y salarios antes de atribuir el resultado a un único canal monetario.','With persistent inflation, check energy, services and wages before attributing the result to one monetary channel.'],
 ['money','Prueba si el cambio crediticio precede al desplazamiento hacia proyectos de maduración larga: la simultaneidad no basta.','Test whether the credit change precedes a shift to long-maturity investment: simultaneity is not enough.'],
 ['credit','Separa tensión de refinanciación de una subida de prima por plazo: compara emisión corporativa, vencimientos y diferenciales.','Separate refinancing strain from a rise in term premia: compare corporate issuance, maturities and spreads.'],
 ['real','Exige amplitud en producción y empleo antes de hablar de reajuste general: compara industrias y duración del deterioro.','Require breadth across output and employment before calling it broad adjustment: compare industries and persistence.'],
 ['prices','Cruza deuda/PIB con ingresos y vencimientos: una ratio elevada no es prueba de insolvencia ni de monetización.','Compare debt/GDP with revenues and maturities: a high ratio does not prove insolvency or monetisation.'],
 ['money','Busca si los precios de bienes de capital suben en relación con los de consumo; el total no observa esa estructura.','Look for capital-goods prices rising relative to consumer goods: the total does not observe that structure.'],
 ['credit','Comprueba si caen emisiones a pesar de que el crédito cotiza: los precios no observan por sí solos el volumen disponible.','Check whether issuance falls despite quoted credit prices: prices alone do not measure available volumes.'],
 ['real','Contrasta la hipótesis de reasignación con productividad, oferta de trabajo y shocks sectoriales antes de elegir una explicación.','Compare reallocation with productivity, labour supply and sector-specific shocks before choosing an explanation.'],
 ['prices','Comprueba si la presión fiscal es sensible al crecimiento nominal: un denominador más alto puede cambiar deuda/PIB sin repagar deuda.','Check fiscal pressure’s sensitivity to nominal growth: a larger denominator can move debt/GDP without debt repayment.'],
 ['money','Somete la lectura a un contraste rival: mayor demanda de dinero puede alterar M2 sin el mecanismo austríaco propuesto.','Test a competing reading: higher demand for money may move M2 without the proposed Austrian mechanism.'],
 ['credit','Examina si el resultado sobrevive al apartar un componente saturado en 100: no confundas un tope de fórmula con evidencia adicional.','Check whether the result holds after setting aside a component capped at 100: a formula ceiling is not additional evidence.'],
 ['real','Si el deterioro parece sincronizado, comprueba revisiones históricas y fecha real de publicación antes de inferir la secuencia.','If deterioration appears synchronous, check historical revisions and publication dates before inferring sequence.'],
 ['prices','Contrasta cuántas señales están en el tope: dos economías distintas pueden producir el mismo total por saturación.','Check how many signals are at their ceiling: saturation can give different economies the same total.'],
 ['credit','En el extremo 100, abre los componentes y verifica convergencia, cobertura y fuentes independientes. El límite no expresa certeza.','At the 100 ceiling, inspect components, coverage and independent sources. The limit does not express certainty.'],
];
const bands:readonly Pair[]=[
 ['Comprobar el extremo','Check the extreme'],['Separar calma y ausencia','Distinguish calm from missing evidence'],
 ['Buscar señales que discrepan','Look for divergent signals'],['Aislar cada canal','Isolate each channel'],
 ['Comprobar la secuencia','Check the sequence'],['Buscar lo que se compensa','Look for offsets'],
 ['Contrastar confirmación','Look for confirmation'],['Probar explicaciones rivales','Test competing explanations'],
 ['Medir amplitud y persistencia','Check breadth and persistence'],['Verificar robustez en los extremos','Verify robustness at the edges']
];
export const QUOTES={
 hayek:{author:'F. A. Hayek',work:'The Use of Knowledge in Society (1945)',text:'the utilization of knowledge which is not given to anyone in its totality',url:'https://files.libertyfund.org/files/2486/Hayek_Knowledge1945.pdf'},
 mises:{author:'Ludwig von Mises',work:'Human Action, XX.8 (1949)',text:'brought about by credit expansion',url:'https://mises.org/online-book/human-action/chapter-xx-interest-credit-expansion-and-trade-cycle/8-monetary-or-circulation-credit-theory-trade-cycle'},
};

export function pointReading(value:number,l:Locale){
 if(!Number.isInteger(value)||value<0||value>100)throw new RangeError('Score outside 0–100');
 const distance=Math.abs(value-50);
 if(value===50)return l==='es'?'En la referencia aritmética de 50; no implica que las señales estén en equilibrio.':'At the arithmetic reference of 50; this does not imply the signals are in equilibrium.';
 const direction=value<50?(l==='es'?'por debajo':'below'):(l==='es'?'por encima':'above');
 return l==='es'?`${distance} ${distance===1?'punto':'puntos'} ${direction} de la referencia 50.`:`${distance} ${distance===1?'point':'points'} ${direction} the reference of 50.`;
}

export function getScoreReading(value:number,l:Locale){
 if(!Number.isInteger(value)||value<0||value>100)throw new RangeError('Score outside 0–100');
 const i=Math.floor(value/2),[lensId,es,en]=focus[i];const lens=LENSES.find(k=>k.id===lensId)!;
 return {point:pointReading(value,l),lo:2*i,hi:Math.min(100,2*i+1),band:pick(bands[Math.min(9,Math.floor(value/10))],l),prompt:l==='es'?es:en,lensId,lens,lensName:pick(lens.name,l),source:SOURCES[lens.source],quote:lensId==='money'||lensId==='credit'?QUOTES.mises:QUOTES.hayek};
}
export function observedReading(edition:Edition|null,l:Locale){
 const a=contributionAnalysis(edition);
 if(!edition||!a.valid||a.score===null||verifiedHomeIndex(edition)?.score!==a.score)return null;
 const trace=interpretationTrace(edition),ready=a.rows.filter(r=>r.score!==null);
 if(!ready.every(r=>trace[r.key]?.matches))return null;
 const named=(row:typeof ready[number]|undefined)=>row?{key:row.key,label:pick(COMPONENTS[row.key].name,l),delta:row.deviation??0,inputs:row.key==='fiscalImpulse'&&trace[row.key]?.inputs[0]?.series==='treasuryDebt'?['treasuryDebt']:COMPONENTS[row.key].inputs}:null;
 const leader=[...ready].sort((a,b)=>Math.abs(b.deviation??0)-Math.abs(a.deviation??0))[0];
 const positive=named([...ready].filter(r=>(r.deviation??0)>0).sort((a,b)=>(b.deviation??0)-(a.deviation??0))[0]);
 const negative=named([...ready].filter(r=>(r.deviation??0)<0).sort((a,b)=>(a.deviation??0)-(b.deviation??0))[0]);
 const lens=leader?LENSES.find(lens=>lens.keys.includes(leader.key)):undefined;
 const weightedSum=ready.reduce((sum,row)=>sum+(row.score??0)*row.weight,0);
 const cpi=trace.consumerPrices?.matches?trace.consumerPrices.inputs[0]:null;
 const month=(stamp:string)=>Number(stamp.slice(0,4))*12+Number(stamp.slice(5,7));
 const cpiWindow=cpi?.start&&cpi.end?{start:cpi.start.slice(0,7),end:cpi.end.slice(0,7),months:month(cpi.end)-month(cpi.start)}:null;
 return {score:a.score,reading:getScoreReading(a.score,l),weight:a.availableWeight,total:a.total,weightedSum,
  used:ready.length,totalSignals:a.rows.length,cpiWindow,robustness:indexRobustness(a.rows),leader:named(leader),positive,negative,lens:lens??null};
}
