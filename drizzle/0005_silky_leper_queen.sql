ALTER TABLE `accounts` ADD `suspended` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `admin_member_role` ON `accounts` (`identity`,`role`) WHERE role = 'admin';--> statement-breakpoint
DROP INDEX `staff_member_role`;
