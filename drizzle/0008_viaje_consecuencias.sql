ALTER TABLE `pets` ADD `last_travel_at` datetime;--> statement-breakpoint
ALTER TABLE `pets` ADD `travel_streak` tinyint NOT NULL DEFAULT 0;
