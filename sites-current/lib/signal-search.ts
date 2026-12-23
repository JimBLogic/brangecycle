import {SERIES} from './economics/registry';
import type {SeriesDefinition} from './economics/types';
export const SIGNAL_GROUPS:Record<string,[string,string]>={All:['Todas','All'],Money:['Dinero','Money'],Credit:['Crédito','Credit'],'Real Economy':['Economía real','Real Economy'],Inflation:['Inflación','Inflation'],Fiscal:['Fiscalidad','Fiscal'],'Hard Assets':['Activos escasos','Hard Assets'],Bitcoin:['Bitcoin','Bitcoin']};
const aliases:Record<string,string>={m2:'liquidez liquidity masa monetaria money supply',fedFunds:'fed tipos interes interest rates',treasury10y:'bonos bonds 10y 10 años',treasury2y:'bonos bonds 2y 2 años',yieldCurve:'curva rendimiento yield inversion tipos',creditSpread:'credito credit riesgo risk spread baa',cpi:'ipc cpi inflacion inflation precios prices',unemployment:'paro empleo trabajo unemployment jobs labor labour',federalDebt:'deuda debt fiscal deficit',debtToGdp:'deuda pib debt gdp fiscal',oil:'petroleo crudo energia oil crude energy wti',gold:'oro gold metal',dollar:'dolar dollar usd divisas currency',sp500:'sp500 s p 500 bolsa acciones stocks equities',vix:'volatilidad volatility riesgo risk',industrialProduction:'industria industria produccion production',capacityUtilization:'capacidad capacity industria',realGdpGrowth:'pib gdp crecimiento growth',manufacturingSurvey:'manufacturas manufacturing encuesta survey chicago',bitcoin:'btc bitcoin satoshi'};
export function normalizeSignalQuery(value:string){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
export function searchSignals(query:string,group='All'):SeriesDefinition[]{
 const tokens=normalizeSignalQuery(query).split(/\s+/).filter(Boolean);
 return SERIES.filter(s=>{
  if(group!=='All'&&s.group!==group)return false;
  const text=normalizeSignalQuery([s.name.es,s.name.en,s.description.es,s.description.en,s.id,s.key,s.slug,s.producer,s.unit,...(SIGNAL_GROUPS[s.group]??[]),aliases[s.key]??''].join(' '));
  return tokens.every(token=>text.includes(token));
 });
}
