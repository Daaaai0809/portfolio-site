CREATE TABLE `careers` (
	`id` text PRIMARY KEY NOT NULL,
	`icon_key` text,
	`organization` text NOT NULL,
	`department` text,
	`summary` text,
	`start_date` text NOT NULL,
	`end_date` text,
	`sort_order` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `careers_sort_order_idx` ON `careers` (`sort_order`);