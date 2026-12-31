import {BY_KEY} from '../lib/economics/registry';
import type {Locale} from '../lib/economics/types';
import {link} from '../lib/routes';

export const groups = {
  macro: ['m2','prices','rates','curve','creditSpread','policy','production','labour','debt','resources'],
  austrian: ['cycle','time','capital','cantillon','knowledge'],
  bitcoin: ['issuance','proof','drawdown','adoption','ratio'],
  method: ['score','coverage','correlation','vintage'],
} as const;
export type Group = keyof typeof groups;
export type Topic = typeof groups[Group][number];
type Pair = [es:string,en:string];
export const groupNames:Record<Group,Pair> = {
  macro:['Macro','Macro'], austrian:['Escuela austríaca','Austrian economics'],
  bitcoin:['Bitcoin','Bitcoin'], method:['Método','Method']
};
type Reference = [label:string,url:string];
const fred=(key:string):Reference=>['FRED · '+BY_KEY[key].id,BY_KEY[key].sourceUrl];
const hayek:Reference=['Hayek · Monetary Theory and the Trade Cycle','https://mises.org/library/book/monetary-theory-and-trade-cycle'];
const mises:Reference=['Mises · Human Action','https://mises.org/library/book/human-action'];
const chain:Reference=['Bitcoin · Block Chain','https://developer.bitcoin.org/devguide/block_chain.html'];
const price:Reference=['Blockchain.com · BTC/USD',BY_KEY.bitcoin.sourceUrl];
const fed:Reference=['Federal Reserve · Open market operations','https://www.federalreserve.gov/monetarypolicy/bst_openmarketops.htm'];
interface Concept {
  title:Pair; definition:Pair; example:Pair; austrian:Pair; bitcoin:Pair;
  limit:Pair; technical:Pair; references:Reference[]; related:Topic[];
}
export const reviewed='2026-12-23';
export const concepts:Record<Topic,Concept>={
 m2:{
  title:['M2 y liquidez','M2 and liquidity'],
  definition:['M2 reúne efectivo y varios tipos de depósitos y fondos monetarios de EE. UU. Mide un saldo. La facilidad para vender sin mover el precio es otra clase de liquidez.','M2 includes cash, several kinds of US deposits and certain money market funds. It measures a stock. Ease of selling without moving a price is a different kind of liquidity.'],
  example:['Si una familia pasa dinero de su cuenta corriente a una de ahorro incluida en M2, cambia su cartera y M2 puede quedar igual.','Moving money from a checking account to a savings account included in M2 can leave M2 unchanged.'],
  austrian:['Importa por qué canal llega el dinero. Un préstamo a promotores puede mover primero el precio del suelo.','The channel matters. Lending to developers could move land prices first.'],
  bitcoin:['Más depósitos pueden quedarse en el banco. Para contrastar la demanda de BTC harían falta datos de flujos y de otros países.','Extra deposits can stay in the bank. Testing BTC demand would require flows and data from other countries.'],
  limit:['M2 estadounidense cubre solo parte de la liquidez global.','US M2 covers only part of global liquidity.'],
  technical:['Se usa la variación porcentual frente al mismo mes del año anterior. Con un crecimiento del 4 %, la señal da 74. Cerca de los extremos, el límite de 0 a 100 reduce la sensibilidad.','The input is percentage growth against the same month one year earlier. At 4% growth the component scores 74. The 0–100 bounds reduce sensitivity near the extremes.'],
  references:[fred('m2')],related:['cantillon','policy','correlation']
 },
 prices:{
  title:['Inflación, IPC y PCE','Inflation, CPI and PCE'],
  definition:['El IPC sigue el coste de una cesta. El índice de precios PCE cubre también gastos que terceros pagan por los hogares y usa otras ponderaciones.','CPI tracks the cost of a basket. The PCE price index also covers spending on households’ behalf and uses different weights.'],
  example:['Si una cesta pasa de 100 a 105 y después a 107,10, la inflación baja del 5 % al 2 %. Es desinflación. Una caída general del nivel de precios sería deflación.','If a basket goes from 100 to 105 to 107.10, inflation slows from 5% to 2%. That is disinflation. A fall in the general price level would be deflation.'],
  austrian:['Un promedio estable puede ocultar cambios entre los precios de maquinaria, vivienda y consumo.','A steady average can hide shifts between machinery, housing and consumer prices.'],
  bitcoin:['Una oferta previsible de BTC puede interesar al ahorrador. Su poder adquisitivo frente a esa cesta puede caer.','Predictable BTC supply may appeal to savers. Its purchasing power against that basket can still fall.'],
  limit:['Tu cesta puede diferir de la media. Un efecto base puede cambiar la tasa anual sin cambiar el último mes.','Your basket can differ from the average. A base effect can move the annual rate even with a flat latest month.'],
  technical:['El IPC entra directamente en precios y también en el tipo real ex post. Ambos componentes comparten información. El modelo no sustituye el IPC por el PCE.','CPI enters consumer prices directly and the ex-post real rate indirectly. These components share information. The model does not substitute PCE for CPI.'],
  references:[fred('cpi'),['BEA · CPI / PCE','https://www.bea.gov/help/faq/555']],related:['rates','cantillon','vintage']
 },
 rates:{
  title:['Tipos reales y nominales','Real and nominal rates'],
  definition:['El tipo nominal expresa el interés en dinero. El real descuenta el cambio de poder adquisitivo. Al decidir hoy importa la inflación esperada.','Nominal interest is measured in money. Real interest adjusts for purchasing power. Expected inflation matters when deciding today.'],
  example:['Un 5 % de interés y un 3 % de inflación durante el mismo año dejan cerca de un 2 % real.','5% interest and 3% inflation over the same year leave about 2% in real terms.'],
  austrian:['La hipótesis del ciclo pregunta si el crédito aleja el tipo de mercado del que coordinaría ahorro e inversión. Ese tipo natural es inobservable.','Cycle theory asks whether credit pushes market rates away from the rate that would coordinate saving and investment. This natural rate is unobservable.'],
  bitcoin:['Si sube el rendimiento real de una letra, aumenta el coste de oportunidad de mantener BTC sin rendimiento contractual.','A higher real bill yield increases the opportunity cost of holding BTC without contractual income.'],
  limit:['Una bajada de tipos también puede responder a una economía débil.','Rate cuts can also be a response to a weak economy.'],
  technical:['En la relación de Fisher, (1 + i)/(1 + πᵉ) − 1 usa interés nominal i e inflación esperada πᵉ en decimales para el mismo plazo. Aquí se resta la inflación interanual realizada al tipo de fondos federales del último mes común. Es una aproximación ex post en puntos porcentuales.','The Fisher relation (1 + i)/(1 + πᵉ) − 1 uses the nominal rate i and expected inflation πᵉ as decimals for the same horizon. Here, realised annual CPI inflation is subtracted from the federal funds rate for the latest common month. This is an ex-post proxy in percentage points.'],
  references:[fred('fedFunds'),['New York Fed · r-star','https://www.newyorkfed.org/research/policy/rstar']],related:['time','curve','prices']
 },
 curve:{
  title:['Curva de tipos','Yield curve'],
  definition:['Compara el rendimiento del Tesoro a diez años con el de dos. Hay inversión cuando el plazo largo paga menos.','Compare ten-year and two-year Treasury yields. The curve inverts when the longer maturity yields less.'],
  example:['Con un 4 % a diez años y un 4,5 % a dos, la pendiente es −0,5 puntos porcentuales.','At 4% for ten years and 4.5% for two, the slope is −0.5 percentage points.'],
  austrian:['Una financiación corta más cara puede presionar a proyectos largos que deben refinanciarse.','More expensive short funding can put pressure on long projects that need refinancing.'],
  bitcoin:['El coste de renovar deuda puede afectar a mineros apalancados aunque el protocolo no cambie.','Refinancing costs can affect leveraged miners even if the protocol stays the same.'],
  limit:['La prima por plazo y las expectativas pueden cambiar por separado. Una inversión no fecha una recesión.','Term premia and expectations can move independently. Inversion cannot date a recession.'],
  technical:['La señal usa el diferencial publicado T10Y2Y. Para pendientes positivas o nulas da 35. Con −0,5 da 52,5 antes del redondeo y 53 después. Dos curvas muy distintas pueden puntuar igual.','The input is the published T10Y2Y spread. Nonnegative slopes score 35. A slope of −0.5 gives 52.5 before rounding and 53 after. Very different curves can get the same score.'],
  references:[fred('yieldCurve')],related:['rates','capital','creditSpread']
 },
 creditSpread:{
  title:['Diferencial de crédito','Credit spread'],
  definition:['Mide el rendimiento adicional que exige el mercado a una empresa frente al Tesoro. Puede reflejar riesgo de impago o dificultad para vender el bono.','The extra yield demanded from corporate borrowers relative to Treasuries can reflect default risk or difficulty selling a bond.'],
  example:['Un bono Baa al 6 % frente al Tesoro al 4 % deja 2 puntos porcentuales, equivalentes a 200 puntos básicos.','A 6% Baa yield against a 4% Treasury yield leaves 2 percentage points, or 200 basis points.'],
  austrian:['El crédito barato puede sostener proyectos que dejan de ser viables al aumentar la prima de financiación.','Cheap credit can sustain projects that become unviable as financing premia rise.'],
  bitcoin:['La reducción de apalancamiento puede provocar ventas de BTC para conseguir efectivo.','Deleveraging could trigger BTC sales to raise cash.'],
  limit:['El diferencial puede subir porque cae el rendimiento del Tesoro, incluso sin cambios en el bono corporativo.','A falling Treasury yield can widen the spread even when the corporate yield is unchanged.'],
  technical:['La señal combina el diferencial Baa a diez años con VIX, volatilidad implícita de la renta variable. Ninguno se redistribuye en la beta pública. Su peso queda fuera del denominador.','The component combines the Baa spread over ten-year Treasuries with VIX, an equity implied volatility measure. Neither is redistributed in the public beta. Their component weight is excluded from the denominator.'],
  references:[fred('creditSpread'),fred('vix')],related:['coverage','cycle','drawdown']
 },
 policy:{
  title:['Política monetaria · QE y QT','Monetary policy · QE and QT'],
  definition:['El banco central puede influir en los tipos cortos o modificar su cartera de activos. Las compras a gran escala se conocen como QE. Reducir el balance se conoce como QT.','The central bank can steer short rates or change its asset portfolio. Large-scale purchases are known as QE. Balance sheet reduction is known as QT.'],
  example:['Dejar vencer parte de los bonos sin reinvertir el principal puede reducir la cartera sin venderlos.','Letting bonds mature without reinvesting all principal can shrink the portfolio without selling securities.'],
  austrian:['Importa si el cambio de financiación favorece proyectos de mayor duración sin más ahorro real.','Ask whether funding changes favour longer projects without additional real saving.'],
  bitcoin:['Las compras de bonos pueden alterar las carteras. La parte que llegue a BTC depende de las decisiones de los inversores.','Bond purchases may shift portfolios. Investors determine what portion, if any, reaches BTC.'],
  limit:['Reservas bancarias, M2 y crédito privado pueden evolucionar de forma distinta.','Bank reserves, M2 and private credit can move differently.'],
  technical:['El índice usa M2, el cambio de tipos y una aproximación al tipo real. No estima el efecto causal de las compras de activos. La política puede reaccionar al ciclo.','The score uses M2, rate changes and a real-rate proxy. It does not estimate a causal effect of purchases. Policy may itself respond to the cycle.'],
  references:[fed,['Federal Reserve · 2022','https://www.federalreserve.gov/newsevents/pressreleases/monetary20220504b.htm']],related:['m2','rates','cantillon']
 },
 production:{
  title:['Producción y capacidad','Production and capacity'],
  definition:['La producción industrial mide actividad física. La utilización estima qué parte de la capacidad disponible se usa. La encuesta de Chicago recoge opiniones regionales.','Industrial output measures physical activity. Utilisation estimates the share of capacity in use. The Chicago survey records regional views.'],
  example:['Una fábrica añade una línea y produce más. Si amplía su capacidad aún más deprisa, baja su utilización.','A factory adds a line and makes more goods. If capacity expands faster, utilisation falls.'],
  austrian:['Para detectar inversiones difíciles de sostener, compara pedidos, inventarios y rentabilidad por etapa productiva.','To identify potentially unsustainable investments, compare orders, inventories and profitability at each production stage.'],
  bitcoin:['El coste y el suministro de equipos de minería pueden depender del ciclo industrial. Eso no fija el precio de BTC.','Mining equipment costs and supply can depend on the industrial cycle. That does not set the BTC price.'],
  limit:['Una caída sectorial puede coincidir con una expansión de los servicios. El PIB real abarca más actividad y se publica con otro calendario.','A sector decline can coincide with expanding services. Real GDP covers more activity and follows another release calendar.'],
  technical:['Se combinan crecimiento industrial en % y diferencia de utilización en puntos porcentuales frente al mismo mes del año anterior. Ni el PIB trimestral anualizado ni la encuesta sustituyen estas entradas.','The model combines annual industrial growth in % with the annual change in utilisation in percentage points. Neither annualised quarterly GDP growth nor survey data replaces these inputs.'],
  references:[fred('industrialProduction'),fred('capacityUtilization')],related:['labour','capital','vintage']
 },
 labour:{
  title:['Empleo y ciclo','Employment and the cycle'],
  definition:['La tasa de paro mide la proporción de la población activa sin trabajo que cumple los criterios de desempleo. La contratación puede ir por detrás de los pedidos.','The unemployment rate measures the share of the labour force meeting unemployment criteria. Hiring can lag orders.'],
  example:['Una empresa puede agotar primero las horas extra tras una recuperación y contratar meses después.','After a recovery, a firm might use overtime first and start hiring months later.'],
  austrian:['El reajuste entre sectores puede ser costoso si las habilidades de un empleo no encajan en el siguiente.','Reallocation can be costly when workers’ skills do not transfer between sectors.'],
  bitcoin:['Una pérdida de renta puede reducir el ahorro disponible para comprar BTC. Las expectativas de tipos pueden actuar en otra dirección.','Falling income may reduce savings available for BTC. Rate expectations could work in the other direction.'],
  limit:['Si algunas personas dejan de buscar empleo, la tasa puede bajar sin que aumente la contratación.','The rate can fall without new hiring if some people stop looking for work.'],
  technical:['Pasar del 4 % al 5 % suma un punto porcentual, aunque el aumento relativo sea del 25 %. El modelo compara la diferencia en puntos porcentuales frente al mismo mes del año anterior. Un nivel alto estable y uno bajo estable pueden dar el mismo valor.','Moving from 4% to 5% adds one percentage point even though the relative rise is 25%. The annual input uses the first measure. Stable high and low levels can produce identical scores.'],
  references:[fred('unemployment')],related:['production','cycle','score']
 },
 debt:{
  title:['Deuda y déficit','Debt and deficits'],
  definition:['La deuda es un saldo en una fecha. El déficit es el exceso de gasto sobre ingresos en un periodo. La ratio deuda/PIB compara deuda con producción nominal.','Debt is a stock on a date. A deficit is spending in excess of revenue over a period. Debt/GDP compares debt with nominal output.'],
  example:['Con deuda estable de 120 y PIB que pasa de 100 a 110, la ratio baja del 120 % al 109 % aproximadamente.','With debt fixed at 120 and GDP rising from 100 to 110, the ratio falls from 120% to about 109%.'],
  austrian:['Pregunta qué recursos reales absorbe la financiación pública y qué usos alternativos habrían tenido.','Ask what real resources public borrowing absorbs and how else they might have been used.'],
  bitcoin:['Una tesis monetaria sobre BTC necesita identificar cómo se financia el déficit. Emitir bonos no prueba que se cree dinero.','A monetary thesis about BTC requires evidence on deficit financing. Issuing bonds does not establish money creation.'],
  limit:['Importan también los vencimientos y el coste de refinanciación.','Maturities and refinancing costs matter too.'],
  technical:['Carga usa deuda/PIB por encima del umbral de diseño del 80 %. Impulso usa crecimiento de la deuda, una aproximación distinta del saldo presupuestario. El modelo da prioridad a la serie diaria del Tesoro si está vigente y usa la trimestral como alternativa.','Burden uses debt/GDP above a design threshold of 80%. Impulse uses debt growth, a different proxy from the budget balance. The model prefers current daily Treasury data and falls back to quarterly data.'],
  references:[fred('debtToGdp'),fred('federalDebt')],related:['rates','policy','coverage']
 },
 resources:{
  title:['Petróleo y dólar','Oil and the dollar'],
  definition:['El WTI refleja crudo al contado en dólares. El índice amplio del dólar compara la moneda con una cesta ponderada por comercio.','WTI reflects spot crude in dollars. The broad dollar index compares the currency to a trade-weighted basket.'],
  example:['Una subida del crudo en dólares puede costar aún más a un importador cuya moneda se deprecia.','A dollar rise in crude prices can cost even more for an importer whose currency falls.'],
  austrian:['El encarecimiento de un insumo modifica precios relativos y puede cambiar qué proceso de producción resulta viable.','Higher input costs change relative prices and can change which production process is viable.'],
  bitcoin:['El coste eléctrico de un minero depende de su contrato y de su red local. El WTI por sí solo dice poco de su margen.','A miner’s power cost depends on local supply and contract terms. WTI alone says little about margins.'],
  limit:['Una interrupción de oferta y un repunte de demanda pueden encarecer el crudo por motivos opuestos.','A supply disruption and rising demand can push crude prices up for different reasons.'],
  technical:['Se compara cada última observación con la última disponible en o antes del corte de 90 días. El dólar entra con signo negativo. Los intervalos reales pueden ser superiores a 90 días y distintos entre sí, por festivos o por huecos en las series.','Each latest observation is compared with the last one on or before its 90-day cutoff. The dollar enters with a negative sign. Actual intervals may exceed 90 days and differ from one another because of holidays or gaps in the series.'],
  references:[fred('oil'),fred('dollar')],related:['prices','production','proof']
 },
 cycle:{
  title:['Teoría austríaca del ciclo','Austrian cycle theory'],
  definition:['Esta hipótesis estudia cómo el crédito puede cambiar las decisiones de inversión cuando la financiación se abarata sin un aumento equivalente del ahorro real.','This hypothesis studies how credit may change investment when financing gets cheaper without a matching rise in real saving.'],
  example:['Varias empresas amplían fábricas a la vez. Si compiten por los mismos técnicos y materiales, sus costes pueden superar lo previsto.','Several firms expand factories at once. Competing for the same engineers and materials may raise costs above forecasts.'],
  austrian:['La secuencia propuesta va del crédito a proyectos más largos y, si faltan recursos, a cancelaciones o reasignaciones posteriores.','The proposed sequence runs from credit to longer projects and, if resources fall short, later cancellations or reallocation.'],
  bitcoin:['Una granja minera financiada con deuda sirve para contrastar plazos, costes eléctricos y capacidad de refinanciación.','A debt-funded mining operation offers a case for comparing maturities, power costs and refinancing capacity.'],
  limit:['Una mejora de productividad también puede justificar más inversión. El índice no demuestra esta teoría.','Productivity gains can also justify higher investment. The index cannot establish this theory.'],
  technical:['Para distinguir explicaciones, fija por adelantado la secuencia temporal y compara sectores con distinta exposición al crédito. Una inversión que precede a la expansión crediticia debilita esa historia causal.','Specify the sequence in advance and compare sectors with different credit exposures. Investment that predates credit expansion weakens this causal account.'],
  references:[hayek,mises],related:['time','capital','knowledge']
 },
 time:{
  title:['Preferencia temporal','Time preference'],
  definition:['Describe cómo valoramos disponer de un bien hoy frente a recibirlo más adelante, manteniendo iguales las demás condiciones.','How we value having a good today compared with having it later, other things equal.'],
  example:['Posponer consumo puede liberar horas de trabajo y materiales para fabricar una máquina. Ese es el vínculo con el ahorro real.','Postponing consumption can free labour and materials to build a machine. That is the link with real saving.'],
  austrian:['Alargar el proceso productivo requiere poder sostenerlo hasta que entregue bienes finales. El dinero es solo parte de la historia.','Lengthening production requires resources to sustain it until final goods arrive. Money is only part of the story.'],
  bitcoin:['Guardar satoshis puede responder a ahorro, especulación o motivos de custodia. Una dirección inactiva no revela la intención.','Holding sats could reflect saving, speculation or custody choices. An inactive address cannot identify intent.'],
  limit:['Un tipo de mercado incorpora riesgo, inflación y liquidez. No aísla preferencias personales.','Market rates reflect risk, inflation and liquidity. They cannot isolate personal preferences.'],
  technical:['En un ejemplo de descuento, 100 dentro de dos años valen hoy 100/(1+r)² con r anual constante. Esta ilustración no estima la preferencia temporal de la población ni interviene en la puntuación.','In a discounting example, 100 in two years is worth 100/(1+r)² today at a constant annual rate r. This illustration neither estimates population preferences nor enters the score.'],
  references:[mises],related:['rates','capital','adoption']
 },
 capital:{
  title:['Malinversión y capital','Malinvestment and capital'],
  definition:['La teoría llama malinversión a una asignación de recursos basada en señales que resultan engañosas sobre la viabilidad del proyecto.','In this theory, malinvestment is resource allocation based on misleading signals about project viability.'],
  example:['Un hotel a medio construir puede necesitar más crédito justo cuando suben los tipos. Terminarlo, venderlo o reconvertirlo tiene costes distintos.','A half-built hotel may need new credit just as rates rise. Completion, sale and conversion have different costs.'],
  austrian:['El capital es heterogéneo. Liquidar un proyecto no devuelve instantáneamente los materiales y el tiempo a sus usos anteriores.','Capital is heterogeneous. Liquidation cannot instantly restore materials and time to their earlier uses.'],
  bitcoin:['Un ASIC especializado tiene menos usos alternativos que la nave donde se instala. La reventa de cada activo afronta riesgos distintos.','A specialised ASIC has fewer alternative uses than its warehouse. Each asset faces different resale risks.'],
  limit:['Perder dinero también puede deberse a un accidente, tecnología nueva o cambios de demanda.','A loss could also reflect an accident, new technology or changing demand.'],
  technical:['Compara fechas de originación de deuda, duración de activos y vencimientos. Una serie agregada de producción no identifica qué inversiones fueron marginales a los tipos anteriores.','Compare loan origination dates, asset lives and maturities. Aggregate output cannot identify which projects were marginal at earlier rates.'],
  references:[hayek,mises],related:['cycle','production','creditSpread']
 },
 cantillon:{
  title:['Efecto Cantillon','Cantillon effect'],
  definition:['La hipótesis plantea que el orden en que llega el dinero nuevo influye en quién puede gastar antes de que se ajusten los precios.','This hypothesis asks how the order in which new money arrives affects who can spend before prices adjust.'],
  example:['Si un préstamo financia primero una obra, el proveedor de cemento puede recibir nuevos pedidos antes de que cambien los salarios de otros sectores.','If lending first finances construction, a cement supplier might receive orders before wages in other sectors change.'],
  austrian:['Conviene seguir precios relativos, receptores iniciales y efectos distributivos además del nivel de precios.','Follow relative prices, early recipients and distributional effects alongside the price level.'],
  bitcoin:['El subsidio de bloque va al minero que produce el bloque. Sus ventas, costes y contratos condicionan la distribución posterior.','The block subsidy goes to the miner producing the block. Subsequent distribution depends on sales, costs and contracts.'],
  limit:['Con M2 e IPC agregados no se puede identificar a los beneficiarios.','Aggregate M2 and CPI cannot identify beneficiaries.'],
  technical:['Para probar el mecanismo hacen falta exposiciones previas al canal de financiación y un grupo comparable. Elegir ganadores tras observar los precios introduce sesgo de selección.','Testing the mechanism needs prior exposure to the funding channel and a comparison group. Picking winners after observing prices introduces selection bias.'],
  references:[['Cantillon · Essai, II','https://oll-resources.s3.us-east-2.amazonaws.com/oll3/store/titles/285/Cantillon_0039_EBk_v6.0.pdf#page=64'],fred('m2')],related:['m2','knowledge','issuance']
 },
 knowledge:{
  title:['Precios y conocimiento disperso','Prices and dispersed knowledge'],
  definition:['Los precios transmiten parte de la información local de compradores y vendedores. El cálculo económico compara usos alternativos de recursos escasos.','Prices transmit some local information held by buyers and sellers. Economic calculation compares alternative uses of scarce resources.'],
  example:['Si se encarece el estaño, un fabricante puede ahorrar material sin conocer qué mina ha reducido su producción.','A rise in tin prices can lead a manufacturer to conserve material without knowing which mine reduced output.'],
  austrian:['Hayek estudia cómo se coordina el conocimiento disperso. Mises examina el papel de los precios de los bienes de capital en el cálculo.','Hayek studies how dispersed knowledge is coordinated. Mises examines the role of capital goods prices in calculation.'],
  bitcoin:['Un precio global de BTC agrega intercambios sin revelar la información privada o los motivos de cada participante.','A global BTC price aggregates trades without revealing private information or individual motives.'],
  limit:['Un precio aislado admite varias explicaciones y puede incorporar errores.','A single price admits several explanations and can reflect errors.'],
  technical:['Una media ponderada pierde información. Dos vectores de componentes distintos pueden producir el mismo índice incluso antes del redondeo. Contrasta los desvíos y los datos ausentes.','A weighted mean loses information. Two different component vectors can produce the same score even before rounding. Check deviations and missing inputs.'],
  references:[['Hayek · The Use of Knowledge in Society','https://www.econlib.org/library/Essays/hykKnw.html'],mises],related:['score','capital','ratio']
 },
 issuance:{
  title:['Halving y escasez','Halving and scarcity'],
  definition:['El subsidio es la parte de la recompensa de un bloque que crea nuevos BTC. En la red principal se reduce a la mitad cada 210.000 bloques.','The subsidy is the part of a block reward that creates new BTC. On mainnet it halves every 210,000 blocks.'],
  example:['El paso de 6,25 a 3,125 BTC de subsidio por bloque deja intactas las monedas ya emitidas. Las comisiones se pagan aparte.','Moving from a subsidy of 6.25 to 3.125 BTC per block leaves existing coins untouched. Fees are separate.'],
  austrian:['La escasez importa en relación con los usos que las personas valoran. Una regla de oferta no permite deducir la demanda futura.','Scarcity matters relative to the uses people value. A supply rule cannot establish future demand.'],
  bitcoin:['El ritmo de emisión depende de la altura de bloque. La fecha exacta de cada halving varía con el tiempo entre bloques.','Issuance depends on block height. Exact halving dates vary with time between blocks.'],
  limit:['Hay pocos halvings y cada uno coincide con un contexto distinto. Una subida posterior no establece causalidad.','There have been few halvings, each in a different context. A subsequent rally does not establish causality.'],
  technical:['Stock-to-flow divide existencias entre emisión anual. Si la emisión se reduce a la mitad con existencias casi constantes, la ratio casi se duplica por construcción. No es un modelo de precio validado ni entra en el índice.','Stock-to-flow divides outstanding supply by annual issuance. Halving issuance at almost constant supply nearly doubles the ratio by construction. It is not a validated price model and does not enter the score.'],
  references:[['Bitcoin Core · Mainnet','https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp'],['Bitcoin Core · GetBlockSubsidy','https://github.com/bitcoin/bitcoin/blob/master/src/validation.cpp']],related:['proof','adoption','drawdown']
 },
 proof:{
  title:['Prueba de trabajo','Proof of work'],
  definition:['Los mineros compiten por proponer bloques. Cada nodo comprueba el trabajo y las reglas de consenso. El hashrate estima cuántos intentos realiza la red por segundo.','Miners compete to propose blocks. Each node checks work and consensus rules. Hashrate estimates the network’s attempts per second.'],
  example:['Si se conectan más máquinas, pueden llegar bloques más deprisa hasta el próximo ajuste de dificultad.','Adding machines can make blocks arrive faster until the next difficulty adjustment.'],
  austrian:['Los mineros comparan ingresos esperados con energía, financiación y el coste de dedicar capital a equipos especializados.','Miners weigh expected revenue against power, financing and the cost of committing capital to specialised hardware.'],
  bitcoin:['Subsidio y comisiones remuneran la minería. La seguridad económica depende también de los costes, la distribución de recursos y las condiciones de la red.','Subsidy and fees pay miners. Economic security also depends on costs, resource distribution and network conditions.'],
  limit:['El hashrate no mide adopción, descentralización ni poder adquisitivo.','Hashrate does not measure adoption, decentralisation or purchasing power.'],
  technical:['La dificultad de la red principal se ajusta cada 2.016 bloques. El hashrate se infiere de la dificultad y los intervalos observados. Ventanas cortas confunden con facilidad variación aleatoria y cambios físicos de capacidad.','Mainnet difficulty adjusts every 2,016 blocks. Hashrate is inferred from difficulty and observed intervals. Short windows can mistake random variation for physical capacity changes.'],
  references:[chain,['Bitcoin · White paper','https://bitcoin.org/bitcoin.pdf']],related:['issuance','capital','resources']
 },
 drawdown:{
  title:['Volatilidad y caídas','Volatility and drawdowns'],
  definition:['La volatilidad resume la dispersión de los rendimientos. El drawdown mide cuánto ha caído el precio desde un máximo previo.','Volatility summarises the spread of returns. Drawdown measures how far price has fallen from a previous peak.'],
  example:['Si BTC pasa de 100 a 60, cae un 40 %. Para volver a 100 necesita subir un 66,7 % desde 60.','If BTC moves from 100 to 60 it falls 40%. Getting back to 100 requires a 66.7% gain from 60.'],
  austrian:['Una venta forzada puede reflejar que el vencimiento de una deuda llega antes que los ingresos esperados.','A forced sale may reflect a debt coming due before expected income arrives.'],
  bitcoin:['En periodos de desapalancamiento, BTC puede moverse con otros activos de riesgo. Su uso monetario puede coexistir con esa exposición.','During deleveraging BTC can move with other risk assets. Monetary use can coexist with that exposure.'],
  limit:['La caída depende de la moneda, el punto de partida y la frecuencia de muestreo.','Drawdown depends on the currency, starting date and sampling frequency.'],
  technical:['Ejemplo de medición, ajeno al índice. DDₜ = 100 × (Pₜ / máx(P₀…Pₜ) − 1), con Pₜ como precio actual y el máximo inclusivo en el denominador. Una media mensual puede ocultar un mínimo intradía.','Illustrative measure outside the score. DDₜ = 100 × (Pₜ / max(P₀…Pₜ) − 1), with Pₜ the current price and the peak including today. A monthly average can hide an intraday low.'],
  references:[price],related:['correlation','adoption','creditSpread']
 },
 adoption:{
  title:['Precio, uso y adopción','Price, usage and adoption'],
  definition:['El precio registra un intercambio. La adopción se refiere a quién utiliza Bitcoin y para qué. El valor que cada usuario atribuye a esa función puede cambiar.','Price records an exchange. Adoption concerns who uses Bitcoin and why. The value each user places on that function can change.'],
  example:['Una persona puede utilizar diez direcciones. Un custodio puede agrupar a miles de clientes en una sola.','One person can use ten addresses. A custodian can pool thousands of customers in one.'],
  austrian:['La valoración subjetiva permite que dos personas intercambien voluntariamente aun con objetivos muy diferentes.','Subjective valuation allows people to trade voluntarily even with very different goals.'],
  bitcoin:['Liquidar pagos, mantener un saldo y especular generan señales distintas. Parte de la actividad puede ocurrir fuera de la cadena.','Settling payments, holding a balance and speculating generate different signals. Some activity can occur off-chain.'],
  limit:['Contar direcciones o transacciones no permite contar usuarios únicos.','Addresses and transactions cannot establish unique user counts.'],
  technical:['Separa unidad de análisis, periodo y cobertura. Una dirección de cambio, una operación por lotes y un pago entre custodios afectan de forma distinta a los recuentos. La referencia de precio de la beta no mide uso ni seguridad.','Separate unit, period and coverage. Change addresses, batched transactions and custodial transfers affect counts differently. The beta price reference measures neither usage nor security.'],
  references:[['Bitcoin · White paper','https://bitcoin.org/bitcoin.pdf'],price],related:['time','proof','ratio']
 },
 ratio:{
  title:['Bitcoin frente al oro','Bitcoin versus gold'],
  definition:['La ratio expresa cuántas onzas troy de oro equivalen a un bitcoin al comparar precios medios del mismo mes en dólares.','This ratio expresses one bitcoin in troy ounces of gold using dollar prices averaged over the same month.'],
  example:['Con BTC a 60.000 y oro a 3.000 dólares por onza, el cociente sería 20 onzas por BTC.','With BTC at $60,000 and gold at $3,000 an ounce, the ratio would be 20 ounces per BTC.'],
  austrian:['La comparación permite preguntar qué atributos monetarios valora cada usuario, como transportabilidad o facilidad de verificación.','The comparison invites questions about monetary attributes users value, such as portability or ease of verification.'],
  bitcoin:['La ratio puede subir aunque BTC caiga en dólares si el oro cae más.','The ratio can rise even as BTC falls in dollars if gold falls faster.'],
  limit:['La referencia actual de BTC no completa una serie histórica mensual. La beta no publica el histórico de BTC.','The current BTC reference cannot complete a monthly history. The beta does not publish BTC history.'],
  technical:['El cociente de medias mensuales no equivale en general a la media de cocientes diarios. Hay que alinear meses, moneda y unidad del oro. Esta comparación no aporta peso al índice.','A ratio of monthly means generally differs from a mean of daily ratios. Align months, currency and gold units. This comparison carries no index weight.'],
  references:[['World Bank · Pink Sheet',BY_KEY.gold.sourceUrl],price],related:['issuance','correlation','drawdown']
 },
 score:{
  title:['Índice de presión','Pressure score'],
  definition:['Diez componentes combinan dinero, crédito, actividad, precios y fiscalidad en una escala experimental de 0 a 100. Más puntos indican más presión según las reglas del modelo.','Ten components combine money, credit, activity, prices and fiscal conditions on an experimental 0–100 scale. More points mean greater pressure under the model’s rules.'],
  example:['Una mayor expansión monetaria y una caída de la producción pueden elevar el índice por razones distintas. Mira qué componentes se compensan.','Faster money growth and falling output can raise the score for different reasons. Check which components offset one another.'],
  austrian:['Sirve para preguntar si crédito y producción cuentan una historia compatible. La cifra no identifica inversiones fallidas.','Use it to ask whether credit and output tell a consistent story. The number cannot identify failed investments.'],
  bitcoin:['La cotización de BTC se muestra aparte. El modelo no la utiliza para decidir cuánta presión hay.','BTC price is shown separately. The model does not use it to assess pressure.'],
  limit:['Una lectura de 60 no significa un 60 % de probabilidad de recesión. La capacidad predictiva no está establecida.','A reading of 60 does not imply a 60% recession probability. Predictive performance has not been established.'],
  technical:['S = redondeo(Σ wᵢsᵢ / Σ wᵢ). Solo cuentan componentes admitidos. Cada sᵢ se redondea y acota a 0–100. Los pesos wᵢ son de diseño. Ajustarlos a posteriori al mejor resultado histórico introduciría sobreajuste.','S = round(Σ wᵢsᵢ / Σ wᵢ). Only admitted components count. Each sᵢ is rounded and bounded to 0–100. Weights wᵢ are design choices. Tuning them to the best historical result would risk overfitting.'],
  references:[],related:['coverage','cycle','vintage']
 },
 coverage:{
  title:['Cobertura y pesos','Coverage and weights'],
  definition:['La cobertura suma los pesos originales de las señales utilizables. Una señal ausente queda fuera del cálculo.','Coverage sums the original weights of usable components. Missing components are left out.'],
  example:['Si se admite un 80 % del peso, un componente con un 12 % original representa el 15 % efectivo. Por debajo del 70 % total se retiene el índice.','With 80% of weight admitted, a component with 12% base weight has 15% effective weight. Below 70% total the score is withheld.'],
  austrian:['Si falta crédito, resulta más difícil contrastar si el auge de la inversión fue financiado por préstamos.','With credit missing, it is harder to assess whether loans financed an investment boom.'],
  bitcoin:['El historial de BTC está fuera del índice. Su ausencia limita comparaciones sin quitar peso a los componentes macro.','BTC history is outside the score. Missing BTC history limits comparisons without removing macro component weight.'],
  limit:['La cobertura no mide confianza estadística. Comparar ediciones con distinta composición exige revisar qué entró o salió.','Coverage is not statistical confidence. When editions differ in composition, check what entered or left.'],
  technical:['Peso efectivo = wᵢ / Σ w. El aporte al nivel es sᵢ × peso efectivo. El desvío frente a 50 usa (sᵢ − 50) × peso efectivo. Retirar una señal cambia el denominador de todas las demás.','Effective weight = wᵢ / Σ w. Level contribution is sᵢ × effective weight. Deviation from 50 uses (sᵢ − 50) × effective weight. Removing a component changes every other denominator.'],
  references:[],related:['score','creditSpread','vintage']
 },
 correlation:{
  title:['Correlación','Correlation'],
  definition:['Resume cuánto tienden a moverse juntas dos series. Cerca de cero significa que el cálculo no encuentra una relación lineal fuerte.','Correlation summarises how two series move together. Near zero means the calculation finds little linear association.'],
  example:['Dos precios pueden subir durante años y, sin embargo, sus cambios mensuales apenas coincidir.','Two prices can trend up for years even though their monthly changes hardly move together.'],
  austrian:['Una hipótesis sobre el crédito requiere explicar la secuencia entre financiación e inversión. La correlación por sí sola no identifica el mecanismo.','A credit hypothesis needs a sequence linking finance and investment. Correlation alone cannot identify that mechanism.'],
  bitcoin:['La relación entre BTC y M2 puede variar con el periodo, la moneda y el tipo de participantes.','The link between BTC and M2 can change with period, currency and market participants.'],
  limit:['Que Bitcoin y otra serie se muevan juntos no demuestra que una cause el movimiento de la otra.','Bitcoin moving with another series does not prove that one causes the other.'],
  technical:['El laboratorio de pares usa Pearson sobre cambios de meses consecutivos y exige al menos 24 pares y variación en ambas series. Compara ventanas de 24, 36 y 60 meses. Escoger solo la correlación más alta sesga la conclusión.','The pair lab uses Pearson on consecutive monthly changes, requiring at least 24 pairs and variation in both series. Compare 24, 36 and 60 months. Reporting only the highest correlation biases the conclusion.'],
  references:[],related:['m2','vintage','drawdown']
 },
 vintage:{
  title:['Fecha del dato y revisiones','Release dates and revisions'],
  definition:['El periodo observado, la publicación oficial y la comprobación de BrangeCycle son momentos diferentes. Una revisión puede cambiar un dato anterior.','Observation period, official release and BrangeCycle check are different moments. Revisions can change earlier observations.'],
  example:['Un dato de enero publicado en febrero no estaba disponible para quien tomaba decisiones en enero.','A January reading released in February was unavailable for a January decision.'],
  austrian:['Evalúa las decisiones de inversión con la información que se conocía entonces.','Assess investment decisions using the information available at the time.'],
  bitcoin:['BTC cotiza continuamente. Un movimiento anterior a una publicación puede reflejar expectativas o noticias distintas.','BTC trades continuously. A move before a release may reflect expectations or unrelated news.'],
  limit:['Si la fuente omite la hora de publicación, la hora de consulta no puede sustituirla.','If a release time is missing, a check time cannot replace it.'],
  technical:['Para una prueba histórica usa la versión disponible en cada fecha. Reconstruir con datos revisados después introduce sesgo de anticipación. Las comprobaciones de hoy no recuperan por sí solas las versiones originales.','Use the vintage available at each decision date. Later revisions can introduce look-ahead bias. Checking today cannot by itself recover the first releases.'],
  references:[],related:['correlation','coverage','prices']
 }
};

export function referencesFor(topic:Topic,l:Locale,macro=false):Reference[]{
 const local:Partial<Record<Topic,Reference>>={
  score:[l==='es'?'Método del índice':'Score methodology',macro?'#cycle-methodology':link(l,'method')],
  coverage:[l==='es'?'Glosario':'Glossary',link(l,'status')+'#glossary'],
  vintage:[l==='es'?'Cómo llegan los datos':'How data arrives',link(l,'status')+'#how-it-works'],
  correlation:[l==='es'?'Correlaciones del monitor':'Monitor correlations',link(l,'macro')+'#correlaciones']
 };
 const ref=local[topic];
 return ref?[ref]:concepts[topic].references;
}
export const seriesTopic:Record<string,Topic>={
 m2:'m2',fedFunds:'rates',treasury10y:'curve',treasury2y:'curve',yieldCurve:'curve',
 creditSpread:'creditSpread',cpi:'prices',unemployment:'labour',federalDebt:'debt',debtToGdp:'debt',
 oil:'resources',gold:'ratio',dollar:'resources',sp500:'drawdown',vix:'creditSpread',
 industrialProduction:'production',capacityUtilization:'production',realGdpGrowth:'production',
 manufacturingSurvey:'production',bitcoin:'adoption',treasuryDebt:'debt'
};
