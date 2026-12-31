import {
  boolean,
  datetime,
  double,
  index,
  int,
  mysqlTable,
  primaryKey,
  timestamp,
  tinyint,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  googleId: varchar("google_id", { length: 128 }).unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  avatarUrl: varchar("avatar_url", { length: 512 }),
  timezone: varchar("timezone", { length: 64 })
    .notNull()
    .default("America/Mexico_City"),
  sleepStartHour: tinyint("sleep_start_hour").notNull().default(22),
  sleepEndHour: tinyint("sleep_end_hour").notNull().default(7),
  shellTheme: varchar("shell_theme", { length: 32 }).notNull().default("sakura"),
  soundEnabled: boolean("sound_enabled").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const sessions = mysqlTable(
  "sessions",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: datetime("expires_at", { mode: "date" }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)]
);

export const pets = mysqlTable(
  "pets",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 40 }).notNull(),
    speciesId: varchar("species_id", { length: 40 }).notNull().default("egg"),
    stage: varchar("stage", { length: 20 }).notNull().default("egg"),
    status: varchar("status", { length: 20 }).notNull().default("alive"),
    hunger: double("hunger").notNull().default(85),
    happiness: double("happiness").notNull().default(85),
    hygiene: double("hygiene").notNull().default(100),
    energy: double("energy").notNull().default(100),
    health: double("health").notNull().default(100),
    poopCount: tinyint("poop_count").notNull().default(0),
    isSick: boolean("is_sick").notNull().default(false),
    sickSince: datetime("sick_since", { mode: "date" }),
    isSleeping: boolean("is_sleeping").notNull().default(false),
    lightsOff: boolean("lights_off").notNull().default(false),
    starvingSince: datetime("starving_since", { mode: "date" }),
    level: int("level").notNull().default(1),
    xp: int("xp").notNull().default(0),
    eggProgress: double("egg_progress").notNull().default(0),
    pendingEvolutionSpeciesId: varchar("pending_evolution_species_id", {
      length: 40,
    }),
    careMistakes: int("care_mistakes").notNull().default(0),
    mealsFed: int("meals_fed").notNull().default(0),
    snacksFed: int("snacks_fed").notNull().default(0),
    snackStreak: tinyint("snack_streak").notNull().default(0),
    gamesPlayed: int("games_played").notNull().default(0),
    gamesWon: int("games_won").notNull().default(0),
    poopsCleaned: int("poops_cleaned").notNull().default(0),
    medicinesGiven: int("medicines_given").notNull().default(0),
    careScoreSum: double("care_score_sum").notNull().default(100),
    careScoreTicks: int("care_score_ticks").notNull().default(1),
    bornAt: datetime("born_at", { mode: "date" }).notNull(),
    hatchedAt: datetime("hatched_at", { mode: "date" }),
    stageUpdatedAt: datetime("stage_updated_at", { mode: "date" }).notNull(),
    lastSimulatedAt: datetime("last_simulated_at", { mode: "date" }).notNull(),
    lastPoopAt: datetime("last_poop_at", { mode: "date" }).notNull(),
    pausedAt: datetime("paused_at", { mode: "date" }),
    totalPausedSeconds: int("total_paused_seconds").notNull().default(0),
    diedAt: datetime("died_at", { mode: "date" }),
    deathCause: varchar("death_cause", { length: 120 }),
  },
  (table) => [index("pets_user_status_idx").on(table.userId, table.status)]
);

export const bestiaryUnlocks = mysqlTable(
  "bestiary_unlocks",
  {
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    speciesId: varchar("species_id", { length: 40 }).notNull(),
    unlockedAt: datetime("unlocked_at", { mode: "date" }).notNull(),
    timesObtained: int("times_obtained").notNull().default(1),
  },
  (table) => [primaryKey({ columns: [table.userId, table.speciesId] })]
);

export const pushSubscriptions = mysqlTable(
  "push_subscriptions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: varchar("endpoint", { length: 512 }).notNull().unique(),
    p256dh: varchar("p256dh", { length: 255 }).notNull(),
    auth: varchar("auth", { length: 255 }).notNull(),
    userAgent: varchar("user_agent", { length: 255 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("push_sub_user_idx").on(table.userId)]
);

export const pushAlertLogs = mysqlTable(
  "push_alert_logs",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    petId: varchar("pet_id", { length: 36 })
      .notNull()
      .references(() => pets.id, { onDelete: "cascade" }),
    alertType: varchar("alert_type", { length: 32 }).notNull(),
    sentAt: datetime("sent_at", { mode: "date" }).notNull(),
  },
  (table) => [
    index("push_alert_lookup_idx").on(table.petId, table.alertType, table.sentAt),
  ]
);

export type UserRow = typeof users.$inferSelect;
export type PetRow = typeof pets.$inferSelect;
export type BestiaryUnlockRow = typeof bestiaryUnlocks.$inferSelect;
export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;
