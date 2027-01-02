import { describe, expect, it } from "vitest";
import { evolutionPath } from "./evolution-paths";
import { getSpecies, LINEAGE_ORDER, SPECIES_CATALOG } from "./species";

describe("línea evolutiva", () => {
  it("llega a todas las especies del catálogo, cada una en su etapa y su línea", () => {
    const reached = LINEAGE_ORDER.flatMap((lineage) =>
      evolutionPath(lineage).flatMap((step) =>
        step.options.map(({ id }) => {
          expect(getSpecies(id)).toMatchObject({ id, lineage, stage: step.stage });
          return id;
        })
      )
    );
    expect(reached).toHaveLength(new Set(reached).size);
    expect(reached).toEqual(expect.arrayContaining(SPECIES_CATALOG.filter((s) => s.stage !== "egg").map((s) => s.id)));
  });

  it("explica cómo conseguir cada forma", () => {
    const when = (lineage: "aves" | "conejos" | "clasica", id: string) =>
      evolutionPath(lineage).flatMap((s) => s.options).find((o) => o.id === id)?.when;
    expect(when("aves", "pato")).toEqual(["Cuidado excelente o normal"]);
    expect(when("aves", "halcon")).toEqual(["Juguetona"]);
    expect(when("conejos", "conejo_zanahoria")).toEqual(["Cuidado normal, equilibrada o glotona", "Cuidado con descuidos, glotona"]);
    expect(when("clasica", "axol")).toEqual(["Cuidado excelente, equilibrada, limpiando tanto como alimentas"]);
  });
});
