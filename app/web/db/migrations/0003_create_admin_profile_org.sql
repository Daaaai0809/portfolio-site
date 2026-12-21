CREATE TABLE `admin_profile_org` (
	`id` integer PRIMARY KEY NOT NULL,
	`current_org` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	CONSTRAINT "admin_profile_org_single_row" CHECK("admin_profile_org"."id" = 1)
);
--> statement-breakpoint
INSERT INTO `admin_profile_org` (`id`, `current_org`) VALUES (1, '埼玉大学大学院 理工学研究科 数理電子情報専攻 M2');
