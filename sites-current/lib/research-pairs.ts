import type {Point} from './economics/types';
export const LAB_SERIES=['bitcoin','m2','gold','sp500','dollar','oil','cpi','fedFunds','creditSpread','yieldCurve','industrialProduction','unemployment'] as const;
export type LabKey=typeof LAB_SERIES[number];
export type MonthlyPoint={month:number;value:number};
export const monthLabel=(m:number)=>`${Math.floor(m/12)}-${String(m%12+1).padStart(2,'0')}`;
export function monthlyMeans(points:Point[],cutoff:string,frequency:'daily'|'monthly'):MonthlyPoint[]{
 const seen=new Map<string,number>(), fullCutoff=/^\d{4}-\d{2}-\d{2}$/.test(cutoff)?cutoff:'';
 if(!fullCutoff||!Number.isFinite(Date.parse(fullCutoff)))return [];
 for(const {date,value} of points){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>fullCutoff||!Number.isFinite(value))continue;
  const time=Date.parse(date);
  if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date)continue;
  seen.set(date,value);
 }
 const months=new Map<number,{sum:number;count:number}>();
 const lastClosedMonth=Number(cutoff.slice(0,4))*12+Number(cutoff.slice(5,7))-2;
 for(const [date,value] of seen){
  const month=Number(date.slice(0,4))*12+Number(date.slice(5,7))-1;
  if(month>lastClosedMonth||month<lastClosedMonth-72)continue;
  const m=months.get(month)??{sum:0,count:0};m.sum+=value;m.count++;months.set(month,m);
 }
 return [...months].sort(([a],[b])=>a-b).filter(([,m])=>m.count>=(frequency==='daily'?12:1)).map(([month,m])=>({month,value:m.sum/m.count}));
}
export type Transform='pct'|'diff';
export type LabPair={month:number;x:number;y:number};
export function comparePair(a:MonthlyPoint[],b:MonthlyPoint[],window:24|36|60,styleA:Transform,styleB:Transform){
 const by=(values:MonthlyPoint[])=>new Map(values.map(p=>[p.month,p.value]));
 const x=by(a), y=by(b);
 const final=[...x.keys()].filter(m=>y.has(m)).sort((a,b)=>a-b).at(-1);
 const first=final===undefined?null:final-window+1,rows:LabPair[]=[];
 function change(values:Map<number,number>,m:number,kind:Transform){
   const prev=values.get(m-1),curr=values.get(m);
   if(prev===undefined||curr===undefined)return null;
   if(kind==='pct'&&(prev<=0||curr<=0))return null;
   const val=kind==='pct'?100*(curr/prev-1):curr-prev;
   return Number.isFinite(val)?val:null;
 }
 if(first!==null&&final!==undefined)for(let m=first;m<=final;m++){
  const p=change(x,m,styleA),q=change(y,m,styleB);
  if(p!==null&&q!==null)rows.push({month:m,x:p,y:q});
 }
 let r:number|null=null;
 if(rows.length>=24){
  const n=rows.length,mx=rows.reduce((s,p)=>s+p.x,0)/n,my=rows.reduce((s,p)=>s+p.y,0)/n;
  const c=rows.reduce((s,p)=>s+(p.x-mx)*(p.y-my),0), vx=rows.reduce((s,p)=>s+(p.x-mx)**2,0),vy=rows.reduce((s,p)=>s+(p.y-my)**2,0);
  const val=c/(Math.sqrt(vx)*Math.sqrt(vy));
  if(vx>1e-20&&vy>1e-20&&Number.isFinite(val))r=Math.max(-1,Math.min(1,val));
 }
 return {r,rows,first,final:final??null};
}

/** The public lab can open with a worked example when BTC is not available.
 * Reuse the same input guard and calculation as the interactive lab. */
export function initialResearchPair(series:Partial<Record<LabKey,MonthlyPoint[]>>):[LabKey,LabKey]{
 const valid=(a:LabKey,b:LabKey)=>comparePair(series[a]??[],series[b]??[],36,'pct','pct').r!==null;
 if(valid('bitcoin','m2'))return ['bitcoin','m2'];
 if(valid('m2','gold'))return ['m2','gold'];
 return ['bitcoin','m2'];
}
