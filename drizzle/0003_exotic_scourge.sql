CREATE UNIQUE INDEX `staff_member_role` ON `accounts` (`identity`,`role`) WHERE role <> 'student';--> statement-breakpoint
DROP INDEX `member_role`;
