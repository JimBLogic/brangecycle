import {serveCurrent} from '../../../../lib/economics/integrity';
import {getStore} from '../../../../lib/server';
import {BY_SLUG} from '../../../../lib/economics/registry';
import {readResponse,errorResponse,SECURITY_HEADERS} from '../../../../lib/http';
import {cleanChartPoints,validChartDate} from '../../../../lib/chart-scale';
import {buildChartView,chartViewCsv} from '../../../../lib/chart-view';
export const dynamic='force-dynamic';
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const d=BY_SLUG[slug];if(!d)return errorResponse('UNKNOWN_SERIES',404);
 const u=new URL(request.url);if([...u.searchParams.keys()].some(k=>!['limit','offset','format','from','to','snapshot'].includes(k))||new Set(u.searchParams.keys()).size!==[...u.searchParams.keys()].length)return errorResponse('INVALID_QUERY',400);
 const snapshot=u.searchParams.get('snapshot');if(snapshot&&!/^bc-[a-f0-9]{24}$/.test(snapshot))return errorResponse('INVALID_SNAPSHOT_ID',400);
 const limit=Number(u.searchParams.get('limit')??120),offset=Number(u.searchParams.get('offset')??0);if(!Number.isInteger(limit)||limit<1||limit>5000||!Number.isInteger(offset)||offset<0||offset>50000)return errorResponse('INVALID_PAGINATION',400);
 for(const key of ['from','to']){const p=u.searchParams.get(key);if(p&&!validChartDate(p))return errorResponse('INVALID_DATE_RANGE',400);}
 if(u.searchParams.has('from')&&u.searchParams.has('to')&&u.searchParams.get('from')!>u.searchParams.get('to')!)return errorResponse('INVALID_DATE_RANGE',400);
 const format=u.searchParams.get('format')??'json';if(!['csv','json'].includes(format))return errorResponse('INVALID_FORMAT',400);
 try{const e=snapshot?await getStore().edition(snapshot):await getStore().readState().then(s=>serveCurrent(s.edition,s.checks,s.run));if(!e)return errorResponse(snapshot?'SNAPSHOT_NOT_FOUND':'NO_VALID_EDITION',snapshot?404:503);const all=cleanChartPoints(e.series[d.key]??[]).filter(p=>(!u.searchParams.get('from')||p.date>=u.searchParams.get('from')!)&&(!u.searchParams.get('to')||p.date<=u.searchParams.get('to')!));const points=all.slice(offset,offset+limit);
 if(format==='csv'){if(!d.download)return errorResponse('REDISTRIBUTION_RIGHTS_PENDING',403);return new Response(chartViewCsv(buildChartView({definition:d,points,observation:e.observations[d.key]}),e.id),{headers:{...SECURITY_HEADERS,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="brangecycle-'+d.slug+'-'+e.id+'.csv"','Cache-Control':'private, max-age=60','X-BrangeCycle-Edition':e.id}});}
 return readResponse(request,{schemaVersion:e.schemaVersion,snapshotId:e.id,definition:d,observation:e.observations[d.key],total:all.length,offset,limit,points},60);
 }catch{return errorResponse('DATABASE_UNAVAILABLE');}
}
