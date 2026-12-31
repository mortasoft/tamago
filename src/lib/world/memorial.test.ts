import { afterEach, describe, expect, it, vi } from "vitest";
import { addTribute, gravePositions, readTributes, saveTributes } from "./memorial";

describe("Jardín del Recuerdo", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("acomoda lápidas centradas y sin solapamiento para distintas cantidades", () => {
    expect(gravePositions(0)).toEqual([]);
    expect(gravePositions(1)).toEqual([{ x: 0, z: -0.3, yaw: 0 }]);

    for (const count of [2, 5, 12]) {
      const slots = gravePositions(count);
      expect(slots).toHaveLength(count);
      expect(slots[0].x).toBeCloseTo(-slots[count - 1].x, 4);
      for (let i = 1; i < slots.length; i += 1) {
        const d = Math.hypot(slots[i].x - slots[i - 1].x, slots[i].z - slots[i - 1].z);
        expect(d).toBeGreaterThanOrEqual(1.8);
      }
    }
  });

  it("guarda y acumula tributos de flores y velas", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    });
    let map = readTributes();
    expect(map).toEqual({});
    map = addTribute(map, "pet-1", "flower");
    map = addTribute(map, "pet-1", "candle");
    map = addTribute(map, "pet-1", "candle");
    saveTributes(map);
    expect(readTributes()).toEqual({ "pet-1": { flowers: 1, candles: 2 } });
  });
});
