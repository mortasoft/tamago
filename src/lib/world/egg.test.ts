import { describe, expect, it } from "vitest";
import { EGG_SPECIES_BY_ID, SPECIES_CATALOG } from "@/lib/game/species";
import { EGG_HALF, eggRadius, isEggSpecies } from "./egg";

describe("huevo", () => {
  it("es más alto que ancho, con la panza abajo y la punta fina arriba", () => {
    const ys = Array.from({ length: 201 }, (_, i) => i / 100 - 1);
    const widest = ys.reduce((a, b) => (eggRadius(b) > eggRadius(a) ? b : a));
    expect(widest).toBeLessThan(-0.05);
    expect(EGG_HALF / eggRadius(widest)).toBeGreaterThan(1.2);
    expect(eggRadius(0.7)).toBeLessThan(eggRadius(-0.7) * 0.85);
  });

  it("reconoce todos los huevos y ninguna mascota", () => {
    expect(Object.keys(EGG_SPECIES_BY_ID).every(isEggSpecies)).toBe(true);
    expect(SPECIES_CATALOG.filter((s) => s.stage !== "egg").some((s) => isEggSpecies(s.id))).toBe(false);
  });
});
