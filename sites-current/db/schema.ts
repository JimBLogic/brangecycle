import {sqliteTable,text,integer,index,uniqueIndex} from 'drizzle-orm/sqlite-core';
export const editions=sqliteTable('editions',{id:text('id').primaryKey(),hash:text('content_hash').notNull(),committedAt:text('committed_at').notNull(),status:text('status').notNull(),payload:text('payload_json').notNull()},t=>[uniqueIndex('edition_hash').on(t.hash),index('edition_time').on(t.committedAt)]);
export const pointer=sqliteTable('latest_pointer',{key:text('key').primaryKey(),snapshotId:text('snapshot_id').notNull()});
export const checks=sqliteTable('provider_checks',{id:text('id').primaryKey(),provider:text('provider_id').notNull(),checkedAt:text('checked_at').notNull(),success:integer('success').notNull(),payload:text('payload_json').notNull()},t=>[index('check_provider_time').on(t.provider,t.checkedAt)]);
export const vintages=sqliteTable('observation_vintages',{id:text('id').primaryKey(),seriesId:text('series_id').notNull(),observationDate:text('observation_date').notNull(),checkedAt:text('checked_at').notNull(),snapshotId:text('snapshot_id').notNull(),payload:text('payload_json').notNull()},t=>[index('vintage_series_date').on(t.seriesId,t.observationDate,t.checkedAt)]);
export const events=sqliteTable('change_events',{id:text('id').primaryKey(),snapshotId:text('snapshot_id').notNull(),seriesId:text('series_id'),kind:text('kind').notNull(),payload:text('payload_json').notNull()},t=>[index('event_snapshot').on(t.snapshotId)]);
export const runs=sqliteTable('job_runs',{id:text('id').primaryKey(),startedAt:text('started_at').notNull(),completedAt:text('completed_at'),status:text('status').notNull(),snapshotId:text('snapshot_id'),upstreamRequests:integer('upstream_requests').notNull().default(0),payload:text('payload_json')},t=>[index('run_time').on(t.startedAt)]);
export const leases=sqliteTable('job_leases',{key:text('key').primaryKey(),owner:text('owner').notNull(),fence:integer('fence').notNull(),expires:integer('expires').notNull()});
export const quotes=sqliteTable('bitcoin_quotes',{id:text('id').primaryKey(),checkedAt:text('checked_at').notNull(),payload:text('payload_json').notNull()},t=>[index('quote_time').on(t.checkedAt)]);
export const briefs=sqliteTable('brief_revisions',{id:text('id').primaryKey(),snapshotId:text('snapshot_id').notNull(),locale:text('locale').notNull(),status:text('editorial_status').notNull(),publishedAt:text('published_at'),payload:text('payload_json').notNull()},t=>[index('brief_status_time').on(t.status,t.publishedAt)]);

export const macroSnapshots = sqliteTable("macro_snapshots", {
  id: text("id").primaryKey(),
  requestedAt: text("requested_at").notNull(),
  refreshMode: text("refresh_mode").notNull(),
  regime: text("regime").notNull(),
  scoresJson: text("scores_json").notNull(),
  metricsJson: text("metrics_json").notNull(),
  provenanceJson: text("provenance_json").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [
  index("macro_snapshots_requested_at_idx").on(table.requestedAt),
]);

// Operational evidence is separate from economic editions: no-change checks
// must not alter observation dates or manufacture a historical snapshot.
export const macroRefreshControl=sqliteTable('macro_refresh_control',{id:text('id').primaryKey().notNull(),owner:text('owner'),expiresAt:text('expires_at').notNull(),nextAllowedAt:text('next_allowed_at').notNull()});
export const macroRefreshAttempts=sqliteTable('macro_refresh_attempts',{id:text('id').primaryKey().notNull(),startedAt:text('started_at').notNull(),finishedAt:text('finished_at'),outcome:text('outcome').notNull(),mode:text('mode').notNull(),snapshotAt:text('snapshot_at'),providerCheckedAt:text('provider_checked_at'),errorCode:text('error_code')},t=>[index('macro_refresh_attempts_started_at_idx').on(t.startedAt)]);
