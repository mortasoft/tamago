/** Posiciones del Jardín del Recuerdo y tributos locales (flores y velas). */

const TRIBUTES_KEY = "tamago-memorial-tributes-v1";

export const TRIBUTE_LIMITS = {
  flower: 3,
  candle: 3,
} as const;

export type TributeKind = keyof typeof TRIBUTE_LIMITS;

export interface TributeCounts {
  flowers: number;
  candles: number;
}

export type TributeMap = Record<string, TributeCounts>;

export interface GraveSlot {
  x: number;
  z: number;
  yaw: number;
}

const clampCount = (n: unknown, max: number) => {
  const value = typeof n === "number" && Number.isFinite(n) ? Math.floor(n) : 0;
  return Math.max(0, Math.min(max, value));
};

export function canAddTribute(counts: TributeCounts | undefined, kind: TributeKind): boolean {
  const current = kind === "flower" ? (counts?.flowers ?? 0) : (counts?.candles ?? 0);
  return current < TRIBUTE_LIMITS[kind];
}

export function readTributes(): TributeMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(TRIBUTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<TributeCounts>>;
    if (!parsed || typeof parsed !== "object") return {};
    const out: TributeMap = {};
    for (const [id, counts] of Object.entries(parsed)) {
      if (!counts || typeof counts !== "object") continue;
      out[id] = {
        flowers: clampCount(counts.flowers, TRIBUTE_LIMITS.flower),
        candles: clampCount(counts.candles, TRIBUTE_LIMITS.candle),
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveTributes(map: TributeMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TRIBUTES_KEY, JSON.stringify(map));
  } catch {
    // Sin almacenamiento disponible.
  }
}

export function addTribute(map: TributeMap, petId: string, kind: TributeKind): TributeMap {
  const prev = map[petId] ?? { flowers: 0, candles: 0 };
  if (!canAddTribute(prev, kind)) return map;
  return {
    ...map,
    [petId]: {
      flowers: Math.min(TRIBUTE_LIMITS.flower, prev.flowers + (kind === "flower" ? 1 : 0)),
      candles: Math.min(TRIBUTE_LIMITS.candle, prev.candles + (kind === "candle" ? 1 : 0)),
    },
  };
}

/** Acomoda las lápidas en un arco suave centrado, evitando solapamientos para cualquier cantidad. */
export function gravePositions(count: number): GraveSlot[] {
  if (count <= 0) return [];
  if (count === 1) return [{ x: 0, z: -0.3, yaw: 0 }];
  const spacing = 2.05;
  const center = (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => {
    const offset = i - center;
    const x = offset * spacing;
    const z = -0.35 - Math.min(1.6, offset * offset * 0.08);
    const yaw = Math.max(-0.25, Math.min(0.25, -offset * 0.08));
    return { x, z, yaw };
  });
}

export const GRID_X = 1.5;
export const GRID_Z = 1.75;

/** Vista general: filas de `columns` lápidas; la primera, al fondo a la izquierda. La última fila va centrada. */
export function gridPositions(count: number, columns: number): GraveSlot[] {
  const cols = Math.max(1, Math.min(columns, count));
  const rows = Math.ceil(count / cols);
  return Array.from({ length: Math.max(0, count) }, (_, i) => {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? count - row * cols : cols;
    return { x: ((i % cols) - (inRow - 1) / 2) * GRID_X, z: (row - (rows - 1) / 2) * GRID_Z, yaw: 0 };
  });
}
