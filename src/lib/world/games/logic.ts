import type { MiniGameType } from "@/lib/game/types";

/** Reglas de los juegos 3D (islas y clásicos), sin dibujo: la escena solo copia lo que hay aquí. */

export interface Thing {
  id: number;
  /** Modelo de `items.ts`. */
  model: string;
  good: boolean;
  x: number;
  y: number;
  z: number;
  size: number;
}

export type GameInput =
  /** Posición horizontal del dedo, de -1 a 1. */
  | { kind: "aim"; x: number }
  | { kind: "step"; dir: -1 | 1 }
  | { kind: "tap" }
  | { kind: "hole"; index: number }
  | { kind: "choice"; index: 0 | 1 | 2 };

export type GameEvent = { kind: "good" | "bad" | "bite" | "jump"; x: number; y: number; z: number };

type Random = () => number;

export abstract class IslandGame {
  time = 0;
  score = 0;
  readonly things: Thing[] = [];
  /** Dónde está la mascota. */
  readonly pet = { x: 0, y: 0, z: 0 };
  /** Lo que acaba de pasar; la escena lo lee y lo vacía. */
  events: GameEvent[] = [];
  protected nextSpawn = 0.6;
  private ids = 0;

  constructor(readonly length: number, protected readonly random: Random) {}

  get left() {
    return Math.max(0, this.length - this.time);
  }
  get done() {
    return this.time >= this.length;
  }
  get statusText(): string {
    return `${Math.ceil(this.left)} s`;
  }
  get banner(): string | null {
    return null;
  }

  update(dt: number) {
    if (this.done) return;
    this.time += dt;
    this.step(dt);
  }

  abstract input(input: GameInput): void;
  protected abstract step(dt: number): void;

  protected add(model: string, good: boolean, x: number, y: number, z: number, size: number) {
    const thing: Thing = { id: (this.ids += 1), model, good, x, y, z, size };
    this.things.push(thing);
    return thing;
  }

  protected remove(thing: Thing) {
    const i = this.things.indexOf(thing);
    if (i >= 0) this.things.splice(i, 1);
  }

  protected hit(good: boolean, at: { x: number; y: number; z: number }) {
    this.score = Math.max(0, this.score + (good ? 1 : -2));
    this.events.push({ kind: good ? "good" : "bad", x: at.x, y: at.y, z: at.z });
  }
}

const FRUITS = ["manzana", "helado", "tarta"];

/** Pradera: la mascota corre bajo la fruta que cae. */
export class FruitGame extends IslandGame {
  static readonly reach = 2.1;
  private goal = 0;

  input(input: GameInput) {
    if (input.kind === "aim") this.goal = input.x * FruitGame.reach;
    if (input.kind === "step") this.goal += input.dir * 0.75;
    this.goal = Math.max(-FruitGame.reach, Math.min(FruitGame.reach, this.goal));
  }

  protected step(dt: number) {
    const gap = this.goal - this.pet.x;
    this.pet.x += Math.sign(gap) * Math.min(Math.abs(gap), 5.2 * dt);
    this.nextSpawn -= dt;
    if (this.nextSpawn <= 0) {
      this.nextSpawn = 0.72 - this.time * 0.006;
      const good = this.random() < 0.74;
      this.add(good ? FRUITS[Math.floor(this.random() * 3)] : "piedra", good, (this.random() * 2 - 1) * 1.9, 5, 0.3, 0.42);
    }
    const speed = 2.3 + this.time * 0.05;
    for (const t of [...this.things]) {
      t.y -= speed * dt;
      if (t.y < 1.3 && t.y > 0.2 && Math.abs(t.x - this.pet.x) < 0.62) {
        this.remove(t);
        this.hit(t.good, t);
      } else if (t.y < -0.3) this.remove(t);
    }
  }
}

/** Playa: esperar a que pique y tirar a tiempo. */
export class FishingGame extends IslandGame {
  state: "wait" | "bite" | "pull" = "wait";
  private clock = 0;
  private until = 1.8;
  readonly float: Thing;

  constructor(length: number, random: Random) {
    super(length, random);
    this.float = this.add("corcho", true, 0, 0, 2.4, 0.5);
  }

  input(input: GameInput) {
    if (input.kind !== "tap" || this.done) return;
    if (this.state === "bite") {
      const fish = this.add("pez", true, 0, 0.2, 2.4, 0.6);
      this.hit(true, fish);
      this.go("pull", 0.8);
    } else if (this.state === "wait") {
      // Tirar antes de tiempo espanta al pez.
      this.events.push({ kind: "bad", ...this.float });
      this.go("wait", 1.6 + this.random() * 1.4);
    }
  }

  private go(state: FishingGame["state"], until: number) {
    this.state = state;
    this.clock = 0;
    this.until = until;
  }

  protected step(dt: number) {
    this.clock += dt;
    for (const fish of this.things.filter((t) => t.model === "pez")) {
      const t = this.clock / 0.8;
      fish.y = 0.2 + Math.sin(Math.min(1, t) * Math.PI) * 2.1;
      fish.z = 2.4 - t * 1.7;
      if (this.state !== "pull") this.remove(fish);
    }
    const dip = this.state === "bite" ? -0.28 + Math.sin(this.time * 26) * 0.05 : Math.sin(this.time * 2.4) * 0.05;
    this.float.y += (dip - this.float.y) * Math.min(1, dt * 14);
    if (this.clock < this.until) return;
    if (this.state === "wait") {
      this.go("bite", 0.95);
      this.events.push({ kind: "bite", ...this.float });
    } else this.go("wait", 1.1 + this.random() * 1.9);
  }
}

export const HOLES: Array<[number, number]> = [[-1.35, 0.35], [0, 0.15], [1.35, 0.35], [-0.75, 1.45], [0.75, 1.45]];

/** Bosque: tocar las setas rojas antes de que se escondan. */
export class MushroomGame extends IslandGame {
  private readonly ages = new Map<number, { hole: number; age: number }>();
  static readonly stay = 1.35;

  input(input: GameInput) {
    if (input.kind !== "hole" || this.done) return;
    const t = this.at(input.index);
    if (!t) return;
    this.remove(t);
    this.ages.delete(t.id);
    this.hit(t.good, t);
  }

  at(hole: number) {
    return this.things.find((t) => this.ages.get(t.id)?.hole === hole);
  }

  protected step(dt: number) {
    this.nextSpawn -= dt;
    const free = HOLES.map((_, i) => i).filter((i) => !this.at(i));
    if (this.nextSpawn <= 0 && free.length) {
      this.nextSpawn = 0.78 - this.time * 0.008;
      const hole = free[Math.floor(this.random() * free.length)];
      const good = this.random() < 0.72;
      const [x, z] = HOLES[hole];
      const t = this.add(good ? "seta_buena" : "seta_mala", good, x, -0.8, z, 0.72);
      this.ages.set(t.id, { hole, age: 0 });
    }
    for (const t of [...this.things]) {
      const info = this.ages.get(t.id)!;
      info.age += dt;
      const up = Math.min(1, info.age / 0.16, (MushroomGame.stay - info.age) / 0.16);
      t.y = -0.8 + Math.max(0, up) * 0.8;
      if (info.age >= MushroomGame.stay) {
        this.remove(t);
        this.ages.delete(t.id);
      }
    }
  }
}

export const LANES = [-1.3, 0, 1.3];

/** Nieve: tres carriles, estrellas y pinos. */
export class SledGame extends IslandGame {
  lane = 1;
  speed = 6.5;

  input(input: GameInput) {
    const dir = input.kind === "step" ? input.dir : 0;
    this.lane = Math.max(0, Math.min(2, this.lane + dir));
  }

  protected step(dt: number) {
    this.speed = 6.5 + this.time * 0.09;
    this.pet.x += (LANES[this.lane] - this.pet.x) * Math.min(1, dt * 11);
    this.nextSpawn -= dt;
    if (this.nextSpawn <= 0) {
      this.nextSpawn = 0.95;
      const star = Math.floor(this.random() * 3);
      const tree = (star + 1 + Math.floor(this.random() * 2)) % 3;
      this.add("estrella", true, LANES[star], 0.35, -18, 0.62);
      this.add("pino", false, LANES[tree], 0, -18, 0.9);
    }
    for (const t of [...this.things]) {
      t.z += this.speed * dt;
      if (t.z > -0.35 && t.z < 0.7 && Math.abs(t.x - this.pet.x) < 0.6) {
        this.remove(t);
        this.hit(t.good, t);
      } else if (t.z > 4) this.remove(t);
    }
  }
}

/** Luna: correr, saltar cristales y alcanzar estrellas con poca gravedad. */
export class MoonGame extends IslandGame {
  private vy = 0;
  private jumps = 0;
  private count = 0;
  readonly speed = 3.6;

  input(input: GameInput) {
    if (input.kind !== "tap" || this.jumps >= 2 || this.done) return;
    this.jumps += 1;
    this.vy = 4.1;
    this.events.push({ kind: "jump", ...this.pet });
  }

  protected step(dt: number) {
    this.vy -= 6.4 * dt;
    this.pet.y = Math.max(0, this.pet.y + this.vy * dt);
    if (this.pet.y === 0) {
      this.vy = Math.max(0, this.vy);
      this.jumps = 0;
    }
    this.nextSpawn -= dt;
    if (this.nextSpawn <= 0) {
      this.nextSpawn = 0.95;
      this.count += 1;
      // Cada tres estrellas hay un cristal que saltar.
      if (this.count % 4 === 0) this.add("cristal", false, 6.5, 0, 0, 0.7);
      else this.add("estrella", true, 6.5, [0.35, 1.45, 2.3][Math.floor(this.random() * 3)], 0, 0.5);
    }
    for (const t of [...this.things]) {
      t.x -= this.speed * dt;
      const reach = t.good ? 0.75 : 0.5;
      const high = t.good ? Math.abs(t.y + 0.3 - (this.pet.y + 0.6)) < 0.95 : this.pet.y < 0.65;
      if (Math.abs(t.x) < reach && high) {
        this.remove(t);
        this.hit(t.good, t);
      } else if (t.x < -6) this.remove(t);
    }
  }
}

/** Clásico: atrapar estrellas y esquivar cacas. */
export class CatchGame extends IslandGame {
  static readonly reach = 2.1;
  private goal = 0;

  input(input: GameInput) {
    if (input.kind === "aim") this.goal = input.x * CatchGame.reach;
    if (input.kind === "step") this.goal += input.dir * 0.85;
    this.goal = Math.max(-CatchGame.reach, Math.min(CatchGame.reach, this.goal));
  }

  protected step(dt: number) {
    const gap = this.goal - this.pet.x;
    this.pet.x += Math.sign(gap) * Math.min(Math.abs(gap), 5.6 * dt);
    this.nextSpawn -= dt;
    if (this.nextSpawn <= 0) {
      this.nextSpawn = 0.64 - this.time * 0.006;
      const good = this.random() < 0.68;
      this.add(good ? "estrella" : "caca", good, (this.random() * 2 - 1) * 1.9, 5, 0.3, 0.44);
    }
    const speed = 2.45 + this.time * 0.055;
    for (const t of [...this.things]) {
      t.y -= speed * dt;
      if (t.y < 1.3 && t.y > 0.2 && Math.abs(t.x - this.pet.x) < 0.58) {
        this.remove(t);
        this.score = Math.max(0, this.score + (t.good ? 1 : -2));
        this.events.push({ kind: t.good ? "good" : "bad", x: t.x, y: t.y, z: t.z });
      } else if (t.y < -0.3) this.remove(t);
    }
  }
}

/** Clásico: adivinar hacia dónde mirará la mascota en 5 rondas. */
export class DirectionGame extends IslandGame {
  state: "wait" | "reveal" = "wait";
  round = 0;
  readonly totalRounds = 5;
  petDir: -1 | 1 = 1;
  pick: -1 | 1 | null = null;
  lastOutcome: "hit" | "miss" | null = null;
  private revealTimer = 0;

  constructor(length: number, random: Random) {
    super(length, random);
    this.spawnArrows();
  }

  get left() {
    return Math.max(0, this.totalRounds - this.round);
  }
  get done() {
    return this.round >= this.totalRounds && this.state === "wait";
  }
  get statusText(): string {
    const shown = Math.min(this.round + (this.state === "wait" ? 1 : 0), this.totalRounds);
    return `Ronda ${shown}/${this.totalRounds}`;
  }
  get banner(): string | null {
    if (this.state !== "reveal") return null;
    return this.lastOutcome === "hit" ? "¡Acertaste!" : "¡Miró al otro lado!";
  }

  private spawnArrows() {
    this.add("flecha", true, -1.55, 1.15, 0.5, 0.46);
    this.add("flecha", true, 1.55, 1.15, 0.5, 0.46);
  }

  input(input: GameInput) {
    if (input.kind !== "step" || this.state !== "wait" || this.done) return;
    this.pick = input.dir;
    this.petDir = this.random() < 0.5 ? -1 : 1;
    this.round += 1;
    this.state = "reveal";
    this.revealTimer = 0.9;
    this.things.length = 0;
    if (this.pick === this.petDir) {
      this.score += 1;
      this.lastOutcome = "hit";
      this.add("estrella", true, this.petDir * 1.35, 1.3, 0.4, 0.55);
      this.events.push({ kind: "good", x: this.petDir * 1.2, y: 1.25, z: 0.4 });
    } else {
      this.lastOutcome = "miss";
      this.add("flecha", false, this.petDir * 1.35, 1.2, 0.4, 0.5);
      this.events.push({ kind: "bad", x: this.pick * 1.2, y: 1.25, z: 0.4 });
    }
  }

  protected step(dt: number) {
    if (this.state !== "reveal") return;
    this.revealTimer -= dt;
    if (this.revealTimer <= 0) {
      this.things.length = 0;
      this.state = "wait";
      this.pick = null;
      this.lastOutcome = null;
      if (this.round < this.totalRounds) this.spawnArrows();
    }
  }
}

export const RPS_MODELS = ["piedra", "papel", "tijera"] as const;
export const RPS_SLOTS = [-1.35, 0, 1.35] as const;

/** Clásico: piedra, papel o tijera al mejor de 3. */
export class RpsGame extends IslandGame {
  state: "wait" | "reveal" = "wait";
  petScore = 0;
  round = 0;
  readonly maxRounds = 9;
  playerPick: 0 | 1 | 2 | null = null;
  petPick: 0 | 1 | 2 | null = null;
  lastOutcome: "win" | "lose" | "draw" | null = null;
  private revealTimer = 0;

  constructor(length: number, random: Random) {
    super(length, random);
    this.spawnChoices();
  }

  get left() {
    return Math.max(0, 2 - Math.max(this.score, this.petScore));
  }
  get done() {
    return (this.score >= 2 || this.petScore >= 2 || this.round >= this.maxRounds) && this.state === "wait";
  }
  get statusText(): string {
    return `Tú ${this.score} · Mascota ${this.petScore}`;
  }
  get banner(): string | null {
    if (this.state !== "reveal") return null;
    if (this.lastOutcome === "win") return "¡Punto para ti!";
    if (this.lastOutcome === "lose") return "Punto para tu mascota";
    return "¡Empate!";
  }

  private spawnChoices() {
    RPS_MODELS.forEach((model, i) => {
      this.add(model, true, RPS_SLOTS[i], 0.72, 1.65, 0.52);
    });
  }

  input(input: GameInput) {
    if (input.kind !== "choice" || this.state !== "wait" || this.done) return;
    const petPick = Math.min(2, Math.floor(this.random() * 3)) as 0 | 1 | 2;
    this.playerPick = input.index;
    this.petPick = petPick;
    this.round += 1;
    this.state = "reveal";
    this.revealTimer = 1.15;
    this.things.length = 0;
    this.add(RPS_MODELS[input.index], true, -0.95, 1.05, 1.45, 0.62);
    this.add(RPS_MODELS[petPick], false, 0.95, 1.2, 0.55, 0.62);
    if (input.index === petPick) {
      this.lastOutcome = "draw";
      this.events.push({ kind: "jump", x: 0, y: 1.2, z: 1.0 });
    } else if ((input.index - petPick + 3) % 3 === 1) {
      this.score += 1;
      this.lastOutcome = "win";
      this.events.push({ kind: "good", x: -0.95, y: 1.2, z: 1.3 });
    } else {
      this.petScore += 1;
      this.lastOutcome = "lose";
      this.events.push({ kind: "bad", x: 0.95, y: 1.2, z: 0.6 });
    }
  }

  protected step(dt: number) {
    if (this.state !== "reveal") return;
    this.revealTimer -= dt;
    if (this.revealTimer <= 0) {
      this.things.length = 0;
      this.state = "wait";
      this.playerPick = null;
      this.petPick = null;
      this.lastOutcome = null;
      if (!this.done) this.spawnChoices();
    }
  }
}

export function createGame(id: MiniGameType, random: Random = Math.random): IslandGame {
  if (id === "fruta") return new FruitGame(25, random);
  if (id === "pesca") return new FishingGame(30, random);
  if (id === "setas") return new MushroomGame(25, random);
  if (id === "trineo") return new SledGame(25, random);
  if (id === "luna") return new MoonGame(25, random);
  if (id === "catch") return new CatchGame(20, random);
  if (id === "direction") return new DirectionGame(5, random);
  return new RpsGame(2, random);
}
