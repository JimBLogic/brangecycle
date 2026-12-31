export const inputKeys:Record<string,string[]>={money:['m2'],monetaryStance:['fedFunds','cpi'],creditRisk:['creditSpread','vix'],termStructure:['yieldCurve'],production:['industrialProduction','capacityUtilization'],labour:['unemployment'],consumerPrices:['cpi'],resourcesFx:['oil','dollar'],debtBurden:['debtToGdp'],fiscalImpulse:['federalDebt']};
export const signalNames:Record<string,[string,string]>={money:['Expansión monetaria','Money expansion'],monetaryStance:['Orientación monetaria','Monetary stance'],creditRisk:['Tensión crediticia','Credit stress'],termStructure:['Estructura de tipos','Term structure'],production:['Producción','Production'],labour:['Empleo','Labour'],consumerPrices:['Precios al consumo','Consumer prices'],resourcesFx:['Recursos y dólar','Resources and dollar'],debtBurden:['Carga de deuda','Debt burden'],fiscalImpulse:['Impulso fiscal','Fiscal impulse']};
export const formulas:Record<string,string>={money:'clamp(50 + M2 YoY × 6)',monetaryStance:'clamp(45 − Δrate YoY × 8 − ex-post real-rate proxy × 3)',creditRisk:'clamp(15 + Baa spread × 17 + VIX × 0.9)',termStructure:'clamp(35 + max(0, −10Y/2Y spread) × 35)',production:'clamp(45 − production YoY × 6 − Δcapacity YoY × 5)',labour:'clamp(35 + Δunemployment YoY × 25)',consumerPrices:'clamp(25 + CPI YoY × 12)',resourcesFx:'clamp(40 + oil 90D % × 0.55 − dollar 90D % × 0.65)',debtBurden:'clamp(35 + max(0, debt/GDP − 80) × 0.75)',fiscalImpulse:'clamp(35 + debt YoY × 3)'};

// Presentation only: shared tokens across the three Advanced disclosures.
// Keep the pinned formula and arithmetic untouched.
export const formulaVariables:Record<string,[string,string,string?][]>={
 money:[['M2 YoY','M2 interanual']],
 monetaryStance:[['Δrate YoY','Δtipo interanual'],['ex-post real-rate proxy','tipo real ex post']],
 creditRisk:[['Baa spread','diferencial Baa'],['VIX','VIX']],
 termStructure:[['10Y/2Y spread','(10 años − 2 años)','(10Y − 2Y)']],
 production:[['production YoY','producción interanual'],['Δcapacity YoY','Δutilización interanual']],
 labour:[['Δunemployment YoY','Δparo interanual']],
 consumerPrices:[['CPI YoY','IPC interanual']],
 resourcesFx:[['oil 90D %','petróleo · referencia 90 días %','oil · 90-day lookback %'],['dollar 90D %','dólar · referencia 90 días %','dollar · 90-day lookback %']],
 debtBurden:[['debt/GDP','deuda/PIB']],
 fiscalImpulse:[['debt YoY','deuda interanual']]
};
export const localFormulaNumbers=(locale:'en'|'es',text:string)=>locale==='es'?text.replace('max(0, ','máx(0; ').replace(/(\d)\.(\d)/g,'$1,$2'):text;
export function formulaText(locale:'en'|'es',key:string){
 let rule=formulas[key];
 for(const [token,es,en] of formulaVariables[key])rule=rule.replace(token,locale==='es'?es:en??token);
 return localFormulaNumbers(locale,rule);
}
