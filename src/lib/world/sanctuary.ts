/** Posiciones de la Plaza del Santuario y aplausos locales para las mascotas graduadas. */

import type { ResidentDTO } from "@/lib/game/types";
import { ISLANDS, type IslandId } from "./island-list";

const CHEERS_KEY = "tamago-sanctuary-cheers-v1";

export type CheerMap = Record<string, number>;

export interface PedestalSlot {
  x: number;
  z: number;
  yaw: number;
}

const clampCount = (n: unknown) => {
  const value = typeof n === "number" && Number.isFinite(n) ? Math.floor(n) : 0;
  return Math.max(0, value);
};

export function readCheers(): CheerMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CHEERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};
    const out: CheerMap = {};
    for (const [id, count] of Object.entries(parsed)) {
      out[id] = clampCount(count);
    }
    return out;
  } catch {
    return {};
  }
}

export function saveCheers(map: CheerMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CHEERS_KEY, JSON.stringify(map));
  } catch {
    // Sin almacenamiento disponible.
  }
}

export function addCheer(map: CheerMap, residentId: string): CheerMap {
  return {
    ...map,
    [residentId]: (map[residentId] ?? 0) + 1,
  };
}

/** Acomoda los pedestales en arco centrado, sin solapamiento para cualquier cantidad. */
export function sanctuaryPositions(count: number): PedestalSlot[] {
  if (count <= 0) return [];
  if (count === 1) return [{ x: 0, z: -0.2, yaw: 0 }];
  const spacing = 2.15;
  const center = (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => {
    const offset = i - center;
    const x = offset * spacing;
    const z = -0.25 - Math.min(1.5, offset * offset * 0.08);
    const yaw = Math.max(-0.25, Math.min(0.25, -offset * 0.08));
    return { x, z, yaw };
  });
}

/** Islas que tienen al menos una mascota graduada, en orden canónico. */
export function islandsWithResidents(residents: Array<Pick<ResidentDTO, "island">>): IslandId[] {
  const present = new Set(residents.map((r) => r.island));
  return ISLANDS.map((i) => i.id).filter((id) => present.has(id));
}

/** Está de expedición y todavía no ha vuelto. */
export const isAway = (r: Pick<ResidentDTO, "trip">, now = Date.now()) => r.trip !== null && new Date(r.trip.returnsAt).getTime() > now;
/** Ya ha vuelto y espera a que la recibas. */
export const isBack = (r: Pick<ResidentDTO, "trip">, now = Date.now()) => r.trip !== null && !isAway(r, now);
