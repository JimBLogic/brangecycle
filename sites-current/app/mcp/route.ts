import {env} from 'cloudflare:workers';
import {getStore} from '../../lib/server';
import {checkEconomy,checkBitcoin} from '../../lib/jobs';
import {serveCurrent} from '../../lib/economics/integrity';
import {SECURITY_HEADERS} from '../../lib/http';
export const dynamic='force-dynamic';
const list=[{name:'read_brangecycle',description:'Read the current verified BrangeCycle edition and operational check status.',inputSchema:{type:'object',properties:{},additionalProperties:false}},{name:'check_brangecycle',description:'Owner-private scheduled source check. Persist validated observations, immutable editions and checks; leave editorial drafts unpublished.',inputSchema:{type:'object',properties:{},additionalProperties:false}},{name:'check_bitcoin',description:'Owner-private check of BTC-USD venue consensus with a shared 60-second lease.',inputSchema:{type:'object',properties:{},additionalProperties:false}}];
export async function POST(request:Request){if(request.headers.get('origin')&&request.headers.get('origin')!==new URL(request.url).origin)return Response.json({error:'CROSS_ORIGIN_WRITE_REJECTED'},{status:403,headers:SECURITY_HEADERS});let id:string|number|null=null;try{if(Number(request.headers.get('content-length'))>8192)throw new Error('BODY_LIMIT');const raw=await request.text();if(raw.length>8192)throw new Error('BODY_LIMIT');const rpc=JSON.parse(raw);id=rpc.id??null;let result:unknown;
 if(rpc.method==='server/discover')result={supportedVersions:['2026-07-28'],capabilities:{tools:{}}};
 else if(rpc.method==='initialize')result={protocolVersion:'2026-07-28',serverInfo:{name:'BrangeCycle',version:'0.1.0'},capabilities:{tools:{}}};
 else if(rpc.method==='tools/list')result={tools:list};
 else if(rpc.method==='tools/call'){const name=rpc.params?.name;const args=rpc.params?.arguments??{};if(!args||Array.isArray(args)||Object.keys(args).length)throw new Error('INVALID_ARGUMENTS');let value:unknown;if(name==='read_brangecycle')value={edition:serveCurrent(await getStore().latest(),await getStore().providerChecks(),await getStore().lastRun()),lastCheck:await getStore().lastRun()};else{if(env.PRIVATE_JOBS_ENABLED!=='true')throw new Error('PRIVATE_JOBS_DISABLED');if(name==='check_brangecycle')value=await checkEconomy(getStore());else if(name==='check_bitcoin')value=await checkBitcoin(getStore());else throw new Error('UNKNOWN_TOOL');}result={content:[{type:'text',text:JSON.stringify(value)}]};}
 else if(rpc.method?.startsWith('notifications/'))return new Response(null,{status:202});else throw new Error('METHOD_NOT_FOUND');
 return Response.json({jsonrpc:'2.0',id,result},{headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'}});
 }catch(e){return Response.json({jsonrpc:'2.0',id,error:{code:-32603,message:e instanceof Error?e.message:'INTERNAL_ERROR'}},{headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'}});}}
