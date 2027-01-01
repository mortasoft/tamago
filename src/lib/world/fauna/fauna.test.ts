import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/lib/game/species";
import { buildAnatomy } from "../anatomy";
import { Creature, putHat } from "../creature";
import { getLook } from "../looks";

const FAUNA_LINEAGES = new Set(["aves", "conejos", "roedores", "cachorros"]);
const FAUNA = SPECIES_CATALOG.filter((s) => FAUNA_LINEAGES.has(s.lineage));

describe("aves, conejos, roedores y cachorros", () => {
  it("cada una tiene cuerpo propio y proporciones distintas", () => {
    expect(FAUNA).toHaveLength(32);
    const shapes = FAUNA.map((s) => {
      const look = getLook(s.id);
      expect(look.sculpt, s.id).toBeDefined();
      const a = buildAnatomy(look, s.stage, new THREE.MeshBasicMaterial());
      const size = new THREE.Box3().setFromObject(a.joints.root).getSize(new THREE.Vector3());
      return [size.x, size.y, size.z].map((v) => v.toFixed(2)).join("×");
    });
    expect(new Set(shapes).size).toBe(32);
  });

  it("todas las aves tienen pico articulado", () => {
    for (const s of FAUNA.filter((sp) => sp.lineage === "aves")) {
      const a = buildAnatomy(getLook(s.id), s.stage, new THREE.MeshBasicMaterial());
      expect(a.beak, s.id).not.toBeNull();
    }
  });

  it("las aves voladoras despegan y tienen alas en dos tramos", () => {
    for (const s of FAUNA.filter((sp) => getLook(sp.id).flies)) {
      const look = getLook(s.id);
      const pet = new Creature(s.id, s.stage, false);
      const body = pet.root.children[0];
      for (let i = 0; i < 40; i += 1) pet.update(1 / 30, i / 30);
      const low = body.position.y;
      pet.perform("fly");
      let high = low;
      for (let i = 0; i < 90; i += 1) {
        pet.update(1 / 30, i / 30);
        high = Math.max(high, body.position.y);
      }
      expect(high - low, s.id).toBeGreaterThan(0.35);
      const a = buildAnatomy(look, s.stage, new THREE.MeshBasicMaterial());
      expect(Boolean(a.joints.tipL && a.joints.tipR), s.id).toBe(true);
      pet.dispose();
    }
  });

  it("caben en un móvil y admiten sombrero", () => {
    for (const s of FAUNA) {
      const a = buildAnatomy(getLook(s.id), s.stage, new THREE.MeshBasicMaterial());
      let triangles = 0;
      a.joints.root.traverse((o) => {
        if (o instanceof THREE.Mesh) triangles += o.geometry.index!.count / 3;
      });
      expect(triangles, s.id).toBeLessThan(95000);
      expect(putHat(a, "chistera"), s.id).not.toBeNull();
    }
  });
});
