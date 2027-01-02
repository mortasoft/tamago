import {
  customType,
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
  difficulty: varchar("difficulty", { length: 16 }).notNull().default("normal"),
  coins: int("coins").notNull().default(40),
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
    overfeedCount: tinyint("overfeed_count").notNull().default(0),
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
    stageActiveMinutes: int("stage_active_minutes").notNull().default(0),
    extremeMinutes: int("extreme_minutes").notNull().default(0),
    // Cómo estaba la última vez que el jugador la vio (JSON). Solo lo usa el resumen al volver.
    seen: varchar("seen", { length: 255 }),
    bond: double("bond").notNull().default(0),
    bondToday: double("bond_today").notNull().default(0),
    bondDay: varchar("bond_day", { length: 10 }).notNull().default(""),
    // Vacío en mascotas anteriores: su carácter sale del id al leerlas.
    trait: varchar("trait", { length: 20 }).notNull().default(""),
    favoriteFood: varchar("favorite_food", { length: 40 }).notNull().default(""),
    dislikedFood: varchar("disliked_food", { length: 40 }).notNull().default(""),
    favoriteIsland: varchar("favorite_island", { length: 20 }).notNull().default(""),
    discoveries: varchar("discoveries", { length: 80 }).notNull().default(""),
    palette: varchar("palette", { length: 20 }).notNull().default("normal"),
    island: varchar("island", { length: 20 }),
    lastTravelAt: datetime("last_travel_at", { mode: "date" }),
    travelStreak: tinyint("travel_streak").notNull().default(0),
    hat: varchar("hat", { length: 40 }),
    // Va antes que eggs_laid: al guardar se comparan los dos (ver persistPetState).
    nestEgg: boolean("nest_egg").notNull().default(false),
    eggsLaid: tinyint("eggs_laid").notNull().default(0),
    lastEggMinutes: int("last_egg_minutes").notNull().default(0),
    generation: int("generation").notNull().default(1),
    parentName: varchar("parent_name", { length: 40 }),
    graduatedAt: datetime("graduated_at", { mode: "date" }),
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

const ownerId = () =>
  varchar("user_id", { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const inventoryItems = mysqlTable(
  "inventory_items",
  {
    userId: ownerId(),
    itemId: varchar("item_id", { length: 40 }).notNull(),
    qty: int("qty").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.userId, table.itemId] })]
);

/** Huevos guardados. Los genes vacíos se deciden al empezar a incubar. */
export const storedEggs = mysqlTable(
  "stored_eggs",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: ownerId(),
    speciesId: varchar("species_id", { length: 40 }).notNull(),
    palette: varchar("palette", { length: 20 }).notNull().default("normal"),
    trait: varchar("trait", { length: 20 }),
    favoriteFood: varchar("favorite_food", { length: 40 }),
    favoriteIsland: varchar("favorite_island", { length: 20 }),
    origin: varchar("origin", { length: 20 }).notNull(),
    parentName: varchar("parent_name", { length: 40 }),
    generation: int("generation").notNull().default(1),
    createdAt: datetime("created_at", { mode: "date" }).notNull(),
  },
  (table) => [index("stored_eggs_user_idx").on(table.userId, table.createdAt)]
);

export const islandDecor = mysqlTable(
  "island_decor",
  {
    userId: ownerId(),
    island: varchar("island", { length: 20 }).notNull(),
    slot: tinyint("slot").notNull(),
    itemId: varchar("item_id", { length: 40 }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.island, table.slot] })]
);

/** Contadores de por vida ("feed") y del día ("d:2026-12-31:feed"). */
export const userCounters = mysqlTable(
  "user_counters",
  {
    userId: ownerId(),
    key: varchar("counter_key", { length: 60 }).notNull(),
    value: int("value").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.userId, table.key] })]
);

/** Premios ya cobrados. La clave única impide cobrar dos veces. */
export const userClaims = mysqlTable(
  "user_claims",
  {
    userId: ownerId(),
    key: varchar("claim_key", { length: 60 }).notNull(),
    claimedAt: datetime("claimed_at", { mode: "date" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.key] })]
);

const mediumblob = customType<{ data: Buffer }>({ dataType: () => "mediumblob" });

export const albumEntries = mysqlTable(
  "album_entries",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: ownerId(),
    kind: varchar("kind", { length: 20 }).notNull(),
    petName: varchar("pet_name", { length: 40 }).notNull(),
    speciesId: varchar("species_id", { length: 40 }).notNull(),
    palette: varchar("palette", { length: 20 }).notNull().default("normal"),
    createdAt: datetime("created_at", { mode: "date" }).notNull(),
    imageType: varchar("image_type", { length: 20 }),
    image: mediumblob("image"),
    // Solo en las postales: desde dónde la mandó.
    island: varchar("island", { length: 20 }),
  },
  (table) => [index("album_user_idx").on(table.userId, table.createdAt)]
);

/** Lo vivido hoy por cada mascota. Al escribir la página del diario se borra. */
export const diaryFacts = mysqlTable(
  "diary_facts",
  {
    petId: varchar("pet_id", { length: 36 })
      .notNull()
      .references(() => pets.id, { onDelete: "cascade" }),
    day: varchar("day", { length: 10 }).notNull(),
    kind: varchar("kind", { length: 20 }).notNull(),
    detail: varchar("detail", { length: 60 }).notNull().default(""),
    userId: ownerId(),
    count: int("count").notNull().default(1),
    stage: varchar("stage", { length: 20 }).notNull(),
    speciesId: varchar("species_id", { length: 40 }).notNull(),
    at: datetime("at", { mode: "date" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.petId, table.day, table.kind, table.detail] }), index("diary_facts_user_idx").on(table.userId, table.day)]
);

export const diaryEntries = mysqlTable(
  "diary_entries",
  {
    petId: varchar("pet_id", { length: 36 })
      .notNull()
      .references(() => pets.id, { onDelete: "cascade" }),
    day: varchar("day", { length: 10 }).notNull(),
    userId: ownerId(),
    stage: varchar("stage", { length: 20 }).notNull(),
    speciesId: varchar("species_id", { length: 40 }).notNull(),
    text: varchar("text", { length: 800 }).notNull(),
    readAt: datetime("read_at", { mode: "date" }),
  },
  (table) => [primaryKey({ columns: [table.petId, table.day] }), index("diary_entries_user_idx").on(table.userId, table.day)]
);

export const expeditions = mysqlTable(
  "expeditions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: ownerId(),
    petId: varchar("pet_id", { length: 36 })
      .notNull()
      .references(() => pets.id, { onDelete: "cascade" }),
    island: varchar("island", { length: 20 }).notNull(),
    startedAt: datetime("started_at", { mode: "date" }).notNull(),
    returnsAt: datetime("returns_at", { mode: "date" }).notNull(),
    notifiedAt: datetime("notified_at", { mode: "date" }),
    claimedAt: datetime("claimed_at", { mode: "date" }),
  },
  (table) => [index("expeditions_user_idx").on(table.userId, table.claimedAt)]
);

/** Mensajes de las visitas. La clave deja uno al día por visitante. */
export const visitNotes = mysqlTable(
  "visit_notes",
  {
    userId: ownerId(),
    visitorId: varchar("visitor_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    day: varchar("day", { length: 10 }).notNull(),
    note: varchar("note", { length: 20 }).notNull(),
    // Con quién vino, tal como era ese día.
    petName: varchar("pet_name", { length: 40 }),
    speciesId: varchar("species_id", { length: 40 }),
    palette: varchar("palette", { length: 20 }).notNull().default("normal"),
    createdAt: datetime("created_at", { mode: "date" }).notNull(),
    seenAt: datetime("seen_at", { mode: "date" }),
  },
  (table) => [primaryKey({ columns: [table.userId, table.visitorId, table.day] })]
);

export const userTreasures = mysqlTable(
  "user_treasures",
  {
    userId: ownerId(),
    treasureId: varchar("treasure_id", { length: 40 }).notNull(),
    count: int("count").notNull().default(1),
    firstFoundAt: datetime("first_found_at", { mode: "date" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.treasureId] })]
);

export const userWishes = mysqlTable("user_wishes", {
  userId: ownerId().primaryKey(),
  day: varchar("day", { length: 10 }).notNull().default(""),
  completedToday: tinyint("completed_today").notNull().default(0),
  activeKind: varchar("active_kind", { length: 24 }),
  activeTarget: varchar("active_target", { length: 40 }),
  activeLabel: varchar("active_label", { length: 120 }),
  nextWishAt: datetime("next_wish_at", { mode: "date" }),
  streak: int("streak").notNull().default(0),
  lastStreakDay: varchar("last_streak_day", { length: 10 }),
  daycareProtected: boolean("daycare_protected").notNull().default(false),
});

export type UserRow = typeof users.$inferSelect;
export type StoredEggRow = typeof storedEggs.$inferSelect;
export type PetRow = typeof pets.$inferSelect;
export type BestiaryUnlockRow = typeof bestiaryUnlocks.$inferSelect;
export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;
