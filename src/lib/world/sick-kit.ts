import * as THREE from "three";
import { UNIT } from "./figure";
import type { FaceAnchor } from "./sculpt";

export interface SickKit {
  bag: THREE.Group;
  thermometer: THREE.Group | null;
  /** `amount`: 0 sin nada, 1 puesto; `jiggle`: inercia del cuerpo. */
  update: (amount: number, time: number, jiggle: number, eating: boolean) => void;
}

/** Bolsa de hielo con pliegues, cuello y tapón. */
function iceBag() {
  const root = new THREE.Group();
  const sack = new THREE.SphereGeometry(1, 40, 24);
  const at = sack.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < at.count; i += 1) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const up = Math.max(0, y);
    // Se aplasta contra la cabeza y se frunce hacia el cuello.
    const a = Math.atan2(z, x);
    const pleat = 1 + Math.sin(a * 8) * 0.09 * up * (1.4 - up);
    // Hielo dentro: bultos suaves en la panza.
    const lump = 1 + Math.sin(a * 3 + 1) * 0.05 + Math.sin(a * 5 + y * 4) * 0.035;
    const wide = pleat * lump * (y > 0 ? 1 + up * (1 - up) * 0.35 : 1);
    at.setXYZ(i, x * wide, y < 0 ? y * 0.42 : y * 0.74, z * wide);
  }
  sack.computeVertexNormals();
  // El cuello cae hacia un lado, como una bolsa de verdad.
  const neck = new THREE.Group();
  neck.position.set(0.12, 0.62, 0.1);
  neck.rotation.set(0.25, 0, -0.42);
  root.add(neck);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.y = y;
    mesh.castShadow = true;
    (y > 0 ? neck : root).add(mesh);
    return mesh;
  };
  const cloth = new THREE.MeshPhysicalMaterial({ color: "#3f9fee", roughness: 0.3, clearcoat: 0.8, sheen: 0.6, sheenColor: new THREE.Color("#ffffff") });
  const white = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.3, clearcoat: 1 });
  const red = new THREE.MeshPhysicalMaterial({ color: "#e8364f", roughness: 0.35, clearcoat: 1 });
  add(sack, cloth, 0);
  add(new THREE.CylinderGeometry(0.27, 0.36, 0.18, 28), white, 0.12);
  add(new THREE.CylinderGeometry(0.25, 0.25, 0.17, 28), red, 0.28);
  return root;
}

/** Termómetro de cristal: el bulbo queda dentro de la boca y crece hacia +Y. */
function thermometer() {
  const root = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: "#f4fbff", roughness: 0.12, clearcoat: 1 });
  const red = new THREE.MeshStandardMaterial({ color: "#f01f3f", emissive: "#f01f3f", emissiveIntensity: 0.35, roughness: 0.4 });
  const ink = new THREE.MeshStandardMaterial({ color: "#4a5578", roughness: 0.6 });
  const L = UNIT * 5.4;
  const r = UNIT * 0.46;
  const tube = new THREE.Mesh(new THREE.CapsuleGeometry(r, L, 8, 20), glass);
  tube.position.y = L / 2;
  tube.scale.z = 0.7;
  tube.castShadow = true;
  // La columna va por delante del cristal para que se lea de lejos.
  const column = new THREE.Mesh(new THREE.BoxGeometry(r * 0.62, 1, r * 0.3).translate(0, 0.5, 0), red);
  column.position.set(0, L * 0.08, r * 0.68);
  root.add(tube, column);
  for (let i = 0; i < 5; i += 1) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(r * 0.5, r * 0.16, r * 0.2), ink);
    mark.position.set(r * 0.62, L * (0.42 + i * 0.13), r * 0.56);
    root.add(mark);
  }
  return { root, column, red, length: L };
}

/** Lo que lleva puesto con fiebre. `place` cuelga cada pieza del cuerpo para que se mueva con él. */
export function buildSickKit(place: (a: FaceAnchor) => THREE.Group, crown: FaceAnchor, width: number, mouth: FaceAnchor | null): SickKit {
  const head = place(crown);
  head.quaternion.identity();
  const bag = iceBag();
  head.add(bag);
  const size = width * 0.27;

  let thermo: ReturnType<typeof thermometer> | null = null;
  if (mouth) {
    const node = place(mouth);
    node.quaternion.identity();
    thermo = thermometer();
    node.add(thermo.root);
  }

  return {
    bag,
    thermometer: thermo?.root ?? null,
    update(amount, time, jiggle, eating) {
      head.visible = amount > 0.01;
      // Al ponérsela rebota; al curarse sale hacia arriba.
      const pop = amount * (1 + Math.sin(amount * Math.PI) * 0.35);
      const soft = 1 + Math.sin(time * 2.2) * 0.025 + jiggle * 0.5;
      bag.scale.set((size * pop) / Math.sqrt(soft), size * pop * soft, (size * pop) / Math.sqrt(soft));
      bag.position.y = (1 - amount) * 0.7;
      bag.rotation.z = 0.08 + Math.sin(time * 1.1) * 0.05;
      if (!thermo) return;
      const inMouth = eating ? 0 : amount;
      const now = thermo.root.scale.x;
      const k = Math.max(0.001, now + (inMouth - now) * 0.18);
      thermo.root.scale.setScalar(k);
      thermo.root.visible = k > 0.02;
      // Sale de la comisura, hacia fuera y un poco hacia arriba.
      thermo.root.rotation.set(0.35, 0, -1.12 + Math.sin(time * 1.9) * 0.05, "ZXY");
      // La fiebre sube a golpes, llega arriba y late.
      const cycle = (time % 5) / 5;
      const level = 0.35 + 0.55 * Math.min(1, cycle * 1.7) ** 0.6;
      thermo.column.scale.y = thermo.length * level;
      thermo.red.emissiveIntensity = cycle > 0.58 ? 0.5 + Math.abs(Math.sin(time * 5)) * 0.9 : 0.35;
    },
  };
}
