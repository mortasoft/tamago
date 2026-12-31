import * as THREE from "three";

export const SHOWER_ENTER = 0.35;
export const SHOWER_SPRAY_END = 2.15;
export const SHOWER_TOTAL = 3.1;
export const SHOWER_CALM_TOTAL = 0.7;

export type ShowerPhase = "enter" | "spray" | "dry";

export interface ShowerPhaseInfo {
  phase: ShowerPhase;
  /** 0 arriba/oculta → 1 colocada sobre la mascota */
  presence: number;
  /** 0 sin agua → 1 chorro completo */
  spray: number;
  /** 0 seco → 1 charco lleno */
  puddle: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;

export function showerPhaseAt(elapsed: number, calm = false): ShowerPhaseInfo {
  const total = calm ? SHOWER_CALM_TOTAL : SHOWER_TOTAL;
  const enterEnd = calm ? 0.12 : SHOWER_ENTER;
  const sprayEnd = calm ? 0.45 : SHOWER_SPRAY_END;
  const t = Math.max(0, Math.min(total, elapsed));

  if (t < enterEnd) {
    const p = easeOut(t / enterEnd);
    return {
      phase: "enter",
      presence: p,
      spray: 0,
      puddle: p * 0.2,
    };
  }

  if (t < sprayEnd) {
    const s = (t - enterEnd) / Math.max(0.001, sprayEnd - enterEnd);
    return {
      phase: "spray",
      presence: 1,
      spray: Math.min(1, s * 6),
      puddle: Math.min(1, 0.2 + s * 1.15),
    };
  }

  const d = (t - sprayEnd) / Math.max(0.001, total - sprayEnd);
  return {
    phase: "dry",
    presence: 1 - clamp01(d * 1.35) ** 2,
    spray: Math.max(0, 1 - d * 5),
    puddle: Math.max(0, 1 - d),
  };
}

interface DropState {
  angle: number;
  radius: number;
  y: number;
  speed: number;
  stretch: number;
}

const DROP_COUNT = 54;

/**
 * Ducha 3D animada: brazo curvo con alcachofa pastel/cromo, cortina de gotas
 * translúcidas cayendo con gravedad y charquito con ondas en el suelo.
 */
export class ShowerFx {
  readonly root = new THREE.Group();
  readonly head = new THREE.Group();
  readonly drops: THREE.InstancedMesh;
  private readonly puddle: THREE.Mesh;
  private readonly ripple: THREE.Mesh;
  private readonly dropStates: DropState[] = [];
  private readonly dummy = new THREE.Object3D();

  constructor() {
    const chrome = new THREE.MeshPhysicalMaterial({
      color: "#e9f2f7",
      roughness: 0.22,
      metalness: 0.55,
      clearcoat: 0.9,
    });
    const accent = new THREE.MeshPhysicalMaterial({
      color: "#63d8e8",
      roughness: 0.28,
      clearcoat: 0.75,
    });
    const nozzlePlate = new THREE.MeshStandardMaterial({
      color: "#b7d6e6",
      roughness: 0.45,
      metalness: 0.3,
    });
    const nozzleDot = new THREE.MeshStandardMaterial({
      color: "#2b5978",
      roughness: 0.7,
    });

    // Brazo curvo y alcachofa
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.9, 0.95, -0.35),
      new THREE.Vector3(0.55, 0.72, -0.18),
      new THREE.Vector3(0.18, 0.32, -0.05),
      new THREE.Vector3(0, 0.14, 0),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.045, 10, false), chrome);
    arm.castShadow = true;

    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.42, 0.22, 24), chrome);
    dome.position.y = 0.02;
    dome.castShadow = true;

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 12, 28), accent);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.085;

    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.03, 24), nozzlePlate);
    face.position.y = -0.095;

    const holes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 6), nozzleDot, 13);
    const dummy = new THREE.Object3D();
    dummy.position.set(0, -0.11, 0);
    dummy.updateMatrix();
    holes.setMatrixAt(0, dummy.matrix);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.16, -0.11, Math.sin(a) * 0.16);
      dummy.updateMatrix();
      holes.setMatrixAt(i + 1, dummy.matrix);

      const a2 = a + Math.PI / 6;
      dummy.position.set(Math.cos(a2) * 0.29, -0.11, Math.sin(a2) * 0.29);
      dummy.updateMatrix();
      holes.setMatrixAt(i + 7, dummy.matrix);
    }

    this.head.add(arm, dome, rim, face, holes);
    this.head.rotation.z = 0.08;

    // Gotas de agua translúcidas cayendo en cono
    const dropMat = new THREE.MeshPhysicalMaterial({
      color: "#7be0ff",
      emissive: "#48bfff",
      emissiveIntensity: 0.22,
      roughness: 0.06,
      clearcoat: 1,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    this.drops = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.022, 0.12, 4, 6), dropMat, DROP_COUNT);
    this.drops.frustumCulled = false;

    for (let i = 0; i < DROP_COUNT; i += 1) {
      this.dropStates.push({
        angle: (i * 2.39996) % (Math.PI * 2),
        radius: 0.06 + ((i * 7) % 11) / 11 * 0.3,
        y: -Math.random() * 2.2,
        speed: 3.1 + (i % 5) * 0.42,
        stretch: 0.8 + (i % 4) * 0.22,
      });
    }

    // Charco de agua y onda expansiva
    const puddleMat = new THREE.MeshPhysicalMaterial({
      color: "#74d8ff",
      roughness: 0.08,
      clearcoat: 1,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.puddle = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.02, 32), puddleMat);
    this.puddle.position.y = 0.015;
    this.puddle.scale.setScalar(0.001);

    const rippleMat = new THREE.MeshBasicMaterial({
      color: "#dff8ff",
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.ripple = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.9, 32), rippleMat);
    this.ripple.rotation.x = -Math.PI / 2;
    this.ripple.position.y = 0.028;
    this.ripple.scale.setScalar(0.001);

    this.root.add(this.head, this.drops, this.puddle, this.ripple);
  }

  update(elapsed: number, dt: number, petPos: THREE.Vector3, petTop: number, calm: boolean): ShowerPhaseInfo {
    const info = showerPhaseAt(elapsed, calm);
    const showerY = Math.max(2.15, petTop + 0.95);
    const sway = calm ? 0 : Math.sin(elapsed * 2.8) * 0.07 * info.spray;

    this.root.position.set(petPos.x, 0, petPos.z);

    // Alcachofa baja suavemente y se mece mientras cae el agua
    this.head.position.set(sway, showerY + (1 - info.presence) * 2.1, 0);
    this.head.rotation.z = 0.08 + sway * 1.4;
    this.head.scale.setScalar(Math.max(0.001, 0.45 + 0.55 * info.presence));
    this.head.visible = info.presence > 0.01;

    // Gotas cayendo desde la alcachofa hasta el suelo
    const floorY = -showerY + 0.05;
    const fallHeight = Math.max(1.2, showerY - 0.05);
    this.drops.visible = info.spray > 0.02;
    this.drops.position.set(sway, showerY - 0.12, 0);

    for (let i = 0; i < DROP_COUNT; i += 1) {
      const d = this.dropStates[i];
      d.y -= d.speed * dt;
      if (d.y < floorY) {
        d.y = -((i % 7) * 0.06);
      }
      const progress = Math.max(0, Math.min(1, -d.y / fallHeight));
      const cone = 1 + progress * 0.95;
      const rx = Math.cos(d.angle) * d.radius * cone;
      const rz = Math.sin(d.angle) * d.radius * cone;
      const s = info.spray * (1 - Math.max(0, progress - 0.85) * 4);
      this.dummy.position.set(rx, d.y, rz);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(
        Math.max(0.001, s),
        Math.max(0.001, s * d.stretch),
        Math.max(0.001, s)
      );
      this.dummy.updateMatrix();
      this.drops.setMatrixAt(i, this.dummy.matrix);
    }
    this.drops.instanceMatrix.needsUpdate = true;

    // Charquito y onda expansiva
    const pScale = Math.max(0.001, info.puddle * 1.15);
    this.puddle.scale.set(pScale, 1, pScale);
    this.puddle.visible = info.puddle > 0.01;

    const rippleT = (elapsed * 1.35) % 1;
    const rScale = Math.max(0.001, info.puddle * (0.35 + rippleT * 0.9));
    this.ripple.scale.setScalar(rScale);
    this.ripple.visible = info.spray > 0.05;
    (this.ripple.material as THREE.MeshBasicMaterial).opacity = (1 - rippleT) * 0.65 * info.spray;

    return info;
  }
}
