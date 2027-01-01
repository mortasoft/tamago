import type { IslandId } from "@/lib/world/island-list";
import { FOOD_IDS } from "./items";
import type { TraitId } from "./personality";
import { hash01, pick } from "./random";

/** Viajes de las graduadas: se van unas horas y vuelven con cosas. */

export interface Destination {
  island: IslandId;
  /** Con artículo: "Kiko se va a la Playa". */
  label: string;
  minutes: number;
  material: string;
  /** Probabilidad de encontrar un huevo. */
  egg: number;
}

/** Cuanto más lejos, más tarda y más fácil es encontrar un huevo. */
export const DESTINATIONS: Destination[] = [
  { island: "pradera", label: "la Pradera", minutes: 120, material: "flor_prensada", egg: 0.01 },
  { island: "playa", label: "la Playa", minutes: 180, material: "concha", egg: 0.015 },
  { island: "bosque", label: "el Bosque de setas", minutes: 240, material: "seta_luz", egg: 0.02 },
  { island: "nieve", label: "la Nieve", minutes: 360, material: "cristal_hielo", egg: 0.035 },
  { island: "luna", label: "la Luna", minutes: 480, material: "polvo_lunar", egg: 0.05 },
];

/** Cuántas pueden estar de viaje a la vez. */
export const TRIP_LIMIT = 2;
const MAX_MATERIALS = 6;
const MAX_EGG = 0.12;

export const destination = (island: unknown) => DESTINATIONS.find((d) => d.island === island);
/** "a la Luna", "al Bosque de setas". */
export const toPlace = (label: string) => (label.startsWith("el ") ? `al ${label.slice(3)}` : `a ${label}`);
export const ofPlace = (label: string) => (label.startsWith("el ") ? `del ${label.slice(3)}` : `de ${label}`);

/** Lo que aporta cada carácter a un viaje. */
export const TRAVEL_STYLE: Record<TraitId, string> = {
  glotona: "Siempre vuelve con algo rico de comer.",
  dormilona: "Tarda un poco más, pero trae más cosas.",
  juguetona: "Va corriendo: vuelve antes.",
  timida: "Mira donde nadie mira: encuentra más huevos.",
  curiosa: "Siempre manda una postal.",
  tranquila: "Busca con calma y trae más cosas.",
};

export function tripMinutes(island: IslandId, trait: TraitId): number {
  const base = destination(island)?.minutes ?? 0;
  return Math.round(base * (trait === "juguetona" ? 0.75 : trait === "dormilona" ? 1.25 : 1));
}

export interface Loot {
  materials: Record<string, number>;
  food: string | null;
  postcard: boolean;
  egg: boolean;
}

export interface Traveller {
  trait: TraitId;
  level: number;
  /** El viaje es a la isla donde vive. */
  home: boolean;
}

export function eggChance(island: IslandId, { trait, level }: Pick<Traveller, "trait" | "level">): number {
  const base = (destination(island)?.egg ?? 0) + Math.min(level, 30) * 0.001;
  return Math.min(MAX_EGG, base * (trait === "timida" ? 2 : 1));
}

/** Lo que trae. Depende solo de la semilla del viaje: repetir la petición no cambia la suerte. */
export function rollLoot(seed: string, island: IslandId, who: Traveller): Loot {
  const r = (name: string) => hash01(`${seed}:${name}`);
  const main = destination(island)!.material;
  const extra = Number(who.trait === "tranquila" || who.trait === "dormilona") + Number(who.home);
  const total = Math.min(MAX_MATERIALS, 1 + Math.floor(r("cantidad") * 2) + Math.min(2, Math.floor(who.level / 8)) + extra);
  const materials: Record<string, number> = { [main]: total };
  // A veces recoge algo que el viento trajo de otra isla.
  if (r("viento") < 0.25) {
    const other = pick(DESTINATIONS.filter((d) => d.material !== main), r("origen")).material;
    materials[other] = 1;
  }
  return {
    materials,
    food: who.trait === "glotona" || r("comida") < 0.15 ? pick(FOOD_IDS, r("plato")) : null,
    postcard: who.trait === "curiosa" || r("postal") < 0.4,
    egg: r("huevo") < eggChance(island, who),
  };
}

/** "2 h 15 min", "40 min". */
export function formatWait(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(" ");
}
