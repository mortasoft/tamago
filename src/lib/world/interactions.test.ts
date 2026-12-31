import { describe, expect, it } from "vitest";
import { ITEMS } from "@/lib/game/items";
import {
  approachPoint,
  createFetchBall,
  DECOR_BEHAVIORS,
  pickDecorInteraction,
  stepFetchBall,
} from "./interactions";

describe("interacciones 3D", () => {
  it("approachPoint acerca el objetivo al centro y limita el radio", () => {
    const p = approachPoint(2.0, 0, 0.5);
    expect(p.x).toBeCloseTo(1.5, 4);
    expect(p.z).toBeCloseTo(0, 4);

    const far = approachPoint(5, 5, 0.5);
    expect(Math.hypot(far.x, far.z)).toBeLessThanOrEqual(1.8501);
  });

  it("pickDecorInteraction maneja lista vacía y cubre todos los muebles", () => {
    expect(pickDecorInteraction([])).toBeNull();
    const ids = Object.keys(DECOR_BEHAVIORS);
    const furniture = ITEMS.filter((i) => i.kind === "decor" || i.place === "mueble").map((i) => i.id);
    expect([...ids].sort()).toEqual(furniture.sort());
    ids.forEach((itemId, slot) => {
      const pick = pickDecorInteraction([{ slot, itemId, x: -1.5, z: 0.8 }], () => 0);
      expect(pick).not.toBeNull();
      expect(pick!.itemId).toBe(itemId);
      expect(pick!.behavior).toEqual(DECOR_BEHAVIORS[itemId]);
      expect(Math.hypot(pick!.targetX, pick!.targetZ)).toBeLessThanOrEqual(1.8501);
    });
  });

  it("la pelota recorre lanzamiento, bote, persecución, regreso y entrega", () => {
    const ball = createFetchBall({ x: 0, y: 1.6, z: 2.2 }, { x: -1.2, z: -0.4 }, 11);
    let bounces = 0;
    for (let i = 0; i < 200 && ball.phase === "thrown"; i += 1) {
      const r = stepFetchBall(ball, 1 / 60, { x: 0, z: 0 }, 11);
      if (r.bounced) bounces += 1;
    }
    expect(bounces).toBeGreaterThanOrEqual(1);
    expect(ball.phase).toBe("chasing");

    // La mascota alcanza la pelota
    const picked = stepFetchBall(ball, 1 / 60, { x: ball.x, z: ball.z }, 11);
    expect(picked.pickedUp).toBe(true);
    expect(ball.phase).toBe("returning");

    // La mascota regresa al frente (0, 0.45)
    const delivered = stepFetchBall(ball, 1 / 60, { x: 0, z: 0.45 }, 11);
    expect(delivered.delivered).toBe(true);
    expect(ball.phase).toBe("done");
  });
});
