/** Guion de la despedida, en segundos. Lo comparten la escena 3D y el sonido. */
export const BEATS = [0.9, 1.9, 3.1, 4.6];
export const COLLAPSE = 5.3;
export const SOUL = 7.2;
export const STAR = 11;
export const GRAVE = 11.5;
export const THUD = 12;
export const FAREWELL = 14.8;

export type DeathPhase = "fall" | "still" | "soul" | "grave" | "end";

export function deathPhaseAt(t: number): DeathPhase {
  if (t < COLLAPSE) return "fall";
  if (t < SOUL) return "still";
  if (t < GRAVE) return "soul";
  if (t < FAREWELL) return "grave";
  return "end";
}

/** Fuerza del latido: dos golpes seguidos, cada vez más débiles. */
export function heartbeatAt(t: number): number {
  let force = 0;
  BEATS.forEach((b, i) => {
    for (const [offset, power] of [[0, 1], [0.24, 0.65]]) {
      const s = t - b - offset;
      if (s >= 0 && s < 0.35) force = Math.max(force, power * (1 - i * 0.17) * Math.exp(-s * 11));
    }
  });
  return force;
}
