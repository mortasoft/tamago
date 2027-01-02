/** Reglas puras de interacción directa en el mundo 3D: caricias y muebles. */

export const RUB_START_PX = 24;
export const PET_HEART_INTERVAL = 0.24;
export const PET_VOICE_INTERVAL = 0.95;

export type DecorAct = "sit" | "look" | "peck" | "wave" | "cheer" | "sing" | "spin";

export interface DecorBehavior {
  act: DecorAct;
  duration: number;
  offset: number;
  sparkle: "heart" | "star" | null;
  message: string;
}

export const DECOR_BEHAVIORS: Record<string, DecorBehavior> = {
  banco: { act: "sit", duration: 4.2, offset: 0.55, sparkle: "heart", message: "descansa en el banco." },
  fuente: { act: "look", duration: 3.4, offset: 0.85, sparkle: "star", message: "observa el agua de la fuente." },
  molinillo: { act: "cheer", duration: 2.4, offset: 0.72, sparkle: "star", message: "juega con el molinillo." },
  columpio: { act: "wave", duration: 3.0, offset: 0.85, sparkle: "heart", message: "se divierte junto al columpio." },
  jardinera: { act: "peck", duration: 2.6, offset: 0.7, sparkle: "heart", message: "olfatea las flores." },
  tienda: { act: "sit", duration: 4.0, offset: 0.85, sparkle: "heart", message: "se resguarda en la tienda." },
  globos: { act: "cheer", duration: 2.2, offset: 0.72, sparkle: "star", message: "persigue los globos." },
  farola: { act: "look", duration: 2.8, offset: 0.68, sparkle: null, message: "admira la farola." },
  sofa: { act: "sit", duration: 5, offset: 0.75, sparkle: "heart", message: "descansa junto al sofá." },
  estanteria: { act: "look", duration: 3, offset: 0.8, sparkle: "star", message: "elige un cuento." },
  monstera: { act: "peck", duration: 2.4, offset: 0.8, sparkle: null, message: "olisquea la planta." },
  pecera: { act: "look", duration: 4, offset: 0.8, sparkle: "heart", message: "sigue a los peces con la mirada." },
  piano: { act: "sing", duration: 3, offset: 0.9, sparkle: "star", message: "canta junto al piano." },
  tocadiscos: { act: "spin", duration: 1.6, offset: 0.85, sparkle: "star", message: "baila con la música." },
  mesa_te: { act: "sit", duration: 4, offset: 0.9, sparkle: "heart", message: "se sienta a tomar el té." },
  baul: { act: "cheer", duration: 2.2, offset: 0.8, sparkle: "star", message: "rebusca entre los juguetes." },
  lampara_lava: { act: "look", duration: 3.4, offset: 0.75, sparkle: null, message: "se queda mirando las burbujas." },
  lampara_seta: { act: "sit", duration: 4, offset: 0.75, sparkle: "star", message: "se acurruca bajo la seta." },
  bola_nieve: { act: "look", duration: 3.6, offset: 0.75, sparkle: "star", message: "mira caer la nieve de la bola." },
  telescopio: { act: "look", duration: 4, offset: 0.8, sparkle: "star", message: "busca la Luna con el telescopio." },
};

const MAX_APPROACH_RADIUS = 1.85;

/** Punto delante del mueble mirando hacia el centro de la isla. */
export function approachPoint(x: number, z: number, offset: number): { x: number; z: number } {
  const len = Math.hypot(x, z);
  const scale = len > 0.001 ? Math.max(0, len - offset) / len : 0;
  let tx = x * scale;
  let tz = z * scale;
  const dist = Math.hypot(tx, tz);
  if (dist > MAX_APPROACH_RADIUS) {
    tx = (tx / dist) * MAX_APPROACH_RADIUS;
    tz = (tz / dist) * MAX_APPROACH_RADIUS;
  }
  return { x: tx, z: tz };
}

export interface PlacedDecor {
  slot: number;
  itemId: string;
  x: number;
  z: number;
}

export interface DecorPick {
  slot: number;
  itemId: string;
  decorX: number;
  decorZ: number;
  targetX: number;
  targetZ: number;
  behavior: DecorBehavior;
}

export function pickDecorInteraction(placed: PlacedDecor[], random: () => number = Math.random): DecorPick | null {
  const candidates = placed.filter((d) => d.itemId in DECOR_BEHAVIORS);
  if (!candidates.length) return null;
  const chosen = candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
  const behavior = DECOR_BEHAVIORS[chosen.itemId];
  const target = approachPoint(chosen.x, chosen.z, behavior.offset);
  return {
    slot: chosen.slot,
    itemId: chosen.itemId,
    decorX: chosen.x,
    decorZ: chosen.z,
    targetX: target.x,
    targetZ: target.z,
    behavior,
  };
}
