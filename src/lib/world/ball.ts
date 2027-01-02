/** Física de la pelota: rebota, gira, rueda y choca. Sin gráficos, para poder probarla. */
import type { IslandId } from "./island-list";

export const BALL_RADIUS = 0.22;
/** Hasta dónde llega su centro en una isla redonda. */
export const RIM = 2.45;
const SOFT_RIM = 2.2;
const MAX_TARGET = 1.75;
const STEP = 1 / 120;
/** Por debajo de este golpe ya no rebota: rueda. */
const QUIET = 0.45;
/** Pelota hueca: parte del roce que frena y parte que la hace girar. */
const HOLLOW = 2 / 3;
const DROP_POINT = { x: 0, z: 0.45 };
const CHASE_LIMIT = 9;
/** Más deprisa que esto no la agarra: le da un toque y sigue corriendo. */
const CATCH_SPEED = 1;
const MAX_TOUCHES = 2;
const RETURN_LIMIT = 5;

interface Common {
  x: number;
  z: number;
  /** Cuánto devuelve del golpe. */
  bounce?: number;
  /** Velocidad de lo que se mueve: empuja la pelota. */
  vx?: number;
  vz?: number;
  kind?: "solid" | "pet" | "self";
}
export type Collider =
  | (Common & { shape: "post"; r: number; h: number; base?: number })
  | (Common & { shape: "orb"; r: number; y: number })
  | (Common & { shape: "box"; hw: number; hd: number; h: number; turn?: number });

export interface Patch {
  x: number;
  z: number;
  rx: number;
  rz: number;
  kind: "water" | "ice";
}
export interface Ground {
  bounce: number;
  grip: number;
  /** Frenada al rodar, en unidades por segundo al cuadrado. */
  roll: number;
}
export interface BallWorld {
  gravity: number;
  ground: Ground;
  solids: Collider[];
  patches: Patch[];
  /** Paredes de una habitación; sin ellas, el límite es el borde de la isla. */
  room?: { x: number; back: number; front: number };
}

export interface BallHit {
  /** "self" es la mascota que va a por ella; "pet", cualquier otra. */
  on: "floor" | "solid" | "pet" | "self" | "water";
  force: number;
}

export type FetchPhase = "thrown" | "chasing" | "returning" | "done";
export interface BallState {
  phase: FetchPhase;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Giro, en radianes por segundo. */
  wx: number;
  wy: number;
  wz: number;
  elapsed: number;
  grounded: boolean;
  wet: boolean;
  /** Toques que le ha dado la mascota mientras la perseguía, y cuándo fue el último. */
  touches: number;
  touchedAt: number;
}

const WATER: Ground = { bounce: 0.2, grip: 0.3, roll: 5 };
const ICE: Ground = { bounce: 0.55, grip: 0.05, roll: 0.25 };
export const GROUNDS: Record<IslandId, Ground> = {
  pradera: { bounce: 0.66, grip: 0.5, roll: 1.7 },
  playa: { bounce: 0.42, grip: 0.7, roll: 3 },
  bosque: { bounce: 0.58, grip: 0.55, roll: 2 },
  nieve: { bounce: 0.45, grip: 0.35, roll: 2.4 },
  luna: { bounce: 0.68, grip: 0.5, roll: 2 },
  guarderia: { bounce: 0.7, grip: 0.5, roll: 1.6 },
  casa: { bounce: 0.7, grip: 0.45, roll: 1.4 },
};

const post = (x: number, z: number, r: number, h: number, base = 0): Collider => ({ shape: "post", x, z, r, h, base });
const orb = (x: number, y: number, z: number, r: number, bounce?: number): Collider => ({ shape: "orb", x, y, z, r, bounce });
const box = (x: number, z: number, hw: number, hd: number, h: number, turn = 0): Collider => ({ shape: "box", x, z, hw, hd, h, turn });
const tree = (x: number, z: number, s: number) => [post(x, z, 0.14 * s, s), orb(x, 1.2 * s, z, 0.6 * s, 0.3)];
const mushroom = (x: number, z: number, s: number) => [post(x, z, 0.2 * s, s), post(x, z, 0.72 * s, 1.5 * s, 0.95 * s)];
const pine = (x: number, z: number, s: number) => [post(x, z, 0.5 * s, 0.95 * s), post(x, z, 0.32 * s, 1.75 * s, 0.9 * s)];
const castle = (x: number, z: number, r: number, h: number) => [post(x, z, r, h), post(x, z, r * 0.6, h + r * 1.1, h)];

/** Lo que no se mueve de cada isla, con las medidas de islands.ts. */
export const SCENERY: Record<IslandId, Collider[]> = {
  pradera: [
    box(-1.35, -1.55, 0.53, 0.45, 0.8, 0.45),
    post(-1.35, -1.55, 0.6, 1.4, 0.78),
    ...Array.from({ length: 6 }, (_, i) => post(Math.cos(-0.35 - i * 0.17) * 2.6, Math.sin(-0.35 - i * 0.17) * 2.6, 0.06, 0.45)),
    ...tree(1.55, -1.5, 1.15),
    ...tree(0.55, -2.25, 0.85),
    ...tree(-2.45, -0.1, 0.75),
  ],
  playa: [
    post(-1.45, -1.18, 0.05, 1.5),
    ...castle(1.45, -1.55, 0.26, 0.7),
    ...castle(2, -1.2, 0.2, 0.5),
    ...castle(1, -1.95, 0.2, 0.52),
    post(0.15, -2.2, 0.14, 2),
    post(-2.45, -1.3, 0.14, 2),
  ],
  bosque: [
    ...mushroom(-1.5, -1.45, 1.55),
    ...mushroom(1.65, -1.35, 1.15),
    ...mushroom(0.45, -2.2, 0.85),
    ...mushroom(2.35, 0.15, 0.55),
    ...mushroom(-2.4, 0.25, 0.62),
    box(-1.85, 1.15, 0.55, 0.2, 0.42, Math.PI / 2 - 0.9),
  ],
  nieve: [
    orb(-1.4, 0, -1.4, 0.88),
    box(-1.07, -0.72, 0.38, 0.31, 0.5, 0.45),
    orb(2, 0.3, -0.75, 0.36, 0.25),
    orb(2, 0.78, -0.75, 0.25, 0.25),
    ...pine(1.15, -2, 1.2),
    ...pine(0.15, -2.35, 0.9),
    ...pine(-2.45, 0.1, 0.7),
  ],
  luna: [
    post(-1.4, -1.35, 0.62, 0.6),
    post(-1.4, -1.35, 0.46, 2.1),
    post(1.35, -1.7, 0.03, 1.15),
    ...([[2.15, -1.35, 0.5], [2.4, -1.05, 0.32], [1.95, -1.65, 0.36], [-2.5, -0.35, 0.4], [-2.35, -0.65, 0.26]] as const).map(([x, z, h]) => post(x, z, h * 0.28, h * 1.3)),
  ],
  guarderia: [],
  casa: [],
};
export const PONDS: Partial<Record<IslandId, Patch[]>> = {
  pradera: [{ x: 1.75, z: 0.95, rx: 0.6, rz: 0.43, kind: "water" }],
  nieve: [{ x: 1.75, z: 0.85, rx: 0.78, rz: 0.56, kind: "ice" }],
};

/** Choque con una superficie de normal (nx, ny, nz). Reparte el roce entre frenar y girar. Devuelve la fuerza. */
function strike(b: BallState, nx: number, ny: number, nz: number, bounce: number, grip: number, mx = 0, mz = 0): number {
  const ux = b.vx - mx;
  const uz = b.vz - mz;
  const into = ux * nx + b.vy * ny + uz * nz;
  if (into >= 0) return 0;
  const push = -into * (1 + (-into > QUIET ? bounce : 0));
  // Velocidad del punto de contacto, contando el giro.
  const sx = ux - BALL_RADIUS * (b.wy * nz - b.wz * ny);
  const sy = b.vy - BALL_RADIUS * (b.wz * nx - b.wx * nz);
  const sz = uz - BALL_RADIUS * (b.wx * ny - b.wy * nx);
  const along = sx * nx + sy * ny + sz * nz;
  const [tx, ty, tz] = [sx - along * nx, sy - along * ny, sz - along * nz];
  const slip = Math.hypot(tx, ty, tz);
  b.vx += nx * push;
  b.vy += ny * push;
  b.vz += nz * push;
  if (slip > 1e-5) {
    const d = Math.min(grip * push, slip / (1 + 1 / HOLLOW));
    const [cx, cy, cz] = [tx / slip, ty / slip, tz / slip];
    b.vx -= cx * d;
    b.vy -= cy * d;
    b.vz -= cz * d;
    const turn = d / (HOLLOW * BALL_RADIUS);
    b.wx += (ny * cz - nz * cy) * turn;
    b.wy += (nz * cx - nx * cz) * turn;
    b.wz += (nx * cy - ny * cx) * turn;
  }
  return -into;
}

/** Saca la pelota de un obstáculo y la hace rebotar. Devuelve la fuerza del golpe. */
function collide(b: BallState, c: Collider): number {
  let dx = b.x - c.x;
  let dz = b.z - c.z;
  let nx = 0;
  let ny = 0;
  let nz = 0;
  let depth: number;

  if (c.shape === "orb") {
    const dy = b.y - c.y;
    const d = Math.hypot(dx, dy, dz);
    depth = BALL_RADIUS + c.r - d;
    if (depth <= 0) return 0;
    if (d > 1e-4) [nx, ny, nz] = [dx / d, dy / d, dz / d];
    else ny = 1;
  } else {
    const turn = c.shape === "box" ? (c.turn ?? 0) : 0;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    if (turn) [dx, dz] = [dx * cos - dz * sin, dx * sin + dz * cos];
    const base = c.shape === "post" ? (c.base ?? 0) : 0;
    const flat = Math.hypot(dx, dz);
    let px: number;
    let pz: number;
    if (c.shape === "box") {
      px = Math.max(-c.hw, Math.min(c.hw, dx));
      pz = Math.max(-c.hd, Math.min(c.hd, dz));
    } else {
      const k = flat > c.r ? c.r / flat : 1;
      px = dx * k;
      pz = dz * k;
    }
    const py = Math.max(base, Math.min(c.h, b.y));
    const d = Math.hypot(dx - px, b.y - py, dz - pz);
    if (d >= BALL_RADIUS) return 0;
    if (d > 1e-4) {
      [nx, ny, nz] = [(dx - px) / d, (b.y - py) / d, (dz - pz) / d];
      depth = BALL_RADIUS - d;
    } else {
      // Se ha metido dentro: sale por donde menos le cueste.
      const up = c.h - b.y;
      const side = c.shape === "box" ? Math.min(c.hw - Math.abs(dx), c.hd - Math.abs(dz)) : c.r - flat;
      if (up < side) ny = 1;
      else if (c.shape === "box") {
        if (c.hw - Math.abs(dx) < c.hd - Math.abs(dz)) nx = dx < 0 ? -1 : 1;
        else nz = dz < 0 ? -1 : 1;
      } else if (flat > 1e-4) [nx, nz] = [dx / flat, dz / flat];
      else nz = 1;
      depth = BALL_RADIUS + Math.min(up, side);
    }
    // Las cimas son algo redondas: no se queda arriba, donde nadie la alcanza.
    if (ny > 0.9) {
      const [ox, oz] = flat > 0.02 ? [dx / flat, dz / flat] : [0, 1];
      const len = Math.hypot(nx + ox * 0.3, ny, nz + oz * 0.3);
      [nx, ny, nz] = [(nx + ox * 0.3) / len, ny / len, (nz + oz * 0.3) / len];
    }
    if (turn) [nx, nz] = [nx * cos + nz * sin, -nx * sin + nz * cos];
  }
  b.x += nx * depth;
  b.y += ny * depth;
  b.z += nz * depth;
  return strike(b, nx, ny, nz, c.bounce ?? 0.55, 0.35, c.vx, c.vz);
}

/** Avanza la pelota. Parte el fotograma en pasos cortos: no atraviesa nada aunque vaya lento. */
export function moveBall(b: BallState, dt: number, world: BallWorld, hits: BallHit[] = []): BallHit[] {
  const steps = Math.max(1, Math.ceil(dt / STEP));
  const h = dt / steps;
  for (let i = 0; i < steps; i += 1) {
    b.vy -= world.gravity * h;
    b.x += b.vx * h;
    b.y += b.vy * h;
    b.z += b.vz * h;

    const patch = world.patches.find((p) => ((b.x - p.x) / p.rx) ** 2 + ((b.z - p.z) / p.rz) ** 2 < 1);
    const ground = patch ? (patch.kind === "ice" ? ICE : WATER) : world.ground;
    b.grounded = b.y <= BALL_RADIUS + 0.004;
    const wet = b.grounded && patch?.kind === "water";
    if (wet && !b.wet) hits.push({ on: "water", force: Math.hypot(b.vx, b.vy, b.vz) });
    b.wet = wet;
    if (b.y < BALL_RADIUS) {
      b.y = BALL_RADIUS;
      const force = strike(b, 0, 1, 0, ground.bounce, ground.grip);
      if (force > QUIET && !wet) hits.push({ on: "floor", force });
    }
    if (b.grounded) {
      const speed = Math.hypot(b.vx, b.vz);
      const keep = speed > 1e-4 ? Math.max(0, 1 - (ground.roll * h) / speed) : 0;
      b.vx *= keep;
      b.vz *= keep;
      b.wx *= keep;
      b.wz *= keep;
      b.wy *= 1 - Math.min(1, 2 * h);
    }

    for (const c of world.solids) {
      const force = collide(b, c);
      if (force > QUIET) hits.push({ on: c.kind ?? "solid", force });
    }
    if (b.y < BALL_RADIUS) b.y = BALL_RADIUS;

    const r = Math.hypot(b.x, b.z);
    if (world.room) {
      const { x, back, front } = world.room;
      const walls: Array<[number, number, number]> = [[x - BALL_RADIUS - b.x, -1, 0], [x - BALL_RADIUS + b.x, 1, 0], [b.z - back - BALL_RADIUS, 0, 1], [front - BALL_RADIUS - b.z, 0, -1]];
      for (const [gap, nx, nz] of walls) {
        if (gap >= 0) continue;
        b.x -= nx * gap;
        b.z -= nz * gap;
        const force = strike(b, nx, 0, nz, 0.6, 0.35);
        if (force > QUIET) hits.push({ on: "solid", force });
      }
    } else if (r > SOFT_RIM) {
      // El borde de la isla sube un poco: la pelota vuelve sola y no se cae.
      const [nx, nz] = [-b.x / r, -b.z / r];
      const lift = 16 * (r - SOFT_RIM) * h;
      b.vx += nx * lift;
      b.vz += nz * lift;
      if (r > RIM) {
        b.x = -nx * RIM;
        b.z = -nz * RIM;
        strike(b, nx, 0, nz, 0.3, 0.2);
      }
    }
  }
  return hits;
}

const resting = (b: BallState) => b.grounded && Math.hypot(b.vx, b.vz) < 0.05 && Math.abs(b.vy) < 0.2;

/** Lanza la pelota para que, sin nada en medio, acabe parándose cerca de donde apuntas. Con `zest` mayor que 1 se pasa de largo. */
export function throwBallAt(from: { x: number; y: number; z: number }, to: { x: number; z: number }, world: BallWorld, zest = 1): BallState {
  const reach = Math.hypot(to.x, to.z);
  const k = reach > MAX_TARGET ? MAX_TARGET / reach : 1;
  const dx = to.x * k - from.x;
  const dz = to.z * k - from.z;
  const far = Math.hypot(dx, dz);
  const time = 0.55 * Math.sqrt(11 / world.gravity);
  const launch = (share: number): BallState => ({
    phase: "thrown",
    x: from.x, y: from.y, z: from.z,
    vx: (dx * share) / time, vz: (dz * share) / time,
    vy: (BALL_RADIUS - from.y) / time + (world.gravity * time) / 2,
    wx: 0, wy: 0, wz: 0,
    elapsed: 0, grounded: false, wet: false, touches: 0, touchedAt: 0,
  });
  if (far < 0.05) return launch(1);
  const open: BallWorld = { gravity: world.gravity, ground: world.ground, solids: [], patches: [], room: { x: 99, back: -99, front: 99 } };
  let low = 0.1;
  let high = 1.2;
  for (let i = 0; i < 7; i += 1) {
    const share = (low + high) / 2;
    const b = launch(share);
    for (let t = 0; t < 12 && !resting(b); t += 1 / 30) moveBall(b, 1 / 30, open);
    if (Math.hypot(b.x - from.x, b.z - from.z) > far) high = share;
    else low = share;
  }
  return launch(((low + high) / 2) * zest);
}

export interface Fetcher {
  x: number;
  z: number;
  /** Medio ancho y alto del cuerpo. */
  r: number;
  h: number;
}
export interface FetchStep {
  hits: BallHit[];
  /** Acaba de botar: sale corriendo a por ella. */
  started: boolean;
  /** Le ha dado un toque y la bola sigue. */
  kicked: boolean;
  pickedUp: boolean;
  delivered: boolean;
}

export function stepFetch(b: BallState, dt: number, pet: Fetcher, world: BallWorld): FetchStep {
  const out: FetchStep = { hits: [], started: false, kicked: false, pickedUp: false, delivered: false };
  b.elapsed += dt;
  if (b.phase === "thrown" || b.phase === "chasing") {
    const body: Collider = { shape: "post", x: pet.x, z: pet.z, r: pet.r, h: pet.h, bounce: 0.5, kind: "self" };
    const playing = b.phase === "thrown" || b.touches < MAX_TOUCHES;
    // El decorado va detrás: si la mascota la aprieta contra un árbol, manda el árbol.
    moveBall(b, dt, playing ? { ...world, solids: [body, ...world.solids] } : world, out.hits);
  }
  if (b.phase === "thrown") {
    if (out.hits.length || b.elapsed > 3) {
      b.phase = "chasing";
      b.elapsed = 0;
      out.started = true;
    }
  } else if (b.phase === "chasing") {
    const dx = b.x - pet.x;
    const dz = b.z - pet.z;
    const apart = Math.hypot(dx, dz);
    const near = apart < pet.r + BALL_RADIUS + 0.1 && b.y < pet.h * 0.5 + BALL_RADIUS;
    const fast = Math.hypot(b.vx, b.vz) > CATCH_SPEED;
    const rested = b.elapsed - b.touchedAt > 0.5;
    if (near && rested && fast && b.touches < MAX_TOUCHES) {
      // Un toque hacia delante, algo hacia dentro de la isla.
      const [ax, az] = apart > 0.01 ? [dx / apart, dz / apart] : [0, 1];
      const kx = ax - b.x * 0.35;
      const kz = az - b.z * 0.35;
      const k = 1.7 / Math.max(0.01, Math.hypot(kx, kz));
      b.vx = kx * k;
      b.vz = kz * k;
      b.vy = 2.8 * Math.sqrt(world.gravity / 11);
      b.touches += 1;
      b.touchedAt = b.elapsed;
      out.kicked = true;
    } else if ((near && rested && (!fast || b.touches >= MAX_TOUCHES)) || b.elapsed > CHASE_LIMIT) {
      b.phase = "returning";
      b.elapsed = 0;
      out.pickedUp = true;
    }
  } else if (b.phase === "returning") {
    const home = Math.hypot(pet.x - DROP_POINT.x, pet.z - DROP_POINT.z) < 0.45;
    // Que dé tiempo a verla con la bola, aunque la haya cogido ahí mismo.
    if ((home && b.elapsed > 0.6) || b.elapsed > RETURN_LIMIT) {
      b.phase = "done";
      out.delivered = true;
    }
  }
  return out;
}

/** Hacia dónde correr: un poco por delante de la pelota. */
export function chasePoint(b: BallState, world: BallWorld): { x: number; z: number } {
  let x = b.x + b.vx * 0.3;
  let z = b.z + b.vz * 0.3;
  if (world.room) {
    x = Math.max(BALL_RADIUS - world.room.x, Math.min(world.room.x - BALL_RADIUS, x));
    z = Math.max(world.room.back + BALL_RADIUS, Math.min(world.room.front - BALL_RADIUS, z));
  } else {
    const r = Math.hypot(x, z);
    if (r > RIM) [x, z] = [(x / r) * RIM, (z / r) * RIM];
  }
  return { x, z };
}
