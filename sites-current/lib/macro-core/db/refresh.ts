import { getBindings, ensureDatabase } from "./runtime";
import { madridRefreshWindow } from "../lib/daily-refresh.mjs";
import {verifyDurableRefresh} from "../../durable-refresh-proof";

export const REFRESH_LEASE_MS = 180_000;
const MINIMUM_INTERVAL_MS = 900_000;
export async function readRefreshEvidence(now=Date.now()) {
  const {db} = getBindings();
  const latest = await db.prepare(`SELECT a.id,a.started_at,a.finished_at,a.outcome,a.mode,a.snapshot_at,a.provider_checked_at,a.error_code,
  CASE WHEN EXISTS (SELECT 1 FROM macro_snapshots s WHERE s.requested_at=a.snapshot_at) THEN 1 ELSE 0 END AS snapshot_exists
  FROM macro_refresh_attempts a ORDER BY a.started_at DESC,a.id DESC LIMIT 1`).first();
  const candidates=await db.prepare(`SELECT a.id,a.started_at,a.finished_at,a.outcome,a.mode,a.snapshot_at,a.provider_checked_at,
  CASE WHEN EXISTS (SELECT 1 FROM macro_snapshots s WHERE s.requested_at=a.snapshot_at) THEN 1 ELSE 0 END AS snapshot_exists
  FROM macro_refresh_attempts a WHERE a.mode IN ('daily','recovery') AND a.outcome IN ('published','unchanged')
  AND a.started_at>=? AND a.started_at<=? ORDER BY a.finished_at DESC,a.id DESC LIMIT 33`)
  .bind(new Date(madridRefreshWindow(now)).toISOString(),new Date(now).toISOString())
  .all<{id:string;started_at:string;finished_at:string;outcome:string;mode:string;snapshot_at:string;provider_checked_at:string;snapshot_exists:number}>();
  // An incomplete search cannot establish an open window either.
  const dailyEvidenceUnavailable=candidates.success!==true||!Array.isArray(candidates.results)||candidates.results.length>32;
  const latestValidDaily=dailyEvidenceUnavailable?null:
    candidates.results.find(row=>verifyDurableRefresh(row,now)!==null)??null;
  // An anomalous future recovery is not an ordinary attempt for today.
  // Keep the conservative recovery lock aligned with claimRefresh below.
  const recovery = await db.prepare(`SELECT MAX(CASE WHEN started_at<=? THEN started_at END) AS at,
    MAX(started_at) AS latest FROM macro_refresh_attempts WHERE mode='recovery'`)
    .bind(new Date(now).toISOString()).first<{at:string|null;latest:string|null}>();
  const futureRecovery=!!recovery?.latest&&recovery.latest>new Date(now).toISOString();
  const control = await db.prepare(`SELECT owner, expires_at, next_allowed_at FROM macro_refresh_control WHERE id = 'shared'`).first<{owner:string|null;expires_at:string;next_allowed_at:string}>();
  return {lastAttempt:latest, latestValidDaily, dailyEvidenceUnavailable, lastValidProviderQueryAt:latestValidDaily?.provider_checked_at ?? null,
    dailyCompletedAt:latestValidDaily?.finished_at ?? null,lastRecoveryAt:recovery?.at??null,futureRecovery,
    active: Boolean(control?.owner && Date.parse(control.expires_at) > now),
    leaseExpiresAt:control?.owner ? control.expires_at : null, nextAllowedAt:control?.next_allowed_at ?? null};
}
export async function claimRefresh(mode:string, now=Date.now()) {
  await ensureDatabase();
  const {db}=getBindings();
  const stamp=new Date(now).toISOString();
  const owner=crypto.randomUUID();
  const expires=new Date(now+REFRESH_LEASE_MS).toISOString();
  // Atomic, cross-isolate lease. An expired owner can never release a successor.
  const boundary=new Date(madridRefreshWindow(now)).toISOString();
  // Gate both INSERT and UPDATE paths in the same SQL statement that claims the lease.
  const gate="(? <> 'recovery' OR NOT EXISTS (SELECT 1 FROM macro_refresh_attempts WHERE mode='recovery' AND started_at>=?))";
  const result=await db.prepare(`INSERT INTO macro_refresh_control (id,owner,expires_at,next_allowed_at)
    SELECT 'shared',?,?,? WHERE ${gate}
    ON CONFLICT(id) DO UPDATE SET owner=excluded.owner, expires_at=excluded.expires_at
    WHERE (macro_refresh_control.owner IS NULL OR macro_refresh_control.expires_at <= ?)
      AND macro_refresh_control.next_allowed_at <= ? AND ${gate}`).bind(owner,expires,stamp,mode,boundary,stamp,stamp,mode,boundary).run() as {success?:boolean;meta?:{changes?:number}};
  if(result?.success !== true) throw new Error('persistence_unconfirmed');
  if(result.meta?.changes !== 1) return null;
  await db.prepare(`UPDATE macro_refresh_attempts SET outcome='expired', finished_at=?, error_code='lease_expired'
    WHERE outcome='running' AND started_at <= ?`).bind(stamp,new Date(now-REFRESH_LEASE_MS).toISOString()).run();
  const written=await db.prepare(`INSERT INTO macro_refresh_attempts (id,started_at,outcome,mode) VALUES (?,?,'running',?)`).bind(owner,stamp,mode).run() as {success?:boolean};
  if(written?.success !== true) throw new Error('persistence_unconfirmed');
  return owner;
}
export async function finishRefresh(owner:string, outcome:string, snapshotAt:string|null, providerCheckedAt:string|null, errorCode:string|null, cooldownMs=MINIMUM_INTERVAL_MS) {
  const {db}=getBindings();const now=Date.now();const stamp=new Date(now).toISOString();
  const finished=await db.prepare(`UPDATE macro_refresh_attempts SET outcome=?,finished_at=?,snapshot_at=?,provider_checked_at=?,error_code=?
    WHERE id=? AND outcome='running' AND EXISTS (SELECT 1 FROM macro_refresh_control WHERE id='shared' AND owner=? AND expires_at>?)`)
    .bind(outcome,stamp,snapshotAt,providerCheckedAt,errorCode,owner,owner,stamp).run() as {success?:boolean;meta?:{changes?:number}};
  if(finished?.success !== true || finished.meta?.changes !== 1) throw new Error('persistence_unconfirmed');
  const released=await db.prepare(`UPDATE macro_refresh_control SET owner=NULL, expires_at=?, next_allowed_at=? WHERE id='shared' AND owner=?`)
    .bind(stamp,new Date(now+cooldownMs).toISOString(),owner).run() as {success?:boolean;meta?:{changes?:number}};
  if(released?.success !== true || released.meta?.changes !== 1) throw new Error('persistence_unconfirmed');
}
type Evidence=Awaited<ReturnType<typeof readRefreshEvidence>>;
export function completedDaily(evidence:Evidence|null, now=Date.now(), editionAt?:string) {
  if(!evidence||evidence.dailyEvidenceUnavailable)return false;
  const row=evidence.latestValidDaily;
  const proof=verifyDurableRefresh(row,now);
  return !!proof && proof.start>=madridRefreshWindow(now) &&
    (editionAt===undefined || row?.snapshot_at===editionAt);
}

// Recovery is stricter than deduplication. Never borrow another attempt's proof.
export function latestAttemptVerified(evidence:Evidence, now:number, editionAt:string) {
  const latest=evidence.lastAttempt;
  const row=evidence.latestValidDaily;
  if(!latest||!row||!row.id||!completedDaily(evidence,now,editionAt)||!verifyDurableRefresh(latest,now))return false;
  return (['id','mode','outcome','started_at','finished_at','snapshot_at','provider_checked_at'] as const)
    .every(key=>latest[key]===row[key]);
}
