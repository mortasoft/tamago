import { describe, expect, it } from "vitest";
import { ITEMS } from "@/lib/game/items";
import {
  approachPoint,
  DECOR_BEHAVIORS,
  pickDecorInteraction,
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
});
