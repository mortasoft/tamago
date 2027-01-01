CREATE TABLE `diary_entries` (
	`pet_id` varchar(36) NOT NULL,
	`day` varchar(10) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`stage` varchar(20) NOT NULL,
	`species_id` varchar(40) NOT NULL,
	`text` varchar(800) NOT NULL,
	`read_at` datetime,
	CONSTRAINT `diary_entries_pet_id_day_pk` PRIMARY KEY(`pet_id`,`day`)
);
--> statement-breakpoint
CREATE TABLE `diary_facts` (
	`pet_id` varchar(36) NOT NULL,
	`day` varchar(10) NOT NULL,
	`kind` varchar(20) NOT NULL,
	`detail` varchar(60) NOT NULL DEFAULT '',
	`user_id` varchar(36) NOT NULL,
	`count` int NOT NULL DEFAULT 1,
	`stage` varchar(20) NOT NULL,
	`species_id` varchar(40) NOT NULL,
	`at` datetime NOT NULL,
	CONSTRAINT `diary_facts_pet_id_day_kind_detail_pk` PRIMARY KEY(`pet_id`,`day`,`kind`,`detail`)
);
--> statement-breakpoint
CREATE TABLE `expeditions` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`pet_id` varchar(36) NOT NULL,
	`island` varchar(20) NOT NULL,
	`started_at` datetime NOT NULL,
	`returns_at` datetime NOT NULL,
	`notified_at` datetime,
	`claimed_at` datetime,
	CONSTRAINT `expeditions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `visit_notes` (
	`user_id` varchar(36) NOT NULL,
	`visitor_id` varchar(36) NOT NULL,
	`day` varchar(10) NOT NULL,
	`note` varchar(20) NOT NULL,
	`pet_name` varchar(40),
	`species_id` varchar(40),
	`palette` varchar(20) NOT NULL DEFAULT 'normal',
	`created_at` datetime NOT NULL,
	`seen_at` datetime,
	CONSTRAINT `visit_notes_user_id_visitor_id_day_pk` PRIMARY KEY(`user_id`,`visitor_id`,`day`)
);
--> statement-breakpoint
ALTER TABLE `album_entries` ADD `island` varchar(20);--> statement-breakpoint
ALTER TABLE `diary_entries` ADD CONSTRAINT `diary_entries_pet_id_pets_id_fk` FOREIGN KEY (`pet_id`) REFERENCES `pets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `diary_entries` ADD CONSTRAINT `diary_entries_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `diary_facts` ADD CONSTRAINT `diary_facts_pet_id_pets_id_fk` FOREIGN KEY (`pet_id`) REFERENCES `pets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `diary_facts` ADD CONSTRAINT `diary_facts_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `expeditions` ADD CONSTRAINT `expeditions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `expeditions` ADD CONSTRAINT `expeditions_pet_id_pets_id_fk` FOREIGN KEY (`pet_id`) REFERENCES `pets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `visit_notes` ADD CONSTRAINT `visit_notes_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `visit_notes` ADD CONSTRAINT `visit_notes_visitor_id_users_id_fk` FOREIGN KEY (`visitor_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `diary_entries_user_idx` ON `diary_entries` (`user_id`,`day`);--> statement-breakpoint
CREATE INDEX `diary_facts_user_idx` ON `diary_facts` (`user_id`,`day`);--> statement-breakpoint
CREATE INDEX `expeditions_user_idx` ON `expeditions` (`user_id`,`claimed_at`);