import type { IslandId } from "@/lib/world/island-list";
import { hash01 } from "./random";

export type Season = "primavera" | "verano" | "otono" | "invierno";
export type Weather =
  | "sol"
  | "nubes"
  | "lluvia"
  | "nevada"
  | "niebla"
  | "arcoiris"
  | "aurora"
  | "estrellas";
export type EventId = "anio_nuevo" | "corazones" | "huevos" | "verano" | "halloween" | "navidad";

export const SEASON_LABELS: Record<Season, string> = {
  primavera: "Primavera",
  verano: "Verano",
  otono: "Otoño",
  invierno: "Invierno",
};

export const WEATHER_LABELS: Record<Weather, string> = {
  sol: "Despejado",
  nubes: "Nublado",
  lluvia: "Lluvia",
  nevada: "Nevada",
  niebla: "Niebla",
  arcoiris: "Arcoíris",
  aurora: "Aurora",
  estrellas: "Lluvia de estrellas",
};

export interface GameEvent {
  id: EventId;
  name: string;
  /** Regalo que se recoge una vez al año. */
  gift: string;
  /** Fechas "MM-DD", ambas incluidas. */
  from: string;
  to: string;
}

export const EVENTS: GameEvent[] = [
  { id: "corazones", name: "Semana de los corazones", gift: "lazo", from: "02-10", to: "02-16" },
  { id: "huevos", name: "Fiesta de los huevos", gift: "corona_flores", from: "04-01", to: "04-10" },
  { id: "verano", name: "Fiesta del verano", gift: "sombrero_paja", from: "06-20", to: "06-30" },
  { id: "halloween", name: "Noche de las calabazas", gift: "calabaza", from: "10-24", to: "11-02" },
  { id: "navidad", name: "Fiestas de invierno", gift: "gorro_navidad", from: "12-15", to: "12-28" },
  { id: "anio_nuevo", name: "Año Nuevo", gift: "chistera", from: "12-29", to: "01-06" },
];

/** Día "AAAA-MM-DD" en la zona horaria del jugador. */
export function dayKey(date: Date, timezone: string): string {
  const format = (timeZone: string) =>
    new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  try {
    return format(timezone);
  } catch {
    return format("UTC");
  }
}

/** Estaciones del hemisferio norte. */
export function getSeason(day: string): Season {
  const md = day.slice(5);
  if (md >= "03-20" && md < "06-21") return "primavera";
  if (md >= "06-21" && md < "09-22") return "verano";
  if (md >= "09-22" && md < "12-21") return "otono";
  return "invierno";
}

export function getEvent(day: string): GameEvent | null {
  const md = day.slice(5);
  return (
    EVENTS.find((e) => (e.from <= e.to ? md >= e.from && md <= e.to : md >= e.from || md <= e.to)) ?? null
  );
}

/** Clave del regalo: Año Nuevo cruza de diciembre a enero y sigue siendo el mismo evento. */
export function eventClaimKey(event: GameEvent, day: string): string {
  const year = Number(day.slice(0, 4)) + (event.from > event.to && day.slice(5) >= event.from ? 1 : 0);
  return `event:${event.id}:${year}`;
}

const CLIMATES: Record<IslandId, Array<[Weather, number]>> = {
  pradera: [["sol", 5], ["nubes", 2], ["lluvia", 3], ["arcoiris", 2]],
  playa: [["sol", 7], ["nubes", 2], ["lluvia", 2], ["arcoiris", 1]],
  bosque: [["sol", 3], ["niebla", 3], ["lluvia", 3], ["nubes", 1]],
  nieve: [["sol", 3], ["nevada", 5], ["aurora", 2]],
  luna: [["sol", 5], ["estrellas", 3], ["aurora", 2]],
  guarderia: [["sol", 1]],
  casa: [["sol", 1]],
};

/** El tiempo de cada isla cambia cada día y es igual para todos. */
export function getWeather(day: string, island: IslandId): Weather {
  let table = CLIMATES[island];
  // En invierno la pradera y el bosque cambian la lluvia por nieve.
  if (getSeason(day) === "invierno" && (island === "pradera" || island === "bosque"))
    table = table.map(([w, n]) => [w === "lluvia" ? "nevada" : w, n]);
  const total = table.reduce((sum, [, n]) => sum + n, 0);
  let r = hash01(`clima:${day}:${island}`) * total;
  for (const [weather, n] of table) {
    r -= n;
    if (r < 0) return weather;
  }
  return "sol";
}
