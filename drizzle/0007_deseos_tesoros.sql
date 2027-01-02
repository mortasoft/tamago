CREATE TABLE `user_treasures` (
	`user_id` varchar(36) NOT NULL,
	`treasure_id` varchar(40) NOT NULL,
	`count` int NOT NULL DEFAULT 1,
	`first_found_at` datetime NOT NULL,
	CONSTRAINT `user_treasures_user_id_treasure_id_pk` PRIMARY KEY(`user_id`,`treasure_id`),
	CONSTRAINT `user_treasures_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action
);--> statement-breakpoint
CREATE TABLE `user_wishes` (
	`user_id` varchar(36) NOT NULL,
	`day` varchar(10) NOT NULL DEFAULT '',
	`completed_today` tinyint NOT NULL DEFAULT 0,
	`active_kind` varchar(24),
	`active_target` varchar(40),
	`active_label` varchar(120),
	`next_wish_at` datetime,
	`streak` int NOT NULL DEFAULT 0,
	`last_streak_day` varchar(10),
	`daycare_protected` boolean NOT NULL DEFAULT false,
	CONSTRAINT `user_wishes_user_id` PRIMARY KEY(`user_id`),
	CONSTRAINT `user_wishes_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action
);
