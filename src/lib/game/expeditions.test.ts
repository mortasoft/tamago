import { describe, expect, it } from "vitest";
import { isModel } from "@/lib/world/items";
import { DESTINATIONS, eggChance, formatWait, ofPlace, rollLoot, toPlace, tripMinutes } from "./expeditions";
import { HOUSE_SLOTS, fits } from "./house";
import { forSale, ITEMS, ITEMS_BY_ID } from "./items";

const who = { trait: "timida", level: 12, home: false } as const;

describe("expediciones", () => {
  it("lo lejano tarda más y da más opciones de huevo", () => {
    for (let i = 1; i < DESTINATIONS.length; i += 1) {
      expect(DESTINATIONS[i].minutes).toBeGreaterThan(DESTINATIONS[i - 1].minutes);
      expect(DESTINATIONS[i].egg).toBeGreaterThan(DESTINATIONS[i - 1].egg);
    }
    expect([tripMinutes("luna", "juguetona"), tripMinutes("luna", "curiosa"), tripMinutes("luna", "dormilona")]).toEqual([360, 480, 600]);
  });

  it("la suerte depende solo del viaje y respeta el carácter", () => {
    expect(rollLoot("x", "luna", who)).toEqual(rollLoot("x", "luna", who));
    let eggs = 0;
    const n = 4000;
    for (let i = 0; i < n; i += 1) {
      const loot = rollLoot(`viaje-${i}`, "nieve", who);
      if (loot.egg) eggs += 1;
      expect(loot.materials.cristal_hielo).toBeGreaterThanOrEqual(1);
      expect(loot.materials.cristal_hielo).toBeLessThanOrEqual(6);
    }
    expect(Math.abs(eggs / n - eggChance("nieve", who))).toBeLessThan(0.02);
    expect(eggChance("luna", { trait: "timida", level: 99 })).toBeLessThanOrEqual(0.12);
    for (let i = 0; i < 50; i += 1) {
      expect(rollLoot(`${i}`, "playa", { ...who, trait: "curiosa" }).postcard).toBe(true);
      expect(ITEMS_BY_ID[rollLoot(`${i}`, "playa", { ...who, trait: "glotona" }).food!].kind).toBe("food");
    }
  });

  it("materiales y recuerdos tienen modelo, sitio y receta posible, y no se venden", () => {
    for (const d of DESTINATIONS) expect(ITEMS_BY_ID[d.material].kind).toBe("material");
    const special = ITEMS.filter((i) => i.kind === "material" || i.craft);
    expect(special).toHaveLength(10);
    for (const item of special) {
      expect(isModel(item.id)).toBe(true);
      expect(forSale(item)).toBe(false);
      if (!item.craft) continue;
      expect(HOUSE_SLOTS.some((_, slot) => fits("casa", slot, item.id))).toBe(true);
      for (const id of Object.keys(item.craft)) expect(ITEMS_BY_ID[id].kind).toBe("material");
    }
  });

  it("lo cuenta bien", () => {
    expect([formatWait(0), formatWait(61_000), formatWait(3_600_000), formatWait(8_100_000)]).toEqual(["1 min", "2 min", "1 h", "2 h 15 min"]);
    expect([toPlace("el Bosque de setas"), toPlace("la Luna"), ofPlace("el Bosque de setas"), ofPlace("la Luna")]).toEqual(["al Bosque de setas", "a la Luna", "del Bosque de setas", "de la Luna"]);
  });
});
