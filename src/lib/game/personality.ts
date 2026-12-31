import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { FOOD_IDS } from "./items";
import { hash01, pick } from "./random";

export type TraitId = "glotona" | "dormilona" | "juguetona" | "timida" | "curiosa" | "tranquila";
export type PaletteId = "normal" | "dorado" | "hielo" | "sombra" | "rosa";
export type DiscoveryId = "trait" | "food" | "dislike" | "island";

export interface TraitDef {
  id: TraitId;
  name: string;
  text: string;
  /** Multiplicadores sobre el ritmo normal de cada barra. */
  hunger: number;
  happiness: number;
  energy: number;
  /** Multiplicador del vínculo por mimos y de la alegría por jugar. */
  cuddle: number;
  play: number;
}

export const TRAITS: Record<TraitId, TraitDef> = {
  glotona: { id: "glotona", name: "Come mucho", text: "Le entra hambre antes, pero la comida especial le alegra más.", hunger: 1.25, happiness: 1, energy: 1, cuddle: 1, play: 1 },
  dormilona: { id: "dormilona", name: "Muy dormilona", text: "Se cansa antes y descansa más rápido.", hunger: 1, happiness: 1, energy: 1.3, cuddle: 1, play: 1 },
  juguetona: { id: "juguetona", name: "Siempre con ganas de jugar", text: "Se aburre antes, pero disfruta más cada juego.", hunger: 1, happiness: 1.25, energy: 1, cuddle: 1, play: 1.4 },
  timida: { id: "timida", name: "Algo tímida", text: "Los mimos le importan más que los juegos.", hunger: 1, happiness: 1, energy: 1, cuddle: 1.6, play: 0.8 },
  curiosa: { id: "curiosa", name: "Muy curiosa", text: "Viajar le encanta y gasta algo más de energía.", hunger: 1, happiness: 1, energy: 1.1, cuddle: 1.1, play: 1.1 },
  tranquila: { id: "tranquila", name: "De carácter tranquilo", text: "Conserva la alegría más tiempo.", hunger: 0.95, happiness: 0.8, energy: 0.95, cuddle: 1, play: 0.9 },
};

export const PALETTES: Record<PaletteId, { name: string; swatch: string }> = {
  normal: { name: "Color natural", swatch: "#ffe08a" },
  dorado: { name: "Dorado", swatch: "#f5b81f" },
  hielo: { name: "Hielo", swatch: "#7fcdf2" },
  sombra: { name: "Sombra", swatch: "#6a55a8" },
  rosa: { name: "Rosa cristal", swatch: "#ff8fc0" },
};
export const RARE_PALETTES: PaletteId[] = ["dorado", "hielo", "sombra", "rosa"];
export const INHERIT_RARE_CHANCE = 0.25;
export const SHOP_RARE_CHANCE = 0.5;

export interface Personality {
  trait: TraitId;
  favoriteFood: string;
  dislikedFood: string;
  favoriteIsland: IslandId;
}

const TRAIT_IDS = Object.keys(TRAITS) as TraitId[];

/** Carácter que sale de una semilla: la misma mascota siempre es la misma. */
export function makePersonality(seed: string, inherited: Partial<Personality> = {}): Personality {
  const favoriteFood = inherited.favoriteFood ?? pick(FOOD_IDS, hash01(`${seed}:comida`));
  const rest = FOOD_IDS.filter((f) => f !== favoriteFood);
  return {
    trait: inherited.trait ?? pick(TRAIT_IDS, hash01(`${seed}:rasgo`)),
    favoriteFood,
    dislikedFood: pick(rest, hash01(`${seed}:rechazo`)),
    favoriteIsland: inherited.favoriteIsland ?? pick(ISLANDS, hash01(`${seed}:isla`)).id,
  };
}

export interface EggGenes extends Partial<Personality> {
  palette: PaletteId;
}

/** Lo que pasa a la cría: un solo gusto o rasgo y, a veces, un color raro. */
export function inheritGenes(
  parent: Personality & { palette: PaletteId },
  random: () => number = Math.random
): EggGenes {
  const genes: EggGenes = { palette: "normal" };
  const trait = pick(["trait", "favoriteFood", "favoriteIsland"] as const, random());
  Object.assign(genes, { [trait]: parent[trait] });
  if (random() < INHERIT_RARE_CHANCE) {
    // Un color raro de familia tiende a repetirse.
    genes.palette = parent.palette !== "normal" && random() < 0.6 ? parent.palette : pick(RARE_PALETTES, random());
  }
  return genes;
}

export function isPalette(value: unknown): value is PaletteId {
  return typeof value === "string" && value in PALETTES;
}
export function isTrait(value: unknown): value is TraitId {
  return typeof value === "string" && value in TRAITS;
}
