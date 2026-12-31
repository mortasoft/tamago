import { afterEach, describe, expect, it, vi } from "vitest";
import { addCheer, islandsWithResidents, readCheers, sanctuaryPositions, saveCheers } from "./sanctuary";

describe("Plaza del Santuario", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("acomoda pedestales centrados y sin solapamiento", () => {
    expect(sanctuaryPositions(0)).toEqual([]);
    expect(sanctuaryPositions(1)).toEqual([{ x: 0, z: -0.2, yaw: 0 }]);

    for (const count of [2, 5, 10]) {
      const slots = sanctuaryPositions(count);
      expect(slots).toHaveLength(count);
      expect(slots[0].x).toBeCloseTo(-slots[count - 1].x, 4);
      for (let i = 1; i < slots.length; i += 1) {
        const d = Math.hypot(slots[i].x - slots[i - 1].x, slots[i].z - slots[i - 1].z);
        expect(d).toBeGreaterThanOrEqual(2.0);
      }
    }
  });

  it("lista islas con graduadas en orden canónico sin duplicados", () => {
    const result = islandsWithResidents([
      { island: "luna" },
      { island: "pradera" },
      { island: "luna" },
    ]);
    expect(result).toEqual(["pradera", "luna"]);
  });

  it("guarda y acumula aplausos locales", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    });
    let map = readCheers();
    expect(map).toEqual({});
    map = addCheer(map, "res-1");
    map = addCheer(map, "res-1");
    saveCheers(map);
    expect(readCheers()).toEqual({ "res-1": 2 });
  });
});
