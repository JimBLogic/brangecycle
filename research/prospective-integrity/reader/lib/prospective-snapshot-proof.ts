/** Prototype only: no production route should import this until activation is verified. */
export const SNAPSHOT_PROOF_VERSION = 1;
export const SNAPSHOT_DIGEST_TAG = 'brange-snapshot-v1';
export const SNAPSHOT_ROW_FIELDS = [
  'id', 'requested_at', 'refresh_mode', 'regime',
  'scores_json', 'metrics_json', 'provenance_json', 'created_at',
] as const;
export type RawSnapshotRow = Record<(typeof SNAPSHOT_ROW_FIELDS)[number], string>;
export type SnapshotReceipt = {
  attempt_id: string;
  version: number;
  snapshot_id: string;
  snapshot_at: string;
  sha256: string;
  previous_attempt_id: string | null;
  previous_sha256: string | null;
  state: 'reserved' | 'committed';
};
export type SnapshotProofActivation =
  | { state: 'inactive' }
  | { state: 'active'; activatedAt: string }
  | { state: 'unavailable' };
export type ExactSnapshotRead =
  | { state: 'unique'; row: RawSnapshotRow }
  | { state: 'missing' | 'ambiguous' | 'invalid' | 'unavailable' | 'oversize' };
export type SnapshotProofContext = {
  activation: SnapshotProofActivation;
  receipt: SnapshotReceipt | null;
  editionMarked: boolean | null;
  editionConflicted: boolean | null;
};
export type SnapshotProofLevel = 'legacy-temporal' | 'prospective-content-bound' | 'unverified';
export type SnapshotAttemptRef = {
  id: unknown;
  started_at: unknown;
  snapshot_at: unknown;
};
export type CapturedSnapshotAttempt = {
  id: string;
  started_at: string;
  finished_at: string | null;
  provider_checked_at: string | null;
  snapshot_at: string | null;
  mode: string;
  outcome: string;
  error_code: string | null;
};
export type ExactAttemptBundle =
  | { state: 'captured'; attempt: CapturedSnapshotAttempt; exact: ExactSnapshotRead; context: SnapshotProofContext }
  | { state: 'missing' | 'ambiguous' | 'invalid' | 'unavailable' | 'oversize' };
type ReadDB = {
  prepare(sql: string): {
    bind(...params: unknown[]): {
      all<T = Record<string, unknown>>(): Promise<{ success?: boolean; results: T[] }>;
    };
  };
};

export const MAX_SNAPSHOT_RAW_UTF8_BYTES = 1_900_000;
const MAX_ROW_CODE_UNITS = 2 * 1024 * 1024;
const MAX_TUPLE_UTF8_BYTES = 4 * 1024 * 1024;
const MAX_JSON_DEPTH = 64;
const MAX_JSON_TOKENS = 300_000;
const SHA256_PATTERN = /^[0-9a-f]{64}$/;
const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function scalarUtf8Length(value: string): number | null {
  let bytes = 0;
  for (let i = 0; i < value.length; i++) {
    const unit = value.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const low = value.charCodeAt(++i);
      if (!(low >= 0xdc00 && low <= 0xdfff)) return null;
      bytes += 4;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return null;
    else bytes += unit <= 0x7f ? 1 : unit <= 0x7ff ? 2 : 3;
  }
  return bytes;
}
function isUnicodeScalarText(value: string) { return scalarUtf8Length(value) !== null; }

function isId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 256 && isUnicodeScalarText(value);
}

function canonicalStamp(value: unknown): value is string {
  if (typeof value !== 'string' || value.length !== 24 || !TIMESTAMP_PATTERN.test(value)) return false;
  const ms = Date.parse(value);
  return Number.isFinite(ms) && new Date(ms).toISOString() === value;
}

function isHash(value: unknown): value is string {
  // '$' alone can match before a trailing newline; check length as well.
  return typeof value === 'string' && value.length === 64 && SHA256_PATTERN.test(value);
}

function validatedFields(raw: unknown): {fields: string[]; utf8Bytes: number} | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as RawSnapshotRow;
  if (!isId(row.id) || !canonicalStamp(row.requested_at) || !canonicalStamp(row.created_at)
    || !isId(row.refresh_mode) || !isId(row.regime)) return null;
  const fields: string[] = [];
  let units = 0, utf8Bytes = 0;
  for (const key of SNAPSHOT_ROW_FIELDS) {
    const value = row[key];
    if (typeof value !== 'string' || (units += value.length) > MAX_ROW_CODE_UNITS) return null;
    const bytes = scalarUtf8Length(value);
    if (bytes === null || (utf8Bytes += bytes) > MAX_SNAPSHOT_RAW_UTF8_BYTES) return null;
    fields.push(value);
  }
  return {fields,utf8Bytes};
}
/** Size of the eight admitted raw fields, never of the reserialized projection. */
export function snapshotRawUtf8Size(raw: unknown): number | null { return validatedFields(raw)?.utf8Bytes ?? null; }

function jsonSpace(code: number) {
  return code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d;
}

/**
 * Bound nesting and token count before native grammar validation. Walk raw
 * string tokens as well as decoded keys/values: JSON.parse accepts lone
 * surrogate escapes and silently resolves duplicate keys, which must not be
 * admitted to prospective proofs. Only the original strings are hashed.
 */
function validateJsonText(source: string, budget: { left: number }) {
  // A Set is the key scope of exactly one object; null denotes an array.
  const scopes: (Set<string> | null)[] = [];
  let i = 0;
  try {
    while (i < source.length) {
      const code = source.charCodeAt(i);
      if (jsonSpace(code) || code === 0x3a || code === 0x2c) { i++; continue; }
      if (code === 0x7d || code === 0x5d) {
        if (!scopes.length || ((scopes.pop() === null) !== (code === 0x5d))) return false;
        i++; continue;
      }
      if (--budget.left < 0) return false;
      if (code === 0x7b || code === 0x5b) {
        if (scopes.length >= MAX_JSON_DEPTH) return false;
        scopes.push(code === 0x7b ? new Set() : null);
        i++; continue;
      }
      if (code === 0x22) {
        const start = i++;
        let closed = false;
        while (i < source.length) {
          const next = source.charCodeAt(i++);
          if (next === 0x5c) { i++; continue; }
          if (next === 0x22) { closed = true; break; }
        }
        if (!closed) return false;
        const decoded: unknown = JSON.parse(source.slice(start, i));
        if (typeof decoded !== 'string' || !isUnicodeScalarText(decoded)) return false;
        while (i < source.length && jsonSpace(source.charCodeAt(i))) i++;
        if (source.charCodeAt(i) === 0x3a) {
          const keys = scopes.at(-1);
          if (!keys || keys.has(decoded)) return false;
          keys.add(decoded);
        }
        continue;
      }
      // A primitive runs to its next punctuation or whitespace; native parse
      // below checks literal characters, signs, separators, and complete input.
      i++;
      while (i < source.length) {
        const next = source.charCodeAt(i);
        if (jsonSpace(next) || '"{},:[]'.includes(source[i])) break;
        i++;
      }
    }
    if (scopes.length) return false;
    JSON.parse(source, (_key,value:unknown) => {
      if(typeof value==='number'&&!Number.isFinite(value))throw new Error('non-finite decoded JSON number');
      return value;
    });
    return true;
  } catch { return false; }
}

/** Raw stored text, not parsed JSON, a normalized row, or a public projection. */
export async function sealSnapshot(raw: unknown): Promise<string | null> {
  const validated = validatedFields(raw);
  if (!validated) return null;
  const { fields } = validated;
  const budget = { left: MAX_JSON_TOKENS };
  for (const index of [4, 5, 6]) if (!validateJsonText(fields[index], budget)) return null;
  const bytes = new TextEncoder().encode(JSON.stringify([SNAPSHOT_DIGEST_TAG, ...fields]));
  if (bytes.length > MAX_TUPLE_UTF8_BYTES) return null;
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

function isReceipt(ref: unknown): ref is SnapshotReceipt {
  if (!ref || typeof ref !== 'object') return false;
  const r = ref as SnapshotReceipt;
  const noPredecessor = r.previous_attempt_id === null && r.previous_sha256 === null;
  const hasPredecessor = isId(r.previous_attempt_id) && r.previous_attempt_id !== r.attempt_id && isHash(r.previous_sha256);
  return r.version === SNAPSHOT_PROOF_VERSION && isId(r.attempt_id) && isId(r.snapshot_id)
    && canonicalStamp(r.snapshot_at) && isHash(r.sha256)
    && (r.state === 'reserved' || r.state === 'committed') && (noPredecessor || hasPredecessor);
}

/** State + exact persisted row match. This does not claim cryptographic lineage verification. */
export async function snapshotMatchesReceipt(row: RawSnapshotRow, receipt: unknown): Promise<boolean> {
  if (!isReceipt(receipt) || receipt.state !== 'committed'
    || row.id !== receipt.snapshot_id || row.requested_at !== receipt.snapshot_at) return false;
  try { return (await sealSnapshot(row)) === receipt.sha256; }
  catch { return false; }
}

/** Detect duplicates at the timestamp even if one row matches an asserted ID. */
export async function readExactSnapshotRow(db: ReadDB, at: unknown): Promise<ExactSnapshotRead> {
  if (!canonicalStamp(at)) return { state: 'invalid' };
  try {
    const result = await db.prepare(`SELECT ${SNAPSHOT_ROW_FIELDS.join(',')}
      FROM macro_snapshots WHERE requested_at=? LIMIT 2`).bind(at).all<RawSnapshotRow>();
    if (result.success !== true || !Array.isArray(result.results)) return { state: 'unavailable' };
    if (result.results.length !== 1) return { state: result.results.length ? 'ambiguous' : 'missing' };
    const row = result.results[0];
    return validatedFields(row) && row.requested_at === at ? { state: 'unique', row } : { state: 'invalid' };
  } catch { return { state: 'unavailable' }; }
}

const unavailableContext: SnapshotProofContext = {
  activation: { state: 'unavailable' }, receipt: null, editionMarked: null, editionConflicted: null,
};

const RECEIPT_FIELDS = [
  'attempt_id', 'version', 'snapshot_id', 'snapshot_at', 'sha256',
  'previous_attempt_id', 'previous_sha256', 'state',
] as const;
type ProofProjection = SnapshotReceipt & {
  activation_id: number | null;
  activated_at: string | null;
  edition_marked: number;
  edition_conflicted: number;
};

/** These expressions are selected by internal callers only, never interpolated user input.
 *
 * Examine the edition across all attempt windows. Both an integrity receipt
 * and a successful attempt touching the activation boundary independently
 * mark the edition. An in-flight attempt crossing cutover is not prospective
 * proof and must not revive older legacy proof. The deployment migration
 * should index snapshot_at on both tables used by these predicates.
 * Simultaneous loss of all marker evidence is not detectable here.
 */
function proofColumns(editionForReceipt: '?' | 'run.snapshot_at', editionForAttempt: '?' | 'run.snapshot_at') {
  return `a.id AS activation_id,a.activated_at,r.attempt_id,r.version,
    r.snapshot_id,r.snapshot_at,r.sha256,r.previous_attempt_id,r.previous_sha256,r.state,
    CASE WHEN EXISTS(SELECT 1 FROM macro_refresh_integrity_receipts mark WHERE mark.snapshot_at=${editionForReceipt})
      OR EXISTS(SELECT 1 FROM macro_refresh_attempts seen
        WHERE a.id=1 AND seen.snapshot_at=${editionForAttempt}
        AND (seen.started_at>=a.activated_at OR seen.finished_at>=a.activated_at)
        AND seen.mode IN ('daily','recovery') AND seen.outcome IN ('published','unchanged'))
    THEN 1 ELSE 0 END AS edition_marked,
    CASE WHEN r.attempt_id IS NOT NULL AND EXISTS(
      SELECT 1 FROM macro_refresh_integrity_receipts other
      WHERE other.snapshot_at=r.snapshot_at AND other.state='committed'
      AND (other.version<>r.version OR other.snapshot_id<>r.snapshot_id OR other.sha256<>r.sha256)
    ) THEN 1 ELSE 0 END AS edition_conflicted`;
}

function parseProofContext(row: ProofProjection | null | undefined, attemptId: string): SnapshotProofContext {
  if (!row || (row.edition_marked !== 0 && row.edition_marked !== 1)
    || (row.edition_conflicted !== 0 && row.edition_conflicted !== 1)) return unavailableContext;
  const activation = row.activation_id === null && row.activated_at === null
    ? { state: 'inactive' as const }
    : row.activation_id === 1 && canonicalStamp(row.activated_at)
      ? { state: 'active' as const, activatedAt: row.activated_at }
      : { state: 'unavailable' as const };
  let receipt: SnapshotReceipt | null = null;
  if (row.attempt_id === null) {
    // All NULLs, not missing fields or contradictory residual values, are
    // the only valid left-join representation of an absent receipt.
    if (!RECEIPT_FIELDS.every(key => row[key] === null) || row.edition_conflicted !== 0) return unavailableContext;
  } else {
    receipt = {
      attempt_id: row.attempt_id, version: row.version, snapshot_id: row.snapshot_id, snapshot_at: row.snapshot_at,
      sha256: row.sha256, previous_attempt_id: row.previous_attempt_id, previous_sha256: row.previous_sha256, state: row.state,
    };
    if (!isReceipt(receipt) || receipt.attempt_id !== attemptId) return unavailableContext;
  }
  return { activation, receipt, editionMarked: row.edition_marked === 1, editionConflicted: row.edition_conflicted === 1 };
}

export async function readSnapshotProofContext(db: ReadDB, attempt: SnapshotAttemptRef): Promise<SnapshotProofContext> {
  if (!isId(attempt.id) || !canonicalStamp(attempt.started_at) || !canonicalStamp(attempt.snapshot_at)) return unavailableContext;
  try {
    const result = await db.prepare(`SELECT ${proofColumns('?', '?')}
      FROM (SELECT 1 AS one) base
      LEFT JOIN macro_refresh_integrity_activation a ON 1=1
      LEFT JOIN macro_refresh_integrity_receipts r ON r.attempt_id=?
      LIMIT 2`).bind(attempt.snapshot_at, attempt.snapshot_at, attempt.id).all<ProofProjection>();
    if (result.success !== true || !Array.isArray(result.results) || result.results.length !== 1) return unavailableContext;
    return parseProofContext(result.results[0], attempt.id);
  } catch { return unavailableContext; }
}

const ATTEMPT_FIELDS = [
  'id', 'started_at', 'finished_at', 'provider_checked_at', 'snapshot_at', 'mode', 'outcome', 'error_code',
] as const;
type BundleProjection = ProofProjection & {
  [K in (typeof ATTEMPT_FIELDS)[number] as `run_${K}`]: CapturedSnapshotAttempt[K]
} & {
  [K in (typeof SNAPSHOT_ROW_FIELDS)[number] as `raw_${K}`]: string | null;
};

function isNullableStamp(value: unknown): value is string | null {
  return value === null || canonicalStamp(value);
}

function asAttempt(raw: CapturedSnapshotAttempt, attemptId: string) {
  return isId(raw.id) && raw.id === attemptId && canonicalStamp(raw.started_at)
    && isNullableStamp(raw.finished_at) && isNullableStamp(raw.provider_checked_at) && isNullableStamp(raw.snapshot_at)
    && ['daily','recovery','manual'].includes(raw.mode)
    && ['running','published','unchanged','failed','expired'].includes(raw.outcome)
    && (raw.error_code === null || isId(raw.error_code));
}

/**
 * Read one attempt, its exact timestamp row, activation, receipt and marker
 * state in a single bounded SQL statement. These values belong to the same
 * SQLite read snapshot, not to an arbitrary combination of asynchronous
 * read results. Never use a separately fetched candidate list's metadata
 * to certify the bundle, or expose the raw fields outside server research.
 */
export async function readExactAttemptBundle(db: ReadDB, attemptId: unknown, guardRaw = false): Promise<ExactAttemptBundle> {
  if (!isId(attemptId)) return { state: 'invalid' };
  try {
    const rawSize = SNAPSHOT_ROW_FIELDS.map(key => `COALESCE(length(CAST(s.${key} AS BLOB)),0)`).join('+');
    const oversized = `(${rawSize})>${MAX_SNAPSHOT_RAW_UTF8_BYTES}`;
    const suppress = `(${oversized} OR (SELECT COUNT(*) FROM macro_snapshots dup WHERE dup.requested_at=run.snapshot_at)>1)`;
    const result = await db.prepare(`SELECT ${ATTEMPT_FIELDS.map(key => `run.${key} AS run_${key}`).join(',')},
      ${SNAPSHOT_ROW_FIELDS.map(key => guardRaw ? `CASE WHEN ${suppress} THEN NULL ELSE s.${key} END AS raw_${key}` : `s.${key} AS raw_${key}`).join(',')},
      ${guardRaw ? `CASE WHEN ${oversized} THEN 1 ELSE 0 END AS raw_oversize,` : ''}
      ${proofColumns('run.snapshot_at','run.snapshot_at')}
      FROM macro_refresh_attempts run
      LEFT JOIN macro_snapshots s ON s.requested_at=run.snapshot_at
      LEFT JOIN macro_refresh_integrity_activation a ON 1=1
      LEFT JOIN macro_refresh_integrity_receipts r ON r.attempt_id=run.id
      WHERE run.id=?
      LIMIT 2`).bind(attemptId).all<BundleProjection>();
    if (result.success !== true || !Array.isArray(result.results)) return { state: 'unavailable' };
    if (result.results.length !== 1) return { state: result.results.length ? 'ambiguous' : 'missing' };
    const source = result.results[0];
    if (!source || typeof source !== 'object') return { state: 'invalid' };
    if (guardRaw && (source as BundleProjection & {raw_oversize?:number}).raw_oversize !== 0) return {state:'oversize'};
    const attempt = Object.fromEntries(ATTEMPT_FIELDS.map(key => [key,source[`run_${key}`]])) as CapturedSnapshotAttempt;
    if (!asAttempt(attempt,attemptId)) return { state: 'invalid' };
    const context = parseProofContext(source,attemptId);
    if (context.activation.state === 'unavailable' || context.editionMarked == null || context.editionConflicted == null
      || (context.receipt && (context.receipt.snapshot_at !== attempt.snapshot_at || !context.editionMarked)))
      return { state: 'invalid' };
    // Null on every raw field is a legitimate absent exact row. A partially
    // populated or sparse result cannot be mistaken for an absent join.
    const raw = Object.fromEntries(SNAPSHOT_ROW_FIELDS.map(key => [key,source[`raw_${key}`]]));
    const exact: ExactSnapshotRead = SNAPSHOT_ROW_FIELDS.every(key => raw[key] === null)
      ? { state: 'missing' }
      : validatedFields(raw) && raw.requested_at === attempt.snapshot_at
        ? { state: 'unique', row: raw as RawSnapshotRow }
        : { state: 'invalid' };
    return exact.state === 'invalid' ? { state: 'invalid' } : { state: 'captured', attempt, exact, context };
  } catch { return { state: 'unavailable' }; }
}

/**
 * Apply AFTER the existing ordered clock/unique-reference check. Give this
 * function the same exact row the caller will render; recovered merges are not
 * an exact persisted row. No downstream caller should guess legacy on errors.
 */
export async function verifyMacroSnapshotProof(input: {
  context: SnapshotProofContext;
  attempt: SnapshotAttemptRef;
  referenceVerified: boolean;
  exact: ExactSnapshotRead;
}): Promise<SnapshotProofLevel> {
  const { context: { activation, receipt, editionMarked, editionConflicted }, attempt, exact } = input;
  if (!input.referenceVerified || exact.state !== 'unique' || !isId(attempt.id)
    || !canonicalStamp(attempt.started_at) || attempt.snapshot_at !== exact.row.requested_at
    || editionMarked == null || editionConflicted !== false || activation.state === 'unavailable') return 'unverified';
  if (activation.state === 'active' && !canonicalStamp(activation.activatedAt)) return 'unverified';
  const afterActivation = activation.state === 'active' && attempt.started_at >= activation.activatedAt;
  if (!afterActivation) return receipt == null && !editionMarked ? 'legacy-temporal' : 'unverified';
  return editionMarked && receipt?.attempt_id === attempt.id && await snapshotMatchesReceipt(exact.row, receipt)
    ? 'prospective-content-bound' : 'unverified';
}
