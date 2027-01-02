import {researchReadOnly,unavailableScope,type ResearchScope} from "./research-surface";
import {readPersistedEdition} from "./macro-core/app/api/data/route";
import type {Store} from '../db/store';
import type {Data} from './macro-core/app/monitor';
import type {EditionCheck} from './public-reliability';
import type {Edition,Point,Quote} from './economics/types';
import {BY_KEY,MODEL_VERSION,POLICY_VERSION} from './economics/registry';
import {makeEdition,serveCurrent,serveEdition,validPoints,sha256,canonical,ageStatus,editionHashInput} from './economics/integrity';

export const ABCM_URL='https://austrian-business-cycle-monitor.jimblogic.chatgpt.site/api/data';
const TTL=300000;
type Upstream={schemaVersion:string;engineVersion:string;requestedAt:string;siteRelease:number;series:Record<string,Point[]>;latest:Record<string,Point>;bitcoin?:{price:number;priceObservedAt:string;priceConsensus:string;priceSpreadPercent:number|null;priceSources:string[]};freshness:{key:string;id:string;observedAt:string;last_success:string|null;last_attempt?:string;error?:string|null;source:string}[];provenance:{mode:string;persistence:string;bitcoinHistory?:string};health:{indicators:{indicator:string;metric:string;unit:string|null}[]}};
export type SharedProvenance={mode:'BRANGE_NATIVE'|'ABCM_SHARED'|'LAST_VALID_SHARED'|'LOCAL_FALLBACK';origin:string;sourceEditionAt:string|null;sourceRelease:number|null;retrievedAt:string|null;retainedLocalKeys:string[];status:'READY'|'UNAVAILABLE';reason:string|null;cacheSeconds:number;archiveScope:string};
type Saved={edition:Edition;provenance:SharedProvenance;quote:Quote|null};
export type SharedView=Saved&{quote:Quote|null;lastCheck:string|null;lastOutcome:string|null};

/** Pinned schema/metric contract. No remote model, URLs, credentials or code are executed. */
export function validateABCM(input:unknown,now=Date.now(),local=false):Upstream{
 const d=input as Upstream;
 if(!d||d.schemaVersion!=='1.5.0'||d.engineVersion!==MODEL_VERSION||!(d.provenance?.mode==='daily-persisted'||(local&&d.provenance?.mode==='stale-persisted'))||d.provenance.persistence!=='ready'||!Number.isInteger(d.siteRelease))throw new Error('INCOMPATIBLE_SOURCE');
 if(typeof d.requestedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(d.requestedAt)||!Number.isFinite(Date.parse(d.requestedAt))||Date.parse(d.requestedAt)>now+60000)throw new Error('INVALID_EDITION_TIME');
 for(const [key,def] of Object.entries(BY_KEY)){
  const points=d.series?.[key];if(local&&(points===undefined||(Array.isArray(points)&&!points.length)))continue;
  if(!Array.isArray(points)||!points.length||points.length>10000)throw new Error('INCOMPLETE_SOURCE');
  const checked=validPoints(points,key,now),last=checked.at(-1)!;
  if(checked.length!==points.length||points.some((p,i)=>p.date!==checked[i].date)||d.latest?.[key]?.date!==last.date||d.latest[key].value!==last.value||last.date>d.requestedAt.slice(0,10))throw new Error('INVALID_SOURCE_SERIES');
  if(key==='bitcoin')continue;const f=d.freshness?.find(f=>f.key===key),h=d.health?.indicators?.find(h=>h.indicator===key);
  const metric=key==='gold'?'GOLDAMGBD228NLBM':def.id;
  if(!f||!h||f.id!==metric||h.metric!==(key==='gold'?'World Bank Pink Sheet / Gold / monthly average':metric)||f.observedAt!==last.date||!f.last_success||!Number.isFinite(Date.parse(f.last_success))||Date.parse(f.last_success)>Date.parse(d.requestedAt)+60000)throw new Error('INVALID_SOURCE_METADATA');
  if(h.unit&&h.unit!==(key==='gold'?'USD per troy ounce, monthly mean':def.unit))throw new Error('INCOMPATIBLE_UNIT');
 }
 return d;
}
export async function adaptABCM(input:unknown,previous:Edition|null,now=Date.now(),local=false):Promise<Saved>{
 const d=validateABCM(input,now,local),providers=Object.fromEntries(Object.keys(BY_KEY).map(key=>[key,`${local?'brange':'abcm'}:${d.freshness.find(f=>f.key===key)?.source??'blockchain-history'}`]));
 const e=await makeEdition({series:d.series,providers,checks:[],quote:{price:null,observedAt:null,provider:'unavailable',consensus:'unavailable',spreadPercent:null,sources:[],observations:[],checkedAt:d.requestedAt},checkedAt:d.requestedAt},previous,Date.parse(d.requestedAt));
 const retainedLocalKeys:string[]=[];
 for(const [key,o] of Object.entries(e.observations)){
  const prior=previous?.observations[key],up=d.series[key]?.at(-1);
  if(!up)continue;
  if(prior&&prior.observationDate>up.date){retainedLocalKeys.push(key);e.observations[key]={...prior,freshnessStatus:ageStatus(prior,now)};continue;}
  const at=key==='bitcoin'?d.requestedAt:d.freshness.find(f=>f.key===key)!.last_success!;
  const f=d.freshness.find(f=>f.key===key);
  const retainedBitcoin=key==='bitcoin'&&local&&d.provenance.bitcoinHistory?.endsWith('last-known-good');
  const failed=!!f?.error||retainedBitcoin;
  const lastSuccess=retainedBitcoin?(prior?.lastSuccessfulCheckAt??null):at;
  Object.assign(o,{checkedAt:at,lastSuccessfulCheckAt:lastSuccess,fetchedAt:lastSuccess,validatedAt:lastSuccess,fallbackRole:failed?'LAST_KNOWN_GOOD':'PRIMARY',errorCode:failed?'SOURCE_ERROR':null});o.freshnessStatus=ageStatus(o,Date.parse(d.requestedAt));
 }
 // Content hashes and the local model are built from validated raw series, never remote scores.
 e.checkedAt=d.requestedAt;e.committedAt=d.requestedAt;e.events=[];
 const b=d.bitcoin;const quote:Quote|null=b&&Number.isFinite(b.price)&&b.price>0&&Number.isFinite(Date.parse(b.priceObservedAt))&&Date.parse(b.priceObservedAt)<=Date.parse(d.requestedAt)+60000?{price:b.price,observedAt:b.priceObservedAt,provider:local?'Brange venue consensus':'ABCM venue consensus',consensus:b.priceConsensus,spreadPercent:b.priceSpreadPercent,sources:b.priceSources,observations:[],checkedAt:d.requestedAt}:null;
 return {edition:e,quote,provenance:{mode:'ABCM_SHARED',origin:ABCM_URL,sourceEditionAt:d.requestedAt,sourceRelease:d.siteRelease,retrievedAt:new Date(now).toISOString(),retainedLocalKeys,status:'READY',reason:null,cacheSeconds:TTL/1000,archiveScope:'Local change archive is separate; shared reads do not create change events.'}};
}
// Memoize only successful writes/existence checks of immutable archive IDs.
// This cache never contains editions, proof, current outcomes or fallback views.
const ARCHIVE_MEMO_LIMIT=64;
const archives=new WeakMap<D1Database,Map<string,{until:number;promise:Promise<void>}>>();
const initialized=new WeakMap<D1Database,Promise<void>>();
async function setup(db:D1Database){
 let pending=initialized.get(db);
 if(!pending){
  pending=db.prepare('CREATE TABLE IF NOT EXISTS shared_source_editions (id TEXT PRIMARY KEY, source_at TEXT NOT NULL, payload_json TEXT NOT NULL)').run().then(()=>undefined);
  initialized.set(db,pending);
  pending.catch(()=>{if(initialized.get(db)===pending)initialized.delete(db);});
 }
 await pending;
}
async function verifiedSaved(payload:string,now=Date.now()):Promise<Saved|null>{try{const s=JSON.parse(payload) as Saved,e=s.edition;if(e.id!==`bc-${e.contentHash.slice(0,24)}`||await sha256(canonical(editionHashInput(e)))!==e.contentHash||![ABCM_URL,'/api/macro/data'].includes(s.provenance.origin)||!Number.isFinite(Date.parse(s.provenance.sourceEditionAt!))||Date.parse(s.provenance.sourceEditionAt!)>now+60000)return null;return s;}catch{return null;}}
export async function sharedSnapshot(store:Store,id:string){await setup(store.db);const r=await store.db.prepare('SELECT payload_json FROM shared_source_editions WHERE id=?').bind(id).first<{payload_json:string}>();return r?(await verifiedSaved(r.payload_json))?.edition??null:null;}
async function rememberArchive(db:D1Database,native:Saved,provenance:SharedProvenance,sourceAt:string,now:number){
 const id=native.edition.id;
 let memo=archives.get(db);if(!memo){memo=new Map();archives.set(db,memo);}
 const prior=memo.get(id);if(prior&&prior.until>now)return prior.promise;
 if(prior)memo.delete(id);
 const promise=(async()=>{
  await setup(db);
  const existing=await db.prepare('SELECT id FROM shared_source_editions WHERE id=?').bind(id).first<{id:string}>();
  if(existing)return;
  const result=await db.prepare('INSERT INTO shared_source_editions(id,source_at,payload_json) VALUES (?,?,?) ON CONFLICT(id) DO NOTHING').bind(id,sourceAt,JSON.stringify({...native,provenance})).run();
  if(result.success!==true)throw new Error('ARCHIVE_WRITE_UNCONFIRMED');
 })();
 memo.set(id,{until:now+TTL,promise});
 while(memo.size>ARCHIVE_MEMO_LIMIT){const oldest=memo.keys().next().value;if(oldest===undefined)break;memo.delete(oldest);}
 promise.catch(()=>{if(memo.get(id)?.promise===promise)memo.delete(id);});
 return promise;
}

type NativeData=Data&Upstream&{updateEvidence?:{lastValidProviderQueryAt?:string|null;currentEditionVerified?:boolean};provenance:Upstream['provenance']&{modelWithheldReason?:string}};
// Bounded memo of immutable adaptation only. Every caller has already read
// the durable native authority independently. No proof/current view/fallback
// is memoized, and the same timestamp cannot alias changed input bytes.
const NATIVE_MEMO_LIMIT=4;
const nativeMemo=new WeakMap<D1Database,Map<string,{validatedAt:number;promise:Promise<Saved>}>>();
function freezeSaved<T>(value:T):T{
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  Object.freeze(value);for(const child of Object.values(value))freezeSaved(child);
 }
 return value;
}
async function immutableNative(db:D1Database,input:NativeData,now:number):Promise<Saved>{
 const {schemaVersion,engineVersion,requestedAt,siteRelease,series,latest,bitcoin,freshness}=input;
 // Include every field read by validateABCM/adaptABCM. Full input arrays and
 // metadata are hashed before reuse; intentionally exclude mutable proof and
 // health status, which are handled from this request's native readback.
 const key=await sha256(JSON.stringify({model:MODEL_VERSION,policy:POLICY_VERSION,schemaVersion,engineVersion,requestedAt,siteRelease,
  series,latest,bitcoin,freshness,health:(input as Upstream).health?.indicators?.map(({indicator,metric,unit})=>({indicator,metric,unit})),
  provenance:{mode:input.provenance?.mode,persistence:input.provenance?.persistence,bitcoinHistory:input.provenance?.bitcoinHistory}}));
 let memo=nativeMemo.get(db);if(!memo){memo=new Map();nativeMemo.set(db,memo);}
 let entry=memo.get(key);
 // Reuse only a validation at or before this request's effective clock.
 if(!entry||entry.validatedAt>now){
  const promise=adaptABCM(input,null,now,true).then(freezeSaved);
  entry={validatedAt:now,promise};
  memo.delete(key);memo.set(key,entry);
  promise.catch(()=>{if(memo.get(key)?.promise===promise)memo.delete(key);});
 }else{memo.delete(key);memo.set(key,entry);}
 while(memo.size>NATIVE_MEMO_LIMIT){const oldest=memo.keys().next().value;if(oldest===undefined)break;memo.delete(oldest);}
 const native=await entry.promise;
 return {...native,provenance:{...native.provenance,retrievedAt:new Date(now).toISOString()}};
}

export type SharedRequest={view:SharedView|null;nativeData:Data|null;verification:EditionCheck|null;now:number;scope?:ResearchScope;raw?:Record<string,string>|null};
type SharedReadOptions={archive?:boolean;quote?:boolean;fallback?:boolean};
// This wrapper is private to the server render/request. Unlike SharedView, it
// contains native input and must never be serialized into public responses.
export async function readSharedRequest(store:Store,options:SharedReadOptions={}):Promise<SharedRequest>{
 let now=Date.now(),verification:EditionCheck|null=null,scope:ResearchScope|undefined=researchReadOnly()?unavailableScope():undefined,raw:Record<string,string>|null|undefined;
 const empty=()=>({view:null,nativeData:null,verification:null,now,...(scope?{scope:unavailableScope(),raw:null}:{})});
 try {
  // Read the native authority before any legacy fallback, every request.
  // Only this persisted-reader entry point is called; collection is excluded.
  const localResponse=await readPersistedEdition(new Request('https://brange.local/api/macro/data'),(proof,readAt,readScope,readRaw)=>{verification=proof;now=readAt;if(readScope){scope=readScope;raw=readRaw;}});
  if(localResponse?.ok){
   const input=await localResponse.json() as NativeData;
   const captured=verification as EditionCheck|null;
   const checked=input.updateEvidence?.lastValidProviderQueryAt??null;
   if((captured?.checkedAt??null)!==checked||(captured&&captured.editionAt!==input.requestedAt))throw new Error('INCONSISTENT_NATIVE_READBACK');
   const native=await immutableNative(store.db,input,now);
   const edition=serveEdition(native.edition,now,checked,!!input.provenance.modelWithheldReason);
   if(!edition)throw new Error('NO_VALID_LOCAL_MACRO_EDITION');
   const quote=options.quote===false?null:await store.quote().catch(()=>null);
   const freshQuote=quote&&Date.parse(quote.observedAt??'')>Date.parse(native.quote?.observedAt??'')?quote:native.quote;
   const provenance:SharedProvenance={...native.provenance,mode:'BRANGE_NATIVE',origin:'/api/macro/data',archiveScope:'Brange macro engine; existing editorial archives remain separate.'};
   if(options.archive!==false&&!scope){
    try{await rememberArchive(store.db,native,provenance,input.requestedAt,now);}catch{/* Native snapshot remains authoritative on archive failure. */}
   }
   const view:SharedView={edition,quote:freshQuote,lastCheck:checked,lastOutcome:input.updateEvidence?.currentEditionVerified===true?'COMPLETED':checked?null:'DEGRADED',provenance:{...provenance,cacheSeconds:0}};
   return {view,nativeData:input,verification:captured,now,...(scope?{scope,raw}:{})};
  }
 }catch{/* Invalid/unavailable native data cannot reuse a previous live view. */}
 if(options.fallback===false||scope)return empty();
 // The predecessor is an archive, not a live dependency. A failure to read
 // native Brange never triggers provider queries or implies a fresh check.
 try {
  const quote=options.quote===false?null:await store.quote().catch(()=>null);
  let saved:Saved|null=null;
  try{await setup(store.db);const rows=await store.db.prepare('SELECT payload_json FROM shared_source_editions ORDER BY source_at DESC LIMIT 8').all<{payload_json:string}>();for(const row of rows.results){saved=await verifiedSaved(row.payload_json,now);if(saved?.provenance.origin===ABCM_URL)break;saved=null;}}catch{/* Preserve valid local historical fallback. */}
  const error='NATIVE_EDITION_UNAVAILABLE';
  if(saved){
   const p={...saved.provenance,mode:'LAST_VALID_SHARED' as const,status:'UNAVAILABLE' as const,reason:error,cacheSeconds:0};
   const edition=serveEdition(saved.edition,now,null)!;
   const view:SharedView={edition,provenance:p,quote:quote&&Date.parse(quote.observedAt??'')>(Date.parse(saved.quote?.observedAt??'')||0)?quote:saved.quote,lastCheck:null,lastOutcome:'DEGRADED'};
   return {view,nativeData:null,verification:null,now};
  }
  const state=await store.readState();
  const local=serveCurrent(state.edition,state.checks,state.run,now);
  const edition=serveEdition(local,now,null);
  if(!edition)return empty();
  const view:SharedView={edition,quote,lastCheck:null,lastOutcome:'DEGRADED',provenance:{mode:'LOCAL_FALLBACK',origin:ABCM_URL,sourceEditionAt:null,sourceRelease:null,retrievedAt:null,retainedLocalKeys:[],status:'UNAVAILABLE',reason:error,cacheSeconds:0,archiveScope:'Local archive'}};
  return {view,nativeData:null,verification:null,now};
 }catch{return empty();}
}
export async function readShared(store:Store):Promise<SharedView>{
 const {view}=await readSharedRequest(store);
 if(!view)throw new Error('NO_VALID_EDITION');
 return view;
}
