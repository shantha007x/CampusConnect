ALTER TABLE `accounts` ADD `contact_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_contact_id` ON `accounts` (`contact_id`) WHERE contact_id IS NOT NULL;