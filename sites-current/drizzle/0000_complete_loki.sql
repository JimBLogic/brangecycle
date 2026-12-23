CREATE TABLE `brief_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`snapshot_id` text NOT NULL,
	`locale` text NOT NULL,
	`editorial_status` text NOT NULL,
	`published_at` text,
	`payload_json` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `brief_status_time` ON `brief_revisions` (`editorial_status`,`published_at`);--> statement-breakpoint
CREATE TABLE `provider_checks` (
	`id` text PRIMARY KEY NOT NULL,
	`provider_id` text NOT NULL,
	`checked_at` text NOT NULL,
	`success` integer NOT NULL,
	`payload_json` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `check_provider_time` ON `provider_checks` (`provider_id`,`checked_at`);--> statement-breakpoint
CREATE TABLE `editions` (
	`id` text PRIMARY KEY NOT NULL,
	`content_hash` text NOT NULL,
	`committed_at` text NOT NULL,
	`status` text NOT NULL,
	`payload_json` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `edition_hash` ON `editions` (`content_hash`);--> statement-breakpoint
CREATE INDEX `edition_time` ON `editions` (`committed_at`);--> statement-breakpoint
CREATE TABLE `change_events` (
	`id` text PRIMARY KEY NOT NULL,
	`snapshot_id` text NOT NULL,
	`series_id` text,
	`kind` text NOT NULL,
	`payload_json` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `event_snapshot` ON `change_events` (`snapshot_id`);--> statement-breakpoint
CREATE TABLE `job_leases` (
	`key` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`fence` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `latest_pointer` (
	`key` text PRIMARY KEY NOT NULL,
	`snapshot_id` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `bitcoin_quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`checked_at` text NOT NULL,
	`payload_json` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `quote_time` ON `bitcoin_quotes` (`checked_at`);--> statement-breakpoint
CREATE TABLE `job_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`started_at` text NOT NULL,
	`completed_at` text,
	`status` text NOT NULL,
	`snapshot_id` text,
	`upstream_requests` integer DEFAULT 0 NOT NULL,
	`payload_json` text
);
--> statement-breakpoint
CREATE INDEX `run_time` ON `job_runs` (`started_at`);--> statement-breakpoint
CREATE TABLE `observation_vintages` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`observation_date` text NOT NULL,
	`checked_at` text NOT NULL,
	`snapshot_id` text NOT NULL,
	`payload_json` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `vintage_series_date` ON `observation_vintages` (`series_id`,`observation_date`,`checked_at`);