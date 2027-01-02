import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { EGG_SPECIES_BY_ID, SPECIES_CATALOG } from "@/lib/game/species";
import { buildAnatomy } from "../anatomy";
import { putHat } from "../creature";
import { buildEgg, EggModel } from "../egg";
import { eggLook } from "../egg-looks";
import { getLook } from "../looks";

const FANTASY = SPECIES_CATALOG.filter((s) => s.lineage === "clasica" && s.stage !== "egg");
const triangles = (root: THREE.Object3D) => {
  let n = 0;
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) n += o.geometry.index!.count / 3;
  });
  return n;
};

describe("línea Fantasía", () => {
  it("cada una tiene cuerpo propio, cabe en un móvil y admite sombrero", () => {
    expect(FANTASY).toHaveLength(16);
    const shapes = FANTASY.map((s) => {
      const look = getLook(s.id);
      expect(look.sculpt, s.id).toBeDefined();
      const a = buildAnatomy(look, s.stage, new THREE.MeshBasicMaterial());
      expect(triangles(a.joints.root), s.id).toBeLessThan(95000);
      const size = new THREE.Box3().setFromObject(a.joints.root).getSize(new THREE.Vector3());
      expect(putHat(a, "chistera"), s.id).not.toBeNull();
      return [size.x, size.y, size.z].map((v) => v.toFixed(2)).join("×");
    });
    expect(new Set(shapes).size).toBe(16);
  });
});

describe("huevos de cada linaje", () => {
  const ids = Object.keys(EGG_SPECIES_BY_ID);

  it("cada linaje tiene su diseño", () => {
    expect(new Set(ids.filter((id) => id !== "egg").map(eggLook)).size).toBe(9);
    for (const id of ids) {
      const egg = buildEgg(id);
      expect(triangles(egg), id).toBeLessThan(110000);
      egg.traverse((o) => {
        if (o instanceof THREE.Mesh) expect(Array.from(o.geometry.getAttribute("position").array as Float32Array).every(Number.isFinite), id).toBe(true);
      });
    }
  });

  it("al nacer, los adornos de arriba salen volando con su mitad", () => {
    for (const id of ids) {
      const egg = new EggModel(id, false);
      const before = new THREE.Box3().setFromObject(egg.root).max.y;
      egg.fly(0.35);
      expect(new THREE.Box3().setFromObject(egg.root).max.y, id).not.toBeCloseTo(before, 2);
      egg.fly(1);
      // Nada de la cáscara ni de sus adornos se queda flotando
      egg.root.updateMatrixWorld(true);
      egg.root.traverse((o) => {
        if (o instanceof THREE.Mesh && o.geometry.getAttribute("color")) expect(o.getWorldScale(new THREE.Vector3()).x, id).toBeLessThan(0.01);
      });
    }
  });
});
