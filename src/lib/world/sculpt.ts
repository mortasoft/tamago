import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];

export interface FaceAnchor {
  position: THREE.Vector3;
  normal: THREE.Vector3;
}

/** Elipsoide sobre el que se apoyan manchas, ojos y hocicos. */
export interface Host {
  p: V3;
  r: V3;
}

export type JointName =
  | "root" | "body" | "head" | "hat"
  | "armL" | "armR" | "legL" | "legR"
  | "earL" | "earR" | "wingL" | "wingR" | "tail";

const PARENT: Record<JointName, JointName | null> = {
  root: null,
  body: "root",
  legL: "root",
  legR: "root",
  head: "body",
  armL: "body",
  armR: "body",
  wingL: "body",
  wingR: "body",
  tail: "body",
  earL: "head",
  earR: "head",
  hat: "head",
};

interface BlobOptions {
  /** Giro en radianes. */
  rot?: V3;
  /** Cuánto se estrecha arriba: 0 nada, 1 acaba en punta. Negativo: se estrecha abajo. */
  taper?: number;
  /** Curva hacia x / z según se sube. */
  bend?: [number, number];
  /** 2 elipsoide; más alto, más cilíndrico. */
  square?: number;
  detail?: number;
}

const templates = new Map<number, { dirs: Float32Array; index: number[] }>();

/** Esfera sin costuras: así las normales salen suaves aunque se deforme. */
function ballTemplate(detail: number) {
  const hit = templates.get(detail);
  if (hit) return hit;
  const seg = detail * 2;
  const dirs = [0, 1, 0];
  for (let j = 1; j < detail; j += 1) {
    const t = (j / detail) * Math.PI;
    for (let i = 0; i < seg; i += 1) {
      const a = (i / seg) * Math.PI * 2;
      dirs.push(Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a));
    }
  }
  dirs.push(0, -1, 0);
  const last = dirs.length / 3 - 1;
  const at = (j: number, i: number) => 1 + (j - 1) * seg + (i % seg);
  const index: number[] = [];
  for (let i = 0; i < seg; i += 1) {
    index.push(0, at(1, i), at(1, i + 1));
    for (let j = 1; j < detail - 1; j += 1)
      index.push(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i), at(j + 1, i + 1), at(j, i + 1));
    index.push(last, at(detail - 1, i + 1), at(detail - 1, i));
  }
  const made = { dirs: new Float32Array(dirs), index };
  templates.set(detail, made);
  return made;
}

function paint(g: THREE.BufferGeometry, color: string) {
  const c = new THREE.Color(color);
  const n = g.getAttribute("position").count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) c.toArray(colors, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
}

/** Punto y normal de un elipsoide mirando a (acimut, elevación) desde el frente. */
export function onSurface(host: Host, az: number, el: number): FaceAnchor {
  const d = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const r = new THREE.Vector3(...host.r);
  return {
    position: d.clone().multiply(r).add(new THREE.Vector3(...host.p)),
    normal: d.divide(r).normalize(),
  };
}

/** Modela una figura por articulaciones. Todo se da en coordenadas de la figura en reposo. */
export class Sculpt {
  private readonly parts = new Map<JointName, THREE.BufferGeometry[]>();
  private readonly pivots = new Map<JointName, THREE.Vector3>([
    ["root", new THREE.Vector3()],
    ["body", new THREE.Vector3()],
  ]);

  pivot(joint: JointName, p: V3) {
    this.pivots.set(joint, new THREE.Vector3(...p));
    return this;
  }

  private push(joint: JointName, g: THREE.BufferGeometry, color: string) {
    const list = this.parts.get(joint) ?? [];
    list.push(paint(g, color));
    this.parts.set(joint, list);
    return this;
  }

  /** Volumen redondeado: cuerpo, orejas, patas, plumas… */
  blob(joint: JointName, color: string, p: V3, r: V3, { rot = [0, 0, 0], taper = 0, bend = [0, 0], square = 2, detail }: BlobOptions = {}) {
    const { dirs, index } = ballTemplate(detail ?? (Math.max(...r) > 0.35 ? 26 : Math.max(...r) > 0.12 ? 16 : 9));
    const pos = new Float32Array(dirs.length);
    for (let i = 0; i < dirs.length; i += 3) {
      const y = dirs[i + 1];
      const flat = Math.sqrt(Math.max(1e-9, 1 - y * y));
      const wide = square === 2 ? 1 : (1 - Math.abs(y) ** square) ** (1 / square) / flat;
      const t = (y + 1) / 2;
      const k = Math.min(3, wide || 1) * (taper >= 0 ? 1 - taper * t : 1 + taper * (1 - t));
      pos[i] = dirs[i] * r[0] * k + bend[0] * t * t;
      pos[i + 1] = y * r[1];
      pos[i + 2] = dirs[i + 2] * r[2] * k + bend[1] * t * t;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setIndex(index);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
    g.computeVertexNormals();
    return this.push(joint, g, color);
  }

  /** Mancha que sigue la curva del cuerpo, con borde limpio. */
  patch(joint: JointName, color: string, host: Host, [az, el]: [number, number], [w, h]: [number, number], { roll = 0, lift = 0.022, point = 0 } = {}) {
    const n = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const side = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
    const up = n.clone().cross(side);
    const rings = 9;
    const seg = 36;
    const pos: number[] = [];
    const index: number[] = [];
    const d = new THREE.Vector3();
    for (let j = 0; j <= rings; j += 1) {
      const q = j / rings;
      for (let i = 0; i < seg; i += 1) {
        const a = (i / seg) * Math.PI * 2;
        const v0 = Math.sin(a) * q;
        // `point` afila un extremo: rayas, llamas y lágrimas.
        const u = Math.cos(a) * q * w * (1 - point * (v0 + 1) * 0.5);
        const v = v0 * h;
        d.copy(n)
          .addScaledVector(side, u * Math.cos(roll) - v * Math.sin(roll))
          .addScaledVector(up, u * Math.sin(roll) + v * Math.cos(roll))
          .normalize();
        const out = 1 + lift * (1 - q ** 6) - 0.012 * q ** 6;
        pos.push(host.p[0] + d.x * host.r[0] * out, host.p[1] + d.y * host.r[1] * out, host.p[2] + d.z * host.r[2] * out);
        if (j < rings) {
          const p0 = j * seg + i;
          const p1 = j * seg + ((i + 1) % seg);
          index.push(p0, p0 + seg, p1, p1, p0 + seg, p1 + seg);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return this.push(joint, g, color);
  }

  /** Tubo que se afina por una curva; `color` puede cambiar a lo largo (colas con anillos). */
  tube(joint: JointName, color: string | ((t: number) => string), points: V3[], from: number, to: number) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const steps = 48;
    const seg = 16;
    const frames = curve.computeFrenetFrames(steps);
    const pos: number[] = [];
    const col: number[] = [];
    const index: number[] = [];
    const c = new THREE.Color();
    const q = new THREE.Vector3();
    for (let j = 0; j <= steps; j += 1) {
      const t = j / steps;
      const end = Math.min(1, (1 - t) * 9, t * 9 + 0.35);
      const r = Math.max(0.001, (from + (to - from) * t) * Math.sqrt(1 - (1 - end) ** 2));
      curve.getPointAt(t, q);
      c.set(typeof color === "string" ? color : color(t));
      for (let i = 0; i < seg; i += 1) {
        const a = (i / seg) * Math.PI * 2;
        const n = frames.normals[j];
        const b = frames.binormals[j];
        pos.push(
          q.x + (n.x * Math.cos(a) + b.x * Math.sin(a)) * r,
          q.y + (n.y * Math.cos(a) + b.y * Math.sin(a)) * r,
          q.z + (n.z * Math.cos(a) + b.z * Math.sin(a)) * r
        );
        col.push(c.r, c.g, c.b);
        if (j < steps) {
          const p0 = j * seg + i;
          const p1 = j * seg + ((i + 1) % seg);
          index.push(p0, p1, p0 + seg, p1, p1 + seg, p0 + seg);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    paint(g, "#fff");
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const list = this.parts.get(joint) ?? [];
    list.push(g);
    this.parts.set(joint, list);
    return this;
  }

  /** Cualquier geometría de three, ya colocada. */
  solid(joint: JointName, color: string, source: THREE.BufferGeometry, p: V3, rot: V3 = [0, 0, 0]) {
    const g = source.index ? source : source.clone().setIndex([...Array(source.getAttribute("position").count).keys()]);
    g.deleteAttribute("uv");
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).setPosition(...p));
    return this.push(joint, g, color);
  }

  /** Una malla por articulación, colgadas unas de otras. */
  build(material: THREE.Material) {
    const joints: Partial<Record<JointName, THREE.Group>> = {};
    const make = (name: JointName): THREE.Group => {
      const known = joints[name];
      if (known) return known;
      const node = new THREE.Group();
      joints[name] = node;
      const pivot = this.pivots.get(name) ?? new THREE.Vector3();
      const parent = PARENT[name];
      if (parent) {
        node.position.copy(pivot).sub(this.pivots.get(parent) ?? new THREE.Vector3());
        make(parent).add(node);
      }
      const parts = this.parts.get(name);
      if (parts) {
        const g = mergeGeometries(parts)!;
        parts.forEach((part) => part.dispose());
        g.translate(-pivot.x, -pivot.y, -pivot.z);
        const mesh = new THREE.Mesh(g, material);
        mesh.castShadow = mesh.receiveShadow = true;
        node.add(mesh);
      }
      return node;
    };
    make("head");
    [...this.parts.keys()].forEach(make);
    return {
      joints: joints as Partial<Record<JointName, THREE.Group>> & Record<"root" | "body" | "head", THREE.Group>,
      pivotOf: (name: JointName) => (this.pivots.get(name) ?? new THREE.Vector3()).clone(),
    };
  }
}
