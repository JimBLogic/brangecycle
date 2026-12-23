import {packageScoreRange} from './index-robustness';
import {WEIGHTS} from './economics/registry';
import {evidenceAction} from './scenario-evidence';
type Bilingual=readonly [string,string];
type Signal=keyof typeof WEIGHTS;
type Profile={title:Bilingual;basis:Bilingual;signals:readonly Signal[];checks:readonly Bilingual[]};
export const EDITORIAL={
 money:{title:['Dinero y tipos','Money and rates'],basis:['Expansión y orientación monetaria','Money expansion and monetary stance'],signals:['money','monetaryStance'],checks:[
 ['Comprueba los suelos de las fórmulas: un cero comprobado no equivale a una señal ausente.','Inspect the formula floors: verified zero is not a missing signal.'],
 ['Compara M2 nominal e IPC del mismo periodo antes de afirmar que cambian los saldos reales.','Compare nominal M2 and CPI over the same period before concluding that real balances changed.'],
 ['Abre ambos extremos de M2: si el interanual cambia pero los últimos meses no, revisa el efecto base.','Inspect both M2 endpoints: if the annual reading moves but recent months do not, check the base effect.'],
 ['Separa el nivel del tipo oficial de su cambio anual y del tipo real observado.','Separate the policy-rate level from its annual change and the observed real rate.'],
 ['Mira si M2 suma mientras la orientación monetaria u otro bloque resta; estar cerca de 50 no borra el desacuerdo.','Check whether M2 adds while policy stance or another block subtracts; proximity to 50 does not erase the disagreement.'],
 ['Comprueba cuánto depende el resultado del bloque monetario. Si al retirarlo no queda el 70 %, no publiques otro índice.','Check dependence on the money block. If removing it leaves less than 70% coverage, do not report another score.'],
 ['Busca préstamos o emisión que acompañen a M2. Más depósitos sin más crédito admiten otra explicación.','Look for lending or issuance alongside M2. More deposits without more credit admit a different explanation.'],
 ['Separa nominal e inflación al calcular el tipo real ex post. Contrasta expectativas por separado: no forman parte de esa medida.','Separate nominal rates and inflation in the ex-post real rate. Check expectations separately; they are not part of that measure.'],
 ['Comprueba si el movimiento se reparte entre depósitos y crédito o coincide con un flujo aislado.','Check whether the move spans deposits and credit or coincides with a one-off flow.'],
 ['Repite la cuenta sin el mayor aporte monetario solo si la cobertura restante lo permite.','Recompute without the largest monetary contribution only if remaining coverage permits.'],
 ['Distingue techo y redondeo. La saturación no acredita más consenso ni dice cuánto se superó el umbral.','Distinguish ceiling from rounding. Saturation neither establishes consensus nor shows how far a threshold was exceeded.'],
 ]},
 credit:{title:['Crédito y curva','Credit and yield curve'],basis:['Riesgo crediticio y estructura de tipos','Credit risk and term structure'],signals:['creditRisk','termStructure'],checks:[
 ['Si la curva es elegible, ya aporta una puntuación mínima de 35 en su componente; investiga faltantes antes de interpretar el extremo.','An eligible curve already scores at least 35 on its own component; inspect missing evidence before interpreting an extreme.'],
 ['Separa lo que dice la curva de lo que no puedes saber sin Baa y VIX: no deduzcas que el crédito está barato.','Separate what the curve tells you from what you cannot know without Baa and VIX: do not infer cheap credit.'],
 ['Compara los niveles a dos y diez años y algún coste de financiación, no solo su diferencia.','Compare two- and ten-year yields and a financing rate, not just their spread.'],
 ['Dos tipos pueden subir juntos con pendiente estable. Comprueba ambos tramos en fechas coincidentes.','Both yields can rise while the slope stays stable. Check both maturities on matching dates.'],
 ['Comprueba el punto de inversión: pendientes ligeramente y muy positivas obtienen el mismo 35 en esa fórmula.','Check the inversion point: slightly and strongly positive slopes both score 35 under that formula.'],
 ['Distingue una caída del tramo corto de una subida del largo: ambos empinan la curva, pero no significan lo mismo.','Distinguish a falling short end from a rising long end: both steepen the curve, but they do not mean the same thing.'],
 ['Si consultas Baa, separa caída del Tesoro de subida del coste corporativo al explicar el diferencial.','If you consult Baa, separate falling Treasury yields from rising corporate borrowing costs when explaining the spread.'],
 ['Un salto aislado en VIX no confirma tensión persistente. Contrasta cierres coincidentes y la evolución del diferencial.','A one-off VIX spike does not establish persistent stress. Check matching closes and the path of the spread.'],
 ['Separa precio y acceso: contrasta costes, emisión y condiciones bancarias, si se dispone de esos datos.','Separate price and access: cross-check costs, issuance and bank lending standards where available.'],
 ['Busca dispersión por vencimientos y emisores. Un problema limitado a un segmento no prueba una contracción general.','Look for dispersion across maturities and issuers. Strain in one segment does not establish broad contraction.'],
 ['Revisa si la fórmula ya tocó su techo: dos curvas saturadas no implican condiciones idénticas.','Check whether the formula already hit its cap: two saturated curves do not imply identical conditions.'],
 ]},
 real:{title:['Producción y empleo','Output and labour'],basis:['Producción y empleo','Output and labour'],signals:['production','labour'],checks:[
 ['Comprueba si mejora la actividad o si las fórmulas tocaron el mínimo; un faltante no confirma fortaleza.','Check whether activity improved or the formulas hit their floor; missing data do not establish strength.'],
 ['Si baja el paro sin que mejore la producción, contrasta participación: menos paro no siempre significa más empleo.','If unemployment falls without stronger output, check participation: lower unemployment need not mean more jobs.'],
 ['Si sube la producción sin subir la utilización, comprueba si también aumentó la capacidad instalada.','If output rises without higher utilisation, check whether installed capacity expanded too.'],
 ['Si la producción aumenta sin más horas, contrasta productividad por hora antes de atribuirlo a contratación.','If output rises without more hours, check output per hour before attributing the move to hiring.'],
 ['Si empleo y producción cuentan historias distintas, contrasta ventanas y pesos antes de interpretar el desacuerdo.','If labour and output tell different stories, align windows and weights before interpreting the disagreement.'],
 ['Cerca de 50, identifica si ambos aportes son pequeños o si se anulan. No es lo mismo.','Near 50, distinguish two small contributions from two large ones that cancel out.'],
 ['Si baja la utilización y el paro sigue estable, contrasta horas y empleo temporal antes de hablar de debilidad laboral.','If utilisation falls while unemployment holds steady, check hours and temporary hiring before claiming labour weakness.'],
 ['Si producción y capacidad caen juntas, comprueba si el descenso se concentra en pocas industrias.','If output and utilisation decline together, check whether the drop is concentrated in a few industries.'],
 ['Si sube el paro, contrasta varias publicaciones y sus revisiones para descartar un salto transitorio.','If unemployment rises, compare multiple releases and their revisions to rule out a temporary jump.'],
 ['Verifica si pedidos y horas acompañan a producción, capacidad y paro; una divergencia merece conservarse.','Check whether orders and hours corroborate output, capacity and unemployment; keep any divergence visible.'],
 ['Identifica qué fórmulas tocaban techo y cuáles quedaron fuera; el total no mide el deterioro más allá del límite.','Identify capped formulas and exclusions; the total does not measure deterioration beyond its ceiling.'],
 ]},
 prices:{title:['Precios, energía y dólar','Prices, energy and dollar'],basis:['Precios al consumo y recursos/divisas','Consumer prices and resources/FX'],signals:['consumerPrices','resourcesFx'],checks:[
 ['Comprueba si los componentes de precios se acercan a cero o faltan; no conviertas una omisión en desinflación.','Check whether price components approach zero or are missing; do not turn omissions into disinflation.'],
 ['Compara los niveles del IPC en ambos extremos. Un ritmo más lento no significa que el nivel de precios caiga.','Compare CPI levels at both endpoints. Slower growth does not mean the price level is falling.'],
 ['Comprueba la persistencia del WTI en más de un cierre y la fecha exacta de cada extremo.','Check WTI persistence across more than one close and the exact date of each endpoint.'],
 ['Compara los cortes del WTI y del dólar. Si ambos bajan, los términos del modelo pueden compensarse.','Compare the WTI and dollar cutoffs. If both fall, the model terms can offset one another.'],
 ['Separa los aportes de IPC y energía/dólar. Un total bajo 50 no basta para afirmar desinflación.','Separate CPI and energy/dollar contributions. A score below 50 does not establish disinflation.'],
 ['Comprueba el mes base del IPC. Si no es homólogo, indica el intervalo real, no doce meses por defecto.','Check the CPI base month. If the matching month is missing, report the actual interval rather than defaulting to twelve months.'],
 ['Comprueba si IPC y energía/dólar suman en la misma dirección antes de llamar generalizada a la presión.','Check whether CPI and energy/dollar pull in the same direction before calling the pressure broad-based.'],
 ['Dos ediciones que reutilizan el mismo dato mensual no son dos confirmaciones. Exige publicaciones nuevas.','Two editions reusing the same monthly observation are not two confirmations. Require new releases.'],
 ['Antes de atribuir causalidad al WTI, establece el orden de fechas y contrasta energía con servicios.','Before attributing causality to WTI, establish the sequence of dates and compare energy with services.'],
 ['Distingue señales en el techo de cobertura amplia: pocos componentes saturados no confirman más que varios.','Distinguish capped signals from broad coverage: a few saturated components do not confirm wider pressure.'],
 ['Abre el total previo al redondeo y la dispersión de los componentes. Un 100 mostrado no expresa certeza.','Inspect the pre-rounding total and dispersion across components. A displayed 100 does not express certainty.'],
 ]},
 fiscal:{title:['Deuda y fiscalidad','Debt and fiscal conditions'],basis:['Carga de deuda e impulso fiscal','Debt burden and fiscal impulse'],signals:['debtBurden','fiscalImpulse'],checks:[
 ['Confirma que las series fiscales son elegibles. Una casilla vacía no significa presión fiscal nula.','Confirm that fiscal series are eligible. A blank cell does not mean zero fiscal pressure.'],
 ['Compara el saldo del Tesoro con el cierre del mismo mes un año antes; no extrapoles un día aislado.','Compare the Treasury balance with the same month-end a year earlier; do not extrapolate one day.'],
 ['Distingue deuda total y deuda en manos del público; las posiciones intragubernamentales pueden explicar diferencias.','Distinguish total debt from debt held by the public; intragovernmental holdings can explain differences.'],
 ['Comprueba si una caída diaria revierte después de fin de mes antes de hablar de una reducción persistente.','Check whether a daily drop reverses after month-end before describing a persistent reduction.'],
 ['Alinea deuda nominal y PIB nominal por trimestre. La ratio puede caer aunque aumente la deuda en dólares.','Align nominal debt and nominal GDP by quarter. The ratio can fall even as dollar debt rises.'],
 ['Contrasta deuda diaria y deuda/PIB trimestral con sus fechas; comprueba qué componente entró o quedó fuera.','Cross-check daily debt and quarterly debt/GDP at their respective dates; verify which component was eligible.'],
 ['Compara crecimiento de deuda y saldo presupuestario en meses comparables. Un saldo de deuda no es un déficit.','Compare debt growth and the budget balance for like months. The debt stock is not the deficit.'],
 ['Contrasta intereses netos con ingresos de los últimos doce meses; más principal no implica más carga inmediata.','Compare net interest with revenue over the past twelve months; more principal need not imply immediate burden.'],
 ['Compara próximos vencimientos con el coste de nueva emisión. Una subida de tipos no encarece toda la deuda de golpe.','Compare near-term maturities with new borrowing costs. A rate increase does not reprice the whole debt stock at once.'],
 ['Usa cifras revisadas del mismo trimestre y estudia si el cambio persiste; una revisión no es nueva deuda.','Use revised figures for the same quarter and check persistence; a revision is not new borrowing.'],
 ['Comprueba el aporte efectivo de deuda y qué sucede al retirarlo si queda cobertura. Un 100 no demuestra insolvencia.','Check debt’s effective contribution and what happens if it is removed with sufficient coverage. A 100 does not establish insolvency.'],
 ]},
 mixed:{title:['Señales enfrentadas','Offsetting signals'],basis:['Dinero y crédito frente al resto','Money and credit versus the rest'],signals:['money','monetaryStance','creditRisk','termStructure'],checks:[
 ['Cuenta el peso de señales válidas en cero y distingue saturación de carencia de datos.','Count the weight of valid zero signals and distinguish saturation from missing data.'],
 ['Separa amplitud de concentración: compara el peso bajo 50 con la desviación del mayor componente.','Separate breadth from concentration: compare weight below 50 with the largest deviation.'],
 ['Busca un contrapeso positivo y comprueba su periodo; una señal aislada no invalida el saldo.','Look for a positive counterweight and check its date; one signal does not overturn the net result.'],
 ['Compara dos ediciones solo con señales elegibles en ambas, si alcanzan el mínimo de cobertura.','Compare two editions only on jointly eligible signals, if they clear the coverage floor.'],
 ['Compara el saldo con la suma de magnitudes. Un 49 con fuerzas opuestas no equivale a siete señales casi iguales a 49.','Compare net and gross contributions. A 49 with opposing forces is not equivalent to seven signals near 49.'],
 ['Calcula cuánto debería cambiar el mayor aporte para cruzar 50; no conviertas un cruce mínimo en otra fase.','Calculate the change required in the leading contribution to cross 50; do not treat a small crossing as a new regime.'],
 ['Suma aportes por ámbito y comprueba sus fechas antes de afirmar que varios ámbitos convergen.','Aggregate contributions by domain and check dates before claiming cross-domain convergence.'],
 ['Compara ediciones y separa una observación nueva de una revisión histórica antes de hablar de persistencia.','Compare editions and separate new observations from historical revisions before claiming persistence.'],
 ['Dibuja qué series alimentan cada señal. Reutilizar IPC no aporta dos confirmaciones independientes.','Map source reuse across signals. Reusing CPI does not provide two independent confirmations.'],
 ['Ordena los déficits ponderados respecto al techo y comprueba si uno domina el total.','Rank weighted shortfalls from the ceiling and check whether one dominates the total.'],
 ['Comprueba redondeo, dispersión y cobertura: un 100 puede aparecer aunque alguna señal esté por debajo del techo.','Check rounding, dispersion and coverage: a displayed 100 can coexist with a signal below the ceiling.'],
 ]},
 robustness:{title:['Robustez del índice','Index robustness'],basis:['Prueba aritmética, no datos del escenario','Arithmetic test, not scenario data'],signals:[],checks:[
 ['Verifica que cero es un valor calculado, no un sustituto de cobertura insuficiente.','Verify that zero is a calculated value, not a substitute for insufficient coverage.'],
 ['Cuenta cuánto pesa cada señal cerca del suelo; comprueba si parte de la diferencia se perdió al limitarla.','Count each signal’s weight near the floor; check whether clamping hid part of the difference.'],
 ['Contrasta fecha de observación y última comprobación. Revisar una fuente no crea una observación nueva.','Compare observation date and last verification. Checking a source does not create a new observation.'],
 ['Divide la comparación en dos: cambios de valores frente a entradas y salidas de señales.','Split the comparison into changes in values versus signals entering or leaving.'],
 ['Recalcula sin cada señal por turno. Si la cobertura baja del 70 %, retén el resultado de esa prueba.','Recompute without each signal in turn. If coverage falls below 70%, withhold that test result.'],
 ['Calcula la distancia al próximo umbral de redondeo. El entero puede moverse por una fracción mínima.','Calculate the distance to the next rounding threshold. The displayed integer can move by a small fraction.'],
 ['Prueba una perturbación de un punto en una señal manteniendo las otras fijas; no supongas que un punto de señal es un punto de índice.','Perturb one signal by a point with all others fixed; a signal point is not an index point.'],
 ['Repite con datos de cada edición tal como se conocían entonces. Una revisión histórica no debe parecer una predicción.','Replay the data known at each edition. A historical revision must not look like a prediction.'],
 ['Busca dependencias comunes entre señales. Cuatro resultados que comparten una fuente no son cuatro pruebas independientes.','Look for shared inputs. Four results reusing a source do not provide four independent tests.'],
 ['Comprueba cuántas señales tocaron techo y qué sucede si cambia solo la de mayor peso.','Check how many signals are capped and what happens if only the heaviest signal changes.'],
 ['Separa 100 redondeado de 100 exacto y exige cobertura acreditada en ambos casos.','Separate a rounded 100 from an exact 100 and require verified coverage for both.'],
 ]},
} as const satisfies Record<string,Profile>;

export type CaseProfile=keyof typeof EDITORIAL;
export const CASE_PROFILES=Object.keys(EDITORIAL) as CaseProfile[];
export function buildCase(score:number,profile:CaseProfile,locale:'es'|'en'){
 if(!Number.isInteger(score)||score<0||score>100)throw new RangeError('score');
 if(!Object.hasOwn(EDITORIAL,profile))throw new RangeError('profile');
 const p=EDITORIAL[profile];
 const i=locale==='es'?0:1,band=Math.floor(score/10);
 // An arithmetic illustration with full coverage, not an inverse economic model.
 // Center the secondary group lower by just enough to keep the same target.
 const weight=p.signals.reduce((sum,key)=>sum+WEIGHTS[key],0);
 const amplitude=weight?Math.min(20,100-score,score*(1-weight)/weight):0;
 const illustration=weight?{weight,group:score+amplitude,other:Math.max(0,score-amplitude*weight/(1-weight))}:null;
 const {lower,upper,upperIncluded}=packageScoreRange(score);
 // At 0–99, all components begin at score and four move one point first:
 // money, term structure, production and labour add .44 combined. Then CPI adds .09.
 // At 100, CPI is the only one at 99; increasing it does not change the displayed 100.
 const four=WEIGHTS.money+WEIGHTS.termStructure+WEIGHTS.production+WEIGHTS.labour;
 const rawExample=score===100?100-WEIGHTS.consumerPrices:score+four;
 const perturbed=Math.min(100,rawExample+WEIGHTS.consumerPrices);
 return {id:`${score}-${profile}`,title:p.title[i],basis:p.basis[i],question:p.checks[band][i],action:evidenceAction(profile,score,locale),band,
  illustration,lower,upper,upperIncluded,rawExample,perturbed,
  beforeRound:Math.round(rawExample),afterRound:Math.round(perturbed)};
}
