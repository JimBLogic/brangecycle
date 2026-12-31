import {publicSeries} from '../../../../lib/public-release';
import {readSharedRequest,sharedSnapshot} from '../../../../lib/shared-source';
import {getStore} from '../../../../lib/server';
import {BY_SLUG} from '../../../../lib/economics/registry';
import {publicSeriesDefinition,publicObservationMetadata,withPublicMetadataVersion} from '../../../../lib/public-metadata';
import {readResponse,readCurrentResponse,errorResponse,SECURITY_HEADERS} from '../../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const d=BY_SLUG[slug];if(!d)return errorResponse('UNKNOWN_SERIES',404);if(!publicSeries(d.key))return errorResponse('SERIES_NOT_IN_PUBLIC_BETA',404);
 const u=new URL(request.url);if([...u.searchParams.keys()].some(k=>!['limit','offset','format','from','to','snapshot'].includes(k)))return errorResponse('INVALID_QUERY',400);
 const snapshot=u.searchParams.get('snapshot');if(snapshot&&!/^bc-[a-f0-9]{24}$/.test(snapshot))return errorResponse('INVALID_SNAPSHOT_ID',400);
 const limit=Number(u.searchParams.get('limit')??120),offset=Number(u.searchParams.get('offset')??0);if(!Number.isInteger(limit)||limit<1||limit>5000||!Number.isInteger(offset)||offset<0||offset>50000)return errorResponse('INVALID_PAGINATION',400);
 for(const key of ['from','to']){const p=u.searchParams.get(key);if(p&&(!/^\d{4}-\d{2}-\d{2}$/.test(p)||!Number.isFinite(Date.parse(p))))return errorResponse('INVALID_DATE_RANGE',400);}
 const format=u.searchParams.get('format')??'json';if(!['csv','json'].includes(format))return errorResponse('INVALID_FORMAT',400);
 try{const store=getStore();const e=snapshot?(await store.edition(snapshot)??await sharedSnapshot(store,snapshot)):(await readSharedRequest(store,{quote:false})).view?.edition;if(!e)return errorResponse(snapshot?'SNAPSHOT_NOT_FOUND':'NO_VALID_EDITION',snapshot?404:503);const all=(e.series[d.key]??[]).filter(p=>(!u.searchParams.get('from')||p.date>=u.searchParams.get('from')!)&&(!u.searchParams.get('to')||p.date<=u.searchParams.get('to')!));const points=all.slice(offset,offset+limit);const definition=publicSeriesDefinition(d);
 if(format==='csv'){if(!d.download)return errorResponse('REDISTRIBUTION_RIGHTS_PENDING',403);return withPublicMetadataVersion(new Response(`observation_date,value,unit,source_url\n`+points.map(p=>`${p.date},${p.value},"${definition.unit.replaceAll('"','""')}",${d.sourceUrl}`).join('\n'),{headers:{...SECURITY_HEADERS,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="brangecycle-${d.slug}.csv"`,'Cache-Control':snapshot?'private, max-age=60':'no-store'}}));}
 const value={schemaVersion:e.schemaVersion,snapshotId:e.id,definition,observation:publicObservationMetadata(d.key,e.observations[d.key]),total:all.length,offset,limit,points};
 return withPublicMetadataVersion(await (snapshot?readResponse(request,value,60):readCurrentResponse(request,value)));
 }catch{return errorResponse('DATABASE_UNAVAILABLE');}
}
