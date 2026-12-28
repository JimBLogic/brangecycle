import {getBindings} from './macro-core/db/runtime';
import {madridRefreshWindow,nextMadridRefreshWindow} from './macro-core/lib/daily-refresh.mjs';
import {editionDay} from './compare-day';

export const RELIABILITY_WINDOWS=28;
const LIMIT=2048;
const HOUR=3600000;
type Mode='daily'|'recovery';
type Outcome='published'|'unchanged';
type Row={
 started_at:string;finished_at:string|null;provider_checked_at:string|null;
 snapshot_at:string|null;outcome:string;mode:string;snapshot_exists:number;
};
export type WindowState='published'|'unchanged'|'incomplete'|'no-record'|'pending';
type Window={
 date:string;from:string;until:string;state:WindowState;attempts:number;
 verifiedAttempts:number;unverifiedAttempts:number;onTime:boolean;
 firstCompletedAt:string|null;latestCheckedAt:string|null;latestEditionAt:string|null;
};
export type Reliability={
 schema:'brange-public-reliability-v1';timezone:'Europe/Madrid';windowHour:5;onTimeHour:6;
 asOf:string;windows:Window[];verified:number;onTime:number;published:number;unchanged:number;
 incomplete:number;noRecord:number;pending:number;streak:number;ignoredMalformed:number;
};

function stamp(value:string|null):number|null{
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value))return null;
 const n=Date.parse(value);
 return Number.isFinite(n)&&new Date(n).toISOString()===value?n:null;
}
function windowStarts(now:number){
 const newest=madridRefreshWindow(now);
 const starts=[newest];
 // The previous instant just before this exact boundary belongs to its
 // preceding Madrid window. This also handles 23/25-hour DST days.
 while(starts.length<RELIABILITY_WINDOWS)starts.unshift(madridRefreshWindow(starts[0]-1));
 return starts;
}
function isMode(mode:string):mode is Mode{return mode==='daily'||mode==='recovery';}
function isOutcome(outcome:string):outcome is Outcome{return outcome==='published'||outcome==='unchanged';}
function validSuccess(row:Row,now:number) {
 const start=stamp(row.started_at),finish=stamp(row.finished_at),checked=stamp(row.provider_checked_at),edition=stamp(row.snapshot_at);
 if(!isMode(row.mode)||!isOutcome(row.outcome)||row.snapshot_exists!==1||
    start===null||finish===null||checked===null||edition===null||
    checked<start||finish<checked||finish>now||finish>=nextMadridRefreshWindow(madridRefreshWindow(start))||
    edition>checked||(row.outcome==='published'&&edition!==checked))return null;
 return {finish,checked,edition,outcome:row.outcome};
}
export type EditionCheck={checkedAt:string;outcome:Outcome;editionAt:string};


export function projectReliability(rows:readonly Row[],now:number):Reliability{
 if(!Number.isFinite(now))throw new Error('INVALID_CLOCK');
 const starts=windowStarts(now);
 const windows:Window[]=starts.map(start=>({
  date:editionDay(new Date(start).toISOString()),from:new Date(start).toISOString(),
  until:new Date(nextMadridRefreshWindow(start)).toISOString(),state:'no-record',
  attempts:0,verifiedAttempts:0,unverifiedAttempts:0,onTime:false,
  firstCompletedAt:null,latestCheckedAt:null,latestEditionAt:null,
 }));
 const byStart=new Map(starts.map((start,i)=>[start,windows[i]]));
 let ignoredMalformed=0;
 for(const row of rows){
  if(!isMode(row.mode))continue;
  const start=stamp(row.started_at);
  if(start===null||start>now){ignoredMalformed++;continue;}
  const boundary=madridRefreshWindow(start),window=byStart.get(boundary);
  if(!window)continue;
  window.attempts++;
  // A successful outcome label alone cannot certify a close. Require a
  // durable matching snapshot reference and ordered UTC evidence within the
  // same Madrid window. A cross-window attempt remains visible but unverified.
  const verified=validSuccess(row,now);
  if(!verified){
   window.unverifiedAttempts++;
   continue;
  }
  const {finish,checked,edition,outcome}=verified;
  window.verifiedAttempts++;
  window.onTime ||= finish<boundary+HOUR;
  const completed=new Date(finish).toISOString(),checkedAt=new Date(checked).toISOString();
  if(!window.firstCompletedAt||completed<window.firstCompletedAt)window.firstCompletedAt=completed;
  if(!window.latestCheckedAt||checkedAt>window.latestCheckedAt){
   window.latestCheckedAt=checkedAt;
   window.latestEditionAt=new Date(edition).toISOString();
  }
  if(outcome==='published'||window.state!=='published')window.state=outcome;
 }
 for(let i=0;i<windows.length;i++){
  const w=windows[i];
  if(w.verifiedAttempts>0)continue;
  w.state=w.attempts?'incomplete':i===windows.length-1?'pending':'no-record';
 }
 const count=(state:WindowState)=>windows.filter(w=>w.state===state).length;
 let streak=0;
 // An open, uncompleted current window does not erase the preceding streak.
 // A completed or attempted current window still has an explicit status.
 for(const w of [...windows].reverse()){
  if(w.state==='pending')continue;
  if(!w.verifiedAttempts)break;
  streak++;
 }
 return {schema:'brange-public-reliability-v1',timezone:'Europe/Madrid',windowHour:5,onTimeHour:6,
  asOf:new Date(now).toISOString(),windows,verified:count('published')+count('unchanged'),
  onTime:windows.filter(w=>w.onTime).length,published:count('published'),unchanged:count('unchanged'),
  incomplete:count('incomplete'),noRecord:count('no-record'),pending:count('pending'),streak,ignoredMalformed};
}

export async function readPublicReliability(now=Date.now()):Promise<Reliability|null>{
 try{
  const {db}=getBindings();
  const result=await db.prepare(`SELECT a.started_at,a.finished_at,a.provider_checked_at,a.snapshot_at,a.outcome,a.mode,
   CASE WHEN EXISTS (SELECT 1 FROM macro_snapshots s WHERE s.requested_at=a.snapshot_at) THEN 1 ELSE 0 END AS snapshot_exists
   FROM macro_refresh_attempts a WHERE a.mode IN ('daily','recovery') AND a.started_at>=? AND a.started_at<=?
   ORDER BY a.started_at,a.id LIMIT ?`).bind(new Date(windowStarts(now)[0]).toISOString(),new Date(now).toISOString(),LIMIT+1).all<Row>();
  if(!result.success||!Array.isArray(result.results)||result.results.length>LIMIT)return null;
  return projectReliability(result.results,now);
 }catch{return null;}
}

// A current reading can be a previously saved edition freshly verified as
// unchanged. Only accept an exact durable snapshot reference, not a generic
// last-attempt timestamp or an unrelated newer edition.
export async function readVerifiedEditionCheck(editionAt:string,now=Date.now()):Promise<EditionCheck|null>{
 if(stamp(editionAt)===null)return null;
 try{
  const {db}=getBindings();
  const result=await db.prepare(`SELECT a.started_at,a.finished_at,a.provider_checked_at,a.snapshot_at,a.outcome,a.mode,
   CASE WHEN EXISTS (SELECT 1 FROM macro_snapshots s WHERE s.requested_at=a.snapshot_at) THEN 1 ELSE 0 END AS snapshot_exists
   FROM macro_refresh_attempts a WHERE a.snapshot_at=? AND a.mode IN ('daily','recovery')
   AND a.outcome IN ('published','unchanged') AND a.started_at>=? AND a.started_at<=?
   ORDER BY a.started_at DESC,a.id DESC LIMIT 32`).bind(editionAt,new Date(now-48*HOUR).toISOString(),new Date(now).toISOString()).all<Row>();
  if(!result.success)return null;
  let latest:ReturnType<typeof validSuccess>=null;
  for(const row of result.results){
   const proof=validSuccess(row,now);
   if(proof&&(!latest||proof.checked>latest.checked))latest=proof;
  }
  return latest?{checkedAt:new Date(latest.checked).toISOString(),outcome:latest.outcome,editionAt}:null;
 }catch{return null;}
}
