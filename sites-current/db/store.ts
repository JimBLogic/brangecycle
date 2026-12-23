import {PUBLIC_BTC_REFERENCE_ID} from '../lib/macro-core/app/data/coinlore';
import {PUBLIC_SERIES_KEYS} from '../lib/public-series';
import type {Edition,ProviderCheck,Quote,ChangeEvent} from '../lib/economics/types';
import {canonical,sha256,editionHashInput} from '../lib/economics/integrity';
type Row={payload_json:string};
const latestCache=new WeakMap<D1Database,{until:number;promise:Promise<Edition|null>}>();
type CompletedRun={id:string;status:string;completed_at:string;snapshot_id:string;upstream_requests:number;payload_json:string};
const readCache=new WeakMap<D1Database,{until:number;promise:Promise<{edition:Edition|null;checks:ProviderCheck[];run:CompletedRun|null}>}>();
export class Store {
 constructor(public db:D1Database){}
 /** Short-lived shared read view. Health uses direct checks/runs to expose failures. */
 async readState(){
  const cached=readCache.get(this.db);if(cached&&cached.until>Date.now())return cached.promise;
  const promise=Promise.all([this.latest(),this.providerChecks(),this.lastRun()]).then(([edition,checks,run])=>({edition,checks,run}));
  readCache.set(this.db,{until:Date.now()+20000,promise});
  try{return await promise;}catch(e){readCache.delete(this.db);throw e;}
 }
 async latest():Promise<Edition|null>{
  const cached=latestCache.get(this.db);if(cached&&cached.until>Date.now())return cached.promise;
  const promise=this.readLatest();latestCache.set(this.db,{until:Date.now()+20000,promise});
  try{return await promise;}catch(e){latestCache.delete(this.db);throw e;}
 }
 private async readLatest():Promise<Edition|null>{
  const {results}=await this.db.prepare('SELECT payload_json FROM editions ORDER BY committed_at DESC LIMIT 8').all<Row>();
  for(const r of results){const edition=await this.verifiedEdition(r.payload_json);if(edition)return edition;}
  return null;
 }
 private async verifiedEdition(payload:string):Promise<Edition|null>{try{const e=JSON.parse(payload) as Edition;const economic=editionHashInput(e);if(e.id===`bc-${e.contentHash.slice(0,24)}`&&['brangecycle-1.0','brangecycle-1.1'].includes(e.schemaVersion)&&Date.parse(e.committedAt)<=Date.now()+60e3&&e.contentHash===await sha256(canonical(economic))&&Object.values(e.observations).some(o=>o.value!==null))return e;}catch{/* Corrupt stored editions must not be served. */}return null;}
 async edition(id:string){const r=await this.db.prepare('SELECT payload_json FROM editions WHERE id = ?').bind(id).first<Row>();if(!r)return null;const e=await this.verifiedEdition(r.payload_json);return e?.id===id?e:null;}

 async lease(key:string,ttl=180000){const owner=crypto.randomUUID(),now=Date.now();return this.db.prepare('INSERT INTO job_leases (key, owner, fence, expires) VALUES (?, ?, 1, ?) ON CONFLICT(key) DO UPDATE SET owner = excluded.owner, fence = job_leases.fence + 1, expires = excluded.expires WHERE job_leases.expires < ? RETURNING owner, fence, expires').bind(key,owner,now+ttl,now).first<{owner:string;fence:number;expires:number}>();}
 async release(key:string,owner:string,fence:number){await this.db.prepare('UPDATE job_leases SET expires = 0 WHERE key = ? AND owner = ? AND fence = ?').bind(key,owner,fence).run();}
 async completed(key:string){return this.db.prepare('SELECT * FROM job_runs WHERE id = ? AND completed_at IS NOT NULL').bind(key).first<{id:string;status:string;snapshot_id:string;payload_json:string}>();}
 async lastRun(){return this.db.prepare('SELECT * FROM job_runs WHERE completed_at IS NOT NULL ORDER BY completed_at DESC LIMIT 1').first<CompletedRun>();}
 async providerChecks(){const {results}=await this.db.prepare('SELECT payload_json FROM provider_checks ORDER BY checked_at DESC LIMIT 80').all<Row>();return results.flatMap(r=>{try{return [JSON.parse(r.payload_json) as ProviderCheck];}catch{return [];}});}
 async operationalHistory(offset=0){
  const n=Math.max(0,Math.min(10000,Math.trunc(offset)));
  const verified="status='COMPLETED' AND upstream_requests>0 AND snapshot_id IN (SELECT id FROM editions) AND completed_at>=started_at AND completed_at<=strftime('%Y-%m-%dT%H:%M:%fZ','now','+1 minute') AND (json_extract(payload_json,'$.verification.complete')=1 OR (SELECT COUNT(DISTINCT provider_id) FROM provider_checks c WHERE c.checked_at>=job_runs.started_at AND c.checked_at<=job_runs.completed_at AND c.provider_id LIKE 'observation:%' AND c.success=1 AND json_extract(c.payload_json,'$.bodyHash') IS NOT NULL)=20)";
  const [attempt,completed,success,degraded,failure,runs,editions,counts,official]=await Promise.all([
   this.db.prepare('SELECT * FROM job_runs ORDER BY started_at DESC LIMIT 1').first(),this.lastRun(),
   this.db.prepare(`SELECT * FROM job_runs WHERE ${verified} ORDER BY completed_at DESC LIMIT 1`).first(),
   this.db.prepare("SELECT * FROM job_runs WHERE status='DEGRADED' ORDER BY completed_at DESC LIMIT 1").first(),
   this.db.prepare("SELECT * FROM job_runs WHERE status='FAILED' ORDER BY completed_at DESC LIMIT 1").first(),
   this.db.prepare('SELECT * FROM job_runs ORDER BY started_at DESC LIMIT 11 OFFSET ?').bind(n).all(),
   this.db.prepare("SELECT id,content_hash,committed_at,status,json_extract(payload_json,'$.inputsCoverage') coverage,json_extract(payload_json,'$.modelVersion') model_version,json_extract(payload_json,'$.previousSnapshotId') previous_id FROM editions ORDER BY committed_at DESC LIMIT 11 OFFSET ?").bind(n).all(),
   this.db.prepare('SELECT (SELECT COUNT(*) FROM editions) editions,(SELECT COUNT(*) FROM change_events) events,(SELECT COUNT(*) FROM job_runs) runs,(SELECT MIN(committed_at) FROM editions) firstEdition,(SELECT MIN(rowid) FROM change_events) firstEventRow,(SELECT MAX(rowid) FROM change_events) lastEventRow').first(),
   this.db.prepare("SELECT c.payload_json,e.committed_at detectedAt FROM change_events c JOIN editions e ON e.id=c.snapshot_id WHERE c.kind IN ('NEW_OBSERVATION','OFFICIAL_REVISION') ORDER BY e.committed_at DESC,c.rowid DESC LIMIT 1").first()
  ]);
  return {attempt,completed,success,degraded,failure,runs:runs.results.slice(0,10),runsMore:runs.results.length>10,editions:editions.results.slice(0,10),editionsMore:editions.results.length>10,counts,official,offset:n};
 }
 async quote(){const r=await this.db.prepare('SELECT payload_json FROM bitcoin_quotes WHERE id != ? ORDER BY checked_at DESC LIMIT 1').bind(PUBLIC_BTC_REFERENCE_ID).first<Row>();return r?JSON.parse(r.payload_json) as Quote:null;}
 async persistQuote(q:Quote){if(q.price===null)return;await this.db.prepare('INSERT INTO bitcoin_quotes (id,checked_at,payload_json) VALUES (?,?,?)').bind(crypto.randomUUID(),q.checkedAt,JSON.stringify(q)).run();}
 async listEvents(limit=50,offset=0,kind:string|null=null,since:string|null=null,filters:{seriesId?:string|null;from?:string|null;to?:string|null;publicOnly?:boolean}={}):Promise<ChangeEvent[]>{
  const clauses:string[]=[];const args:unknown[]=[];
  // Visibility belongs in SQL before LIMIT/OFFSET so excluded events never consume page slots.
  if(filters.publicOnly){
   clauses.push(`series_id IN (${PUBLIC_SERIES_KEYS.map(()=>'?').join(',')}) AND json_extract(payload_json, '$.seriesId') = series_id`);
   args.push(...PUBLIC_SERIES_KEYS);
  }
  if(kind){clauses.push('kind = ?');args.push(kind);}
  if(since){clauses.push('snapshot_id IN (SELECT id FROM editions WHERE committed_at > (SELECT committed_at FROM editions WHERE id=?))');args.push(since);}
  if(filters.seriesId){clauses.push('series_id = ?');args.push(filters.seriesId);}
  if(filters.from){clauses.push("substr(json_extract(payload_json, '$.date'),1,10) >= ?");args.push(filters.from);}
  if(filters.to){clauses.push("substr(json_extract(payload_json, '$.date'),1,10) <= ?");args.push(filters.to);}
  const {results}=await this.db.prepare(`SELECT payload_json FROM change_events ${clauses.length?'WHERE '+clauses.join(' AND '):''} ORDER BY rowid DESC LIMIT ? OFFSET ?`).bind(...args,limit,offset).all<Row>();
  return results.map(r=>JSON.parse(r.payload_json));
 }
 async begin(key:string){await this.db.prepare('INSERT INTO job_runs(id,started_at,status,upstream_requests) VALUES (?,?,?,0) ON CONFLICT(id) DO UPDATE SET status = excluded.status WHERE job_runs.completed_at IS NULL').bind(key,new Date().toISOString(),'RUNNING').run();}
 async commit(key:string,lease:{owner:string;fence:number},edition:Edition|null,checks:ProviderCheck[],requests:number,status:string,changeTypes:string[]=[]){
  const guard='EXISTS (SELECT 1 FROM job_leases WHERE key = ? AND owner = ? AND fence = ? AND expires > ?)';const bindGuard=['macro',lease.owner,lease.fence,Date.now()];
  const statements:D1PreparedStatement[]=checks.map(c=>this.db.prepare(`INSERT INTO provider_checks(id,provider_id,checked_at,success,payload_json) SELECT ?,?,?,?,? WHERE ${guard}`).bind(c.id,c.providerId,c.checkedAt,Number(c.success),JSON.stringify(c),...bindGuard));
  if(edition){
   statements.push(this.db.prepare(`INSERT INTO editions(id,content_hash,committed_at,status,payload_json) SELECT ?,?,?,?,? WHERE ${guard} ON CONFLICT(id) DO NOTHING`).bind(edition.id,edition.contentHash,edition.committedAt,edition.status,JSON.stringify(edition),...bindGuard));
   for(const o of Object.values(edition.observations)){if(o.value===null)continue;statements.push(this.db.prepare(`INSERT INTO observation_vintages(id,series_id,observation_date,checked_at,snapshot_id,payload_json) SELECT ?,?,?,?,?,? WHERE ${guard} ON CONFLICT(id) DO NOTHING`).bind(o.vintageId,o.seriesId,o.observationDate,o.checkedAt,edition.id,JSON.stringify(o),...bindGuard));}
   // Historical revision events preserve before/after values and snapshot linkage.
   for(const e of edition.events)statements.push(this.db.prepare(`INSERT INTO change_events(id,snapshot_id,series_id,kind,payload_json) SELECT ?,?,?,?,? WHERE ${guard} ON CONFLICT(id) DO NOTHING`).bind(e.id,e.snapshotId,e.seriesId,e.kind,JSON.stringify(e),...bindGuard));
   statements.push(this.db.prepare(`INSERT INTO latest_pointer(key,snapshot_id) SELECT 'macro',? WHERE ${guard} ON CONFLICT(key) DO UPDATE SET snapshot_id=excluded.snapshot_id`).bind(edition.id,...bindGuard));
  }
  statements.push(this.db.prepare(`UPDATE job_runs SET completed_at=?,status=?,snapshot_id=COALESCE(?, (SELECT snapshot_id FROM latest_pointer WHERE key='macro')),upstream_requests=?,payload_json=? WHERE id=? AND ${guard}`).bind(new Date().toISOString(),status,edition?.id??null,requests,JSON.stringify({providers:checks.length,failed:checks.filter(c=>!c.success).length,unchanged:!edition,changeTypes,verification:{expected:20,validated:checks.filter(c=>c.providerId.startsWith('observation:')&&c.success&&c.bodyHash).length,complete:checks.filter(c=>c.providerId.startsWith('observation:')&&c.success&&c.bodyHash).length===20}}),key,...bindGuard));
  // D1 batch is atomic. Batches must remain bounded even for many historical revisions.
  if(statements.length>500)throw new Error('COMMIT_BUDGET_EXCEEDED');
  const results=await this.db.batch(statements);
  if(results.at(-1)?.meta.changes!==1)throw new Error('LEASE_LOST');
  latestCache.delete(this.db);
  readCache.delete(this.db);
 }
 async saveDraft(e:Edition){
  // Editorial drafts never enter RSS or public article lists without a reviewed status.
  for(const locale of ['es','en']){
   const draft={briefId:`${e.id}-${locale}-r1`,locale,title:locale==='es'?'Cambios de la edición':'Edition changes',summary:null,editorialStatus:'DRAFT',publishedAt:null,revisedAt:null,snapshotId:e.id,modelVersion:e.modelVersion,sourcePolicyVersion:e.sourcePolicyVersion,observationsRefs:e.events.filter(x=>x.seriesId).map(x=>x.seriesId),claims:[],counterEvidence:[],whatToWatch:[],sourceLinks:[],revisionHistory:[]};
   await this.db.prepare('INSERT INTO brief_revisions(id,snapshot_id,locale,editorial_status,published_at,payload_json) VALUES (?,?,?,?,NULL,?) ON CONFLICT(id) DO NOTHING').bind(draft.briefId,e.id,locale,'DRAFT',JSON.stringify(draft)).run();
  }
 }
 async briefs(locale:string){const {results}=await this.db.prepare('SELECT payload_json FROM brief_revisions WHERE locale=? AND editorial_status=? ORDER BY published_at DESC LIMIT 30').bind(locale,'REVIEWED').all<Row>();return results.map(r=>JSON.parse(r.payload_json));}
}
