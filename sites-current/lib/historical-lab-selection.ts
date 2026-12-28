import type {HistoricalLabReport} from './historical-lab';
export const presets=[
 {key:'all',from:'',to:'',es:'Todo',en:'All',focus:''},
 {key:'2000',from:'2000-01-01',to:'2003-12-31',es:'2000–2003',en:'2000–2003',focus:'2001-09'},
 {key:'2008',from:'2007-01-01',to:'2009-12-31',es:'2007–2009',en:'2007–2009',focus:'2008-09'},
 {key:'2020',from:'2019-01-01',to:'2021-12-31',es:'2019–2021',en:'2019–2021',focus:'2020-03'},
 {key:'2022',from:'2022-01-01',to:'2024-12-31',es:'2022–2024',en:'2022–2024',focus:'2022-06'},
 {key:'recent',from:'2025-01-01',to:'',es:'2025–2026',en:'2025–2026',focus:''},
] as const;
export function inRange(p:typeof presets[number],date:string){return(!p.from||date>=p.from)&&(!p.to||date<=p.to);}
export type Selection={range:string;selected:string;comparison:string};
export function normalizeHistoricalSelection(q:URLSearchParams,report:HistoricalLabReport|null):Selection {
 const range=presets.find(p=>p.key===q.get('period'))??presets[0];
 const rows=report?.rows??[];
 return {range:range.key,selected:rows.find(r=>r.date===q.get('month')&&inRange(range,r.date))?.date??'',comparison:rows.find(r=>r.date===q.get('compare'))?.date??''};
}

// Preserve only intentionally supported historical navigation parameters.
export function historicalSelectionQuery(search:string) {
 const incoming=new URLSearchParams(search),out=new URLSearchParams();
 const p=incoming.get('period');if(p&&presets.some(x=>x.key===p))out.set('period',p);
 for(const key of ['month','compare']){const d=incoming.get(key);if(d&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d)out.set(key,d);}
 const q=out.toString();return q?'?'+q:'';
}
