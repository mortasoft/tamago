import { dayKey, getWeather, type Weather } from "./calendar";
import { ITEMS_BY_ID } from "./items";
import { DIFFICULTIES, paceOf, type Difficulty } from "./pace";
import { addBond, canGraduate, canLayEgg } from "./lifecycle";
import { TRAITS, type DiscoveryId } from "./personality";
import {
  getHomeIsland,
  ISLAND_HARSH_DRAIN_MULT,
  ISLAND_RAIN_HYGIENE_DRAIN,
  isHarshIsland,
  previewTravel,
  TRAVEL_SICK_HEALTH,
} from "./travel";
import { practiceGain, talentFor, TRICK_ENERGY, TRICK_GOAL, TRICKS, type TrickId } from "./tricks";
import { isRainyWeather } from "./weather-effects";
import { isIsland } from "@/lib/world/island-list";
import { getBabySpeciesForEgg, getSpecies } from "./species";
import type {
  AlertType,
  IslandGameType,
  LineageId,
  MiniGameType,
  PetState,
  Stage,
  UserSettings,
} from "./types";

const TICK_MINUTES = 5;
const TICK_SECONDS = TICK_MINUTES * 60;
const TICK_HOURS = TICK_MINUTES / 60;
const MAX_TICKS_PER_SIMULATION = 4032; // 14 días en ticks de 5 min
const EGG_PASSIVE_SECONDS = 90; // ~1.5 min para eclosionar sin tocar
const POOP_INTERVAL_MINUTES = 210; // cada 3.5 h despierta, a ritmo normal
/** Con tantas cacas enferma. Es también el máximo que se acumula. */
export const SICK_POOPS = 4;
const SICK_HYGIENE = 12;
const SICK_STARVING_HOURS = 3;
/** Por debajo está demasiado triste para comer. */
export const TOO_SAD = 10;
/** Por debajo cae dormida ella sola. */
const EXHAUSTED = 5;
/** Por debajo su vida corre peligro. */
export const DANGER_HEALTH = 30;
export const FULL_THRESHOLD = 98;
export const MAX_SNACK_STREAK = 3;
export const OVERFEED_RESET_HUNGER = 85;
export const OVERFEED_PENALTY = { health: 25, happiness: 25, bond: 6 } as const;
/** Por debajo de esta energía no quiere jugar. */
export const MIN_PLAY_ENERGY = 10;

export const STAGE_EVOLUTION_REQUIREMENTS: Record<
  Exclude<Stage, "egg" | "adult">,
  { minHours: number; minLevel: number }
> = {
  baby: { minHours: 3, minLevel: 3 },
  child: { minHours: 12, minLevel: 6 },
  teen: { minHours: 24, minLevel: 10 },
};

export function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

export function roundStat(value: number): number {
  return Math.round(value * 100) / 100;
}

export function xpForNextLevel(level: number): number {
  return Math.floor(60 * Math.pow(Math.max(1, level), 1.35));
}

export function addXp(pet: PetState, amount: number): PetState {
  if (amount <= 0) return pet;
  let xp = pet.xp + Math.round(amount);
  let level = pet.level;
  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
  }
  return { ...pet, xp, level };
}

export function clonePet(pet: PetState): PetState {
  return {
    ...pet,
    discoveries: [...pet.discoveries],
    graduatedAt: pet.graduatedAt ? new Date(pet.graduatedAt) : null,
    bornAt: new Date(pet.bornAt),
    hatchedAt: pet.hatchedAt ? new Date(pet.hatchedAt) : null,
    stageUpdatedAt: new Date(pet.stageUpdatedAt),
    lastSimulatedAt: new Date(pet.lastSimulatedAt),
    lastPoopAt: new Date(pet.lastPoopAt),
    sickSince: pet.sickSince ? new Date(pet.sickSince) : null,
    starvingSince: pet.starvingSince ? new Date(pet.starvingSince) : null,
    pausedAt: pet.pausedAt ? new Date(pet.pausedAt) : null,
    diedAt: pet.diedAt ? new Date(pet.diedAt) : null,
    lastTravelAt: pet.lastTravelAt ? new Date(pet.lastTravelAt) : null,
  };
}

export function getLocalHour(date: Date, timezone: string): number {
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const hourStr = parts.find((p) => p.type === "hour")?.value ?? "12";
    const hour = Number.parseInt(hourStr, 10);
    return Number.isNaN(hour) ? date.getUTCHours() : hour % 24;
  } catch {
    return date.getUTCHours();
  }
}

export function isInNightSchedule(
  date: Date,
  timezone: string,
  sleepStartHour: number,
  sleepEndHour: number
): boolean {
  const start = ((Math.floor(sleepStartHour) % 24) + 24) % 24;
  const end = ((Math.floor(sleepEndHour) % 24) + 24) % 24;
  if (start === end) return false;
  const hour = getLocalHour(date, timezone);
  if (start < end) {
    return hour >= start && hour < end;
  }
  return hour >= start || hour < end;
}

export function getCareAverage(pet: PetState): number {
  if (pet.careScoreTicks <= 0) return 100;
  return clamp(pet.careScoreSum / pet.careScoreTicks);
}

export type PetStyle = "playful" | "glutton" | "balanced";
export type CareTier = "excellent" | "normal" | "poor";

export function getPetStyle(pet: PetState): PetStyle {
  const playScore = pet.gamesPlayed * 1.6 + pet.gamesWon * 0.4;
  const gluttonScore = pet.snacksFed * 1.8;
  const balanceScore = Math.max(2, pet.mealsFed + pet.poopsCleaned * 0.5);

  if (playScore >= 4 && playScore >= gluttonScore * 1.15 && playScore >= balanceScore * 0.55) {
    return "playful";
  }
  if (gluttonScore >= 4 && gluttonScore > playScore * 1.1) {
    return "glutton";
  }
  return "balanced";
}

export function getCareTier(pet: PetState): CareTier {
  const avg = getCareAverage(pet);
  if (pet.careMistakes <= 1 && avg >= 76) return "excellent";
  if (pet.careMistakes >= 4 || avg < 52) return "poor";
  return "normal";
}

export function computeNextEvolution(
  pet: PetState,
  activeStageHours: number
): string | null {
  if (pet.stage === "egg" || pet.stage === "adult") return null;
  if (pet.status !== "alive") return null;

  const req = STAGE_EVOLUTION_REQUIREMENTS[pet.stage];
  if (activeStageHours < req.minHours || pet.level < req.minLevel) {
    return null;
  }

  return nextSpeciesFor(
    getSpecies(pet.speciesId).lineage,
    pet.stage,
    getCareTier(pet),
    getPetStyle(pet),
    pet.poopsCleaned >= pet.mealsFed
  );
}

/** En qué se convierte según cómo se la cuida. `tidy`: se ha limpiado tanto como alimentado. */
export function nextSpeciesFor(
  lineage: LineageId,
  stage: "baby" | "child" | "teen",
  care: CareTier,
  style: PetStyle,
  tidy: boolean
): string {
  if (lineage === "aves") {
    if (stage === "baby") return care === "poor" ? "polluelo" : "pato";
    if (stage === "child") return style === "playful" ? "halcon" : "gallina";
    if (care === "excellent" && style === "playful") return "gallo_rey";
    if (care === "excellent") return "pavo_real";
    return "pinguino";
  }

  if (lineage === "conejos") {
    if (stage === "baby") return care === "poor" ? "conejo_lop" : "conejo_miel";
    if (stage === "child") return style === "playful" ? "liebre" : "conejo_nieve";
    if (care === "excellent") return "conejo_luna";
    if (style === "glutton" || (care === "normal" && style === "balanced")) {
      return "conejo_zanahoria";
    }
    return "conejo_bosque";
  }

  if (lineage === "roedores") {
    if (stage === "baby") return care === "poor" ? "raton_pillo" : "hamster";
    if (stage === "child") return style === "playful" ? "ardilla" : "erizo";
    if (care === "excellent") return "capibara";
    if (style === "glutton" || (care === "normal" && style === "balanced")) {
      return "raton_queso";
    }
    return "chinchilla";
  }

  if (lineage === "cachorros") {
    if (stage === "baby") return care === "poor" ? "gatito_michi" : "perrito_shiba";
    if (stage === "child") return style === "playful" ? "corgi" : "gatito_calico";
    if (care === "excellent" && style === "playful") return "lobo_nieve";
    if (care === "excellent" || style === "glutton") return "panda_oso";
    return "tigre_mini";
  }

  if (lineage === "dragones") {
    if (stage === "baby") return care === "poor" ? "draco_escama" : "draco_brasa";
    if (stage === "child") return style === "playful" ? "wyvern" : "draco_jade";
    if (care === "excellent" && style === "playful") return "dragon_rubi";
    if (care === "excellent") return "dragon_celeste";
    return "dragon_obsidiana";
  }

  if (lineage === "hadas") {
    if (stage === "baby") return care === "poor" ? "duendecillo" : "petalo";
    if (stage === "child") return style === "playful" ? "silfide" : "hada_rocio";
    if (care === "excellent") return "reina_hada";
    if (style === "glutton" || (care === "normal" && style === "balanced")) {
      return "hada_aurora";
    }
    return "hada_musgo";
  }

  if (lineage === "pelea") {
    if (stage === "baby") return care === "poor" ? "boxin" : "karatekin";
    if (stage === "child") return style === "playful" ? "ninjato" : "sumoko";
    if (care === "excellent" && style === "playful") return "maestro_zen";
    if (care === "excellent" || style === "glutton") return "campeon_ring";
    return "luchador_tigre";
  }

  if (lineage === "fantasma") {
    if (stage === "baby") return care === "poor" ? "espectrin" : "linternin";
    if (stage === "child") return style === "playful" ? "polter" : "velita";
    if (care === "excellent") return "rey_espectro";
    if (style === "glutton" || (care === "normal" && style === "balanced")) {
      return "dama_niebla";
    }
    return "calabazo";
  }

  // Línea clásica / fantasía (16 especies)
  if (stage === "baby") {
    if (care === "excellent") return "lumi";
    if (care === "poor") return "grum";
    return "moko";
  }

  if (stage === "child") {
    if (care === "poor") return "umbra";
    if (style === "playful") return "chispa";
    if (style === "glutton") return "bubu";
    return "nubea";
  }

  // teen → adult (8 especies adultas accesibles según cuidado + estilo)
  if (care === "excellent") {
    if (style === "playful") return "drako";
    if (style === "glutton") return "slime_rey";
    // balanced excelente: alterna entre axol y nimbo según si es de nivel alto/higiene o meals
    return tidy ? "axol" : "nimbo";
  }

  if (care === "normal") {
    if (style === "playful") return "ignis";
    if (style === "glutton") return "slime_rey";
    return "buhos";
  }

  // care === "poor"
  if (style === "playful" || style === "glutton") return "mapache";
  return "sombro";
}

/** Horas vividas en esta etapa. La Guardería no cuenta. */
export function getActiveStageHours(pet: PetState): number {
  return pet.stageActiveMinutes / 60;
}

export function discover(pet: PetState, what: DiscoveryId): PetState {
  return pet.discoveries.includes(what) ? pet : { ...pet, discoveries: [...pet.discoveries, what] };
}

export function simulatePet(
  input: PetState,
  settings: Pick<UserSettings, "timezone" | "sleepStartHour" | "sleepEndHour"> & { difficulty?: Difficulty },
  now: Date
): PetState {
  const pet = clonePet(input);

  if (pet.status === "dead" || pet.status === "graduated") {
    return pet;
  }

  const elapsedMs = now.getTime() - pet.lastSimulatedAt.getTime();
  if (elapsedMs <= 0) {
    return pet;
  }

  const elapsedSeconds = elapsedMs / 1000;

  if (pet.status === "paused") {
    pet.totalPausedSeconds += Math.floor(elapsedSeconds);
    pet.lastSimulatedAt = new Date(now);
    return pet;
  }

  // Etapa de huevo: incubación rápida (~90s pasivo)
  if (pet.stage === "egg") {
    const progressGain = (elapsedSeconds / EGG_PASSIVE_SECONDS) * 100;
    pet.eggProgress = roundStat(clamp(pet.eggProgress + progressGain, 0, 100));
    pet.lastSimulatedAt = new Date(now);
    return pet;
  }

  const totalTicks = Math.min(
    MAX_TICKS_PER_SIMULATION,
    Math.floor(elapsedSeconds / TICK_SECONDS)
  );

  if (totalTicks <= 0) {
    return pet;
  }

  const trait = TRAITS[pet.trait];
  const difficulty = settings.difficulty ?? "normal";
  const pace = paceOf(pet.stage, difficulty);
  const { harm } = DIFFICULTIES[difficulty];
  const poopEveryMs = (POOP_INTERVAL_MINUTES * 60_000) / pace;
  const atHome = pet.island !== null && pet.island === pet.favoriteIsland ? 0.75 : 1;
  const activeIsland = pet.island ?? getHomeIsland(pet.speciesId);
  const isHomeOrFavIsland = activeIsland === getHomeIsland(pet.speciesId) || activeIsland === pet.favoriteIsland;
  const harshMult = !isHomeOrFavIsland && isHarshIsland(activeIsland) ? ISLAND_HARSH_DRAIN_MULT : 1;
  let cachedRainDay = "";
  let cachedRaining = false;
  let tickTimeMs = pet.lastSimulatedAt.getTime();
  let lastPoopMs = pet.lastPoopAt.getTime();

  for (let i = 0; i < totalTicks; i += 1) {
    tickTimeMs += TICK_SECONDS * 1000;
    const tickDate = new Date(tickTimeMs);
    pet.stageActiveMinutes += TICK_MINUTES;
    pet.extremeMinutes = difficulty === "extremo" ? pet.extremeMinutes + TICK_MINUTES : 0;

    const nightSleep = isInNightSchedule(
      tickDate,
      settings.timezone,
      settings.sleepStartHour,
      settings.sleepEndHour
    );

    // Si es horario nocturno, duerme automáticamente y no muere mientras duermes
    if (nightSleep) {
      pet.isSleeping = true;
      pet.snackStreak = 0;
      pet.energy = clamp(pet.energy + 12 * TICK_HOURS);
      // En sueño nocturno el hambre baja suavemente y se frena en 25 para proteger al jugador
      if (pet.hunger > 25) {
        pet.hunger = clamp(pet.hunger - 1.5 * TICK_HOURS, 25, 100);
      }
      // De noche no pasa hambre extrema: el reloj del ayuno se detiene.
      if (pet.starvingSince) pet.starvingSince = new Date(pet.starvingSince.getTime() + TICK_SECONDS * 1000);
      // Pausa acumulación de caca durante la noche
      lastPoopMs += TICK_SECONDS * 1000;
      continue;
    }

    // Siesta diurna voluntaria (lightsOff === true fuera del horario nocturno)
    if (pet.lightsOff) {
      pet.isSleeping = true;
      pet.snackStreak = 0;
      pet.energy = clamp(pet.energy + 22 * trait.energy * TICK_HOURS);
      pet.hunger = clamp(pet.hunger - 2.5 * TICK_HOURS);
      if (pet.energy >= 100) {
        pet.lightsOff = false;
        pet.isSleeping = false;
      }
      lastPoopMs += TICK_SECONDS * 1000;
      continue;
    }

    // Despierto
    pet.isSleeping = false;
    pet.hunger = clamp(pet.hunger - 6.5 * trait.hunger * pace * harshMult * TICK_HOURS);
    const extraUnhappy = pet.poopCount >= 2 || pet.isSick ? 3.5 : 0;
    pet.happiness = clamp(pet.happiness - (5.5 * trait.happiness * pace * atHome + extraUnhappy) * TICK_HOURS);
    pet.energy = clamp(pet.energy - 5.5 * trait.energy * pace * harshMult * TICK_HOURS);
    if (!isHomeOrFavIsland) {
      const tickDay = dayKey(tickDate, settings.timezone);
      if (tickDay !== cachedRainDay) {
        cachedRainDay = tickDay;
        cachedRaining = isRainyWeather(getWeather(tickDay, activeIsland));
      }
      if (cachedRaining) {
        pet.hygiene = clamp(pet.hygiene - ISLAND_RAIN_HYGIENE_DRAIN * TICK_HOURS);
      }
    }
    // Agotada se echa una siesta sin que nadie se lo diga. Enferma o con mucha hambre no consigue dormir.
    if (pet.energy <= EXHAUSTED && !pet.isSick && pet.hunger > 10) {
      pet.lightsOff = true;
      pet.isSleeping = true;
    }
    // Una mascota triste o hambrienta se aleja poco a poco.
    if (pet.happiness < 20 || pet.hunger <= 10) pet.bond = clamp(pet.bond - TICK_HOURS);

    // Cacas mientras está despierta
    if (tickTimeMs - lastPoopMs >= poopEveryMs) {
      lastPoopMs = tickTimeMs;
      if (pet.poopCount < SICK_POOPS) {
        pet.poopCount += 1;
        pet.hygiene = clamp(pet.hygiene - 12);
      }
    }

    // Deterioro gradual de higiene según cacas presentes
    if (pet.poopCount > 0) {
      pet.hygiene = clamp(pet.hygiene - 1.5 * pet.poopCount * TICK_HOURS);
    }

    // Seguimiento de hambre extrema
    if (pet.hunger <= 10) {
      if (!pet.starvingSince) {
        pet.starvingSince = new Date(tickDate);
      }
    } else {
      pet.starvingSince = null;
    }

    // Enferma si está muy sucia, rodeada de cacas o lleva horas sin comer
    const starvingHours = pet.starvingSince
      ? (tickDate.getTime() - pet.starvingSince.getTime()) / 3_600_000
      : 0;

    if (
      !pet.isSick &&
      (pet.hygiene <= SICK_HYGIENE || pet.poopCount >= SICK_POOPS || starvingHours >= SICK_STARVING_HOURS)
    ) {
      pet.isSick = true;
      pet.sickSince = new Date(tickDate);
      pet.careMistakes += 1;
      pet.bond = clamp(pet.bond - 6);
    }

    // Regeneración o caída de salud
    if (
      !pet.isSick &&
      pet.hunger > 40 &&
      pet.hygiene > 50 &&
      pet.energy > 20
    ) {
      // Triste se recupera peor.
      pet.health = clamp(pet.health + (pet.happiness < 20 ? 1 : 3) * TICK_HOURS);
    } else {
      let healthDrain = 0;
      if (pet.isSick) {
        healthDrain += pet.hunger <= 10 || pet.poopCount >= SICK_POOPS ? 7 : 5;
      } else if (pet.hunger === 0) {
        healthDrain += 8;
      } else if (pet.hygiene <= 10) {
        healthDrain += 2.5;
      }
      if (healthDrain > 0) {
        pet.health = clamp(pet.health - healthDrain * harm * TICK_HOURS);
      }
    }

    // Promedio de cuidado
    const tickCareScore =
      pet.hunger * 0.28 +
      pet.happiness * 0.24 +
      pet.hygiene * 0.24 +
      pet.health * 0.24;
    pet.careScoreSum += tickCareScore;
    pet.careScoreTicks += 1;

    // Comprobar muerte
    if (pet.health <= 0) {
      pet.status = "dead";
      pet.diedAt = new Date(tickDate);
      if (pet.isSick && pet.sickSince) {
        pet.deathCause = "Enfermedad sin tratar";
      } else if (pet.hunger === 0) {
        pet.deathCause = "Hambre extrema prolongada";
      } else {
        pet.deathCause = "Salud agotada por descuido";
      }
      pet.lastSimulatedAt = new Date(tickDate);
      pet.lastPoopAt = new Date(lastPoopMs);
      break;
    }
  }

  pet.hunger = roundStat(pet.hunger);
  pet.happiness = roundStat(pet.happiness);
  pet.hygiene = roundStat(pet.hygiene);
  pet.energy = roundStat(pet.energy);
  pet.health = roundStat(pet.health);
  pet.careScoreSum = roundStat(pet.careScoreSum);
  pet.bond = roundStat(pet.bond);
  if (pet.hunger < OVERFEED_RESET_HUNGER) {
    pet.overfeedCount = 0;
  }

  if (pet.status !== "dead") {
    pet.lastSimulatedAt = new Date(tickTimeMs);
    pet.lastPoopAt = new Date(lastPoopMs);

    if (canLayEgg(pet)) {
      pet.nestEgg = true;
      pet.eggsLaid += 1;
      pet.lastEggMinutes = pet.stageActiveMinutes;
    }

    if (!pet.pendingEvolutionSpeciesId) {
      const nextSpecies = computeNextEvolution(
        pet,
        getActiveStageHours(pet)
      );
      if (nextSpecies) {
        pet.pendingEvolutionSpeciesId = nextSpecies;
      }
    }
  }

  return pet;
}

export interface ActionResult {
  pet: PetState;
  message: string;
  ok: boolean;
  unlockedSpeciesId?: string;
  overfed?: "warn" | "sick";
}

function applyOverfeed(pet: PetState, now: Date): ActionResult {
  if (pet.isSick) {
    return {
      pet,
      ok: false,
      message: `${pet.name} está empachada y necesita medicina.`,
    };
  }
  if (pet.overfeedCount === 0) {
    pet.overfeedCount = 1;
    return {
      pet,
      ok: true,
      overfed: "warn",
      message: `¡${pet.name} ya está muy llena! Si insistes se va a empachar.`,
    };
  }
  pet.overfeedCount += 1;
  pet.isSick = true;
  pet.sickSince = new Date(now);
  pet.careMistakes += 1;
  pet.health = roundStat(clamp(pet.health - OVERFEED_PENALTY.health));
  pet.happiness = roundStat(clamp(pet.happiness - OVERFEED_PENALTY.happiness));
  pet.bond = roundStat(clamp(pet.bond - OVERFEED_PENALTY.bond));
  return {
    pet,
    ok: true,
    overfed: "sick",
    message: `¡${pet.name} se empachó por comer de más y se enfermó! Necesita medicina.`,
  };
}

export function applyWarmEgg(input: PetState, now: Date): ActionResult {
  const pet = clonePet(input);
  if (pet.status !== "alive" || pet.stage !== "egg") {
    return { pet, ok: false, message: "Solo puedes dar calor al huevo." };
  }
  pet.eggProgress = roundStat(clamp(pet.eggProgress + 20, 0, 100));
  pet.lastSimulatedAt = new Date(now);
  return {
    pet,
    ok: true,
    message:
      pet.eggProgress >= 100
        ? "¡El huevo se está agrietando! Pulsa Eclosionar."
        : "¡Le diste calorcito al huevo!",
  };
}

export function applyHatchEgg(input: PetState, now: Date): ActionResult {
  const pet = clonePet(input);
  if (pet.status !== "alive" || pet.stage !== "egg") {
    return { pet, ok: false, message: "Esta mascota ya nació." };
  }
  if (pet.eggProgress < 100) {
    return {
      pet,
      ok: false,
      message: "El huevo aún no está listo. Dale calor.",
    };
  }
  const babyId = getBabySpeciesForEgg(pet.speciesId);
  const babyName = getSpecies(babyId).name;
  pet.stage = "baby";
  pet.speciesId = babyId;
  pet.eggProgress = 100;
  pet.hatchedAt = new Date(now);
  pet.stageUpdatedAt = new Date(now);
  pet.stageActiveMinutes = 0;
  pet.lastPoopAt = new Date(now);
  pet.lastSimulatedAt = new Date(now);
  pet.hunger = 85;
  pet.happiness = 90;
  pet.hygiene = 100;
  pet.energy = 100;
  pet.health = 100;
  pet.overfeedCount = 0;
  return {
    pet,
    ok: true,
    message: `¡${pet.name} ha nacido como ${babyName}!`,
    unlockedSpeciesId: babyId,
  };
}

export function applyFeed(
  input: PetState,
  kind: "meal" | "snack",
  now: Date
): ActionResult {
  let pet = clonePet(input);
  if (pet.status !== "alive" || pet.stage === "egg") {
    return { pet, ok: false, message: "Ahora mismo no puede comer." };
  }
  if (pet.isSleeping) {
    return { pet, ok: false, message: "Shh... está durmiendo." };
  }
  if (pet.hunger >= FULL_THRESHOLD) {
    return applyOverfeed(pet, now);
  }

  if (kind === "meal") {
    if (pet.happiness < TOO_SAD) {
      return {
        pet,
        ok: false,
        message: `${pet.name} está demasiado triste para comer. Juega, hazle mimos o dale un snack.`,
      };
    }
    pet.hunger = roundStat(clamp(pet.hunger + 28));
    pet.happiness = roundStat(clamp(pet.happiness + 4));
    pet.energy = roundStat(clamp(pet.energy + 6));
    pet.mealsFed += 1;
    pet.snackStreak = 0;
    pet.starvingSince = pet.hunger > 10 ? null : pet.starvingSince;
    pet = addBond(addXp(pet, 12), 0.6, now);
  } else {
    if (pet.snackStreak >= MAX_SNACK_STREAK) {
      return {
        pet,
        ok: false,
        message: "¡Demasiados dulces por ahora! Dale comida o juega.",
      };
    }
    pet.hunger = roundStat(clamp(pet.hunger + 10));
    pet.happiness = roundStat(clamp(pet.happiness + 22));
    pet.hygiene = roundStat(clamp(pet.hygiene - 3));
    pet.snacksFed += 1;
    pet.snackStreak += 1;
    pet = addBond(addXp(pet, 10), 0.4, now);
  }

  const nextSpecies = computeNextEvolution(pet, getActiveStageHours(pet));
  if (nextSpecies && !pet.pendingEvolutionSpeciesId) {
    pet.pendingEvolutionSpeciesId = nextSpecies;
  }

  return {
    pet,
    ok: true,
    message:
      kind === "meal"
        ? `¡${pet.name} disfrutó una comida nutritiva! (+12 XP)`
        : `¡A ${pet.name} le encantó el snack dulce! (+10 XP)`,
  };
}

export function applyCleanPoop(input: PetState, now: Date): ActionResult {
  let pet = clonePet(input);
  if (pet.status !== "alive" || pet.stage === "egg") {
    return { pet, ok: false, message: "No hay nada que limpiar ahora." };
  }
  if (pet.poopCount === 0 && pet.hygiene >= 95) {
    return { pet, ok: false, message: "¡Todo está reluciente!" };
  }
  if (pet.poopCount > 0) {
    pet.poopCount -= 1;
    pet.poopsCleaned += 1;
    if (pet.poopCount > 0) {
      pet.hygiene = roundStat(clamp(pet.hygiene + 25, 0, 90));
      pet.happiness = roundStat(clamp(pet.happiness + 4));
      pet = addBond(addXp(pet, 8), 0.4, now);
      return {
        pet,
        ok: true,
        message: `¡Limpiaste una caca! Todavía ${pet.poopCount === 1 ? "queda 1" : `quedan ${pet.poopCount}`}. (+8 XP)`,
      };
    }
    pet.hygiene = 100;
    pet.happiness = roundStat(clamp(pet.happiness + 8));
    pet = addBond(addXp(pet, 14), 0.8, now);
    return {
      pet,
      ok: true,
      message: `¡Limpiaste todo y ${pet.name} está feliz! (+14 XP)`,
    };
  }
  pet.hygiene = 100;
  pet.happiness = roundStat(clamp(pet.happiness + 8));
  pet.poopsCleaned += 1;
  pet = addBond(addXp(pet, 14), 0.8, now);
  return {
    pet,
    ok: true,
    message: `¡Limpiaste todo y ${pet.name} está feliz! (+14 XP)`,
  };
}

export function applyHeal(input: PetState, now: Date): ActionResult {
  let pet = clonePet(input);
  if (pet.status !== "alive" || pet.stage === "egg") {
    return { pet, ok: false, message: "No necesita medicina ahora." };
  }
  if (!pet.isSick && pet.health >= 90) {
    return { pet, ok: false, message: `${pet.name} ya está sanísimo.` };
  }
  pet.isSick = false;
  pet.sickSince = null;
  pet.overfeedCount = 0;
  pet.health = roundStat(clamp(pet.health + 38));
  pet.happiness = roundStat(clamp(pet.happiness + 6));
  pet.medicinesGiven += 1;
  pet = addBond(addXp(pet, 16), 1.5, now);
  return {
    pet,
    ok: true,
    message: `¡La medicina hizo efecto en ${pet.name}! (+16 XP)`,
  };
}

export function applyToggleLights(
  input: PetState,
  settings: Pick<UserSettings, "timezone" | "sleepStartHour" | "sleepEndHour">,
  now: Date
): ActionResult {
  const pet = clonePet(input);
  if (pet.status !== "alive" || pet.stage === "egg") {
    return { pet, ok: false, message: "No aplica en este momento." };
  }

  const night = isInNightSchedule(
    now,
    settings.timezone,
    settings.sleepStartHour,
    settings.sleepEndHour
  );
  if (night) {
    return {
      pet,
      ok: true,
      message: `Es horario nocturno: ${pet.name} descansa automáticamente.`,
    };
  }

  pet.lightsOff = !pet.lightsOff;
  pet.isSleeping = pet.lightsOff;
  if (pet.lightsOff) {
    pet.snackStreak = 0;
  }
  return {
    pet,
    ok: true,
    message: pet.lightsOff
      ? `Apagaste la luz. ${pet.name} toma una siesta.`
      : `Encendiste la luz. ¡${pet.name} despertó!`,
  };
}

export function applyTogglePause(input: PetState, now: Date): ActionResult {
  const pet = clonePet(input);
  if (pet.status === "dead") {
    return { pet, ok: false, message: "No puedes pausar un memorial." };
  }

  if (pet.status === "alive") {
    pet.status = "paused";
    pet.pausedAt = new Date(now);
    pet.lastSimulatedAt = new Date(now);
    return {
      pet,
      ok: true,
      message: `${pet.name} está en la Guardería (tiempo pausado).`,
    };
  }

  // El ayuno y la enfermedad no avanzaron mientras estaba en la Guardería.
  const away = pet.pausedAt ? Math.max(0, now.getTime() - pet.pausedAt.getTime()) : 0;
  if (pet.starvingSince) pet.starvingSince = new Date(pet.starvingSince.getTime() + away);
  if (pet.sickSince) pet.sickSince = new Date(pet.sickSince.getTime() + away);
  pet.status = "alive";
  pet.pausedAt = null;
  pet.lastSimulatedAt = new Date(now);
  pet.lastPoopAt = new Date(now);
  return {
    pet,
    ok: true,
    message: `¡${pet.name} volvió de la Guardería!`,
  };
}

const ISLAND_GAME_NAMES: Record<IslandGameType, string> = {
  fruta: "Lluvia de fruta",
  pesca: "Pesca tranquila",
  setas: "Setas saltarinas",
  trineo: "Carrera en trineo",
  luna: "Saltos lunares",
};

export function applyMinigameResult(
  input: PetState,
  game: MiniGameType,
  won: boolean,
  score: number,
  now: Date,
  options?: { xpMultiplier?: number }
): ActionResult {
  let pet = clonePet(input);
  if (pet.status !== "alive" || pet.stage === "egg") {
    return { pet, ok: false, message: "No puedes jugar ahora." };
  }
  if (pet.isSleeping) {
    return { pet, ok: false, message: "Está durmiendo, déjalo descansar." };
  }
  if (pet.energy < MIN_PLAY_ENERGY) {
    return { pet, ok: false, message: `${pet.name} está agotado. Necesita una siesta.` };
  }

  const boundedScore = Math.max(0, Math.min(50, Math.floor(score)));
  const glum = pet.happiness < 20;
  const xpMult = Math.max(1, options?.xpMultiplier ?? 1);
  const xpGain = Math.round(
    ((won ? 28 : 14) + Math.min(18, boundedScore * 2)) * (glum ? 0.5 : 1) * xpMult
  );
  const happinessGain = (won ? 22 : 10) * TRAITS[pet.trait].play;

  pet.gamesPlayed += 1;
  pet.snackStreak = 0;
  if (won) pet.gamesWon += 1;
  pet.happiness = roundStat(clamp(pet.happiness + happinessGain));
  pet.energy = roundStat(clamp(pet.energy - 8));
  pet.hunger = roundStat(clamp(pet.hunger - 4));
  pet = addBond(addXp(pet, xpGain), won ? 2.5 : 1.5, now);

  const nextSpecies = computeNextEvolution(pet, getActiveStageHours(pet));
  if (nextSpecies && !pet.pendingEvolutionSpeciesId) {
    pet.pendingEvolutionSpeciesId = nextSpecies;
  }

  const label =
    game === "direction"
      ? "Adivina Dirección"
      : game === "catch"
        ? "Atrapa Estrellas"
        : game === "rps"
          ? "Piedra-Papel-Tijera"
          : ISLAND_GAME_NAMES[game];

  return {
    pet,
    ok: true,
    message: won
      ? `¡Victoria en ${label}! +${xpGain} XP${xpMult > 1 ? ` (×${xpMult})` : ""}`
      : `¡Buen intento en ${label}! +${xpGain} XP${xpMult > 1 ? ` (×${xpMult})` : ""}`,
  };
}

export function applySplashPuddle(
  input: PetState,
  now: Date
): ActionResult {
  const pet = clonePet(input);
  if (pet.status !== "alive" || pet.stage === "egg" || pet.isSleeping) {
    return { pet, ok: false, message: "Ahora no puede chapotear." };
  }
  pet.happiness = roundStat(clamp(pet.happiness + 7));
  pet.hygiene = roundStat(clamp(pet.hygiene - 6));
  const next = addBond(pet, 0.5, now);
  return {
    pet: next,
    ok: true,
    message: `¡Plof! ${pet.name} chapoteó en el charco (+7 felicidad, -6 higiene).`,
  };
}

export function applyConfirmEvolution(
  input: PetState,
  now: Date
): ActionResult {
  const pet = clonePet(input);
  if (pet.status !== "alive" || !pet.pendingEvolutionSpeciesId) {
    return { pet, ok: false, message: "Aún no hay una evolución lista." };
  }

  const nextId = pet.pendingEvolutionSpeciesId;
  const nextStage: Stage =
    pet.stage === "baby"
      ? "child"
      : pet.stage === "child"
        ? "teen"
        : "adult";

  pet.speciesId = nextId;
  pet.stage = nextStage;
  pet.pendingEvolutionSpeciesId = null;
  pet.stageUpdatedAt = new Date(now);
  pet.stageActiveMinutes = 0;
  // El cuidado se evalúa por etapa: cada evolución empieza de cero.
  // El estilo (juegos, snacks, comidas) sí se acumula toda la vida.
  pet.careMistakes = 0;
  pet.careScoreSum = 100;
  pet.careScoreTicks = 1;
  pet.health = roundStat(clamp(pet.health + 20));
  pet.happiness = roundStat(clamp(pet.happiness + 20));
  pet.energy = roundStat(clamp(pet.energy + 25));

  return {
    pet: discover(addBond(pet, 5, now), "trait"),
    ok: true,
    message: `¡${pet.name} ha evolucionado!`,
    unlockedSpeciesId: nextId,
  };
}

/** Mimo: tocarla con cariño. */
export function applyPetting(input: PetState, now: Date): ActionResult {
  let pet = clonePet(input);
  if (pet.status !== "alive" || pet.stage === "egg" || pet.isSleeping) {
    return { pet, ok: false, message: "Ahora no es momento de mimos." };
  }
  pet.happiness = roundStat(clamp(pet.happiness + 1));
  pet = addBond(pet, 1 * TRAITS[pet.trait].cuddle, now);
  return { pet, ok: true, message: "" };
}

/** Practica un truco o, si ya se lo sabe, lo hace. `points` es lo practicado hasta ahora. */
export function applyTrick(input: PetState, trick: TrickId, points: number, now: Date): ActionResult & { gain: number; learned: boolean } {
  let pet = clonePet(input);
  const no = (message: string) => ({ pet, ok: false, message, gain: 0, learned: false });
  if (pet.status !== "alive" || pet.stage === "egg") return no("Ahora no puede hacer trucos.");
  if (pet.isSleeping) return no("Shh... está durmiendo.");
  if (pet.isSick) return no(`${pet.name} está enferma. Cúrala antes de practicar.`);
  if (pet.energy < MIN_PLAY_ENERGY) return no(`${pet.name} no tiene energía para trucos.`);
  const { name } = TRICKS.find((t) => t.id === trick)!;
  const known = points >= TRICK_GOAL;
  pet.energy = roundStat(clamp(pet.energy - (known ? TRICK_ENERGY / 2 : TRICK_ENERGY)));
  pet.happiness = roundStat(clamp(pet.happiness + (known ? 5 : 3)));
  pet = addBond(addXp(pet, known ? 3 : 6), 1, now);
  if (known) return { pet, ok: true, message: "", gain: 0, learned: false };
  const gain = Math.min(practiceGain(pet.trait, trick, pet.bond), TRICK_GOAL - points);
  const learned = points + gain >= TRICK_GOAL;
  const talent = talentFor(pet.trait, trick);
  const message = learned
    ? `¡${pet.name} ya sabe ${name.toLowerCase()}!`
    : talent === "easy"
      ? `¡A ${pet.name} se le da de maravilla!`
      : talent === "hard"
        ? `A ${pet.name} le cuesta, pero lo intenta.`
        : `${pet.name} va mejorando.`;
  return { pet, ok: true, message, gain, learned };
}

/** Un rato de juego con una graduada. */
export function applyPlaydate(input: PetState, now: Date): ActionResult {
  let pet = clonePet(input);
  if (pet.status !== "alive" || pet.stage === "egg" || pet.isSleeping) return { pet, ok: false, message: "" };
  pet.happiness = roundStat(clamp(pet.happiness + (pet.trait === "timida" ? 3 : 5)));
  pet = addBond(pet, 1, now);
  return { pet, ok: true, message: "" };
}

export function applyTravel(
  input: PetState,
  island: string,
  now: Date,
  options?: { weather?: Weather | null; coins?: number }
): ActionResult & { coinsCost?: number } {
  let pet = clonePet(input);
  const weather = options?.weather ?? null;
  const coins = options?.coins ?? Number.POSITIVE_INFINITY;
  const preview = previewTravel(pet, island, weather, coins, now);

  if (!preview.canTravel || !isIsland(island)) {
    return { pet, ok: false, message: preview.blockedReason ?? "Ahora no puede viajar." };
  }

  pet.island = island;
  pet.lastTravelAt = new Date(now);
  pet.travelStreak = preview.nextStreak;

  pet.energy = roundStat(clamp(pet.energy - preview.energyCost));
  pet.hunger = roundStat(clamp(pet.hunger - preview.hungerCost));
  if (preview.hygieneLoss > 0) {
    pet.hygiene = roundStat(clamp(pet.hygiene - preview.hygieneLoss));
  }
  if (preview.happinessDelta !== 0) {
    pet.happiness = roundStat(clamp(pet.happiness + preview.happinessDelta));
  }

  if (pet.trait === "curiosa") pet = addBond(pet, 1.5, now);

  const notes: string[] = [];
  if (preview.willSickenFromFatigue) {
    pet.isSick = true;
    pet.sickSince = new Date(now);
    pet.health = roundStat(clamp(pet.health - TRAVEL_SICK_HEALTH));
    pet.careMistakes += 1;
    notes.push("¡Se mareó por viajar demasiado seguido y enfermó!");
  } else if (preview.willSickenFromHarsh) {
    pet.isSick = true;
    pet.sickSince = new Date(now);
    pet.health = roundStat(clamp(pet.health - 10));
    notes.push("El clima extremo la resfrió al llegar.");
  } else if (preview.fatigued) {
    notes.push("Le dio mareo de viaje (doble cansancio y -10 ánimo).");
  }

  if (preview.rainy) notes.push(`La lluvia la mojó (-${preview.hygieneLoss} higiene).`);
  if (preview.harsh) notes.push("El clima extremo la cansó más.");

  if (island === pet.favoriteIsland) {
    if (!pet.discoveries.includes("island")) {
      pet.happiness = roundStat(clamp(pet.happiness + 15));
      pet = discover(addBond(pet, 4, now), "island");
      notes.unshift(`¡Es la isla preferida de ${pet.name}! Aquí estará más feliz.`);
    } else {
      notes.unshift(`A ${pet.name} le encanta volver aquí.`);
    }
  }

  const costSummary = `Pasaje: -${preview.coinsCost} monedas, -${preview.energyCost} energía, -${preview.hungerCost} hambre.`;
  const message = notes.length > 0 ? `${notes.join(" ")} (${costSummary})` : `¡Llegasteis! ${costSummary}`;
  return { pet, ok: true, message, coinsCost: preview.coinsCost };
}

/** Usa algo de la mochila. Si `ok` es falso, no se gasta. */
export function applyItem(input: PetState, itemId: string, now: Date): ActionResult & { favorite?: boolean } {
  let pet = clonePet(input);
  const item = ITEMS_BY_ID[itemId];
  if (!item?.effect || pet.status !== "alive" || pet.stage === "egg") {
    return { pet, ok: false, message: "Ahora no puede usarlo." };
  }
  if (pet.isSleeping) return { pet, ok: false, message: "Shh... está durmiendo." };

  const fx = item.effect;
  if (item.kind === "tool") {
    const useful =
      (fx.health && (pet.isSick || pet.health < 95)) ||
      (fx.happiness && pet.happiness < 95) ||
      (fx.energy && pet.energy < 95);
    if (!useful) return { pet, ok: false, message: `${pet.name} no lo necesita ahora.` };
    if (fx.health) {
      pet.isSick = false;
      pet.sickSince = null;
      pet.overfeedCount = 0;
    }
  } else {
    if (itemId === pet.dislikedFood) {
      return {
        pet: discover(pet, "dislike"),
        ok: false,
        message: `A ${pet.name} no le gusta: ${item.name}. Lo guardas otra vez.`,
      };
    }
    if (pet.hunger >= FULL_THRESHOLD) return applyOverfeed(pet, now);
  }

  const favorite = itemId === pet.favoriteFood;
  const joy = item.kind === "food" && pet.trait === "glotona" ? 1.3 : 1;
  pet.hunger = roundStat(clamp(pet.hunger + (fx.hunger ?? 0)));
  pet.happiness = roundStat(clamp(pet.happiness + ((fx.happiness ?? 0) + (favorite ? 15 : 0)) * joy));
  pet.energy = roundStat(clamp(pet.energy + (fx.energy ?? 0)));
  pet.health = roundStat(clamp(pet.health + (fx.health ?? 0)));
  if (item.kind === "food") {
    pet.mealsFed += 1;
    pet.snackStreak = 0;
    if (pet.hunger > 10) pet.starvingSince = null;
  }
  pet = addBond(addXp(pet, 12), favorite ? 5 : 1.5, now);
  if (favorite) pet = discover(pet, "food");
  return {
    pet,
    ok: true,
    favorite,
    message: favorite ? `¡${item.name}! Es la comida favorita de ${pet.name}.` : `${pet.name} disfrutó: ${item.name}.`,
  };
}

export function applyGraduate(input: PetState, now: Date): ActionResult {
  const pet = clonePet(input);
  if (!canGraduate(pet)) {
    return { pet, ok: false, message: "Todavía no está lista para graduarse." };
  }
  if (pet.nestEgg) {
    return { pet, ok: false, message: "Recoge antes el huevo del nido." };
  }
  pet.status = "graduated";
  pet.graduatedAt = new Date(now);
  pet.hat = null;
  return { pet, ok: true, message: `¡${pet.name} se ha graduado!` };
}

export function evaluatePushAlerts(pet: PetState): AlertType[] {
  if (pet.status !== "alive") return [];
  if (pet.isSleeping) return [];

  const alerts: AlertType[] = [];

  if (pet.stage === "egg") {
    if (pet.eggProgress >= 100) {
      alerts.push("egg_ready");
    }
    return alerts;
  }

  if (pet.pendingEvolutionSpeciesId) {
    alerts.push("evolution_ready");
  }
  if (pet.nestEgg) {
    alerts.push("nest_egg");
  } else if (canGraduate(pet)) {
    alerts.push("graduation_ready");
  }
  if (pet.health < DANGER_HEALTH) {
    alerts.push("danger");
  } else if (pet.isSick) {
    alerts.push("sick");
  }
  if (pet.poopCount >= 2) {
    alerts.push("poop");
  }
  if (pet.hunger < 25) {
    alerts.push("hunger");
  }

  return alerts;
}
