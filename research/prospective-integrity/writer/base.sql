CREATE TABLE `macro_refresh_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`started_at` text NOT NULL,
	`finished_at` text,
	`outcome` text NOT NULL,
	`mode` text NOT NULL,
	`snapshot_at` text,
	`provider_checked_at` text,
	`error_code` text
);
--> statement-breakpoint
CREATE INDEX `macro_refresh_attempts_started_at_idx` ON `macro_refresh_attempts` (`started_at`);--> statement-breakpoint
CREATE TABLE `macro_refresh_control` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text,
	`expires_at` text NOT NULL,
	`next_allowed_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `macro_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`requested_at` text NOT NULL,
	`refresh_mode` text NOT NULL,
	`regime` text NOT NULL,
	`scores_json` text NOT NULL,
	`metrics_json` text NOT NULL,
	`provenance_json` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `macro_snapshots_requested_at_idx` ON `macro_snapshots` (`requested_at`);