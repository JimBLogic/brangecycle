import {readPersistedEdition} from "./macro-core/app/api/data/route";
import type {Store} from '../db/store';
import type {Edition,Point,Quote} from './economics/types';
import {BY_KEY,MODEL_VERSION} from './economics/registry';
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
const cache=new WeakMap<D1Database,{until:number;promise:Promise<SharedView>}>();
const initialized=new WeakSet<D1Database>();
async function setup(db:D1Database){if(initialized.has(db))return;await db.prepare('CREATE TABLE IF NOT EXISTS shared_source_editions (id TEXT PRIMARY KEY, source_at TEXT NOT NULL, payload_json TEXT NOT NULL)').run();initialized.add(db);}
async function verifiedSaved(payload:string):Promise<Saved|null>{try{const s=JSON.parse(payload) as Saved,e=s.edition;if(e.id!==`bc-${e.contentHash.slice(0,24)}`||await sha256(canonical(editionHashInput(e)))!==e.contentHash||![ABCM_URL,'/api/macro/data'].includes(s.provenance.origin)||!Number.isFinite(Date.parse(s.provenance.sourceEditionAt!))||Date.parse(s.provenance.sourceEditionAt!)>Date.now()+60000)return null;return s;}catch{return null;}}
export async function sharedSnapshot(store:Store,id:string){await setup(store.db);const r=await store.db.prepare('SELECT payload_json FROM shared_source_editions WHERE id=?').bind(id).first<{payload_json:string}>();return r?(await verifiedSaved(r.payload_json))?.edition??null:null;}
export function readShared(store:Store):Promise<SharedView>{
 const c=cache.get(store.db);if(c&&c.until>Date.now())return c.promise;
 const promise=resolveShared(store);cache.set(store.db,{until:Date.now()+TTL,promise});promise.catch(()=>cache.delete(store.db));return promise;
}
async function resolveShared(store:Store):Promise<SharedView>{
 const [state,quote]=await Promise.all([store.readState(),store.quote()]);let saved:Saved|null=null;
 try{await setup(store.db);const rows=await store.db.prepare('SELECT payload_json FROM shared_source_editions ORDER BY source_at DESC LIMIT 8').all<{payload_json:string}>();for(const row of rows.results){saved=await verifiedSaved(row.payload_json);if(saved?.provenance.origin===ABCM_URL)break;saved=null;}}catch{/* Local validated edition remains available if cache storage fails. */}
 const baseline=saved?.edition??state.edition;
 // Once the Brange collector has its first valid edition, use the same local
 // D1 payload as the full monitor. A visit never triggers macro collection.
 try {
  const localResponse=await readPersistedEdition(new Request('https://brange.local/api/macro/data'));
  if(localResponse?.ok){
   const input=await localResponse.json() as Upstream & {updateEvidence?:{lastValidProviderQueryAt?:string};provenance:Upstream['provenance']&{modelStatus?:string}};
   {
    const native=await adaptABCM(input,null,Date.now(),true),checked=input.updateEvidence?.lastValidProviderQueryAt??null;
    const edition=serveEdition(native.edition,Date.now(),checked,input.provenance.modelStatus==='withheld');
    if(!edition) throw new Error('NO_VALID_LOCAL_MACRO_EDITION');
    const freshQuote=quote&&Date.parse(quote.observedAt??'')>Date.parse(native.quote?.observedAt??'')?quote:native.quote;
    const provenance:SharedProvenance={...native.provenance,mode:'BRANGE_NATIVE',origin:'/api/macro/data',archiveScope:'Brange macro engine; existing editorial archives remain separate.'};
    try {
     await setup(store.db);
     await store.db.prepare('INSERT INTO shared_source_editions(id,source_at,payload_json) VALUES (?,?,?) ON CONFLICT(id) DO NOTHING').bind(native.edition.id,input.requestedAt,JSON.stringify({...native,provenance})).run();
    }catch{/* The engine D1 snapshot remains the authority even if the derived index is unavailable. */}
    return {edition,quote:freshQuote,lastCheck:checked,lastOutcome:'COMPLETED',provenance};
   }
  }
 }catch{/* Preserve the established transition fallback until valid local data exists. */}

 let selected=saved,error:string|null=null;
 try{
  const response=await fetch(ABCM_URL,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(8000),headers:{Accept:'application/json'}});
  if(!response.ok)throw new Error(`SOURCE_HTTP_${response.status}`);if(!response.headers.get('content-type')?.includes('application/json'))throw new Error('SOURCE_CONTENT_TYPE');
  const body=await response.text();if(body.length>4000000)throw new Error('SOURCE_TOO_LARGE');const input=validateABCM(JSON.parse(body));
  if(saved&&input.requestedAt<saved.provenance.sourceEditionAt!)throw new Error('SOURCE_EDITION_REGRESSION');
  selected=await adaptABCM(input,baseline);
  const payload=JSON.stringify(selected);
  await setup(store.db);
  await store.db.prepare('INSERT INTO shared_source_editions(id,source_at,payload_json) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET source_at=excluded.source_at,payload_json=excluded.payload_json WHERE excluded.source_at>=shared_source_editions.source_at').bind(selected.edition.id,input.requestedAt,payload).run();
 }catch(e){console.warn('ABCM_SHARED_READ_FAILED',e instanceof Error?{name:e.name,message:e.message.slice(0,160)}:{name:'Unknown'});error=e instanceof Error&&/^[A-Z_0-9]+$/.test(e.message)?e.message:e instanceof Error?`SOURCE_UNAVAILABLE:${e.name}:${e.message.slice(0,160)}`:'SOURCE_UNAVAILABLE';if(selected!==saved)selected=saved;}
 if(selected){const p={...selected.provenance,mode:error?'LAST_VALID_SHARED' as const:'ABCM_SHARED' as const,status:error?'UNAVAILABLE' as const:'READY' as const,reason:error};const edition=serveEdition(selected.edition,Date.now(),Object.values(selected.edition.observations).map(o=>o.lastSuccessfulCheckAt??'').sort()[0]||null)!;return {edition,provenance:p,quote:quote&&Date.parse(quote.observedAt??'')>(Date.parse(selected.quote?.observedAt??'')||0)?quote:selected.quote,lastCheck:p.sourceEditionAt,lastOutcome:error?'DEGRADED':'COMPLETED'};}
 const local=serveCurrent(state.edition,state.checks,state.run);if(!local)throw new Error('NO_VALID_EDITION');
 return {edition:local,quote,lastCheck:state.run?.completed_at??null,lastOutcome:state.run?.status??null,provenance:{mode:'LOCAL_FALLBACK',origin:ABCM_URL,sourceEditionAt:null,sourceRelease:null,retrievedAt:null,retainedLocalKeys:[],status:'UNAVAILABLE',reason:error,cacheSeconds:TTL/1000,archiveScope:'Local archive'}};
}
