import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/lib/game/species";
import { getCreatureSprite, ICON_SPRITES } from "@/lib/game/sprites";
import { buildFigure } from "./figure";

/** Cada arista de una malla cerrada pertenece exactamente a dos triángulos. */
function openEdges(index: ArrayLike<number>) {
  const edges = new Map<string, number>();
  for (let i = 0; i < index.length; i += 3)
    for (let k = 0; k < 3; k += 1) {
      const a = index[i + k];
      const b = index[i + ((k + 1) % 3)];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  return [...edges.values()].filter((n) => n % 2 !== 0).length;
}

describe("buildFigure", () => {
  it("turns every species into a closed figure with a face", () => {
    for (const s of SPECIES_CATALOG) {
      const def = getCreatureSprite(s.id);
      const fig = buildFigure(def.frames[0], def.palette, { detail: 2, beakKey: s.lineage === "aves" ? "A" : undefined });
      expect(fig.eyes.length, s.id).toBeGreaterThan(0);
      expect(fig.mouth, s.id).not.toBeNull();
      expect(openEdges(fig.geometry.index!.array), s.id).toBe(0);
      expect([...fig.geometry.getAttribute("position").array].every(Number.isFinite), s.id).toBe(true);
    }
  });

  it("models every icon", () => {
    for (const [name, def] of Object.entries(ICON_SPRITES)) {
      const fig = buildFigure(def.matrix, def.palette, { detail: 2 });
      expect(fig.geometry.index!.count, name).toBeGreaterThan(0);
    }
  });
});
