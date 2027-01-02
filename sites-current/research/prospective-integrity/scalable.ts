/** Research only. No active routes, writes, ingestion or deployment.
 * Per-page observations are NOT one database-wide snapshot. Cursor is internal
 * navigation, not a proof or a public token. No page is a calendar total. */
import {readExactAttemptBundle,verifyMacroSnapshotProof,snapshotRawUtf8Size,sealSnapshot,
 type SnapshotProofLevel,type CapturedSnapshotAttempt} from '../../../research/prospective-integrity/reader/lib/prospective-snapshot-proof';
import {canonicalRefreshStamp as stamp,currentEditionCheckState,verifyDurableRefresh} from '../../lib/durable-refresh-proof';
import {madridRefreshWindow} from '../../lib/macro-core/lib/daily-refresh.mjs';
type DB=Parameters<typeof readExactAttemptBundle>[0];
type Attempt=CapturedSnapshotAttempt;
type State='content-verified'|'temporal'|'withheld'|'unknown';
type Entry={startedAt:string;editionAt:string|null;checkAt:string|null;state:State;reason:string};
type Cursor={v:1;from:string;until:string;afterTime:string;afterId:string};
const PAGE=4, HOURS=3600000;
const fields=['id','started_at','finished_at','provider_checked_at','snapshot_at','outcome','mode','error_code'] as const;
const cols=fields.join(',');
const okId=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=128&&!/[^A-Za-z0-9._:-]/.test(x);
const iso=(n:number)=>new Date(n).toISOString();
function validClock(now:number){return Number.isSafeInteger(now)&&now>=Date.parse('2000-01-01')&&now<Date.parse('9999-12-01');}
function bounds(now:number){let from=madridRefreshWindow(now);for(let n=1;n<28;n++)from=madridRefreshWindow(from-1);return {from:iso(from),until:iso(now)};}
function validCursor(c:unknown,now:number):c is Cursor {
 if(!c||typeof c!=='object')return false;
 const a=c as Cursor;return Object.keys(a).length===5&&a.v===1&&stamp(a.from)!==null&&stamp(a.until)!==null&&stamp(a.afterTime)!==null&&okId(a.afterId)&&
 a.until===iso(now)&&a.from===bounds(now).from&&a.afterTime>=a.from&&a.afterTime<=a.until;
}
function validAttempt(a:Attempt){return okId(a.id)&&stamp(a.started_at)!==null&&
 [a.finished_at,a.provider_checked_at,a.snapshot_at].every(x=>x===null||stamp(x)!==null)&&
 ['daily','recovery','manual'].includes(a.mode)&&['running','published','unchanged','failed','expired'].includes(a.outcome)&&
 (a.error_code===null||okId(a.error_code));}
function entry(a:Attempt,state:State,reason:string):Entry {return {startedAt:a.started_at,editionAt:a.snapshot_at,checkAt:a.provider_checked_at,state,reason};}
function same(a:Attempt,b:Attempt){return fields.every(k=>a[k]===b[k]);}
async function inspect(db:DB,a:Attempt,now:number){
 const result=(state:State,reason:string,bytes=0,digest:string|null=null,level:SnapshotProofLevel='unverified')=>({entry:entry(a,state,reason),bytes,digest,level});
 if(!['published','unchanged'].includes(a.outcome))return result('withheld','no-completion');
 const b=await readExactAttemptBundle(db,a.id,true);
 if(b.state==='oversize')return result('withheld','row-byte-limit');
 if(b.state!=='captured')return result(b.state==='unavailable'||b.state==='missing'?'unknown':'withheld',b.state);
 if(!same(a,b.attempt))return result('unknown','attempt-changed');
 if(b.exact.state!=='unique')return result('withheld','missing-exact-row');
 const row=b.exact.row,bytes=snapshotRawUtf8Size(row);if(bytes===null)return result('withheld','invalid-row');
 const created=stamp(row.created_at),edition=stamp(row.requested_at),checked=stamp(a.provider_checked_at),finished=stamp(a.finished_at);
 const reference=created!==null&&edition!==null&&checked!==null&&finished!==null&&created>=edition&&created<=finished&&
 (a.outcome!=='unchanged'||created<=checked)&&row.requested_at===a.snapshot_at&&Boolean(verifyDurableRefresh({...a,snapshot_exists:1},now));
 if(!reference)return result('withheld','clock-reference',bytes);
 const level=await verifyMacroSnapshotProof({context:b.context,attempt:b.attempt,referenceVerified:true,exact:b.exact});
 const digest=await sealSnapshot(row);
 if(!digest)return result('withheld','invalid-digest',bytes);
 return result(level==='prospective-content-bound'?'content-verified':level==='legacy-temporal'?'temporal':'withheld',level,bytes,digest,level);
}
async function list(db:DB,sql:string,params:unknown[],cap:number){
 const r=await db.prepare(sql).bind(...params).all<Attempt>();
 if(r.success!==true||!Array.isArray(r.results)||r.results.length>cap||r.results.some(a=>!validAttempt(a)))throw Error('invalid list');
 if(new Set(r.results.map(a=>a.id)).size!==r.results.length)throw Error('duplicate list');
 return r.results;
}
export async function captureCurrentEdition(db:DB,editionAt:unknown,now:number,projection:'exact'|'derived'='exact'){
 let reads=0,bytes=0;
 const unknown=(reason:string,readsObserved=reads,bytesObserved=bytes)=>({complete:false,state:'unknown' as State,reason,level:'unverified' as SnapshotProofLevel,current:false,checkAt:null,recoveryEligibleByProof:false,rawReads:readsObserved,admittedBytes:bytesObserved,captureDigest:null as string|null,scope:'captured-row-only' as const});
 if(!validClock(now)||stamp(editionAt)===null||!['exact','derived'].includes(projection))return unknown('invalid-input');
 try{
  // Metadata only; a 48h horizon and latest successful attempt, not latest successful *proof*.
  const sql=`SELECT ${cols} FROM macro_refresh_attempts WHERE snapshot_at=? AND mode IN ('daily','recovery') AND outcome IN ('published','unchanged') AND started_at>=? AND started_at<=? ORDER BY started_at DESC,id DESC LIMIT 2`;
  const args=[editionAt,iso(now-48*HOURS),iso(now)];
  const rows=await list(db,sql,args,2);
  if(!rows.length)return {...unknown('no-matching-attempt'),complete:true,state:'withheld' as State};
  if(rows.length===2&&(rows[0].started_at===rows[1].started_at||rows[0].provider_checked_at===rows[1].provider_checked_at))return unknown('ambiguous-latest-check');
  const a=rows[0];reads++;const e=await inspect(db,a,now);bytes=e.bytes;
  const end=await list(db,sql,args,2);
  if(JSON.stringify(rows)!==JSON.stringify(end))return unknown('candidate-set-changed',1,e.bytes);
  const latest=await list(db,`SELECT ${cols} FROM macro_refresh_attempts ORDER BY started_at DESC,id DESC LIMIT 1`,[],1);
  const current=(e.level!=='unverified')&&currentEditionCheckState(a.provider_checked_at,now,editionAt)==='current'&&projection==='exact';
  return {complete:e.entry.state!=='unknown',state:projection==='derived'?'withheld' as State:e.entry.state,reason:projection==='derived'?'derived':current?e.entry.reason:e.level==='unverified'?e.entry.reason:'expired',
    level:projection==='exact'?e.level:'unverified',current,checkAt:e.level==='unverified'?null:a.provider_checked_at,
    recoveryEligibleByProof:current&&latest.length===1&&same(latest[0],a)&&Date.parse(a.started_at)>=madridRefreshWindow(now),
    rawReads:1,admittedBytes:e.bytes,captureDigest:projection==='exact'&&e.level!=='unverified'?e.digest:null,scope:'captured-row-only' as const};
 }catch{return unknown('unavailable');}
}
export async function captureHistoricalPage(db:DB,now:number,cursor:unknown=null){
 let rawReads=0,admittedBytes=0;
 const unknown=(reason:string)=>({complete:false,enumerationComplete:false,reason,entries:[] as Entry[],next:null as Cursor|null,observedAttempts:0,counts:null,rawReads,admittedBytes,scope:'page-only' as const});
 if(!validClock(now)||cursor!==null&&!validCursor(cursor,now))return unknown('invalid-input');
 try{
  const {from,until}=bounds(now), c=cursor as Cursor|null;
  const sql=`SELECT ${cols} FROM macro_refresh_attempts WHERE mode IN ('daily','recovery') AND started_at>=? AND started_at<=? ${c?'AND (started_at<? OR (started_at=? AND id<?))':''} ORDER BY started_at DESC,id DESC LIMIT ?`;
  const args:unknown[]=[from,until,...(c?[c.afterTime,c.afterTime,c.afterId]:[]),PAGE+1];
  const rows=await list(db,sql,args,PAGE+1);
  const entries:Entry[]=[], digests=new Map<string,string>();
  for(const a of rows.slice(0,PAGE)){
   if(['published','unchanged'].includes(a.outcome))rawReads++;
   const e=await inspect(db,a,now);admittedBytes+=e.bytes;
   if(e.digest&&a.snapshot_at){
    const old=digests.get(a.snapshot_at);if(old&&old!==e.digest)return unknown('same-edition-changed-within-page');
    digests.set(a.snapshot_at,e.digest);
   }
   entries.push(e.entry);
  }
  const end=await list(db,sql,args,PAGE+1);
  if(JSON.stringify(rows)!==JSON.stringify(end))return unknown('page-set-changed');
  const last=rows[Math.min(PAGE,rows.length)-1];
  const next=rows.length>PAGE?{v:1 as const,from,until,afterTime:last.started_at,afterId:last.id}:null;
  const counts={contentVerified:entries.filter(e=>e.state==='content-verified').length,temporal:entries.filter(e=>e.state==='temporal').length,withheld:entries.filter(e=>e.state==='withheld').length,unknown:entries.filter(e=>e.state==='unknown').length};
  return {complete:counts.unknown===0,enumerationComplete:true,counts,reason:next?'continuation':'end-of-observed-page-walk',entries,next,observedAttempts:entries.length,rawReads,admittedBytes,scope:'page-only' as const};
 }catch{return unknown('unavailable');}
}

/** Internal-only binding before any independently built visible projection claims
 * the captured proof. Digest is not a signature and is not public response data. */
export async function visibleRowMatchesCapture(capture:Awaited<ReturnType<typeof captureCurrentEdition>>,raw:unknown){
 return capture.current&&typeof capture.captureDigest==='string'&&await sealSnapshot(raw)===capture.captureDigest;
}
