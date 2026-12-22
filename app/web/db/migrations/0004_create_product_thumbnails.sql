-- void:allow-destructive
-- NOTE: products.thumbnail_key を削除する。登録済みの Product のデータはないため、product_thumbnails への移行はしない (#176)
CREATE TABLE `product_thumbnails` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`image_key` text NOT NULL,
	`sort_order` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_thumbnails_image_key_unique` ON `product_thumbnails` (`image_key`);--> statement-breakpoint
CREATE INDEX `product_thumbnails_product_id_sort_order_idx` ON `product_thumbnails` (`product_id`,`sort_order`);--> statement-breakpoint
ALTER TABLE `products` DROP COLUMN `thumbnail_key`;