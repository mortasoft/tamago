import { describe, expect, it } from "vitest";
import { LINEAGE_ORDER, SPECIES_CATALOG } from "./species";
import { buildLineageTree, STAGE_ORDER } from "./evolution-tree";
import type { BestiaryEntryDTO } from "./types";

describe("árbol evolutivo del Bestiario", () => {
  it("construye 5 etapas desde huevo hasta adulto para cada linaje", () => {
    const entries: BestiaryEntryDTO[] = SPECIES_CATALOG.map((s, i) => ({
      ...s,
      unlocked: i % 2 === 0,
      unlockedAt: i % 2 === 0 ? "2026-12-31T00:00:00.000Z" : null,
      timesObtained: i % 2 === 0 ? 1 : 0,
    }));

    for (const lineage of LINEAGE_ORDER) {
      const tree = buildLineageTree(entries, lineage);
      expect(tree.map((c) => c.stage)).toEqual(STAGE_ORDER);
      expect(tree[0].species).toHaveLength(1);
      expect(tree[0].species[0].isEgg).toBe(true);
      expect(tree[0].species[0].unlocked).toBe(true);
      expect(tree[1].species.length).toBeGreaterThan(0);
      expect(tree[4].species.length).toBeGreaterThan(0);
    }
  });

  it("oculta el nombre de las especies no descubiertas", () => {
    const entries: BestiaryEntryDTO[] = SPECIES_CATALOG.map((s) => ({
      ...s,
      unlocked: false,
      unlockedAt: null,
      timesObtained: 0,
    }));

    const tree = buildLineageTree(entries, "conejos");
    for (const col of tree.slice(1)) {
      for (const sp of col.species) {
        expect(sp.name).toBe("???");
        expect(sp.unlocked).toBe(false);
      }
    }
  });
});
