import { env } from "cloudflare:workers";
import { recoverSnapshot } from "../lib/snapshot-recovery.mjs";
import { supportedSnapshot, SOURCE_POLICY_VERSION } from "../lib/snapshot-policy.mjs";
import { validTimestamp } from "../lib/timestamp.mjs";

type D1Statement = {
  bind(...values: unknown[]): D1Statement;
  run(): Promise<unknown>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success?:boolean }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
};

export type D1Binding = {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown>;
};


const initializations = new WeakMap<D1Binding, Promise<void>>();

export function getBindings() {
  const runtime = getRuntimeBindings();
  if (!runtime?.DB) throw new Error("D1 binding DB is unavailable");
  return { db: runtime.DB, fredApiKey: runtime.FRED_API_KEY };
}

export function getRuntimeBindings() {
  return { DB: env.DB, FRED_API_KEY: env.FRED_API_KEY, BLS_API_KEY: env.BLS_API_KEY, EIA_API_KEY: env.EIA_API_KEY };
}

export async function ensureDatabase() {
  const { db } = getBindings();
  let initialization = initializations.get(db);
  if (!initialization) {
    // Sites applies immutable Drizzle migrations before publication. Self-host
    // applies its own compatible migrations at startup, never during a read.
    initialization = db.prepare(`SELECT id, requested_at, refresh_mode, regime,
      scores_json, metrics_json, provenance_json, created_at
      FROM macro_snapshots LIMIT 0`).all().then(() => undefined).catch((error) => {
      initializations.delete(db);
      throw error;
    });
    initializations.set(db, initialization);
  }
  await initialization;
}

export async function recordMacroSnapshot(snapshot: {
  requestedAt: string;
  refreshMode: string;
  regime: string;
  scores: unknown;
  metrics: unknown;
  provenance: unknown;
}, force: boolean, editionBoundary?: string, leaseOwner?: string): Promise<boolean> {
  await ensureDatabase();
  const { db } = getBindings();
  const clock = Date.now();
  const boundary = validTimestamp(editionBoundary)?.getTime() ?? 0;
  const recentSince = new Date(Math.max(clock - 300_000, boundary)).toISOString();
  const latestAllowed = new Date(clock + 60_000).toISOString();
  const now = new Date().toISOString();
  const metricsJson = JSON.stringify(snapshot.metrics);
  const scoresJson = JSON.stringify(snapshot.scores);
  const provenanceJson = JSON.stringify(snapshot.provenance);
  if (!recoverSnapshot([{requestedAt:snapshot.requestedAt, refreshMode:snapshot.refreshMode, regime:snapshot.regime,
    metricsJson, scoresJson, provenanceJson}], clock)) throw new Error('snapshot_validation');
  const id = crypto.randomUUID();
  // One primary-database statement decides and writes atomically. The old
  // SELECT-then-INSERT guard could silently skip a raced generation while its
  // caller still returned the unsaved timestamp as a successful new edition.
  const result = await db.prepare(
    `INSERT INTO macro_snapshots
      (id, requested_at, refresh_mode, regime, scores_json, metrics_json, provenance_json, created_at)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?
     WHERE ${leaseOwner ? "(? IS NOT NULL AND EXISTS (SELECT 1 FROM macro_refresh_control WHERE id = 'shared' AND owner = ? AND expires_at > ?))" : "(? IS NULL AND ? IS NULL AND ? IS NOT NULL)"}
       AND (? = 1 OR NOT EXISTS (
       SELECT 1 FROM macro_snapshots
       WHERE requested_at >= ? AND requested_at <= ?
         AND json_valid(metrics_json)
         AND CASE WHEN json_valid(provenance_json)
           THEN json_extract(provenance_json, '$.sourcePolicyVersion') ELSE NULL END = ?
     ))`,
  ).bind(
    id,
    snapshot.requestedAt,
    snapshot.refreshMode,
    snapshot.regime,
    scoresJson,
    metricsJson,
    provenanceJson,
    now,
    leaseOwner ?? null, leaseOwner ?? null, now, Number(force), recentSince, latestAllowed, SOURCE_POLICY_VERSION,
  ).run();
  const acknowledgement = result as {success?:boolean;meta?:{changes?:number}} | undefined;
  const changes = acknowledgement?.meta?.changes;
  if (acknowledgement?.success !== true) throw new Error("D1 did not acknowledge the edition write");
  if (changes !== 0 && changes !== 1) throw new Error('persistence_unconfirmed');
  if (changes === 1) {
    const retained = await db.prepare(`SELECT requested_at AS requestedAt, metrics_json AS metricsJson,
      scores_json AS scoresJson, provenance_json AS provenanceJson FROM macro_snapshots WHERE id = ?`).bind(id)
      .first<{requestedAt:string;metricsJson:string;scoresJson:string;provenanceJson:string}>();
    if (!retained || retained.requestedAt !== snapshot.requestedAt || retained.metricsJson !== metricsJson ||
      retained.scoresJson !== scoresJson || retained.provenanceJson !== provenanceJson) throw new Error('persistence_unconfirmed');
  }
  return changes === 1;
}

export async function readLatestMacroSnapshot() {
  await ensureDatabase();
  const { db } = getBindings();
  const rows = await db.prepare(
    `SELECT requested_at AS requestedAt, refresh_mode AS refreshMode, regime,
            scores_json AS scoresJson, metrics_json AS metricsJson, provenance_json AS provenanceJson
     FROM macro_snapshots ORDER BY requested_at DESC LIMIT 8`,
  ).all<Record<string, string>>();
  return recoverSnapshot(rows.results);
}

export async function readSourceValidationHistory() {
  await ensureDatabase();
  const { db } = getBindings();
  // Bounded use of the existing requested_at index; no visitor-level data.
  const rows = await db.prepare(`SELECT requested_at AS checkedAt, provenance_json AS provenanceJson
    FROM macro_snapshots ORDER BY requested_at DESC LIMIT 3000`).all<{checkedAt:string;provenanceJson:string}>();
  return rows.results.flatMap(row => {
    try {
      const provenance = JSON.parse(row.provenanceJson);
      if (!supportedSnapshot(provenance) || !Array.isArray(provenance.backupValidation)) return [];
      return [{ checkedAt: row.checkedAt, checks: provenance.backupValidation }];
    } catch { return []; }
  });
}

/** Research read path only: retain exact input bytes, and never certify a
 * view that recovered observations from another saved row. */
export async function readSnapshotWithOrigin(now:number) {
  const {db}=getBindings();
  // This is the existing eight-row recovery view, not R93's one-row proof.
  // Guard projected content before transfer; no older-row fallback on cap.
  const fields=['id','requested_at','refresh_mode','regime','scores_json','metrics_json','provenance_json','created_at'];
  const size=fields.map(k=>`length(CAST(${k} AS BLOB))`).join('+');
  const result=await db.prepare(`WITH candidates AS (SELECT *, (${size}) AS raw_bytes FROM macro_snapshots ORDER BY requested_at DESC,id DESC LIMIT 8),
    budget AS (SELECT SUM(raw_bytes) AS total_bytes FROM candidates)
    SELECT ${fields.map(k=>`CASE WHEN raw_bytes<=1900000 AND total_bytes<=7600000 THEN ${k} END AS ${k}`).join(',')}
    FROM candidates CROSS JOIN budget ORDER BY requested_at DESC,id DESC`).all<Record<string,string>>();
  if(result.success!==true||!Array.isArray(result.results)||result.results.length>8||result.results.some(r=>fields.some(k=>typeof r[k]!=='string')))throw Error('UNAVAILABLE');
  const rows=result.results.map(r=>({requestedAt:r.requested_at,refreshMode:r.refresh_mode,regime:r.regime,scoresJson:r.scores_json,metricsJson:r.metrics_json,provenanceJson:r.provenance_json}));
  const snapshot=recoverSnapshot(rows,now);
  const candidates=result.results.filter(r=>r.requested_at===snapshot?.requestedAt);
  const raw=candidates.length===1?candidates[0]:null;
  const single=raw?recoverSnapshot([rows[result.results.indexOf(raw)]],now):null;
  return {snapshot,raw,derived:!!snapshot&&!!single&&JSON.stringify(single)!==JSON.stringify(snapshot)};
}
