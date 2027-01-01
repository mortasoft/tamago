import { afterEach, describe, expect, it, vi } from "vitest";
import { addTribute, canAddTribute, gravePositions, gridPositions, readTributes, saveTributes, TRIBUTE_LIMITS } from "./memorial";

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

  it("la vista general coloca todas sin pisarse y centradas", () => {
    expect(gridPositions(0, 3)).toEqual([]);
    for (const [count, cols] of [[1, 4], [2, 1], [9, 4], [50, 5]]) {
      const slots = gridPositions(count, cols);
      expect(slots).toHaveLength(count);
      expect(new Set(slots.map((s) => `${s.x}:${s.z}`)).size).toBe(count);
      expect(slots[0].z + slots[count - 1].z).toBeCloseTo(0, 6);
      expect(slots[count - 1].x).toBeGreaterThanOrEqual(0);
    }
  });

  it("guarda, acumula y limita tributos de flores y velas", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    });
    let map = readTributes();
    expect(map).toEqual({});
    expect(canAddTribute(map["pet-1"], "flower")).toBe(true);
    expect(canAddTribute(map["pet-1"], "candle")).toBe(true);

    for (let i = 0; i < TRIBUTE_LIMITS.flower; i += 1) {
      map = addTribute(map, "pet-1", "flower");
    }
    expect(canAddTribute(map["pet-1"], "flower")).toBe(false);
    const flowerCapped = addTribute(map, "pet-1", "flower");
    expect(flowerCapped).toBe(map);

    for (let i = 0; i < TRIBUTE_LIMITS.candle; i += 1) {
      map = addTribute(map, "pet-1", "candle");
    }
    expect(canAddTribute(map["pet-1"], "candle")).toBe(false);
    const candleCapped = addTribute(map, "pet-1", "candle");
    expect(candleCapped).toBe(map);

    saveTributes(map);
    expect(readTributes()).toEqual({
      "pet-1": { flowers: TRIBUTE_LIMITS.flower, candles: TRIBUTE_LIMITS.candle },
    });

    // Valores antiguos sin límite se recortan al leer.
    store.set("tamago-memorial-tributes-v1", JSON.stringify({ "pet-2": { flowers: 99, candles: 50 } }));
    expect(readTributes()["pet-2"]).toEqual({
      flowers: TRIBUTE_LIMITS.flower,
      candles: TRIBUTE_LIMITS.candle,
    });
  });
});
