import type {CalculationWindow,CalculationWindowReason,CalculationWindows,Edition} from './economics/types';
import {referenceCalculation,alignedRealRate,valueBefore,type AcceptedCalculation} from '../vendor/abcm/model';
import {COMPONENTS,contributionAnalysis} from './market-interpretation';
import {PUBLIC_MODEL,PUBLIC_SERIES_KEYS,publicSeries} from './public-series';
import {BY_KEY} from './economics/registry';
export type TraceTerm={name:string;value:number|null;unit:string;series:string;start:string|null;end:string|null;window:CalculationWindow};
type TraceRow={inputs:TraceTerm[];raw:number|null;score:number|null;matches:boolean};
type Trace=Record<string,TraceRow>;
const DAY=864e5;
const date=(ms:number)=>Number.isFinite(ms)?new Date(ms).toISOString().slice(0,10):null;
const validDay=(s:string|undefined):s is string=>!!s&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&date(Date.parse(s))===s;
const previousMonth=(s:string)=>`${Number(s.slice(0,4))-1}${s.slice(4,7)}`;
const baseWindow=(kind:CalculationWindow['kind'],reason:CalculationWindowReason):CalculationWindow=>({kind,reason,nominalTarget:null,actualDays:null,lagDays:null,referenceMonths:null});
const allowTerm=(t:TraceTerm)=>t.series==='fedFunds + cpi'?publicSeries('fedFunds')&&publicSeries('cpi'):publicSeries(t.series);
const publicEdition=(e:Edition)=>e.modelVersion===PUBLIC_MODEL&&e.sourcePolicyVersion===PUBLIC_MODEL;
function traceFromAccepted(e:Edition,a:AcceptedCalculation):Trace{
 const s=a.modelSeries;
 const absent=(key:string):CalculationWindowReason=>e.series[key]?.length?'input-ineligible':'missing-current';
 const latest=(key:string):TraceTerm=>{const p=s[key]?.at(-1),available=validDay(p?.date)&&Number.isFinite(p?.value);return {name:key,value:available?p!.value:null,unit:BY_KEY[key]?.unit??'',series:key,start:null,end:available?p!.date:null,window:baseWindow('latest',available?'available':absent(key))};};
 const term=(key:string,value:number|null,mode:'percent'|'difference'='percent',days=365,points=s[key]??[]):TraceTerm=>{
  const daily=key==='treasuryDebt',end=points.at(-1),start=valueBefore(points,days,daily);
  const kind=days===90?'prior-at-or-before-90d':daily?'annual-anniversary':'annual-reference-month';
  const reason:CalculationWindowReason=!end?absent(key):!start?'missing-comparator':mode==='percent'&&start.value===0?'zero-base':!validDay(start.date)||!validDay(end.date)||!Number.isFinite(value)?'unavailable':'available';
  const w=baseWindow(kind,reason);
  if(reason==='available'&&start&&end){
   if(kind==='annual-reference-month'){w.nominalTarget=previousMonth(end.date);w.referenceMonths=12;}
   else{const [year,month,day]=end.date.split('-').map(Number);
    const cutoff=days===90?Date.parse(end.date)-90*DAY:Date.UTC(year-1,month-1,Math.min(day,new Date(Date.UTC(year-1,month,0)).getUTCDate()));
    w.nominalTarget=date(cutoff);w.actualDays=(Date.parse(end.date)-Date.parse(start.date))/DAY;w.lagDays=(cutoff-Date.parse(start.date))/DAY;}
  }
  return {name:`${key} · ${days===365?'YoY':days+'d'}`,series:key,unit:mode==='percent'?'%':'pp',value:reason==='available'?value:null,start:reason==='available'?start!.date:null,end:reason==='available'?end!.date:null,window:w};
 };
 const real=alignedRealRate(s.fedFunds??[],s.cpi??[],a.asOf);
 const realReason:CalculationWindowReason=!s.fedFunds?.length?absent('fedFunds'):!s.cpi?.length?absent('cpi'):!real.observationMonth?'no-common-month':real.denominator===null?'zero-base':real.status==='stale'?'stale-aligned-month':Number.isFinite(a.realRate)?'available':'unavailable';
 const realWindow=baseWindow('aligned-month',realReason),realMonth=realReason==='available'?real.observationMonth:null,realBase=realMonth?previousMonth(realMonth):null;
 if(realMonth&&realBase){realWindow.nominalTarget=realBase;realWindow.referenceMonths=12;realWindow.operandMonths={fedFunds:realMonth,cpiCurrent:realMonth,cpiBase:realBase};}
 const realTerm:TraceTerm={name:'fedFunds − CPI YoY · aligned month',value:realReason==='available'?a.realRate:null,unit:'pp',series:'fedFunds + cpi',start:realBase,end:realMonth,window:realWindow};
 const terms:Record<string,TraceTerm[]>={money:[term('m2',a.m2Growth)],monetaryStance:[term('fedFunds',a.rateChange,'difference'),realTerm],creditRisk:[latest('creditSpread'),latest('vix')],termStructure:[latest('yieldCurve')],production:[term('industrialProduction',a.industrialGrowth),term('capacityUtilization',a.capacityChange,'difference')],labour:[term('unemployment',a.unemploymentChange,'difference')],consumerPrices:[term('cpi',a.cpiGrowth)],resourcesFx:[term('oil',a.oilMomentum,'percent',90),term('dollar',a.dollarMomentum,'percent',90)],debtBurden:[latest('debtToGdp')],fiscalImpulse:[term(a.debtKey,a.debtGrowth,'percent',365,a.debtSeries)]};
 const formula:Record<string,(v:number[])=>number>={money:v=>50+v[0]*6,monetaryStance:v=>45-v[0]*8-v[1]*3,creditRisk:v=>15+v[0]*17+v[1]*.9,termStructure:v=>35+Math.max(0,-v[0])*35,production:v=>45-v[0]*6-v[1]*5,labour:v=>35+v[0]*25,consumerPrices:v=>25+v[0]*12,resourcesFx:v=>40+v[0]*.55-v[1]*.65,debtBurden:v=>35+Math.max(0,v[0]-80)*.75,fiscalImpulse:v=>35+v[0]*3};
 return Object.fromEntries(Object.entries(terms).map(([key,inputs])=>{const available=e.model.signalReady[key]&&inputs.every(i=>i.value!==null&&Number.isFinite(i.value));const raw=available?formula[key](inputs.map(i=>i.value!)):null,score=raw===null?null:Math.max(0,Math.min(100,Math.round(raw)));return [key,{inputs,raw,score,matches:score!==null&&score===e.model.scores[key]}];}));
}
function windowsFor(e:Edition,trace:Trace):CalculationWindows{
 const analysis=contributionAnalysis(e),verified=analysis.valid&&analysis.rows.every(r=>r.score===null?e.model.signalReady[r.key]===false&&e.model.scores[r.key]===null:COMPONENTS[r.key].inputs.every(publicSeries)&&trace[r.key]?.matches&&trace[r.key].inputs.every(allowTerm));
 return Object.fromEntries(Object.entries(COMPONENTS).map(([key,definition])=>{
  const row=trace[key],policy=definition.inputs.every(publicSeries),status=!policy?'policy-withheld':e.model.scores.composite===null||e.status==='WITHHELD'?'edition-withheld':!verified?'unverified':!row?.matches?'component-withheld':'verified';
  const reasons=status==='component-withheld'?[...new Set(row.inputs.filter(t=>allowTerm(t)&&t.window.reason!=='available').map(t=>t.window.reason))]:[];
  return [key,{status,inputs:status==='verified'?row.inputs.map(({series,unit,start,end,window})=>({series,unit,start,end,window})):[],...(status==='component-withheld'?{reasons:reasons.length?reasons:['unavailable']}: {})}];
 }));
}
// The live page is a new projection. Bind its exact accepted calculation to the
// object without changing API serialization or storing private evidence.
const traces=new WeakMap<Edition,Trace>();
function publicTrace(trace:Trace,windows:CalculationWindows|null):Trace{
 return Object.fromEntries(Object.entries(trace).map(([key,row])=>[key,windows?.[key]?.status==='verified'?row:{...row,raw:null,score:null,inputs:[]} ]));
}
function freeze<T>(value:T):T{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const child of Object.values(value))freeze(child);Object.freeze(value);}return value;}
export function registerPublicTrace(e:Edition,a:AcceptedCalculation){
 const trace=traceFromAccepted(e,a);
 const windows=windowsFor(e,trace);
 Object.defineProperties(e,{calculationAsOf:{value:new Date(a.asOf).toISOString(),enumerable:false},calculationWindows:{value:freeze(windows),enumerable:false}});
 // The public projection owns these objects (never freeze the source edition).
 freeze(e);
 traces.set(e,freeze(publicTrace(trace,windows)));
}
const emptyAccepted=(asOf:number):AcceptedCalculation=>({asOf,modelSeries:{},debtSeries:[],debtKey:'federalDebt',m2Growth:null,rateChange:null,cpiGrowth:null,oilMomentum:null,dollarMomentum:null,industrialGrowth:null,unemploymentChange:null,capacityChange:null,debtGrowth:null,realRate:null});
const noTrace=(e:Edition)=>traceFromAccepted(e,emptyAccepted(0));
export function interpretationTrace(e:Edition):Trace{
 const captured=traces.get(e);if(captured)return captured;
 // A public projection is exact only while its captured computation remains
 // attached to the original immutable view. Dates and rounded scores cannot
 // authenticate a copied/reconstructed set of inputs. Reject such copies.
 if(publicEdition(e))return publicTrace(noTrace(e),null);
 const asOf=Date.parse(e.checkedAt);
 if(!Number.isFinite(asOf))return noTrace(e);
 // Raw legacy/internal inputs are reproducible at their saved clock for
 // diagnostics only. They are never public exact evidence.
 const input=Object.fromEntries([...new Set([...PUBLIC_SERIES_KEYS,...Object.keys(e.series),'creditSpread','vix','sp500','bitcoin'])].map(k=>[k,e.series[k]??[]]));
 let a:AcceptedCalculation|undefined;
 try{
  referenceCalculation(input,input.treasuryDebt,[],null,asOf,value=>{a=value;});
  return a?traceFromAccepted(e,a):noTrace(e);
 }catch{return noTrace(e);}
}
