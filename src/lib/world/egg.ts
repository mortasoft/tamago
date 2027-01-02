import * as THREE from "three";
import type { PaletteId } from "@/lib/game/personality";
import { EGG_HALF, eggLook, eggRadius, type Paint } from "./egg-looks";
import { tint, tintTree } from "./palette";
import { Sculpt } from "./sculpt";
import { figureMaterial } from "./creature";

export { EGG_HALF, eggRadius };
const CUT = Math.PI * 0.46;

export const isEggSpecies = (id: string) => id === "egg" || id.startsWith("egg_");

const clamp01 = (v: number) => THREE.MathUtils.clamp(v, 0, 1);

/** Cáscara del linaje, con su color raro si lo tiene. */
const eggPaint = (speciesId: string, rare: PaletteId = "normal"): Paint => {
  const { paint } = eggLook(speciesId);
  return (dir, out) => tint(out.copy(paint(dir)), rare);
};

/** Adornos en relieve de cada mitad: salen volando con ella al nacer. */
function ornaments(speciesId: string, material: THREE.Material, palette: PaletteId) {
  const s = new Sculpt();
  eggLook(speciesId).adorn(s);
  const { joints } = s.build(material);
  tintTree(joints.root, palette);
  const base = new THREE.Group();
  const top = joints.head;
  joints.body.remove(top);
  base.add(joints.root);
  return { top, base };
}

/** Trozo de cáscara entre dos ángulos; el borde del corte va en zigzag sin salirse de la curva. */
function shellGeometry(paint: Paint, from: number, to: number) {
  const g = new THREE.SphereGeometry(1, 168, from === 0 && to === Math.PI ? 112 : 56, 0, Math.PI * 2, from, to - from);
  const pos = g.getAttribute("position");
  const normal = g.getAttribute("normal");
  const colors = new Float32Array(pos.count * 3);
  const whole = from === 0 && to === Math.PI;
  const edge = Math.cos(CUT);
  const dir = new THREE.Vector3();
  const n = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    dir.fromBufferAttribute(pos, i);
    const a = Math.atan2(dir.z, dir.x);
    const near = whole ? 0 : clamp01(1 - Math.abs(dir.y - edge) / 0.16);
    const zig = (Math.abs((((a / (Math.PI * 2)) * 13 + 13) % 1) - 0.5) - 0.25) * 0.42 * near;
    const y = THREE.MathUtils.clamp(dir.y + zig, -1, 1);
    const ring = Math.sqrt(1 - y * y);
    dir.set(Math.cos(a) * ring, y, Math.sin(a) * ring);
    paint(dir, c);
    c.toArray(colors, i * 3);
    const r = eggRadius(y);
    pos.setXYZ(i, Math.cos(a) * r, y * EGG_HALF, Math.sin(a) * r);
    if (ring < 0.02) n.set(0, Math.sign(y), 0);
    else {
      const slope = (eggRadius(Math.min(1, y + 1e-4)) - eggRadius(Math.max(-1, y - 1e-4))) / (2e-4 * EGG_HALF);
      n.set(Math.cos(a), -slope, Math.sin(a)).normalize();
    }
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
}

/** Huevo entero, centrado en el origen, para los retratos. */
export function buildEgg(speciesId: string, palette: PaletteId = "normal") {
  const material = figureMaterial();
  const egg = new THREE.Mesh(shellGeometry(eggPaint(speciesId, palette), 0, Math.PI), material);
  egg.add(...Object.values(ornaments(speciesId, material, palette)));
  return egg;
}

/** Huevo en dos mitades con borde de cáscara rota; tiembla más cuanto más calor tiene. */
export class EggModel {
  readonly root = new THREE.Group();
  progress = 0;
  shaking = 0;
  private readonly shell = new THREE.Group();
  private readonly upper: THREE.Mesh;
  private readonly lower: THREE.Mesh;
  private readonly glow: THREE.Mesh;

  constructor(speciesId: string, private readonly calm: boolean, palette: PaletteId = "normal") {
    const material = figureMaterial();
    material.side = THREE.DoubleSide;
    const paint = eggPaint(speciesId, palette);
    const half = (top: boolean) => {
      const mesh = new THREE.Mesh(shellGeometry(paint, top ? 0 : CUT, top ? CUT : Math.PI), material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.y = EGG_HALF;
      return mesh;
    };
    this.upper = half(true);
    this.lower = half(false);
    this.glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.54, 24, 16),
      new THREE.MeshBasicMaterial({ color: "#fff2b0", toneMapped: false })
    );
    this.glow.position.y = EGG_HALF * 0.9;
    this.glow.visible = false;
    const { top, base } = ornaments(speciesId, material, palette);
    this.upper.add(top);
    this.lower.add(base);
    this.shell.add(this.upper, this.lower, this.glow);
    this.shell.position.y = 0.06;

    // Nido
    const straw = new THREE.MeshStandardMaterial({ color: "#d9a35c", roughness: 0.95 });
    const nest = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.035, 0.5, 4, 8), straw, 90);
    const m = new THREE.Matrix4();
    const straws = new THREE.Color();
    for (let i = 0; i < 90; i += 1) {
      const a = i * 2.4;
      const layer = (i % 3) * 0.075;
      const r = 0.6 + layer * 1.1 + (((i * 13) % 10) / 10) * 0.1;
      const tangent = new THREE.Matrix4().makeRotationY(-a - Math.PI / 2 + Math.sin(i * 3) * 0.3);
      m.copy(tangent.multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2 + Math.sin(i * 7) * 0.2)));
      m.setPosition(Math.cos(a) * r, 0.05 + layer, Math.sin(a) * r);
      nest.setMatrixAt(i, m);
      nest.setColorAt(i, straws.set(["#e0ac62", "#c98d46", "#f0c67e"][i % 3]));
    }
    nest.castShadow = nest.receiveShadow = true;
    this.root.add(nest, this.shell);
  }

  update(dt: number, time: number) {
    this.shaking = Math.max(0, this.shaking - dt);
    const heat = this.progress / 100;
    const ready = this.progress >= 100;
    const rhythm = Math.max(0, Math.sin(time * (1.1 + heat * 2.2))) ** 3;
    const force = (this.calm ? 0.25 : 1) * (0.025 + heat * 0.09 * rhythm + (this.shaking > 0 ? 0.13 : 0));
    this.shell.rotation.z = Math.sin(time * (this.shaking > 0 || heat > 0.3 ? 19 : 2.2)) * force;
    this.shell.rotation.x = Math.cos(time * 13) * force * 0.35;
    const breath = Math.sin(time * 2.4) * 0.012;
    this.shell.scale.set(1 - breath, 1 + breath, 1 - breath);
    this.glow.visible = ready;
    this.upper.position.y = EGG_HALF + (ready ? 0.05 + Math.sin(time * 4) * 0.015 : 0);
  }

  burst() {
    this.glow.visible = false;
  }

  fly(t: number) {
    this.upper.position.set(-t * 1.9, EGG_HALF + t * 3.2 - t * t * 4.4, t * 0.6);
    this.upper.rotation.set(-t * 3, 0, t * 5);
    const fade = 1 - clamp01((t - 0.6) / 0.4);
    this.upper.scale.setScalar(Math.max(0.001, fade));
    this.lower.scale.setScalar(Math.max(0.001, fade));
    this.root.children[0].scale.setScalar(Math.max(0.001, fade));
  }
}
