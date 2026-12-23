import type {CompositionSignal,composeIndex} from './index-compositions';

type Pair=readonly [string,string];
type Questions={offset:Pair;extreme:Pair;lag:Pair};
const prompts={
 money:{
  offset:['¿Crecieron los préstamos nuevos y la inversión sensible a tipos, o solo aumentaron los saldos líquidos?','Did new lending and rate-sensitive investment grow, or did only liquid balances increase?'],
  extreme:['Si M2 fuera la señal más marcada, ¿la variación persistiría al quitar el efecto base del año anterior?','If M2 stood out most, would the move persist after removing the previous-year base effect?'],
  lag:['¿Podrían los préstamos crecer con menos impulso de M2? Contrasta el volumen de crédito y el uso de saldos ya existentes.','Could lending grow without as much M2 impetus? Check credit volumes and the use of existing balances.']
 },
 monetaryStance:{
  offset:['¿Se abarataron los préstamos nuevos a igual plazo e inflación esperada, o solo cambió el tipo real ex post?','Did new loans get cheaper at the same maturity and expected inflation, or did only the ex-post real rate move?'],
  extreme:['¿Persiste el resultado si se alinea el mismo mes para tipo e inflación y se compara con el coste de crédito a plazo?','Does the result persist when rates and inflation are aligned to the same month and compared with term borrowing costs?'],
  lag:['Si el crédito no se abaratara tanto como sugiere el conjunto, ¿aumentaría igualmente la financiación de proyectos largos?','If borrowing did not get as cheap as the wider mix suggests, would funding for long projects still rise?']
 },
 creditRisk:{
  offset:['¿Se amplió el diferencial Baa con condiciones bancarias más duras, o se movió principalmente la volatilidad bursátil?','Did the Baa spread widen alongside tighter bank terms, or did the move mostly reflect equity volatility?'],
  extreme:['¿Qué parte de la tensión hipotética sobreviviría al separar Baa de VIX y mirar refinanciaciones efectivas?','How much of the hypothetical stress would remain after separating Baa from VIX and checking actual refinancing?'],
  lag:['Si esta señal quedara por detrás, ¿los vencimientos y el coste de emitir deuda confirmarían que refinanciar sigue siendo posible?','If this signal lagged, would maturities and issuance costs confirm that refinancing remained possible?']
 },
 termStructure:{
  offset:['¿Cambió la pendiente por el tramo a dos años, el de diez, o la prima por plazo? ¿Cambió también el crédito a empresas?','Did the two-year yield, ten-year yield or term premium move the slope? Did business borrowing move too?'],
  extreme:['Antes de atribuir una inversión intensa a crédito escaso, ¿puedes reproducirla separando expectativas y prima por plazo?','Before attributing a strong inversion to scarce credit, can you reproduce it after separating expectations from term premia?'],
  lag:['Si la curva quedara menos extrema, ¿la calma también se vería en financiación empresarial de largo plazo?','If the curve were less extreme, would the relative calm also appear in long-term business financing?']
 },
 production:{
  offset:['¿Se separaron los bienes de equipo y los de consumo, o se movieron juntos en la misma ventana?','Did equipment and consumer goods diverge, or move together over the same window?'],
  extreme:['¿La caída de producción y capacidad persiste después de quitar el sector que más pesa y posibles paradas puntuales?','Do lower output and utilisation persist after excluding the largest industry and possible one-off outages?'],
  lag:['Si esta señal quedara menos extrema, ¿lo explicarían pedidos finales más firmes o una reposición temporal de inventarios?','If this signal were less extreme, would stronger final orders or temporary inventory rebuilding explain it?']
 },
 labour:{
  offset:['¿Conviven vacantes difíciles de cubrir en unos sectores y pérdida de empleo en otros, o la debilidad es general?','Do hard-to-fill openings coexist with job losses elsewhere, or is weakness broad-based?'],
  extreme:['¿El movimiento del paro resiste al mirar participación, horas y contrataciones en vez de una sola tasa agregada?','Does the unemployment move hold up when participation, hours and hiring replace a single aggregate rate?'],
  lag:['Si el paro reaccionara menos que el conjunto, ¿ya estarían bajando horas y nuevas contrataciones?','If unemployment reacted less than the wider mix, would hours and new hiring already be falling?']
 },
 consumerPrices:{
  offset:['¿La cesta se mueve por energía, vivienda o servicios? ¿Se alteró el resultado por el mes de comparación?','Is the basket moving because of energy, shelter or services? Did the comparison month alter the result?'],
  extreme:['¿El movimiento sigue siendo amplio al quitar energía y comparar exactamente la misma ventana de observaciones?','Is the move still broad after excluding energy and comparing exactly the same observation window?'],
  lag:['¿Un IPC menos extremo encubriría cambios grandes en precios relativos aunque su promedio pareciera estable?','Could a less extreme CPI conceal large relative-price changes even if the average appeared stable?']
 },
 resourcesFx:{
  offset:['¿El WTI se movería en la misma dirección al medirlo en otra moneda? ¿Qué dicen los inventarios?','Would WTI move in the same direction in another currency? What do inventories show?'],
  extreme:['¿Puede una interrupción física medida en oferta e inventarios explicar el movimiento hipotético sin atribuirlo todo al dólar?','Can a physical disruption measured in supply and inventories explain the hypothetical move without blaming it all on the dollar?'],
  lag:['¿Un petróleo y dólar menos extremos compensarían señales opuestas o ambos estarían efectivamente estables?','Might less extreme oil and dollar readings offset opposite moves, or would both really be stable?']
 },
 debtBurden:{
  offset:['¿Aumentó la ratio por más deuda o por menos PIB nominal? ¿Se movieron intereses sobre ingresos y vencimientos?','Did debt or weaker nominal GDP lift the ratio? Did interest relative to revenue and maturities move too?'],
  extreme:['¿La ratio sigue destacando si se reconstruye con numerador y denominador del mismo trimestre y se revisa el servicio de deuda?','Does the ratio still stand out when rebuilt with same-quarter numerator and denominator and checked against debt service?'],
  lag:['Si la ratio reaccionara menos, ¿habría mejorado la financiación o simplemente crecido más el PIB nominal?','If the ratio moved less, would financing have improved or had nominal GDP simply grown faster?']
 },
 fiscalImpulse:{
  offset:['¿Más deuda coincidió con menos formación real de capital privado o ambas crecieron a la vez?','Did more borrowing coincide with weaker real private capital formation, or did both grow together?'],
  extreme:['¿El crecimiento interanual de la deuda resiste al separar nueva financiación, refinanciación y el calendario de pagos?','Does annual debt growth hold up after separating new borrowing, refinancing and the payment calendar?'],
  lag:['Si la deuda creciera menos que lo sugerido por el resto, ¿también bajarían las necesidades de financiación futuras?','If debt grew less than the wider mix suggests, would future financing needs also decline?']
 }
} satisfies Record<CompositionSignal,Questions>;

export function compositionQuestion(c:ReturnType<typeof composeIndex>):Pair{
 const variants=prompts[c.focus];
 if(c.target===100)return variants.lag;
 if(c.selected===100||c.violates.length>0)return variants.extreme;
 return variants.offset;
}
