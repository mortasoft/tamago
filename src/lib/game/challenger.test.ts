import { describe, expect, it } from "vitest";
import { ISLANDS } from "@/lib/world/island-list";
import {
  createTrickSequence,
  getDailyChallenger,
  resolveDuelMode,
} from "./challenger";
import { PALETTES } from "./personality";
import { getSpecies } from "./species";

const VALID_HATS = ["gorra", "corona_flores", "sombrero_paja", "corona", "lazo", "chistera"];

describe("challenger", () => {
  it("generates a deterministic valid challenger for a given day", () => {
    const a = getDailyChallenger("2026-12-31");
    const b = getDailyChallenger("2026-12-31");
    expect(a).toEqual(b);

    expect(ISLANDS.some((i) => i.id === a.island)).toBe(true);
    const sp = getSpecies(a.speciesId);
    expect(["teen", "adult"]).toContain(sp.stage);
    expect(a.rewardCoins).toBeGreaterThanOrEqual(25);
    expect(a.rewardCoins).toBeLessThanOrEqual(40);
    expect(a.palette in PALETTES).toBe(true);
    expect(VALID_HATS).toContain(a.hat);
  });

  it("resolves duel mode based on known tricks and preferred mode", () => {
    expect(resolveDuelMode({ preferredMode: "tricks" }, 0)).toBe("rps");
    expect(resolveDuelMode({ preferredMode: "tricks" }, 1)).toBe("tricks");
    expect(resolveDuelMode({ preferredMode: "rps" }, 3)).toBe("rps");
  });

  it("builds deterministic trick sequences with lengths 2, 3, 4", () => {
    const r0 = createTrickSequence("2026-12-31", 0, ["saludar", "girar"]);
    const r1 = createTrickSequence("2026-12-31", 1, ["saludar", "girar"]);
    const r2 = createTrickSequence("2026-12-31", 2, ["saludar", "girar"]);
    expect(r0).toHaveLength(2);
    expect(r1).toHaveLength(3);
    expect(r2).toHaveLength(4);
    expect(createTrickSequence("2026-12-31", 1, ["saludar", "girar"])).toEqual(r1);
    for (const trick of [...r0, ...r1, ...r2]) {
      expect(["saludar", "girar"]).toContain(trick);
    }
  });
});
