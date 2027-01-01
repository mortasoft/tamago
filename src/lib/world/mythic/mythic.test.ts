import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/lib/game/species";
import { Creature, putHat } from "../creature";
import { buildAnatomy } from "../anatomy";
import { getLook } from "../looks";

const MYTHIC = SPECIES_CATALOG.filter((s) => s.lineage === "dragones" || s.lineage === "hadas" || s.lineage === "fantasma" || s.lineage === "pelea");

describe("dragones, hadas, fantasmas y luchadores", () => {
  it("cada una tiene cuerpo propio y proporciones distintas", () => {
    expect(MYTHIC).toHaveLength(32);
    const shapes = MYTHIC.map((s) => {
      const look = getLook(s.id);
      expect(look.sculpt, s.id).toBeDefined();
      const a = buildAnatomy(look, s.stage, new THREE.MeshBasicMaterial());
      const size = new THREE.Box3().setFromObject(a.joints.root).getSize(new THREE.Vector3());
      return [size.x, size.y, size.z].map((v) => v.toFixed(2)).join("×");
    });
    expect(new Set(shapes).size).toBe(32);
  });

  it("las que vuelan despegan y vuelven al suelo; las hadas y dragones alados tienen alas", () => {
    for (const s of MYTHIC) {
      const look = getLook(s.id);
      if (!look.flies) continue;
      const pet = new Creature(s.id, s.stage, false);
      const body = pet.root.children[0];
      const rest = () => { for (let i = 0; i < 40; i += 1) pet.update(1 / 30, i / 30); };
      rest();
      const low = body.position.y;
      pet.perform("fly");
      let high = low;
      for (let i = 0; i < 90; i += 1) {
        pet.update(1 / 30, i / 30);
        high = Math.max(high, body.position.y);
      }
      expect(high - low, s.id).toBeGreaterThan(0.35);
      const a = buildAnatomy(look, s.stage, new THREE.MeshBasicMaterial());
      if (s.id !== "draco_jade") expect(Boolean(a.joints.tipL && a.joints.tipR), s.id).toBe(true);
      pet.dispose();
    }
  });

  it("caben en un móvil y admiten sombrero", () => {
    for (const s of MYTHIC) {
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
