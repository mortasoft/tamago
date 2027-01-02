import type { IslandId } from "@/lib/world/island-list";
import type { Weather } from "./calendar";
import { isRainyWeather, isRareWeather } from "./weather-effects";

export type TreasureRarity = "comun" | "raro" | "legendario";
export type TreasureCondition = "any" | "day" | "night" | "rain" | "rare";
export type TreasureIsland = "pradera" | "playa" | "bosque" | "nieve" | "luna";

export interface TreasureDef {
  id: string;
  island: TreasureIsland;
  name: string;
  rarity: TreasureRarity;
  condition: TreasureCondition;
  icon: string;
  color: string;
  hint: string;
}

export const TREASURE_ISLANDS: TreasureIsland[] = ["pradera", "playa", "bosque", "nieve", "luna"];

export const TREASURES_DAILY_CAP_PER_ISLAND = 3;
export const DUPLICATE_COINS: Record<TreasureRarity, number> = {
  comun: 5,
  raro: 10,
  legendario: 20,
};
export const ISLAND_COMPLETE_COINS = 40;
export const ALBUM_COMPLETE_COINS = 150;
export const ALBUM_COMPLETE_HAT = "corona";

/** Objeto exclusivo de casa al completar los 4 tesoros de cada isla. */
export const ISLAND_REWARD_ITEM: Record<TreasureIsland, string> = {
  pradera: "cuadro_flores",
  playa: "movil_conchas",
  bosque: "lampara_seta",
  nieve: "bola_nieve",
  luna: "telescopio",
};

/** 20 tesoros: 4 por cada una de las 5 islas (común, hora, lluvia, legendario). */
export const TREASURES: TreasureDef[] = [
  // Pradera
  { id: "trebol_cuatro", island: "pradera", name: "Trébol de 4 hojas", rarity: "comun", condition: "any", icon: "🍀", color: "#52b788", hint: "Aparece en la Pradera en cualquier momento." },
  { id: "miel_silvestre", island: "pradera", name: "Ámbar de miel", rarity: "raro", condition: "day", icon: "🍯", color: "#f59e0b", hint: "Brilla en la Pradera durante el día." },
  { id: "caracol_rocio", island: "pradera", name: "Caracol de rocío", rarity: "raro", condition: "rain", icon: "🐌", color: "#60a5fa", hint: "Sale en la Pradera cuando llueve." },
  { id: "semilla_dorada", island: "pradera", name: "Semilla dorada", rarity: "legendario", condition: "rare", icon: "✨", color: "#ffd166", hint: "Solo en clima raro, minijuegos o expediciones de Pradera." },

  // Playa
  { id: "concha_nacar", island: "playa", name: "Concha nacarada", rarity: "comun", condition: "any", icon: "🐚", color: "#f4a261", hint: "Aparece en la Playa en cualquier momento." },
  { id: "estrella_coral", island: "playa", name: "Estrella de coral", rarity: "raro", condition: "day", icon: "⭐", color: "#ff6b6b", hint: "Brilla en la Playa bajo el sol del día." },
  { id: "perla_tormenta", island: "playa", name: "Perla de tormenta", rarity: "raro", condition: "rain", icon: "🫧", color: "#72efdd", hint: "La marea la trae a la Playa cuando llueve." },
  { id: "brujula_pirata", island: "playa", name: "Brújula pirata", rarity: "legendario", condition: "rare", icon: "🧭", color: "#ffd43b", hint: "Solo en clima raro, minijuegos o expediciones de Playa." },

  // Bosque
  { id: "bellota_tallada", island: "bosque", name: "Bellota tallada", rarity: "comun", condition: "any", icon: "🌰", color: "#a8713c", hint: "Aparece en el Bosque en cualquier momento." },
  { id: "luciernaga_frasco", island: "bosque", name: "Farol de luciérnagas", rarity: "raro", condition: "night", icon: "🪲", color: "#d9f99d", hint: "Solo aparece en el Bosque de noche." },
  { id: "trufa_esmeralda", island: "bosque", name: "Trufa esmeralda", rarity: "raro", condition: "rain", icon: "🍄", color: "#34d399", hint: "Brota en el Bosque cuando llueve." },
  { id: "pluma_hada", island: "bosque", name: "Pluma de hada", rarity: "legendario", condition: "rare", icon: "🪶", color: "#f472b6", hint: "Solo en clima raro, minijuegos o expediciones de Bosque." },

  // Nieve
  { id: "pina_helada", island: "nieve", name: "Piña escarchada", rarity: "comun", condition: "any", icon: "❄️", color: "#93c5fd", hint: "Aparece en la Nieve en cualquier momento." },
  { id: "cristal_alba", island: "nieve", name: "Cristal polar", rarity: "raro", condition: "night", icon: "💎", color: "#38bdf8", hint: "Destella en la Nieve durante la noche." },
  { id: "campana_escarcha", island: "nieve", name: "Campana de hielo", rarity: "raro", condition: "rain", icon: "🔔", color: "#bae6fd", hint: "Aparece en la Nieve con clima húmedo/lluvia." },
  { id: "aurora_embotellada", island: "nieve", name: "Frasco de aurora", rarity: "legendario", condition: "rare", icon: "🌌", color: "#a78bfa", hint: "Solo en clima raro, minijuegos o expediciones de Nieve." },

  // Luna
  { id: "guijarro_lunar", island: "luna", name: "Guijarro lunar", rarity: "comun", condition: "any", icon: "🪨", color: "#cbd5e1", hint: "Aparece en la Luna en cualquier momento." },
  { id: "fragmento_cometa", island: "luna", name: "Fragmento de cometa", rarity: "raro", condition: "night", icon: "☄️", color: "#fde047", hint: "Cae en la Luna durante la noche." },
  { id: "lagrima_nebula", island: "luna", name: "Lágrima de nébula", rarity: "raro", condition: "rain", icon: "💧", color: "#c084fc", hint: "Aparece en la Luna durante lluvias cósmicas." },
  { id: "llave_estelar", island: "luna", name: "Llave estelar", rarity: "legendario", condition: "rare", icon: "🗝️", color: "#ffd166", hint: "Solo en clima raro, minijuegos o expediciones de Luna." },
];

export const TREASURES_BY_ID: Record<string, TreasureDef> = Object.fromEntries(
  TREASURES.map((t) => [t.id, t])
);

export function isTreasureIsland(id: IslandId | string | null | undefined): id is TreasureIsland {
  return TREASURE_ISLANDS.includes(id as TreasureIsland);
}

export function getTimeBand(hour: number): "day" | "night" {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  return h >= 6 && h < 20 ? "day" : "night";
}

export function eligibleTreasures(
  island: TreasureIsland,
  weather: Weather,
  hour: number,
  source: "forage" | "minigame" | "expedition"
): TreasureDef[] {
  const band = getTimeBand(hour);
  const rainy = isRainyWeather(weather);
  const rare = isRareWeather(weather);

  return TREASURES.filter((t) => {
    if (t.island !== island) return false;
    if (t.condition === "any") return true;
    if (t.condition === "day") return band === "day" || source === "expedition";
    if (t.condition === "night") return band === "night" || source === "expedition";
    if (t.condition === "rain") return rainy || source === "expedition";
    if (t.condition === "rare") return rare || source === "minigame" || source === "expedition";
    return false;
  });
}

/**
 * Elige un tesoro elegible, dando un ligero empuje a los que aún no tienes.
 * En minijuegos/expediciones puede devolver null si no tocó suerte en la tirada.
 */
export function rollTreasure(
  island: TreasureIsland,
  weather: Weather,
  hour: number,
  source: "forage" | "minigame" | "expedition",
  ownedIds: ReadonlySet<string>,
  rand: () => number = Math.random
): TreasureDef | null {
  if (source === "minigame" && rand() > 0.35) return null;
  if (source === "expedition" && rand() > 0.65) return null;

  const pool = eligibleTreasures(island, weather, hour, source);
  if (pool.length === 0) return null;

  const weights = pool.map((t) => {
    const base = t.rarity === "legendario" ? (source === "forage" ? 1.4 : 0.6) : t.rarity === "raro" ? 2.2 : 3.2;
    return ownedIds.has(t.id) ? base * 0.55 : base * 1.45;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let pickAt = rand() * total;
  for (let i = 0; i < pool.length; i += 1) {
    pickAt -= weights[i];
    if (pickAt <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}
