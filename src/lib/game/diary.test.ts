import { describe, expect, it } from "vitest";
import { type Fact, type FactKind, previousDay, writeEntry } from "./diary";
import { TRAITS, type TraitId } from "./personality";
import type { Stage } from "./types";

const DETAILS: Record<FactKind, string> = {
  hatch: "", evolve: "Conejo Miel", learn: "girar", egg: "", heal: "", visit: "Sol", visitor: "Kiko", gift: "", favorite: "sushi", travel: "bosque", friend: "Kiko",
  win: "", trick: "cantar", special: "pizza", refuse: "queso", lose: "", back: "Kiko", feed: "", clean: "", pet: "", photo: "", graduate: "",
};
const fact = (kind: FactKind): Fact => ({ kind, detail: DETAILS[kind], count: 1 });
const write = (stage: Stage, facts: Fact[], trait: TraitId = "tranquila", petId = "p1") => writeEntry({ petId, stage, trait }, "2026-05-04", facts);
const STAGES: Stage[] = ["baby", "child", "teen", "adult"];

describe("diario", () => {
  it("sabe contar cada cosa con cada voz, sin huecos por rellenar", () => {
    for (const stage of STAGES)
      for (const kind of Object.keys(DETAILS) as FactKind[])
        for (const id of ["a", "b", "c", "d"]) {
          const text = write(stage, [fact(kind)], "curiosa", id);
          expect(text).not.toMatch(/[{}]|undefined|a el /);
          expect(text.split("\n").length).toBe(2);
          expect(text.length).toBeLessThanOrEqual(800);
        }
  });

  it("habla según su edad y termina según su carácter", () => {
    const pages = STAGES.map((s) => write(s, [fact("learn")]));
    expect(new Set(pages).size).toBe(4);
    expect(pages[0]).toContain("¡Yo sé!");
    expect(pages[1]).toContain("girar");
    expect(new Set((Object.keys(TRAITS) as TraitId[]).map((t) => write("adult", [], t).split("\n").at(-1))).size).toBe(6);
  });

  it("elige lo más memorable, y la misma jornada da la misma página", () => {
    const day = (["pet", "feed", "clean", "evolve", "trick", "learn", "travel"] as FactKind[]).map(fact);
    const text = write("adult", day);
    expect(text).toBe(write("adult", [...day].reverse()));
    expect(text).toContain("Conejo Miel");
    expect(text).toContain("girar");
    expect(text).toContain("al Bosque de setas");
    expect(text).not.toContain("cantar");
    expect(text.split("\n")).toHaveLength(4);
  });

  it("respeta los nombres raros", () => {
    expect(write("adult", [{ kind: "visit", detail: "$& {d}", count: 1 }])).toContain("Visitamos a $& {d}.");
  });

  it("un día sin nada se cuenta en calma", () => {
    for (const s of STAGES) expect(write(s, []).split("\n")).toHaveLength(2);
    expect([previousDay("2026-03-01"), previousDay("2027-01-01")]).toEqual(["2026-02-28", "2026-12-31"]);
  });
});
