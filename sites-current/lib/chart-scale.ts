import type {Point} from './economics/types';
export function cleanChartPoints(points:Point[]){const map=new Map<string,Point>();for(const p of points){const d=new Date(p.date);if(/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&Number.isFinite(p.value)&&Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===p.date)map.set(p.date,p);}return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date));}
export function niceScale(values:number[],zero=false){
 const finite=values.filter(Number.isFinite);if(!finite.length)return {min:0,max:1,ticks:[0,.25,.5,.75,1],step:.25};
 let min=Math.min(...finite),max=Math.max(...finite);const pad=(max-min||Math.abs(max)*.1||1)*.08;
 min-=pad;max+=pad;if(zero){min=Math.min(0,min);max=Math.max(0,max);}
 const raw=(max-min)/4,power=10**Math.floor(Math.log10(raw)),fraction=raw/power;
 const step=([1,2,2.5,5,10].find(v=>v>=fraction)??10)*power;
 min=Math.floor(min/step)*step;max=Math.ceil(max/step)*step;
 const ticks=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>Number((min+i*step).toPrecision(12)));
 return {min,max,ticks,step};
}
export function dateTicks(points:Point[],count=5){return [...new Set(Array.from({length:Math.min(count,points.length)},(_,i)=>Math.round(i*(points.length-1)/(Math.min(count,points.length)-1||1))))].map(i=>points[i]);}
export function commonNormalized(a:Point[],b:Point[],frequency:string){
 const key=(d:string)=>frequency==='monthly'?d.slice(0,7):frequency==='quarterly'?`${d.slice(0,4)}-${Math.floor((Number(d.slice(5,7))-1)/3)}`:d;
 const left=new Map(cleanChartPoints(a).map(p=>[key(p.date),p])),right=new Map(cleanChartPoints(b).map(p=>[key(p.date),p]));
 const pairs=[...left].filter(([period])=>right.has(period)).map(([period,p])=>({a:p,b:right.get(period)!}));
 if(pairs.length<2||pairs[0].a.value<=0||pairs[0].b.value<=0)return null;
 return {a:pairs.map(p=>({date:p.a.date,value:p.a.value/pairs[0].a.value*100})),b:pairs.map(p=>({date:p.a.date,value:p.b.value/pairs[0].b.value*100}))};
}

export function formatAxisTick(value:number,step:number,locale:string){const magnitude=Math.abs(value),unit=magnitude>=1e12?1e12:magnitude>=1e9?1e9:magnitude>=1e6?1e6:1;const digits=Math.max(0,Math.min(12,Math.ceil(Math.log10(unit/step))+1));return new Intl.NumberFormat(locale,{notation:unit>1?'compact':'standard',maximumFractionDigits:digits}).format(value);}
