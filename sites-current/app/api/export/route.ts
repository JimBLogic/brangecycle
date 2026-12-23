import {env} from 'cloudflare:workers';
import {isMacroOwner} from '../../../lib/operator-access';
import {getStore} from '../../../lib/server';
import {readResponse,errorResponse} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(request:Request){if(!isMacroOwner(request.headers,env.MACRO_MCP_OWNER_EMAIL))return errorResponse('OWNER_REQUIRED',403);if(new URL(request.url).search)return errorResponse('INVALID_QUERY',400);try{const {db}=getStore();const names=['editions','provider_checks','observation_vintages','change_events','job_runs','job_leases','latest_pointer','bitcoin_quotes','brief_revisions'];const tables:Record<string,unknown[]>=Object.fromEntries(await Promise.all(names.map(async name=>{const r=await db.prepare(`SELECT * FROM ${name} LIMIT 251`).all();return [name,r.results];})));const truncated=Object.values(tables).some(rows=>rows.length>250);if(truncated)return errorResponse('EXPORT_LIMIT_USE_PAGINATED_DATABASE_VIEWER',409);return readResponse(request,{schemaVersion:'brangecycle-1.0',exportedAt:new Date().toISOString(),audience:'owner-private',tables},0);}catch{return errorResponse('EXPORT_UNAVAILABLE');}}
