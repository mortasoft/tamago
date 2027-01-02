import { describe, expect, it } from "vitest";
import { BALL_RADIUS, chasePoint, GROUNDS, moveBall, PONDS, RIM, SCENERY, stepFetch, throwBallAt, type BallState, type BallWorld, type Collider } from "./ball";
import { ISLANDS } from "./island-list";

const FROM = { x: 0, y: 1.6, z: 2.05 };
const world = (over: Partial<BallWorld> = {}): BallWorld => ({ gravity: 11, ground: GROUNDS.pradera, solids: [], patches: [], ...over });
const ball = (over: Partial<BallState> = {}): BallState => ({ phase: "thrown", x: 0, y: BALL_RADIUS, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, elapsed: 0, grounded: false, wet: false, touches: 0, touchedAt: 0, ...over });
const run = (b: BallState, w: BallWorld, seconds: number, each?: () => void, fps = 60) => {
  const hits = [];
  for (let i = 0; i < seconds * fps; i += 1) {
    hits.push(...moveBall(b, 1 / fps, w));
    each?.();
  }
  return hits;
};
/** Lo que se ha metido el centro de la pelota en un poste. */
const gap = (b: BallState, c: Extract<Collider, { shape: "post" }>) => Math.hypot(b.x - c.x, b.z - c.z) - c.r;

describe("física de la pelota", () => {
  it("bota cada vez menos hasta quedarse quieta en el suelo", () => {
    const b = ball({ y: 2 });
    const hits = run(b, world(), 8).filter((h) => h.on === "floor");
    expect(hits.length).toBeGreaterThan(3);
    hits.slice(1).forEach((h, i) => expect(h.force).toBeLessThan(hits[i].force));
    expect(b.y).toBeCloseTo(BALL_RADIUS, 2);
    expect(Math.hypot(b.vx, b.vy, b.vz)).toBeLessThan(0.1);
  });

  it("rueda sin patinar: el giro acompaña al avance", () => {
    const b = ball({ vx: 2 });
    run(b, world(), 0.4);
    expect(b.vx).toBeGreaterThan(0.2);
    expect(-b.wz * BALL_RADIUS).toBeCloseTo(b.vx, 1);
  });

  it("frena antes en la arena que en la hierba, y resbala en el hielo", () => {
    const roll = (w: BallWorld) => {
      const b = ball({ x: -1.5, vx: 1.6 });
      run(b, w, 1);
      return b.x;
    };
    const ice = world({ patches: [{ x: 0, z: 0, rx: 3, rz: 3, kind: "ice" }] });
    expect(roll(world({ ground: GROUNDS.playa }))).toBeLessThan(roll(world()));
    expect(roll(ice)).toBeGreaterThan(roll(world()));
  });

  it("choca con un poste sin atravesarlo, también a tirones y muy rápido", () => {
    for (const fps of [10, 60]) {
      const c = { shape: "post", x: 0, z: 0, r: 0.14, h: 2 } as const;
      const b = ball({ x: -1.5, y: 0.6, vx: 14 });
      const hits = run(b, world({ solids: [c] }), 0.2, () => expect(gap(b, c)).toBeGreaterThan(BALL_RADIUS - 0.01), fps);
      expect(hits.some((h) => h.on === "solid")).toBe(true);
      expect(b.vx).toBeLessThan(0);
    }
  });

  it("una caja girada desvía según su cara", () => {
    const b = ball({ x: -1.5, vx: 4 });
    run(b, world({ solids: [{ shape: "box", x: 0, z: 0, hw: 0.5, hd: 0.5, h: 1, turn: Math.PI / 8 }] }), 0.6);
    expect(Math.abs(b.vz)).toBeGreaterThan(0.3);
  });

  it("no se queda encima de nada", () => {
    const top: Collider[] = [{ shape: "post", x: 0, z: 0, r: 0.4, h: 0.8 }, { shape: "box", x: 0, z: 0, hw: 0.5, hd: 0.3, h: 0.8 }];
    for (const c of top) {
      const b = ball({ y: 1.6 });
      run(b, world({ solids: [c] }), 6);
      expect(b.y).toBeCloseTo(BALL_RADIUS, 1);
    }
  });

  it("lo que se mueve la empuja", () => {
    const b = ball({ x: 0.3 });
    run(b, world({ solids: [{ shape: "post", x: 0, z: 0, r: 0.2, h: 1, vx: 1 }] }), 0.1);
    expect(b.vx).toBeGreaterThan(0.3);
  });

  it("salpica una vez al entrar en el agua", () => {
    const b = ball({ x: -1, vx: 3 });
    expect(run(b, world({ patches: [{ x: 0, z: 0, rx: 0.6, rz: 0.6, kind: "water" }] }), 0.6).filter((h) => h.on === "water")).toHaveLength(1);
  });

  it("sin obstáculos se para cerca de donde apuntas, también en la Luna", () => {
    for (const w of [world(), world({ gravity: 3.4, ground: GROUNDS.luna }), world({ ground: GROUNDS.playa })]) {
      const b = throwBallAt(FROM, { x: -0.9, z: -0.3 }, w);
      run(b, w, 12);
      expect(Math.hypot(b.x + 0.9, b.z + 0.3)).toBeLessThan(0.3);
    }
  });

  it("en todas las islas acaba abajo, dentro y fuera de los obstáculos", () => {
    for (const { id } of ISLANDS) {
      const room = id === "casa" ? { x: 2.8, back: -2.3, front: 2.3 } : undefined;
      const w = world({ gravity: id === "luna" ? 3.4 : 11, ground: GROUNDS[id], solids: SCENERY[id], patches: PONDS[id] ?? [], room });
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * Math.PI * 2;
        const b = throwBallAt(FROM, { x: Math.cos(a) * 1.7, z: Math.sin(a) * 1.7 }, w);
        run(b, w, 9, () => {
          if (!room) expect(Math.hypot(b.x, b.z)).toBeLessThanOrEqual(RIM + 0.2);
          else expect(Math.abs(b.x)).toBeLessThanOrEqual(room.x);
        });
        expect(b.y, `${id} ${i}`).toBeLessThan(BALL_RADIUS + 0.05);
        for (const c of w.solids) if (c.shape === "post" && !c.base) expect(gap(b, c), `${id} ${i}`).toBeGreaterThan(BALL_RADIUS - 0.03);
      }
    }
  });
});

describe("ir a por la pelota", () => {
  const far = { x: 9, z: 9, r: 0.3, h: 1 };
  it("lanzamiento, persecución, recogida y entrega", () => {
    const w = world();
    const b = throwBallAt(FROM, { x: -1.2, z: -0.4 }, w);
    let started = 0;
    for (let i = 0; i < 400; i += 1) started += Number(stepFetch(b, 1 / 60, far, w).started);
    expect(started).toBe(1);
    expect(b.phase).toBe("chasing");
    expect(stepFetch(b, 1 / 60, { x: b.x, z: b.z, r: 0.3, h: 1 }, w).pickedUp).toBe(true);
    const home = { x: 0, z: 0.45, r: 0.3, h: 1 };
    expect(stepFetch(b, 1 / 60, home, w).delivered).toBe(false);
    expect(stepFetch(b, 0.7, home, w).delivered).toBe(true);
    expect(b.phase).toBe("done");
  });

  it("si le da a la mascota, rebota en ella", () => {
    const b = ball({ y: 0.6, z: 1.5, vz: -5 });
    const hits = [];
    for (let i = 0; i < 20; i += 1) hits.push(...stepFetch(b, 1 / 60, { x: 0, z: 0, r: 0.3, h: 1.2 }, world()).hits);
    expect(hits.some((h) => h.on === "self")).toBe(true);
    expect(b.vz).toBeGreaterThan(0);
  });

  it("si va deprisa le da un toque en vez de agarrarla, como mucho dos", () => {
    const b = ball({ phase: "chasing", elapsed: 1, vx: 2 });
    let kicks = 0;
    let caught = false;
    for (let i = 0; i < 500 && !caught; i += 1) {
      // Una mascota que va siempre pegada a la bola.
      const step = stepFetch(b, 1 / 60, { x: b.x - 0.55, z: b.z, r: 0.3, h: 1.5 }, world());
      kicks += Number(step.kicked);
      caught = step.pickedUp;
      if (i === 0) expect(step.kicked).toBe(true);
    }
    expect(kicks).toBeLessThanOrEqual(2);
    expect(caught).toBe(true);
  });

  it("corre hacia donde va la pelota, sin salirse", () => {
    expect(chasePoint(ball({ vx: 2 }), world()).x).toBeCloseTo(0.6);
    expect(chasePoint(ball({ x: 2.3, vx: 5 }), world()).x).toBeLessThanOrEqual(RIM);
  });
});
