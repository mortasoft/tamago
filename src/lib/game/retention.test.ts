import { describe, expect, it } from "vitest";
import {
  DUPLICATE_COINS,
  ISLAND_REWARD_ITEM,
  TREASURES,
  TREASURE_ISLANDS,
  eligibleTreasures,
  rollTreasure,
} from "./treasures";
import { computeNextWishStreak, dayDiff, pickWish, wishMatches } from "./wishes";

describe("wishes", () => {
  it("evita proponer la isla actual cuando sale un deseo de viaje", () => {
    for (let i = 0; i < 40; i += 1) {
      const w = pickWish(`seed-${i}`, { currentIsland: "pradera", hasResidents: false });
      expect(w.kind).not.toBe("friend");
      if (w.kind === "travel") {
        expect(w.target).not.toBe("pradera");
        expect(w.target).toBeTruthy();
      }
    }
  });

  it("puede proponer jugar con una amiga cuando hay graduadas y evita repetir el tipo previo", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 80; i += 1) {
      const w = pickWish(`res-${i}`, {
        currentIsland: "playa",
        hasResidents: true,
        previousKind: "pet",
      });
      expect(w.kind).not.toBe("pet");
      seen.add(w.kind);
    }
    expect(seen.has("friend")).toBe(true);
  });

  it("wishMatches exige coincidencia de tipo y de destino si el deseo tiene target", () => {
    expect(wishMatches({ kind: "travel", target: "playa" }, { kind: "travel", target: "playa" })).toBe(true);
    expect(wishMatches({ kind: "travel", target: "playa" }, { kind: "travel", target: "bosque" })).toBe(false);
    expect(wishMatches({ kind: "photo", target: null }, { kind: "photo" })).toBe(true);
    expect(wishMatches({ kind: "photo", target: null }, { kind: "trick" })).toBe(false);
    expect(wishMatches(null, { kind: "pet" })).toBe(false);
  });

  it("calcula la racha diaria y la protege con Guardería", () => {
    expect(dayDiff("2026-05-01", "2026-05-02")).toBe(1);
    expect(dayDiff("2026-05-01", "2026-05-05")).toBe(4);

    // Primer deseo de la historia
    expect(computeNextWishStreak(0, null, "2026-05-01", false)).toEqual({ streak: 1, incremented: true });
    // Segundo deseo el mismo día: no vuelve a subir racha
    expect(computeNextWishStreak(3, "2026-05-01", "2026-05-01", false)).toEqual({ streak: 3, incremented: false });
    // Día consecutivo
    expect(computeNextWishStreak(3, "2026-05-01", "2026-05-02", false)).toEqual({ streak: 4, incremented: true });
    // Día perdido sin Guardería: se reinicia a 1
    expect(computeNextWishStreak(5, "2026-05-01", "2026-05-04", false)).toEqual({ streak: 1, incremented: true });
    // Días perdidos CON Guardería: mantiene y suma 1
    expect(computeNextWishStreak(5, "2026-05-01", "2026-05-06", true)).toEqual({ streak: 6, incremented: true });
  });
});

describe("treasures", () => {
  it("contiene exactamente 20 tesoros: 4 por cada una de las 5 islas y todos con recompensa de isla", () => {
    expect(TREASURES).toHaveLength(20);
    for (const island of TREASURE_ISLANDS) {
      const list = TREASURES.filter((t) => t.island === island);
      expect(list).toHaveLength(4);
      expect(list.some((t) => t.rarity === "comun")).toBe(true);
      expect(list.some((t) => t.rarity === "legendario")).toBe(true);
      expect(ISLAND_REWARD_ITEM[island]).toBeTruthy();
    }
    expect(DUPLICATE_COINS.comun).toBeLessThan(DUPLICATE_COINS.raro);
    expect(DUPLICATE_COINS.raro).toBeLessThan(DUPLICATE_COINS.legendario);
  });

  it("filtra tesoros elegibles por hora, clima y fuente", () => {
    // Pradera de día sin lluvia: común + día
    const dayClear = eligibleTreasures("pradera", "sol", 12, "forage").map((t) => t.id);
    expect(dayClear).toContain("trebol_cuatro");
    expect(dayClear).toContain("miel_silvestre");
    expect(dayClear).not.toContain("caracol_rocio");
    expect(dayClear).not.toContain("semilla_dorada");

    // Pradera con lluvia de noche: común + lluvia (no día, no legendario)
    const nightRain = eligibleTreasures("pradera", "lluvia", 23, "forage").map((t) => t.id);
    expect(nightRain).toContain("trebol_cuatro");
    expect(nightRain).toContain("caracol_rocio");
    expect(nightRain).not.toContain("miel_silvestre");

    // Minijuego habilita también el legendario de la isla
    const mg = eligibleTreasures("bosque", "sol", 14, "minigame").map((t) => t.id);
    expect(mg).toContain("pluma_hada");

    // Expedición habilita los 4 tesoros de la isla
    const exp = eligibleTreasures("luna", "sol", 14, "expedition");
    expect(exp).toHaveLength(4);
  });

  it("rollTreasure siempre devuelve un tesoro en forage y respeta la probabilidad en minijuegos", () => {
    const t = rollTreasure("playa", "sol", 12, "forage", new Set(), () => 0.2);
    expect(t).not.toBeNull();
    expect(t?.island).toBe("playa");

    // En minijuego, si la tirada > 0.35 devuelve null
    const miss = rollTreasure("playa", "sol", 12, "minigame", new Set(), () => 0.9);
    expect(miss).toBeNull();
    const hit = rollTreasure("playa", "sol", 12, "minigame", new Set(), () => 0.1);
    expect(hit).not.toBeNull();
  });
});
