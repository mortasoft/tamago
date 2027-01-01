import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { RARE_PALETTES, type PaletteId } from "./personality";
import { hash01, pick } from "./random";
import { SPECIES_CATALOG } from "./species";
import type { TrickId } from "./tricks";

export type DuelMode = "tricks" | "rps";

export interface DailyChallenger {
  day: string;
  island: IslandId;
  name: string;
  speciesId: string;
  palette: PaletteId;
  hat: string;
  preferredMode: DuelMode;
  rewardCoins: number;
  winXp: number;
  winBond: number;
  loseCoins: number;
  loseXp: number;
}

const CHALLENGER_NAMES = [
  "Beto",
  "Lía",
  "Toto",
  "Nora",
  "Kiko",
  "Zoe",
  "Pipo",
  "Mila",
  "Rolo",
  "Chispas",
  "Gala",
  "Tomi",
];

const CHALLENGER_HATS = [
  "gorra",
  "corona_flores",
  "sombrero_paja",
  "corona",
  "lazo",
  "chistera",
];

const CHALLENGER_SPECIES = SPECIES_CATALOG.filter(
  (s) => s.stage === "teen" || s.stage === "adult"
).map((s) => s.id);

export const challengerClaimKey = (day: string) => `challenger:${day}`;

export function getDailyChallenger(day: string): DailyChallenger {
  const island = pick(ISLANDS, hash01(`challenger:${day}:island`)).id;
  const speciesId = pick(CHALLENGER_SPECIES, hash01(`challenger:${day}:species`));
  const paletteRoll = hash01(`challenger:${day}:palette`);
  const palette: PaletteId =
    paletteRoll < 0.3
      ? pick(RARE_PALETTES, hash01(`challenger:${day}:rare_palette`))
      : "normal";
  const hat = pick(CHALLENGER_HATS, hash01(`challenger:${day}:hat`));
  const name = pick(CHALLENGER_NAMES, hash01(`challenger:${day}:name`));
  const preferredMode: DuelMode =
    hash01(`challenger:${day}:mode`) < 0.65 ? "tricks" : "rps";
  const rewardCoins =
    25 + Math.floor(hash01(`challenger:${day}:reward`) * 16); // [25, 40]

  return {
    day,
    island,
    name,
    speciesId,
    palette,
    hat,
    preferredMode,
    rewardCoins,
    winXp: 32,
    winBond: 8,
    loseCoins: 8,
    loseXp: 10,
  };
}

export function resolveDuelMode(
  challenger: Pick<DailyChallenger, "preferredMode">,
  knownTricksCount: number
): DuelMode {
  if (challenger.preferredMode === "tricks" && knownTricksCount > 0) {
    return "tricks";
  }
  return "rps";
}

/** Secuencia determinista para una ronda (0-indexed: longitudes 2, 3, 4). */
export function createTrickSequence(
  day: string,
  round: number,
  known: TrickId[]
): TrickId[] {
  const pool: TrickId[] = known.length > 0 ? known : ["saludar", "girar", "cantar"];
  const length = 2 + Math.max(0, Math.min(2, round));
  const seq: TrickId[] = [];
  for (let i = 0; i < length; i++) {
    seq.push(pick(pool, hash01(`duel:${day}:r${round}:s${i}`)));
  }
  return seq;
}
