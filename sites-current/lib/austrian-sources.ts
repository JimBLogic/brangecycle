import {WEIGHTS} from './economics/registry';

type Pair=readonly [string,string];
export type Citation={author:string; work:string; locator:Pair; url:string; original:string; translation:string; context:Pair};
type SignalNote={
 citation:Citation;
 application:Pair;
 supports:Pair;
 weakens:Pair;
 check:{label:Pair; url:string};
};
const misesCredit='https://mises.org/online-book/human-action/chapter-xx-interest-credit-expansion-and-trade-cycle/6-gross-market-rate-interest-affected-inflation-and-credit-expansion';
const hayekLecture='https://mises.org/online-book/hayek-21st-century/6-pretense-knowledge';

// Indexed only by model component, never by score band. Quotations are short
// excerpts of primary texts; Spanish translations are editorial, not editions.
export const AUSTRIAN_NOTES={
 money:{
  citation:{author:'Ludwig von Mises',work:'Human Action (1949)',locator:['cap. XX, §6','ch. XX, §6'],url:misesCredit,original:'flows into the loan market',translation:'fluye hacia el mercado de préstamos',context:['Mises supone, para aislar el mecanismo, que el dinero adicional entra por el mercado de préstamos.','To isolate the mechanism, Mises assumes additional money enters via the loan market.']},
  application:['M2 mide saldos, no préstamos nuevos. La pregunta es si el dinero adicional llegó al crédito que financia inversión, o si quedó como liquidez.','M2 measures balances, not new loans. Ask whether additional money reached the credit that finances investment or stayed as liquidity.'],
  supports:['Más préstamos nuevos y condiciones más baratas, antes de un aumento de inversión sensible a tipos.','More new loans and cheaper terms before a rise in rate-sensitive investment.'],
  weakens:['Suben los saldos líquidos, pero no los préstamos, o se endurecen las condiciones bancarias.','Liquid balances rise without new lending, or bank lending standards tighten.'],
  check:{label:['Reserva Federal · crédito bancario H.8','Federal Reserve · H.8 bank credit'],url:'https://www.federalreserve.gov/releases/h8/'}
 },
 monetaryStance:{
  citation:{author:'Roger W. Garrison',work:'Time and Money (2001)',locator:['cap. 4, §4.4, p. 83','ch. 4, §4.4, p. 83'],url:'https://webhome.auburn.edu/~garriro/chap4.pdf#page=9',original:'the divergence between the market rate and the natural rate',translation:'la divergencia entre el tipo de mercado y el tipo natural',context:['Garrison distingue una bajada respaldada por ahorro de otra inducida por crédito. El tipo natural es una referencia teórica, no el tipo real de Brange.','Garrison distinguishes a fall backed by saving from one induced by credit. The natural rate is a theoretical benchmark, not Brange’s real rate.']},
  application:['El tipo oficial y el tipo real calculado con inflación ya observada no indican por sí solos si financiar un proyecto nuevo se ha abaratado frente al ahorro disponible.','The policy rate and the real rate calculated using past inflation cannot tell us whether financing new projects has become cheaper relative to available saving.'],
  supports:['Crédito nuevo más barato, a igual horizonte de inflación esperada, e inversión al alza sin un aumento comparable del ahorro voluntario.','Cheaper new borrowing at comparable horizons of expected inflation, and rising investment without a comparable rise in voluntary saving.'],
  weakens:['Las condiciones de los préstamos no mejoran o la inversión viene acompañada de más ahorro.','Lending terms do not improve, or investment rises alongside saving.'],
  check:{label:['BEA · renta, ahorro y gasto personal','BEA · personal income, saving and outlays'],url:'https://www.bea.gov/data/income-saving/personal-income'}
 },
 termStructure:{
  citation:{author:'Roger W. Garrison',work:'The Austrian School: Capital-Based Macroeconomics (2005)',locator:['§9.5 · mercado de fondos prestables','§9.5 · market for loanable funds'],url:'https://webhome.auburn.edu/~garriro/cbm.htm',original:'differences in risk, liquidity, and time to maturity',translation:'diferencias de riesgo, liquidez y plazo de vencimiento',context:['El autor explica por qué una teoría de la financiación necesita varios tipos de interés, no uno solo.','The author explains why a theory of finance needs multiple interest rates, not just one.']},
  application:['La pendiente 10 años–2 años orienta preguntas sobre financiación a distintos plazos, pero no observa las etapas de producción ni el coste efectivo del crédito empresarial.','The 10-year–2-year slope prompts questions about financing across maturities but does not observe production stages or actual business borrowing costs.'],
  supports:['El movimiento de la curva coincide con cambios en financiación empresarial de largo plazo y en los pedidos de bienes de capital.','The curve moves alongside changes in long-term business financing and capital-goods orders.'],
  weakens:['El movimiento se explica por expectativas o prima por plazo sin cambios comparables en el crédito empresarial.','Rate expectations or term premia explain the move without a comparable shift in business borrowing.'],
  check:{label:['Reserva Federal de Nueva York · primas por plazo','New York Fed · term premia'],url:'https://www.newyorkfed.org/research/data-indicators/term-premia-tabs'}
 },
 production:{
  citation:{author:'Roger W. Garrison',work:'Time and Money (2001)',locator:['cap. 3, después de la fig. 3.6','ch. 3, after fig. 3.6'],url:'https://webhome.auburn.edu/~garriro/chap3.pdf#page=11',original:'the time dimension in the investment sector',translation:'la dimensión temporal en el sector de la inversión',context:['El autor distingue etapas de producción y advierte que su dibujo lineal simplifica una red con retroalimentaciones.','The author distinguishes production stages and warns that his linear diagram simplifies a network with feedback loops.']},
  application:['Producción industrial y utilización de capacidad son agregados. Compara fases próximas al consumo con otras en las que se invierte hoy para producir más adelante.','Industrial output and capacity utilisation are aggregates. Compare activities closer to consumption with investment that will deliver output later.'],
  supports:['Pedidos de equipo empresarial y producción de bienes de consumo divergen de manera persistente en ventanas comparables.','Business-equipment orders and consumer-goods output persistently diverge over aligned windows.'],
  weakens:['Ambas categorías se mueven en paralelo o una huelga explica la caída agregada.','Both categories move together, or a strike explains the aggregate decline.'],
  check:{label:['Reserva Federal · producción por grupo de mercado','Federal Reserve · industrial output by market group'],url:'https://www.federalreserve.gov/releases/g17/current/table1.htm'}
 },
 labour:{
  citation:{author:'F. A. Hayek',work:'The Pretence of Knowledge (1974)',locator:['conferencia Nobel · pasaje sobre desempleo','Nobel lecture · passage on unemployment'],url:hayekLecture,original:'the allocation of labor and other resources',translation:'la asignación del trabajo y de otros recursos',context:['Hayek propone que parte del desempleo puede entenderse como un desajuste entre dónde se demanda producción y dónde están empleados los recursos.','Hayek proposes a mismatch between where output is demanded and where resources are employed as an explanation for unemployment.']},
  application:['El paro agregado no distingue entre desajuste sectorial y debilidad general. Dos ediciones con la misma tasa pueden ocultar mercados de trabajo distintos.','Aggregate unemployment does not distinguish sectoral mismatch from broad weakness. Two editions with the same rate can conceal different labour markets.'],
  supports:['Conviven vacantes difíciles de cubrir en unos sectores y pérdida de empleo en otros.','Hard-to-fill openings in some sectors coexist with job losses in others.'],
  weakens:['Vacantes y contrataciones caen de forma similar en la mayoría de los sectores.','Openings and hiring fall similarly across most sectors.'],
  check:{label:['BLS · vacantes y rotación laboral JOLTS','BLS · JOLTS openings and turnover'],url:'https://www.bls.gov/jlt/'}
 },
 consumerPrices:{
  citation:{author:'Ludwig von Mises',work:'Human Action (1949)',locator:['cap. XVII, §4','ch. XVII, §4'],url:'https://mises.org/online-book/human-action/chapter-xvii-indirect-exchange/4-determination-purchasing-power-money',original:'to the same extent and at the same date',translation:'en la misma medida y en la misma fecha',context:['El sentido es negativo: Mises argumenta que un cambio en el dinero disponible no afecta todos los precios en la misma medida ni a la vez.','The point is negative: Mises argues that a change in available money does not affect all prices equally or at the same time.']},
  application:['El IPC resume una cesta. No indica quién recibió primero el dinero ni distingue una expansión monetaria de un shock de oferta. Compara las partidas en la misma ventana que usó Brange.','CPI summarises a basket. It does not show who received money first or separate monetary expansion from a supply shock. Compare categories over the same window that Brange used.'],
  supports:['Una difusión desigual entre partidas precedida por cambios de dinero y crédito es compatible con el mecanismo; por sí sola no lo demuestra.','Uneven diffusion across categories preceded by changes in money and credit is consistent with the mechanism, but does not prove it.'],
  weakens:['La variación se concentra en energía y coincide con una interrupción de oferta identificable.','The change is concentrated in energy and coincides with a documented supply disruption.'],
  check:{label:['BLS · IPC desglosado por categorías','BLS · CPI by category'],url:'https://www.bls.gov/news.release/cpi.t01.htm'}
 },
 resourcesFx:{
  citation:{author:'F. A. Hayek',work:'The Use of Knowledge in Society (1945)',locator:['§V, p. 526 · ejemplo del estaño','§V, p. 526 · tin example'],url:'https://www.aeaweb.org/aer/top20/35.4.519-530.pdf#page=8',original:'prices can act to coördinate the separate actions',translation:'los precios pueden coordinar acciones separadas',context:['Con el estaño, Hayek ilustra que un precio puede transmitir la necesidad de economizar sin revelar por sí solo si cambió la oferta o la demanda.','With tin, Hayek illustrates that a price can signal the need to economise without itself revealing whether supply or demand changed.']},
  application:['La señal combina dos variaciones con una referencia nominal de 90 días; el periodo real puede ser mayor. El WTI en dólares puede moverse por oferta, demanda o divisa: distingue el precio físico del efecto cambiario.','The signal combines two moves using a nominal 90-day lookback; the actual interval may be longer. Dollar-denominated WTI can move because of supply, demand or exchange rates: distinguish the commodity price from the currency effect.'],
  supports:['Petróleo más caro también en otra moneda, con caída de inventarios o una interrupción física verificable.','Oil is also dearer in another currency, alongside falling inventories or a documented supply disruption.'],
  weakens:['Los inventarios suben y el movimiento del petróleo desaparece al convertirlo a otra moneda.','Inventories rise and the oil move disappears when converted to another currency.'],
  check:{label:['EIA · inventarios y oferta de petróleo','EIA · petroleum inventories and supply'],url:'https://www.eia.gov/petroleum/supply/weekly/'}
 },
 creditRisk:{
  citation:{author:'Ludwig von Mises',work:'Human Action (1949)',locator:['cap. XX, §6','ch. XX, §6'],url:misesCredit,original:'investment in wrong lines, i.e., malinvestment',translation:'inversión mal orientada, es decir, mala inversión',context:['Mises se refiere a la composición de la inversión en un auge causado por expansión crediticia, no a cualquier episodio de volatilidad.','Mises refers to investment composition in a boom caused by credit expansion, not any episode of volatility.']},
  application:['Un diferencial de crédito mayor podría señalar refinanciación más difícil. El diferencial Baa y el VIX miden fenómenos distintos; ninguno demuestra por sí solo una mala inversión previa.','A wider credit spread could signal harder refinancing. The Baa spread and VIX measure different phenomena; neither alone demonstrates prior malinvestment.'],
  supports:['Se endurecen las condiciones bancarias y aumenta la dificultad de refinanciar en sectores que dependían del crédito.','Bank standards tighten and refinancing becomes harder in previously credit-dependent sectors.'],
  weakens:['La volatilidad bursátil sube, pero préstamos y refinanciación empresarial no muestran deterioro.','Equity volatility rises but corporate lending and refinancing do not deteriorate.'],
  check:{label:['Reserva Federal · encuesta de condiciones bancarias','Federal Reserve · bank lending standards survey'],url:'https://www.federalreserve.gov/data/sloos.htm'}
 },
 fiscalImpulse:{
  citation:{author:'Murray N. Rothbard',work:'Power and Market (1970)',locator:['apéndice sobre deuda pública, n. 137','appendix on government borrowing, n. 137'],url:'https://mises.org/online-book/man-economy-and-state-power-and-market/12-economics-violent-intervention-market/appendix-government-borrowing',original:'resources are withdrawn from private to unproductive governmental employment',translation:'se retiran recursos de la actividad privada para destinarlos a usos gubernamentales improductivos',context:['Es el juicio de Rothbard sobre el uso de recursos, no un supuesto empírico que Brange dé por demostrado.','This is Rothbard’s judgement about resource use, not an empirical premise that Brange takes as established.']},
  application:['La deuda nominal interanual no mide el impulso fiscal ajustado por ciclo. La hipótesis es que nueva financiación pública compita por recursos escasos con inversiones privadas concretas.','Year-on-year nominal debt is not a cyclically adjusted fiscal impulse. The hypothesis is that new public borrowing competes for scarce resources with specific private investments.'],
  supports:['Aumentan las necesidades de financiación con capacidad escasa y se debilita la formación real de capital privado. No basta para establecer causalidad.','Borrowing needs rise alongside scarce capacity and weaker real private capital formation. This does not establish causality.'],
  weakens:['La inversión privada real aumenta y la carga de intereses respecto a ingresos permanece estable.','Real private investment rises while interest costs relative to revenue stay stable.'],
  check:{label:['BEA vía FRED · inversión fija privada real','BEA via FRED · real private fixed investment'],url:'https://fred.stlouisfed.org/series/FPIC1'}
 },
 debtBurden:{
  citation:{author:'James M. Buchanan',work:'Public Principles of Public Debt (1958)',locator:['cap. 4, conclusiones · elección pública, voz afín','ch. 4, conclusions · public choice, adjacent voice'],url:'https://www.econlib.org/library/Buchanan/buchCv2.html?chapter_num=5',original:'does rest largely with future generations',translation:'recae en gran medida en generaciones futuras',context:['Buchanan habla de quién soporta y cuándo la carga real de la deuda. Distingue entre gasto útil y gasto que no compensa su coste.','Buchanan asks who bears the real burden of debt and when, distinguishing useful spending from spending whose costs outweigh benefits.']},
  application:['Deuda/PIB mide tamaño relativo, no quién pagará ni cuándo. Comparte el numerador con la señal de deuda nominal: no son dos confirmaciones independientes.','Debt/GDP measures relative size, not who will pay or when. It shares a numerator with nominal debt: the two signals are not independent confirmations.'],
  supports:['Aumenta la deuda, crece la parte de los ingresos destinada a intereses y se concentran vencimientos futuros.','Debt grows, interest absorbs a larger share of revenue and future maturities become concentrated.'],
  weakens:['La ratio sube principalmente por un PIB nominal más débil, sin un aumento comparable del coste del servicio.','The ratio rises chiefly because nominal GDP weakens, without a comparable rise in debt-service costs.'],
  check:{label:['FRED · deuda federal total/PIB y definición','FRED · total federal debt/GDP and definition'],url:'https://fred.stlouisfed.org/series/GFDEGDQ188S'}
 }
} satisfies Record<keyof typeof WEIGHTS,SignalNote>;

export const ROBUSTNESS_CITATION:Citation={
 author:'F. A. Hayek',work:'The Pretence of Knowledge (1974)',locator:['conferencia Nobel · reflexión final','Nobel lecture · closing reflection'],
 url:hayekLecture,original:'true but imperfect knowledge',translation:'conocimiento verdadero pero imperfecto',
 context:['Hayek contrapone conocimiento limitado a falsa precisión. Retirar una señal es una comprobación de Brange, no una prueba atribuida a Hayek ni una validación de la capacidad predictiva.','Hayek contrasts limited knowledge with false precision. Leaving a signal out is a Brange check, neither a test attributed to Hayek nor validation of forecasting skill.']
};
