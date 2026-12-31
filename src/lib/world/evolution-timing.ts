/** Ritmo de la evolución, en segundos. Lo comparten la escena 3D y el sonido. */
export const CHARGE = 1.3;
export const MORPH = 4.2;
export const REVEAL = 2.6;

const START_RATE = 0.8;
/** Impar: el último cambio deja a la vista la forma nueva. */
const SWAPS = 15;
const ACCEL = (SWAPS - START_RATE * MORPH) / MORPH ** 2;

/** Qué forma se ve y a qué tamaño, a los `s` segundos de empezar el cambio. */
export function morphAt(s: number): { isNew: boolean; size: number } {
  const t = Math.min(MORPH, Math.max(0, s));
  const phase = 0.5 + START_RATE * t + ACCEL * t * t;
  const swaps = Math.floor(phase + 1e-6);
  return { isNew: swaps % 2 === 1, size: 0.4 + 0.6 * Math.max(0, Math.sin((phase - swaps) * Math.PI)) ** 0.6 };
}

/** Momentos en que cambia la silueta: cada vez más seguidos. */
export function swapTimes(): number[] {
  return Array.from({ length: SWAPS }, (_, i) => {
    const c = i + 0.5;
    return (-START_RATE + Math.sqrt(START_RATE ** 2 + 4 * ACCEL * c)) / (2 * ACCEL);
  });
}
