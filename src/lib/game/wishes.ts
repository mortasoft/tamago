import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { hash01, pick } from "./random";

export type WishKind =
  | "travel"
  | "trick"
  | "photo"
  | "minigame"
  | "pet"
  | "treasure"
  | "friend";

export interface WishSpec {
  kind: WishKind;
  target: string | null;
  label: string;
}

export const MAX_WISHES_PER_DAY = 3;
export const WISH_COOLDOWN_MS = 60 * 60 * 1000; // 1 hora
export const WISH_COINS = 12;
export const WISH_BOND = 3;
export const WISH_XP = 18;
export const WISH_STREAK_MILESTONE = 7;
export const WISH_STREAK_BONUS_COINS = 60;

export function pickWish(
  seed: string,
  context: {
    currentIsland: IslandId;
    hasResidents: boolean;
    previousKind?: WishKind | null;
  }
): WishSpec {
  const kinds: WishKind[] = ["travel", "trick", "photo", "minigame", "pet", "treasure"];
  if (context.hasResidents) kinds.push("friend");
  const filtered = context.previousKind ? kinds.filter((k) => k !== context.previousKind) : kinds;
  const kind = pick(filtered.length ? filtered : kinds, hash01(`${seed}:kind`));

  if (kind === "travel") {
    const others = ISLANDS.filter((i) => i.id !== context.currentIsland);
    const dest = pick(others.length ? others : ISLANDS, hash01(`${seed}:island`));
    return {
      kind: "travel",
      target: dest.id,
      label: `Quiere visitar ${dest.name}`,
    };
  }
  if (kind === "trick") {
    return { kind: "trick", target: null, label: "Quiere practicar un truco" };
  }
  if (kind === "photo") {
    return { kind: "photo", target: null, label: "Quiere que le tomes una foto" };
  }
  if (kind === "minigame") {
    return { kind: "minigame", target: null, label: "Quiere jugar un minijuego" };
  }
  if (kind === "pet") {
    return { kind: "pet", target: null, label: "Quiere unos mimos y caricias" };
  }
  if (kind === "friend") {
    return { kind: "friend", target: null, label: "Quiere jugar con una amiga graduada" };
  }
  return { kind: "treasure", target: null, label: "Quiere encontrar un tesoro en la isla" };
}

export function wishMatches(
  wish: Pick<WishSpec, "kind" | "target"> | null | undefined,
  event: { kind: WishKind; target?: string | null }
): boolean {
  if (!wish) return false;
  if (wish.kind !== event.kind) return false;
  if (wish.target && event.target && wish.target !== event.target) return false;
  return true;
}

/** Diferencia en días calendario entre dos claves YYYY-MM-DD. */
export function dayDiff(fromDay: string, toDay: string): number {
  const a = Date.parse(`${fromDay}T00:00:00Z`);
  const b = Date.parse(`${toDay}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

/**
 * Calcula la nueva racha al cumplir un deseo hoy.
 * Si la mascota estuvo protegida por Guardería, la racha no se reinicia aunque hayan pasado días.
 */
export function computeNextWishStreak(
  currentStreak: number,
  lastStreakDay: string | null,
  today: string,
  protectedByDaycare: boolean
): { streak: number; incremented: boolean } {
  if (lastStreakDay === today) {
    return { streak: Math.max(1, currentStreak), incremented: false };
  }
  if (!lastStreakDay) {
    return { streak: 1, incremented: true };
  }
  const diff = dayDiff(lastStreakDay, today);
  if (diff === 1 || (diff > 1 && protectedByDaycare)) {
    return { streak: Math.max(0, currentStreak) + 1, incremented: true };
  }
  return { streak: 1, incremented: true };
}
