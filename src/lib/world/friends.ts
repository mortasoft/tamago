import type { TraitId } from "@/lib/game/personality";

/** Ratos de juego entre dos mascotas: se buscan, juegan a algo que les va y se despiden. */

export type Activity = "saludo" | "pillar" | "baile" | "duo" | "pelota" | "siesta";

const BASE: Record<Activity, number> = { saludo: 1, pillar: 1, baile: 1, duo: 1, pelota: 1, siesta: 0.4 };
const LIKES: Record<TraitId, Partial<Record<Activity, number>>> = {
  glotona: { duo: 2, baile: 2 },
  dormilona: { siesta: 4, duo: 1 },
  juguetona: { pillar: 3, pelota: 2, baile: 1 },
  timida: { saludo: 2, siesta: 1.5 },
  curiosa: { pelota: 2, pillar: 2 },
  tranquila: { siesta: 2, duo: 2, saludo: 1 },
};

/** Lo que cuenta el globo: "Luna y Kiko…". */
export const ACTIVITY_TEXT: Record<Activity, string> = {
  saludo: "se ponen al día.",
  pillar: "juegan a pillar.",
  baile: "bailan sin parar.",
  duo: "cantan a dúo.",
  pelota: "se pasan la pelota.",
  siesta: "se sientan a mirar el cielo.",
};

export function activityWeights(a: TraitId | null, b: TraitId | null): Record<Activity, number> {
  const out = { ...BASE };
  for (const trait of [a, b]) if (trait) for (const [id, n] of Object.entries(LIKES[trait])) out[id as Activity] += n;
  return out;
}

export function pickActivity(a: TraitId | null, b: TraitId | null, random: () => number = Math.random): Activity {
  const list = Object.entries(activityWeights(a, b)) as Array<[Activity, number]>;
  let r = random() * list.reduce((sum, [, n]) => sum + n, 0);
  for (const [id, n] of list) if ((r -= n) < 0) return id;
  return "saludo";
}

export interface Playmate {
  readonly position: { x: number; y: number; z: number };
  readonly height: number;
  walkTo(x: number, z: number, done?: () => void): void;
  gesture(act: "wave" | "cheer" | "look" | "idle", seconds?: number): void;
  cheer(times?: number): void;
  twirl(turns?: number, seconds?: number): void;
  sing(seconds: number): void;
  bow(seconds?: number): void;
  sitDown(seconds?: number): void;
  /** Con quién está: la mira de reojo y no se va por su cuenta. */
  partner: { x: number; z: number } | null;
}

export interface PlaydateHooks {
  hearts: (who: Playmate) => void;
  /** Una de las dos canta: devuelve cuánto dura su canción. */
  song: (who: Playmate) => number;
  ball: (at: { x: number; y: number; z: number } | null) => void;
  hit: () => void;
}

const GAP = 0.62;
const FIELD = 1.35;
const PASS = 0.85;
/** Si una se atasca de camino, empiezan igualmente. */
const MEET_LIMIT = 5;
const BYE = 1.3;

export class Playdate {
  private phase: "meet" | "play" | "bye" = "meet";
  private clock = 0;
  private beat = -1;
  private arrived = 0;
  private length = 0;
  private runner: Playmate;
  private chaser: Playmate;
  private pass = { from: 0, t: 0, n: 0 };
  private over = false;

  constructor(
    readonly a: Playmate,
    readonly b: Playmate,
    readonly activity: Activity,
    private readonly hooks: PlaydateHooks,
    private readonly random: () => number = Math.random
  ) {
    // La que ya está a la izquierda se queda a la izquierda: así no se cruzan.
    const [left, right] = a.position.x <= b.position.x ? [a, b] : [b, a];
    this.runner = right;
    this.chaser = left;
    const mid = (k: "x" | "z") => (a.position[k] + b.position[k]) / 2;
    const cx = Math.max(-0.7, Math.min(0.7, mid("x")));
    const cz = Math.max(-0.1, Math.min(0.75, mid("z")));
    const reach = activity === "pelota" ? GAP * 1.5 : GAP;
    const here = () => (this.arrived += 1);
    left.partner = right.position;
    right.partner = left.position;
    left.walkTo(cx - reach, cz, here);
    right.walkTo(cx + reach, cz, here);
  }

  get playing() {
    return this.phase !== "meet" && !this.over;
  }

  includes(who: unknown) {
    return this.a === who || this.b === who;
  }

  /** Avanza el juego. Devuelve falso cuando ya se han despedido. */
  update(dt: number): boolean {
    if (this.over) return false;
    this.clock += dt;
    if (this.phase === "meet") {
      if (this.arrived >= 2 || this.clock > MEET_LIMIT) this.next("play");
    } else if (this.phase === "play") {
      if (this.play(dt)) this.next("bye");
    } else if (this.clock > BYE) this.stop();
    return !this.over;
  }

  stop() {
    if (this.over) return;
    this.over = true;
    this.a.partner = this.b.partner = null;
    this.hooks.ball(null);
  }

  private next(phase: "play" | "bye") {
    this.phase = phase;
    this.clock = 0;
    this.beat = -1;
    if (phase === "play") return;
    this.hooks.ball(null);
    this.a.cheer(1);
    this.b.cheer(1);
    this.hooks.hearts(this.a);
    this.hooks.hearts(this.b);
  }

  /** Cierto la primera vez que se entra en cada compás. */
  private tick(seconds: number): boolean {
    const beat = Math.floor(this.clock / seconds);
    if (beat === this.beat) return false;
    this.beat = beat;
    return true;
  }

  private play(dt: number): boolean {
    const { a, b, hooks } = this;
    switch (this.activity) {
      case "saludo":
        if (this.tick(1.7)) {
          if (this.beat === 0) [a, b].forEach((p) => p.gesture("wave", 1.6));
          else if (this.beat === 1) {
            [a, b].forEach((p) => p.bow(1.2));
            hooks.hearts(b);
          }
        }
        return this.beat >= 2;
      case "pillar":
        if (this.tick(1.15)) {
          if (this.beat > 0 && this.beat % 3 === 0) {
            // Pillada: cambian los papeles.
            hooks.hit();
            this.runner.gesture("look", 0.4);
            [this.runner, this.chaser] = [this.chaser, this.runner];
          }
          const angle = this.random() * Math.PI * 2;
          const to = { x: Math.cos(angle) * FIELD, z: 0.25 + Math.sin(angle) * FIELD * 0.6 };
          const { position } = this.runner;
          // Huye lejos, nunca hacia quien la persigue.
          if ((to.x - position.x) * (this.chaser.position.x - position.x) > 0) to.x = -to.x;
          this.chaser.walkTo(position.x, position.z);
          this.runner.walkTo(to.x, to.z);
        }
        return this.beat >= 8;
      case "baile":
        if (this.tick(1.05)) {
          const [first, second] = this.beat % 2 ? [b, a] : [a, b];
          if (this.beat < 6) {
            first.twirl(1, 0.95);
            second.cheer(1);
          }
        }
        return this.beat >= 6;
      case "duo": {
        if (this.beat < 0) {
          this.beat = 0;
          this.length = hooks.song(a);
          a.sing(this.length);
          b.gesture("look", this.length);
        } else if (this.beat === 0 && this.clock > this.length) {
          this.beat = 1;
          const long = hooks.song(b);
          b.sing(long);
          a.gesture("cheer");
          this.length += long;
        }
        return this.beat === 1 && this.clock > this.length;
      }
      case "pelota": {
        const p = this.pass;
        p.t += dt / PASS;
        const [from, to] = p.from ? [b, a] : [a, b];
        const k = Math.min(1, p.t);
        const mix = (x: number, y: number) => x + (y - x) * k;
        hooks.ball({
          x: mix(from.position.x, to.position.x),
          y: mix(from.height, to.height) * 0.45 + Math.sin(k * Math.PI) * 0.9,
          z: mix(from.position.z, to.position.z) + 0.25,
        });
        if (p.t >= 1) {
          hooks.hit();
          if (p.n % 2) to.cheer(1);
          p.from = 1 - p.from;
          p.t = 0;
          p.n += 1;
        }
        return p.n >= 7;
      }
      case "siesta":
        if (this.tick(3)) {
          if (this.beat === 0) [a, b].forEach((p) => p.sitDown(6.5));
          else if (this.beat === 1) hooks.hearts(a);
        }
        return this.beat >= 2;
    }
  }
}
