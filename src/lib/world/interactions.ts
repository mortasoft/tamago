/** Reglas puras de interacción directa en el mundo 3D: caricias, muebles y pelota. */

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
const MAX_BALL_RADIUS = 1.75;
const BALL_RADIUS = 0.22;
const DROP_POINT = { x: 0, z: 0.45 };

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

export type FetchPhase = "thrown" | "chasing" | "returning" | "done";

export interface FetchBallState {
  phase: FetchPhase;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  bounces: number;
  elapsed: number;
}

export interface FetchStepResult {
  bounced: boolean;
  pickedUp: boolean;
  delivered: boolean;
}

export function createFetchBall(
  from: { x: number; y: number; z: number },
  to: { x: number; z: number },
  gravity = 11
): FetchBallState {
  let tx = to.x;
  let tz = to.z;
  const dist = Math.hypot(tx, tz);
  if (dist > MAX_BALL_RADIUS) {
    tx = (tx / dist) * MAX_BALL_RADIUS;
    tz = (tz / dist) * MAX_BALL_RADIUS;
  }
  const flightTime = 0.65;
  const vx = (tx - from.x) / flightTime;
  const vz = (tz - from.z) / flightTime;
  const vy = (BALL_RADIUS - from.y + 0.5 * gravity * flightTime * flightTime) / flightTime;
  return {
    phase: "thrown",
    x: from.x,
    y: Math.max(BALL_RADIUS, from.y),
    z: from.z,
    vx,
    vy,
    vz,
    bounces: 0,
    elapsed: 0,
  };
}

export function stepFetchBall(
  state: FetchBallState,
  dt: number,
  petPos: { x: number; z: number },
  gravity = 11
): FetchStepResult {
  let bounced = false;
  let pickedUp = false;
  let delivered = false;
  state.elapsed += dt;

  if (state.phase === "thrown") {
    state.vy -= gravity * dt;
    state.x += state.vx * dt;
    state.y += state.vy * dt;
    state.z += state.vz * dt;
    if (state.y <= BALL_RADIUS) {
      state.y = BALL_RADIUS;
      state.bounces += 1;
      bounced = true;
      state.vx *= 0.55;
      state.vz *= 0.55;
      state.vy = -state.vy * 0.48;
      if (state.bounces >= 2 || Math.abs(state.vy) < 0.7) {
        state.vy = 0;
        state.vx = 0;
        state.vz = 0;
        state.phase = "chasing";
        state.elapsed = 0;
      }
    }
    const r = Math.hypot(state.x, state.z);
    if (r > MAX_BALL_RADIUS) {
      state.x = (state.x / r) * MAX_BALL_RADIUS;
      state.z = (state.z / r) * MAX_BALL_RADIUS;
    }
  } else if (state.phase === "chasing") {
    state.y = BALL_RADIUS;
    if (Math.hypot(petPos.x - state.x, petPos.z - state.z) < 0.58 || state.elapsed > 5.5) {
      state.phase = "returning";
      state.elapsed = 0;
      pickedUp = true;
    }
  } else if (state.phase === "returning") {
    if (Math.hypot(petPos.x - DROP_POINT.x, petPos.z - DROP_POINT.z) < 0.45 || state.elapsed > 5) {
      state.phase = "done";
      delivered = true;
    }
  }

  return { bounced, pickedUp, delivered };
}
