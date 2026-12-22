CREATE TABLE `credentials` (
	`member` text PRIMARY KEY NOT NULL,
	`login_email` text NOT NULL,
	`role` text NOT NULL,
	`salt` text NOT NULL,
	`verifier` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`window_start` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`member`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `login_role` ON `credentials` (`login_email`,`role`);--> statement-breakpoint
ALTER TABLE `accounts` ADD `college` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `department_name` text;--> statement-breakpoint
ALTER TABLE `selections` ADD `session_hash` text;