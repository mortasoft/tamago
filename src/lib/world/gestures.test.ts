import type * as THREE from "three";
import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/lib/game/species";
import { Creature } from "./creature";
import { SECONDS, type Habit } from "./habits";

describe("gestos en cada cuerpo", () => {
  it("todas las especies hacen todos los gestos sin romperse y vuelven a su sitio", () => {
    for (const s of SPECIES_CATALOG) {
      const beats = new Set<string>();
      const pet = new Creature(s.id, s.stage, false, { onBeat: (act) => beats.add(act) });
      for (const habit of Object.keys(SECONDS) as Habit[]) {
        pet.temper = habit === "stomp" || habit === "sulk" ? 2 : 0;
        pet.perform(habit);
        for (let t = 0; t < SECONDS[habit][1]; t += 1 / 20) pet.update(1 / 20, t);
        pet.root.updateMatrixWorld(true);
        pet.root.traverse((o: THREE.Object3D) => {
          if (!o.matrixWorld.elements.every(Number.isFinite)) throw new Error(`${s.id} se rompe con ${habit}`);
        });
        expect(Math.hypot(pet.position.x, pet.position.z), `${s.id} ${habit}`).toBeLessThan(4);
      }
      expect([...beats].sort(), s.id).toEqual(["beg", "dance", "sneeze", "stomp"]);
      pet.dispose();
    }
  }, 60000);
});
