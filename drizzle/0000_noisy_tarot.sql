CREATE TABLE `bestiary_unlocks` (
	`user_id` varchar(36) NOT NULL,
	`species_id` varchar(40) NOT NULL,
	`unlocked_at` datetime NOT NULL,
	`times_obtained` int NOT NULL DEFAULT 1,
	CONSTRAINT `bestiary_unlocks_user_id_species_id_pk` PRIMARY KEY(`user_id`,`species_id`)
);
--> statement-breakpoint
CREATE TABLE `pets` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`name` varchar(40) NOT NULL,
	`species_id` varchar(40) NOT NULL DEFAULT 'egg',
	`stage` varchar(20) NOT NULL DEFAULT 'egg',
	`status` varchar(20) NOT NULL DEFAULT 'alive',
	`hunger` double NOT NULL DEFAULT 85,
	`happiness` double NOT NULL DEFAULT 85,
	`hygiene` double NOT NULL DEFAULT 100,
	`energy` double NOT NULL DEFAULT 100,
	`health` double NOT NULL DEFAULT 100,
	`poop_count` tinyint NOT NULL DEFAULT 0,
	`is_sick` boolean NOT NULL DEFAULT false,
	`sick_since` datetime,
	`is_sleeping` boolean NOT NULL DEFAULT false,
	`lights_off` boolean NOT NULL DEFAULT false,
	`starving_since` datetime,
	`level` int NOT NULL DEFAULT 1,
	`xp` int NOT NULL DEFAULT 0,
	`egg_progress` double NOT NULL DEFAULT 0,
	`pending_evolution_species_id` varchar(40),
	`care_mistakes` int NOT NULL DEFAULT 0,
	`meals_fed` int NOT NULL DEFAULT 0,
	`snacks_fed` int NOT NULL DEFAULT 0,
	`games_played` int NOT NULL DEFAULT 0,
	`games_won` int NOT NULL DEFAULT 0,
	`poops_cleaned` int NOT NULL DEFAULT 0,
	`medicines_given` int NOT NULL DEFAULT 0,
	`care_score_sum` double NOT NULL DEFAULT 100,
	`care_score_ticks` int NOT NULL DEFAULT 1,
	`born_at` datetime NOT NULL,
	`hatched_at` datetime,
	`stage_updated_at` datetime NOT NULL,
	`last_simulated_at` datetime NOT NULL,
	`last_poop_at` datetime NOT NULL,
	`paused_at` datetime,
	`total_paused_seconds` int NOT NULL DEFAULT 0,
	`died_at` datetime,
	`death_cause` varchar(120),
	CONSTRAINT `pets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `push_alert_logs` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`pet_id` varchar(36) NOT NULL,
	`alert_type` varchar(32) NOT NULL,
	`sent_at` datetime NOT NULL,
	CONSTRAINT `push_alert_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `push_subscriptions` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`endpoint` varchar(512) NOT NULL,
	`p256dh` varchar(255) NOT NULL,
	`auth` varchar(255) NOT NULL,
	`user_agent` varchar(255),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `push_subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `push_subscriptions_endpoint_unique` UNIQUE(`endpoint`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` varchar(64) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`expires_at` datetime NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(36) NOT NULL,
	`google_id` varchar(128),
	`email` varchar(255) NOT NULL,
	`name` varchar(120) NOT NULL,
	`avatar_url` varchar(512),
	`timezone` varchar(64) NOT NULL DEFAULT 'America/Mexico_City',
	`sleep_start_hour` tinyint NOT NULL DEFAULT 22,
	`sleep_end_hour` tinyint NOT NULL DEFAULT 7,
	`shell_theme` varchar(32) NOT NULL DEFAULT 'sakura',
	`sound_enabled` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_google_id_unique` UNIQUE(`google_id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `bestiary_unlocks` ADD CONSTRAINT `bestiary_unlocks_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `pets` ADD CONSTRAINT `pets_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `push_alert_logs` ADD CONSTRAINT `push_alert_logs_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `push_alert_logs` ADD CONSTRAINT `push_alert_logs_pet_id_pets_id_fk` FOREIGN KEY (`pet_id`) REFERENCES `pets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `push_subscriptions` ADD CONSTRAINT `push_subscriptions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `pets_user_status_idx` ON `pets` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `push_alert_lookup_idx` ON `push_alert_logs` (`pet_id`,`alert_type`,`sent_at`);--> statement-breakpoint
CREATE INDEX `push_sub_user_idx` ON `push_subscriptions` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);