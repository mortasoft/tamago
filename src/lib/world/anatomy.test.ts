import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/lib/game/species";
import { buildAnatomy } from "./anatomy";
import { getLook, LOOKS } from "./looks";

const LEGLESS = new Set([
  "nubea",
  "umbra",
  "sombro",
  "slime_rey",
  "fantasmin",
  "linternin",
  "espectrin",
  "polter",
  "velita",
  "rey_espectro",
  "dama_niebla",
  "calabazo",
]);

describe("anatomía", () => {
  const built = SPECIES_CATALOG.map((s) => ({ s, a: buildAnatomy(getLook(s.id), s.stage, new THREE.MeshBasicMaterial()) }));

  it("cada especie tiene su propio aspecto", () => {
    expect(Object.keys(LOOKS).sort()).toEqual(SPECIES_CATALOG.map((s) => s.id).sort());
  });

  it("los bebés son simples y desde niños tienen brazos y piernas", () => {
    for (const { s, a } of built) {
      const { armL, armR, legL, legR } = a.joints;
      if (s.stage !== "baby") expect(Boolean(armL && armR), s.id).toBe(true);
      expect(Boolean(legL && legR), s.id).toBe(!LEGLESS.has(s.id));
    }
    const bones = (stage: string) => {
      const list = built.filter((b) => b.s.stage === stage).map((b) => Object.keys(b.a.joints).length);
      return list.reduce((x, y) => x + y, 0) / list.length;
    };
    expect(bones("baby")).toBeLessThan(bones("child"));
  });

  it("cada etapa es más alta que la anterior, sin contar orejas ni sombreros", () => {
    const crown = (stage: string) => Math.min(...built.filter((b) => b.s.stage === stage).map((b) => b.a.pivotOf("head").y + b.a.crown.position.y));
    expect(crown("baby")).toBeLessThan(crown("child"));
    expect(crown("child")).toBeLessThan(crown("teen"));
    expect(crown("teen")).toBeLessThan(crown("adult"));
  });

  it("las mallas son válidas y apoyan en el suelo", () => {
    for (const { s, a } of built) {
      a.joints.root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        for (const name of ["position", "normal"]) expect(Array.from(o.geometry.getAttribute(name).array as Float32Array).every(Number.isFinite), `${s.id} ${name}`).toBe(true);
      });
      const box = new THREE.Box3().setFromObject(a.joints.root);
      expect(box.min.y, s.id).toBeGreaterThan(-0.12);
      expect(box.min.y, s.id).toBeLessThan(0.3);
      expect(a.eyes.length, s.id).toBe(2);
    }
  });
});
