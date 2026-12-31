CREATE TABLE `album_entries` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`kind` varchar(20) NOT NULL,
	`pet_name` varchar(40) NOT NULL,
	`species_id` varchar(40) NOT NULL,
	`palette` varchar(20) NOT NULL DEFAULT 'normal',
	`created_at` datetime NOT NULL,
	`image_type` varchar(20),
	`image` mediumblob,
	CONSTRAINT `album_entries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inventory_items` (
	`user_id` varchar(36) NOT NULL,
	`item_id` varchar(40) NOT NULL,
	`qty` int NOT NULL DEFAULT 0,
	CONSTRAINT `inventory_items_user_id_item_id_pk` PRIMARY KEY(`user_id`,`item_id`)
);
--> statement-breakpoint
CREATE TABLE `island_decor` (
	`user_id` varchar(36) NOT NULL,
	`island` varchar(20) NOT NULL,
	`slot` tinyint NOT NULL,
	`item_id` varchar(40) NOT NULL,
	CONSTRAINT `island_decor_user_id_island_slot_pk` PRIMARY KEY(`user_id`,`island`,`slot`)
);
--> statement-breakpoint
CREATE TABLE `stored_eggs` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`species_id` varchar(40) NOT NULL,
	`palette` varchar(20) NOT NULL DEFAULT 'normal',
	`trait` varchar(20),
	`favorite_food` varchar(40),
	`favorite_island` varchar(20),
	`origin` varchar(20) NOT NULL,
	`parent_name` varchar(40),
	`generation` int NOT NULL DEFAULT 1,
	`created_at` datetime NOT NULL,
	CONSTRAINT `stored_eggs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_claims` (
	`user_id` varchar(36) NOT NULL,
	`claim_key` varchar(60) NOT NULL,
	`claimed_at` datetime NOT NULL,
	CONSTRAINT `user_claims_user_id_claim_key_pk` PRIMARY KEY(`user_id`,`claim_key`)
);
--> statement-breakpoint
CREATE TABLE `user_counters` (
	`user_id` varchar(36) NOT NULL,
	`counter_key` varchar(60) NOT NULL,
	`value` int NOT NULL DEFAULT 0,
	CONSTRAINT `user_counters_user_id_counter_key_pk` PRIMARY KEY(`user_id`,`counter_key`)
);
--> statement-breakpoint
ALTER TABLE `pets` ADD `stage_active_minutes` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `bond` double DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `bond_today` double DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `bond_day` varchar(10) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `trait` varchar(20) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `favorite_food` varchar(40) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `disliked_food` varchar(40) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `favorite_island` varchar(20) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `discoveries` varchar(80) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `palette` varchar(20) DEFAULT 'normal' NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `island` varchar(20);--> statement-breakpoint
ALTER TABLE `pets` ADD `hat` varchar(40);--> statement-breakpoint
ALTER TABLE `pets` ADD `eggs_laid` tinyint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `last_egg_minutes` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `nest_egg` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `generation` int DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `pets` ADD `parent_name` varchar(40);--> statement-breakpoint
ALTER TABLE `pets` ADD `graduated_at` datetime;--> statement-breakpoint
ALTER TABLE `users` ADD `coins` int DEFAULT 40 NOT NULL;--> statement-breakpoint
ALTER TABLE `album_entries` ADD CONSTRAINT `album_entries_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_items` ADD CONSTRAINT `inventory_items_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `island_decor` ADD CONSTRAINT `island_decor_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `stored_eggs` ADD CONSTRAINT `stored_eggs_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_claims` ADD CONSTRAINT `user_claims_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_counters` ADD CONSTRAINT `user_counters_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `album_user_idx` ON `album_entries` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `stored_eggs_user_idx` ON `stored_eggs` (`user_id`,`created_at`);--> statement-breakpoint
UPDATE `pets` SET `stage_active_minutes` = GREATEST(0, TIMESTAMPDIFF(MINUTE, `stage_updated_at`, `last_simulated_at`)) WHERE `stage` <> 'egg';
