import type { LineageId } from "@/lib/game/types";

export type IslandId = "pradera" | "playa" | "bosque" | "nieve" | "luna" | "guarderia" | "casa";

/** Islas a las que se puede viajar. La Guardería solo se visita en pausa y a la casa se entra desde cualquiera. */
export const ISLANDS: Array<{ id: IslandId; name: string }> = [
  { id: "pradera", name: "Pradera" },
  { id: "playa", name: "Playa" },
  { id: "bosque", name: "Bosque de setas" },
  { id: "nieve", name: "Nieve" },
  { id: "luna", name: "Luna" },
];

export const HOME_ISLAND: Record<LineageId, IslandId> = {
  aves: "playa",
  conejos: "pradera",
  roedores: "bosque",
  cachorros: "nieve",
  clasica: "luna",
  dragones: "nieve",
  hadas: "bosque",
  pelea: "pradera",
  fantasma: "luna",
};

export function isIsland(value: unknown): value is IslandId {
  return ISLANDS.some((i) => i.id === value);
}
