import { describe, expect, it } from "vitest";
import { MORPH, morphAt, swapTimes } from "./evolution-timing";

describe("ritmo de la evolución", () => {
  it("empieza con la forma vieja y acaba con la nueva, a tamaño completo", () => {
    expect(morphAt(0)).toEqual({ isNew: false, size: 1 });
    expect(morphAt(MORPH).isNew).toBe(true);
    expect(morphAt(MORPH).size).toBeCloseTo(1);
  });

  it("acelera y cada cambio alterna la silueta", () => {
    const times = swapTimes();
    const gaps = times.slice(1).map((t, i) => t - times[i]);
    gaps.slice(1).forEach((g, i) => expect(g).toBeLessThan(gaps[i]));
    expect(times.at(-1)!).toBeLessThan(MORPH);
    for (const t of times) expect(morphAt(t - 0.005).isNew).not.toBe(morphAt(t + 0.005).isNew);
  });
});
