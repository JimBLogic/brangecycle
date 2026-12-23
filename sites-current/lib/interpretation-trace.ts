import {annualBase} from './economics/annual-base';
import type {Edition,Point} from './economics/types';
import {change,delta,alignedRealRate} from '../vendor/abcm/model';
export type TraceTerm={name:string;value:number|null;unit:string;series:string;start:string|null;end:string|null};
const term=(name:string,points:Point[],days:number,mode:'percent'|'difference',series:string):TraceTerm=>{const end=points.at(-1),cutoff=end?Date.parse(end.date)-days*864e5:NaN,daily=series==='treasuryDebt',start=days===365?annualBase(points,daily):points.filter(p=>Date.parse(p.date)<=cutoff).at(-1);return {name,value:mode==='percent'?change(points,days,daily):delta(points,days,daily),unit:mode==='percent'?'%':'pp',series,start:start?.date??null,end:end?.date??null};};
// The pinned live helper always exposes its aligned observations, including
// when its wall-clock freshness policy withholds the live result. Replay
// those observations separately using the edition clock, not the visit clock.
const REAL_RATE_MAX_MONTH_AGE_DAYS=75;
function realRateAtEdition(rate:ReturnType<typeof alignedRealRate>,asOf:number):number|null{
 if(!rate.observationMonth||!Number.isFinite(asOf)||rate.numerator===null||rate.denominator===null)return null;
 const [year,month]=rate.observationMonth.split('-').map(Number);
 const monthEnd=Date.UTC(year,month,0,23,59,59);
 const days=Math.max(0,(asOf-monthEnd)/864e5);
 return Number.isFinite(days)&&days<=REAL_RATE_MAX_MONTH_AGE_DAYS?rate.numerator-rate.denominator:null;
}
export function interpretationTrace(edition:Edition){
 const s=edition.series,latest=(key:string,name=key):TraceTerm=>({name,value:s[key]?.at(-1)?.value??null,unit:edition.observations[key]?.unit??'',series:key,start:null,end:s[key]?.at(-1)?.date??null});
 const annual=(key:string,mode:'percent'|'difference'='percent',days=365)=>term(`${key} · ${days===365?'YoY':days+'d'}`,s[key]??[],days,mode,key);
 const checkedAt=Date.parse(edition.checkedAt);
 const real=alignedRealRate(s.fedFunds??[],s.cpi??[]);
 const realTerm:TraceTerm={name:'fedFunds − CPI YoY · aligned month',value:realRateAtEdition(real,checkedAt),unit:'pp',series:'fedFunds + cpi',start:real.observationMonth?`${Number(real.observationMonth.slice(0,4))-1}${real.observationMonth.slice(4)}`:null,end:real.observationMonth};
 const daily=s.treasuryDebt??[],dailyEnd=daily.at(-1),useDaily=!!dailyEnd&&checkedAt-Date.parse(dailyEnd.date)<=14*864e5;
 const debtTerm=useDaily?term('treasuryDebt · YoY',daily,365,'percent','treasuryDebt'):annual('federalDebt');
 const terms:Record<string,TraceTerm[]>={money:[annual('m2')],monetaryStance:[annual('fedFunds','difference'),realTerm],creditRisk:[latest('creditSpread'),latest('vix')],termStructure:[latest('yieldCurve')],production:[annual('industrialProduction'),annual('capacityUtilization','difference')],labour:[annual('unemployment','difference')],consumerPrices:[annual('cpi')],resourcesFx:[annual('oil','percent',90),annual('dollar','percent',90)],debtBurden:[latest('debtToGdp')],fiscalImpulse:[debtTerm]};
 const formula:Record<string,(v:number[])=>number>={money:v=>50+v[0]*6,monetaryStance:v=>45-v[0]*8-v[1]*3,creditRisk:v=>15+v[0]*17+v[1]*.9,termStructure:v=>35+Math.max(0,-v[0])*35,production:v=>45-v[0]*6-v[1]*5,labour:v=>35+v[0]*25,consumerPrices:v=>25+v[0]*12,resourcesFx:v=>40+v[0]*.55-v[1]*.65,debtBurden:v=>35+Math.max(0,v[0]-80)*.75,fiscalImpulse:v=>35+v[0]*3};
 return Object.fromEntries(Object.entries(terms).map(([key,inputs])=>{const available=edition.model.signalReady[key]&&inputs.every(i=>typeof i.value==='number'&&Number.isFinite(i.value));const raw=available?formula[key](inputs.map(i=>i.value!)):null,score=raw===null?null:Math.max(0,Math.min(100,Math.round(raw)));return [key,{inputs,raw,score,matches:score!==null&&score===edition.model.scores[key]}];}));
}
