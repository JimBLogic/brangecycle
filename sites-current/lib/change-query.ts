import type {EventKind} from './economics/types';
import {BY_KEY} from './economics/registry';
export const CHANGE_KINDS:EventKind[]=['NEW_OBSERVATION','OFFICIAL_REVISION','MATERIAL_MOVE','MODEL_REGIME_CHANGE','MODEL_POLICY_CHANGE','SOURCE_FAILOVER','SOURCE_RECOVERED','DIVERGENCE'];
export type ChangeQuery={limit:number;offset:number;kind:EventKind|null;since:string|null;seriesId:string|null;from:string|null;to:string|null};
function date(value:string|null){if(value===null)return null;if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value)throw new Error('INVALID_DATE');return value;}
export function parseChangeQuery(url:URL):ChangeQuery{
 const p=url.searchParams;
 for(const key of p.keys())if(!['limit','offset','kind','since','series','from','to'].includes(key))throw new Error('INVALID_QUERY');
 for(const key of new Set(p.keys()))if(p.getAll(key).length!==1)throw new Error('DUPLICATE_QUERY');
 const limit=Number(p.get('limit')??50),offset=Number(p.get('offset')??0);
 if(!Number.isInteger(limit)||limit<1||limit>100||!Number.isInteger(offset)||offset<0||offset>10000)throw new Error('INVALID_PAGINATION');
 const kind=p.get('kind') as EventKind|null;if(kind&&!CHANGE_KINDS.includes(kind))throw new Error('INVALID_KIND');
 const since=p.get('since');if(since&&!/^bc-[a-f0-9]{24}$/.test(since))throw new Error('INVALID_BASELINE');
 const seriesId=p.get('series');if(seriesId&&!BY_KEY[seriesId])throw new Error('INVALID_SERIES');
 const from=date(p.get('from')),to=date(p.get('to'));if(from&&to&&from>to)throw new Error('INVALID_DATE_RANGE');
 return {limit,offset,kind,seriesId,since,from,to};
}
