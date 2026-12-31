import { describe, expect, it, vi } from "vitest";
import { TRAITS, type TraitId } from "@/lib/game/personality";
import { ACTIVITY_TEXT, activityWeights, type Activity, pickActivity, Playdate, type Playmate } from "./friends";

/** Mascota de mentira que llega andando a su sitio. */
class Fake implements Playmate {
  position = { x: 0, y: 0, z: 0 };
  height = 1.4;
  partner: Playmate["partner"] = null;
  log: string[] = [];
  private goal: { x: number; z: number; done?: () => void } | null = null;
  constructor(x: number, private stuck = false) {
    this.position.x = x;
  }
  walkTo(x: number, z: number, done?: () => void) {
    this.goal = { x, z, done };
  }
  step(dt: number) {
    if (!this.goal || this.stuck) return;
    const dx = this.goal.x - this.position.x;
    const dz = this.goal.z - this.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) {
      const { done } = this.goal;
      this.goal = null;
      done?.();
      return;
    }
    const k = Math.min(1, dt / d);
    this.position.x += dx * k;
    this.position.z += dz * k;
  }
  gesture = (act: string) => void this.log.push(act);
  cheer = () => void this.log.push("cheer");
  twirl = () => void this.log.push("twirl");
  sing = () => void this.log.push("sing");
  bow = () => void this.log.push("bow");
  sitDown = () => void this.log.push("sit");
}

const hooks = () => ({ hearts: vi.fn(), song: vi.fn(() => 2), ball: vi.fn(), hit: vi.fn() });
function run(date: Playdate, pets: Fake[], limit = 40) {
  let t = 0;
  while (t < limit && date.update(0.03)) {
    pets.forEach((p) => p.step(0.03));
    t += 0.03;
  }
  return t;
}

describe("amistades", () => {
  it.each(Object.keys(ACTIVITY_TEXT) as Activity[])("%s empieza, termina y las deja libres dentro de la isla", (activity) => {
    const a = new Fake(1.8);
    const b = new Fake(-1.8);
    const h = hooks();
    const date = new Playdate(a, b, activity, h, () => 0.3);
    expect(a.partner).toBe(b.position);
    const time = run(date, [a, b]);
    expect(time).toBeGreaterThan(3);
    expect(time).toBeLessThan(25);
    expect([a.partner, b.partner]).toEqual([null, null]);
    expect(a.log.length + b.log.length).toBeGreaterThan(2);
    expect(h.ball).toHaveBeenLastCalledWith(null);
    for (const p of [a, b]) expect(Math.hypot(p.position.x, p.position.z)).toBeLessThan(2);
  });

  it("empieza aunque una se atasque y se puede cortar en cualquier momento", () => {
    const a = new Fake(0);
    const b = new Fake(3, true);
    const date = new Playdate(a, b, "baile", hooks());
    expect(run(date, [a, b])).toBeLessThan(20);
    const other = new Playdate(a, b, "pelota", hooks());
    other.stop();
    expect(other.update(0.1)).toBe(false);
    expect(a.partner).toBeNull();
  });

  it("cada carácter tira hacia lo suyo", () => {
    const top = (id: TraitId) => Object.entries(activityWeights(id, id)).sort((x, y) => y[1] - x[1])[0][0];
    expect(top("juguetona")).toBe("pillar");
    expect(top("dormilona")).toBe("siesta");
    for (const id of Object.keys(TRAITS) as TraitId[]) for (const r of [0, 0.5, 0.999]) expect(ACTIVITY_TEXT[pickActivity(id, null, () => r)]).toBeTruthy();
  });
});
