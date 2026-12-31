import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];

export interface Placement {
  p?: V3;
  r?: V3;
  s?: V3 | number;
  /** Color de la parte alta: da el degradado de aerógrafo. */
  top?: string;
}

/** Junta piezas de colores en una sola malla para dibujar cada isla con pocas llamadas. */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];

  add(source: THREE.BufferGeometry, color: string, { p = [0, 0, 0], r = [0, 0, 0], s = 1, top }: Placement = {}) {
    const g = source.index ? source.toNonIndexed() : source.clone();
    source.dispose();
    g.deleteAttribute("uv");
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const position = g.getAttribute("position");
    const a = new THREE.Color(color);
    const b = new THREE.Color(top ?? color);
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i += 1) {
      const t = (position.getY(i) - min.y) / Math.max(1e-5, max.y - min.y);
      colors[i * 3] = a.r + (b.r - a.r) * t;
      colors[i * 3 + 1] = a.g + (b.g - a.g) * t;
      colors[i * 3 + 2] = a.b + (b.b - a.b) * t;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const scale = typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...p),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
        scale
      )
    );
    this.parts.push(g);
    return this;
  }

  build(options: THREE.MeshStandardMaterialParameters = {}) {
    const mesh = new THREE.Mesh(
      mergeGeometries(this.parts),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, ...options })
    );
    this.parts.forEach((g) => g.dispose());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

export const ball = (r = 1, w = 22, h = 16) => new THREE.SphereGeometry(r, w, h);
export const cyl = (a: number, b: number, h: number, seg = 18) => new THREE.CylinderGeometry(a, b, h, seg);
export const cone = (r: number, h: number, seg = 20) => new THREE.ConeGeometry(r, h, seg);
export const box = (x: number, y: number, z: number, r = 0.06) => new RoundedBoxGeometry(x, y, z, 3, r);
export const pill = (r: number, h: number) => new THREE.CapsuleGeometry(r, h, 6, 14);

export function starShape(size: number, depth: number) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = size * (i % 2 ? 0.5 : 1);
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: size * 0.14, bevelThickness: depth * 0.5, bevelSegments: 3 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export type Model = (k: Kit) => void;

export interface LiveModel {
  root: THREE.Group;
  update: (time: number, night: number) => void;
}

export const still = (build: Model): (() => LiveModel) => () => {
  const root = new THREE.Group();
  const kit = new Kit();
  build(kit);
  root.add(kit.build());
  return { root, update: () => {} };
};

/** Mueble con una parte fija y otra que se mueve. */
export const moving = (fixed: Model, part: Model, at: [number, number, number], move: (node: THREE.Mesh, time: number, night: number) => void, params: THREE.MeshStandardMaterialParameters = {}) => (): LiveModel => {
  const { root } = still(fixed)();
  const kit = new Kit();
  part(kit);
  const node = kit.build(params);
  node.position.set(...at);
  root.add(node);
  return { root, update: (time, night) => move(node, time, night) };
};
