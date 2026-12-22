CREATE TABLE `registrations` (
	`id` text PRIMARY KEY NOT NULL,
	`member` text NOT NULL,
	`program_id` text NOT NULL,
	`created` text NOT NULL,
	FOREIGN KEY (`member`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`program_id`) REFERENCES `programs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `enrolled_once` ON `registrations` (`member`,`program_id`);