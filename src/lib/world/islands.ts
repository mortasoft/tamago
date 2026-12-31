import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import type { IslandId } from "./island-list";

export type { IslandId } from "./island-list";

export interface SkyColors {
  top: string;
  mid: string;
  low: string;
}

export interface Island {
  group: THREE.Group;
  sky: { day: SkyColors; golden: SkyColors; night: SkyColors };
  gravity: number;
  update: (time: number, dt: number, night: number, dark: number) => void;
}

const R = 3;
type V3 = [number, number, number];

interface Placement {
  p?: V3;
  r?: V3;
  s?: V3 | number;
  /** Color de la parte alta: da el degradado de aerógrafo. */
  top?: string;
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Junta piezas de colores en una sola malla para dibujar cada isla con pocas llamadas. */
class Kit {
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

const ball = (r = 1, w = 22, h = 16) => new THREE.SphereGeometry(r, w, h);
const cyl = (a: number, b: number, h: number, seg = 18) => new THREE.CylinderGeometry(a, b, h, seg);
const cone = (r: number, h: number, seg = 20) => new THREE.ConeGeometry(r, h, seg);
const box = (x: number, y: number, z: number, r = 0.06) => new RoundedBoxGeometry(x, y, z, 3, r);
const pill = (r: number, h: number) => new THREE.CapsuleGeometry(r, h, 6, 14);

/** Hoja de palmera: una lámina que se arquea y se estrecha. */
function frond() {
  const g = ball(1, 26, 10);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i += 1) {
    const t = (pos.getX(i) + 1) / 2;
    const z = pos.getZ(i) * 0.2;
    pos.setXYZ(i, t * 1.02, pos.getY(i) * 0.045 + 0.34 * t - 0.95 * t * t - Math.abs(z) * 0.55, z);
  }
  g.computeVertexNormals();
  return g;
}

/** Contorno irregular compartido por todas las capas de una isla. */
function wobble(source: THREE.BufferGeometry, seed: number, drip = 0) {
  // Sin uv ni normales, los bordes repetidos se sueldan y no queda costura.
  source.deleteAttribute("uv");
  source.deleteAttribute("normal");
  const g = mergeVertices(source, 1e-3);
  source.dispose();
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = pos.getY(i);
    const a = Math.atan2(z, x);
    const k = 1 + 0.045 * Math.sin(a * 3 + seed) + 0.025 * Math.sin(a * 5 + seed * 2);
    pos.setXYZ(i, x * k, y - (y < -0.2 ? drip * (0.5 + 0.5 * Math.sin(a * 11 + seed)) : 0), z * k);
  }
  g.computeVertexNormals();
  return g;
}

function ground(kit: Kit, seed: number, turf: [string, string], soil: [string, string]) {
  const lathe = (pts: Array<[number, number]>) =>
    new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 72);
  const cap = lathe([[0, -0.6], [R - 0.12, -0.42], [R, -0.32], [R + 0.05, -0.18], [R - 0.02, -0.06], [R - 0.16, -0.01], [R - 0.5, 0], [1.5, 0], [0.001, 0]]);
  kit.add(wobble(cap, seed, 0.16), turf[0], { top: turf[1] });
  const rock = lathe([[0.001, -2.5], [0.55, -2.25], [1.25, -1.75], [1.75, -1.5], [2.2, -0.95], [2.6, -0.62], [2.7, -0.3], [0.001, -0.2]]);
  kit.add(wobble(rock, seed), soil[0], { top: soil[1] });
}

function pebbles(kit: Kit, rnd: () => number, count: number, color: string) {
  for (let i = 0; i < count; i += 1) {
    const a = rnd() * Math.PI * 2;
    const d = 2 + rnd() * 0.65;
    const s = 0.05 + rnd() * 0.09;
    kit.add(ball(1, 10, 8), color, { p: [Math.cos(a) * d, s * 0.4, Math.sin(a) * d], s: [s * 1.3, s, s] });
  }
}

/** Copa que se mece sobre su tronco. */
function swaying(parent: THREE.Group, x: number, z: number, build: (kit: Kit) => void, amount = 0.03) {
  const kit = new Kit();
  build(kit);
  const mesh = kit.build();
  mesh.position.set(x, 0, z);
  parent.add(mesh);
  const offset = x * 2 + z;
  return (time: number) => {
    mesh.rotation.z = Math.sin(time * 1.1 + offset) * amount;
    mesh.rotation.x = Math.cos(time * 0.8 + offset) * amount * 0.6;
  };
}

function floaters(
  parent: THREE.Group,
  count: number,
  size: number,
  color: string,
  move: (i: number, time: number, out: THREE.Vector3) => number,
  glow = false
) {
  const material = glow
    ? new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.8, transparent: true });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), material, count);
  mesh.frustumCulled = false;
  parent.add(mesh);
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const update = (time: number) => {
    for (let i = 0; i < count; i += 1) {
      const s = move(i, time, v);
      m.makeScale(s, s, s).setPosition(v);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { update, material };
}

type Builder = (group: THREE.Group, kit: Kit, rnd: () => number) => (time: number, dt: number, night: number, dark: number) => void;

const pradera: Builder = (group, kit, rnd) => {
  ground(kit, 1, ["#3f9a4a", "#93d95f"], ["#6b3f2a", "#c07d4b"]);
  pebbles(kit, rnd, 7, "#d8d2c4");
  // Casita con tejado
  kit
    .add(box(1.05, 0.8, 0.9, 0.1), "#ffe9c9", { p: [-1.35, 0.4, -1.55], r: [0, 0.45, 0], top: "#fff6e4" })
    .add(cone(0.98, 0.72, 4), "#d94b3d", { p: [-1.35, 1.12, -1.55], r: [0, 0.45 + Math.PI / 4, 0], top: "#ff7a5c" })
    .add(pill(0.17, 0.2), "#7a4a2c", { p: [-1.13, 0.27, -1.1], r: [0, 0.45, 0], s: [1, 1, 0.3] })
    .add(cyl(0.09, 0.09, 0.42), "#b98a68", { p: [-1.62, 1.18, -1.72] });
  // Valla
  for (let i = 0; i < 6; i += 1) {
    const a = -0.35 - i * 0.17;
    kit.add(pill(0.055, 0.3), "#fff7ea", { p: [Math.cos(a) * 2.6, 0.2, Math.sin(a) * 2.6] });
  }
  // Estanque
  kit
    .add(cyl(0.72, 0.72, 0.05, 40), "#e9dcb8", { p: [1.75, 0.0, 0.95], s: [1, 1, 0.75] })
    .add(cyl(0.6, 0.6, 0.06, 40), "#3fb6e8", { p: [1.75, 0.012, 0.95], s: [1, 1, 0.72], top: "#7ddcf5" })
    .add(cyl(0.14, 0.14, 0.03), "#4faf52", { p: [1.55, 0.05, 1.02] });
  // Flores
  const petals = ["#ff6f91", "#ffd23f", "#ffffff", "#b583ff"];
  for (let i = 0; i < 16; i += 1) {
    const a = rnd() * Math.PI * 2;
    const d = 1.75 + rnd() * 0.95;
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
    if (Math.hypot(x - 1.75, z - 0.95) < 0.85 || Math.hypot(x + 1.35, z + 1.55) < 0.8) continue;
    const c = petals[i % 4];
    const h = 0.16 + rnd() * 0.1;
    kit.add(cyl(0.014, 0.018, h, 6), "#3f8f45", { p: [x, h / 2, z] });
    for (let k = 0; k < 5; k += 1) {
      const b = (k / 5) * Math.PI * 2;
      kit.add(ball(0.045, 8, 6), c, { p: [x + Math.cos(b) * 0.05, h, z + Math.sin(b) * 0.05], s: [1, 0.55, 1] });
    }
    kit.add(ball(0.035, 8, 6), c === "#ffd23f" ? "#ff9f43" : "#ffd23f", { p: [x, h + 0.02, z] });
  }
  const tree = (s: number, greens: [string, string]) => (k: Kit) => {
    k.add(cyl(0.09 * s, 0.14 * s, 0.9 * s), "#8a5a3a", { p: [0, 0.45 * s, 0], top: "#a8724a" });
    const puffs: V3[] = [[0, 1.35, 0], [0.32, 1.12, 0.1], [-0.32, 1.1, 0.06], [0.05, 1.08, 0.3], [0, 1.1, -0.28]];
    puffs.forEach(([x, y, z], i) => k.add(ball(i ? 0.36 * s : 0.44 * s), greens[0], { p: [x * s, y * s, z * s], top: greens[1] }));
  };
  const sway = [
    swaying(group, 1.55, -1.5, tree(1.15, ["#3d9950", "#a5e06a"])),
    swaying(group, 0.55, -2.25, tree(0.85, ["#2f8a55", "#83d477"])),
    swaying(group, -2.45, -0.1, tree(0.75, ["#4aa04a", "#c2e86b"])),
  ];
  // Mariposas
  const wing = new THREE.CircleGeometry(0.085, 14);
  const flies = ["#ff8fb8", "#ffd23f", "#8fd3ff"].map((color, i) => {
    const node = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.6 });
    const wings = [-1, 1].map((side) => {
      const pivot = new THREE.Group();
      const m = new THREE.Mesh(wing, mat);
      m.position.x = side * 0.075;
      m.rotation.x = -Math.PI / 2;
      m.scale.y = 1.4;
      pivot.add(m);
      node.add(pivot);
      return pivot;
    });
    group.add(node);
    return (time: number, night: number) => {
      const t = time * 0.42 + i * 2.1;
      node.visible = night < 0.5;
      node.position.set(Math.sin(t) * 2.1, 0.85 + Math.sin(t * 2.7) * 0.3 + i * 0.2, Math.cos(t * 0.8 + i) * 1.5);
      node.rotation.y = -t;
      wings.forEach((w, k) => (w.rotation.z = (k ? 1 : -1) * Math.abs(Math.sin(time * 11 + i)) * 1.1));
    };
  });
  return (time, _dt, night) => {
    sway.forEach((f) => f(time));
    flies.forEach((f) => f(time, night));
  };
};

const playa: Builder = (group, kit, rnd) => {
  ground(kit, 4, ["#dba765", "#ffe3a6"], ["#a8693f", "#e0a765"]);
  pebbles(kit, rnd, 6, "#ffd9c9");
  // Sombrilla y toalla
  for (let i = 0; i < 8; i += 1) {
    kit.add(new THREE.ConeGeometry(0.95, 0.42, 6, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4), i % 2 ? "#ffffff" : "#ff5d73", {
      p: [-1.55, 1.52, -1.15], r: [0.12, 0, 0.16],
    });
  }
  kit
    .add(cyl(0.035, 0.035, 1.6), "#f5efe2", { p: [-1.45, 0.75, -1.18], r: [0.12, 0, 0.16] })
    .add(box(0.62, 0.04, 1.15, 0.02), "#38c9c0", { p: [-1.75, 0.02, -0.35], r: [0, 0.5, 0] })
    .add(box(0.62, 0.045, 0.2, 0.02), "#ffffff", { p: [-1.93, 0.022, -0.68], r: [0, 0.5, 0] });
  // Castillo de arena
  const sand: [string, string] = ["#cf9a57", "#f3c985"];
  ([[1.45, -1.55, 0.26, 0.7], [2.0, -1.2, 0.2, 0.5], [1.0, -1.95, 0.2, 0.52]] as const).forEach(([x, z, r, h]) => {
    kit.add(cyl(r * 0.85, r, h), sand[0], { p: [x, h / 2, z], top: sand[1] });
    kit.add(cone(r * 1.05, r * 1.3), "#e8b56e", { p: [x, h + r * 0.62, z], top: "#ffe0a3" });
  });
  kit
    .add(cyl(0.012, 0.012, 0.4, 6), "#ffffff", { p: [1.45, 1.2, -1.55] })
    .add(box(0.22, 0.14, 0.02, 0.01), "#ff5d73", { p: [1.57, 1.32, -1.55] });
  // Estrella de mar, caracolas y pelota
  for (let k = 0; k < 5; k += 1) {
    const b = (k / 5) * Math.PI * 2;
    kit.add(pill(0.05, 0.13), "#ff8a5c", { p: [1.95 + Math.cos(b) * 0.09, 0.04, 0.75 + Math.sin(b) * 0.09], r: [Math.PI / 2, 0, b - Math.PI / 2], s: [1, 1, 0.6] });
  }
  for (let i = 0; i < 4; i += 1) {
    const a = 0.5 + i * 0.75;
    kit.add(cone(0.08, 0.17, 10), i % 2 ? "#ffc2d1" : "#fff4e0", { p: [Math.cos(a) * 2.5, 0.05, Math.sin(a) * 2.4], r: [1.3, 0, a] });
  }
  const palm = (k: Kit) => {
    for (let i = 0; i < 7; i += 1)
      k.add(cyl(0.1 - i * 0.006, 0.125 - i * 0.006, 0.34), "#9a6a42", { p: [i * i * 0.014, 0.16 + i * 0.29, 0], r: [0, 0, -i * 0.035], top: "#c9935e" });
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      k.add(frond(), i % 2 ? "#23854c" : "#2f9c5b", { p: [0.52, 2.2, 0], r: [0, -a, 0], s: i % 2 ? 0.88 : 1, top: i % 2 ? "#6fcf63" : "#96e673" });
    }
    for (let i = 0; i < 3; i += 1) k.add(ball(0.11, 12, 10), "#7a4a2c", { p: [0.52 + Math.cos(i * 2.1) * 0.14, 2.08, Math.sin(i * 2.1) * 0.14] });
  };
  const sway = [swaying(group, 0.15, -2.2, palm, 0.035), swaying(group, -2.45, -1.3, (k) => palm(k), 0.04)];
  // Mar alrededor
  const sea = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 4.9, 96, 16),
    new THREE.MeshPhysicalMaterial({ color: "#27b7d6", roughness: 0.12, transparent: true, opacity: 0.86, clearcoat: 1, side: THREE.DoubleSide })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.36;
  sea.receiveShadow = true;
  group.add(sea);
  const foam = new THREE.Mesh(
    wobble(new THREE.TorusGeometry(3.1, 0.06, 8, 120).rotateX(-Math.PI / 2), 4),
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, transparent: true, opacity: 0.85 })
  );
  foam.scale.y = 0.5;
  group.add(foam);
  const pos = sea.geometry.getAttribute("position") as THREE.BufferAttribute;
  // Cangrejo
  const crabKit = new Kit();
  crabKit.add(ball(0.15), "#e8483f", { p: [0, 0.12, 0], s: [1.3, 0.75, 1], top: "#ff8a6b" });
  [-1, 1].forEach((s) => {
    crabKit.add(ball(0.065, 12, 8), "#ff6f59", { p: [s * 0.25, 0.17, 0.09], s: [1, 0.8, 1.2] });
    crabKit.add(ball(0.035, 10, 8), "#1c1230", { p: [s * 0.06, 0.26, 0.08] });
    for (let i = 0; i < 3; i += 1) crabKit.add(pill(0.02, 0.09), "#c93a34", { p: [s * 0.2, 0.05, -0.08 + i * 0.07], r: [0, 0, s * 0.8] });
  });
  const crab = crabKit.build();
  group.add(crab);
  return (time) => {
    sway.forEach((f) => f(time));
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const edge = Math.max(0, Math.hypot(x, y) - 4.1);
      pos.setZ(i, Math.sin(x * 2.2 + time * 1.3) * 0.05 + Math.cos(y * 2.6 + time * 1.1) * 0.05 - edge * edge * 1.5);
    }
    pos.needsUpdate = true;
    sea.geometry.computeVertexNormals();
    const pulse = 1 + Math.sin(time * 0.9) * 0.018;
    foam.scale.set(pulse, 0.5, pulse);
    foam.position.y = -0.32 + Math.sin(time * 0.9) * 0.015;
    const a = 0.75 + Math.sin(time * 0.3) * 0.5;
    crab.position.set(Math.cos(a) * 2.5, Math.abs(Math.sin(time * 9)) * 0.02, Math.sin(a) * 2.4);
    crab.rotation.y = -a + Math.PI / 2;
  };
};

const bosque: Builder = (group, kit, rnd) => {
  ground(kit, 7, ["#2a7566", "#6fc48a"], ["#3f2a52", "#8a5f8f"]);
  pebbles(kit, rnd, 9, "#a79bc4");
  const lamps: THREE.MeshStandardMaterial[] = [];
  const mushroom = (x: number, z: number, s: number, cap: [string, string], glow: string) =>
    swaying(group, x, z, (k) => {
      k.add(cyl(0.13 * s, 0.22 * s, 1.0 * s), "#e6d3bd", { p: [0, 0.5 * s, 0], top: "#fff5e6" });
      k.add(cyl(0.42 * s, 0.3 * s, 0.1 * s, 28), "#f5dcc4", { p: [0, 0.98 * s, 0], top: "#ffeeda" });
      k.add(new THREE.SphereGeometry(0.72 * s, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), cap[0], { p: [0, 0.98 * s, 0], s: [1, 0.82, 1], top: cap[1] });
      k.add(new THREE.TorusGeometry(0.69 * s, 0.05 * s, 8, 32), cap[0], { p: [0, 0.99 * s, 0], r: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 7; i += 1) {
        const a = i * 2.4;
        const t = 0.25 + (i % 3) * 0.32;
        k.add(ball(0.1 * s, 12, 8), glow, {
          p: [Math.cos(a) * Math.sin(t) * 0.71 * s, (0.98 + Math.cos(t) * 0.59) * s, Math.sin(a) * Math.sin(t) * 0.71 * s], r: [Math.sin(a) * t, 0, -Math.cos(a) * t], s: [1, 0.4, 1],
        });
      }
    }, 0.018);
  const sway = [
    mushroom(-1.5, -1.45, 1.55, ["#c22f5a", "#ff6f86"], "#fff2df"),
    mushroom(1.65, -1.35, 1.15, ["#6d3fc9", "#b98cff"], "#e3fff6"),
    mushroom(0.45, -2.2, 0.85, ["#d9742b", "#ffb45e"], "#fff2df"),
    mushroom(2.35, 0.15, 0.55, ["#c22f5a", "#ff7f97"], "#fff2df"),
    mushroom(-2.4, 0.25, 0.62, ["#2a8fb0", "#7fe0ea"], "#ffffff"),
  ];
  // Helechos
  for (let i = 0; i < 9; i += 1) {
    const a = rnd() * Math.PI * 2;
    const d = 2.1 + rnd() * 0.5;
    for (let k = 0; k < 5; k += 1) {
      const b = (k / 5) * Math.PI * 2 + rnd();
      kit.add(cone(0.05, 0.4, 6), "#23695a", { p: [Math.cos(a) * d + Math.cos(b) * 0.1, 0.15, Math.sin(a) * d + Math.sin(b) * 0.1], r: [Math.sin(b) * 0.7, 0, -Math.cos(b) * 0.7], top: "#7ddf9b" });
    }
  }
  // Tronco
  kit
    .add(cyl(0.2, 0.22, 1.1), "#6b4636", { p: [-1.85, 0.2, 1.15], r: [Math.PI / 2, 0, 0.9], top: "#8f6450" })
    .add(cyl(0.16, 0.16, 1.12), "#d9b48c", { p: [-1.85, 0.2, 1.15], r: [Math.PI / 2, 0, 0.9] });
  // Hongos de luz
  for (let i = 0; i < 6; i += 1) {
    const a = 0.2 + i * 0.95;
    const glowKit = new Kit();
    const s = 0.7 + rnd() * 0.5;
    glowKit.add(cyl(0.03, 0.04, 0.2 * s, 8), "#d8fff2", { p: [0, 0.1 * s, 0] });
    glowKit.add(new THREE.SphereGeometry(0.12 * s, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), "#4de8c2", { p: [0, 0.19 * s, 0], top: "#c4fff0" });
    const m = glowKit.build({ emissive: new THREE.Color("#2fe0b4"), emissiveIntensity: 0.3 });
    m.position.set(Math.cos(a) * 2.45, 0, Math.sin(a) * 2.4);
    group.add(m);
    lamps.push(m.material as THREE.MeshStandardMaterial);
  }
  const seeds = Array.from({ length: 26 }, () => [rnd() * 6.28, 0.8 + rnd() * 2.2, 0.4 + rnd() * 2.4, rnd() * 6.28]);
  const fire = floaters(group, 26, 0.035, "#e9ff8a", (i, t, v) => {
    const [a, d, h, o] = seeds[i];
    v.set(Math.cos(a + t * 0.12) * d, h + Math.sin(t * 0.7 + o) * 0.25, Math.sin(a + t * 0.12) * d);
    return 0.45 + 0.75 * Math.max(0, Math.sin(t * 1.7 + o));
  }, true);
  return (time, _dt, night, dark) => {
    sway.forEach((f) => f(time));
    fire.update(time);
    lamps.forEach((m, i) => (m.emissiveIntensity = (0.25 + night * (1.1 + Math.sin(time * 1.6 + i) * 0.35)) * (1 - dark * 0.8)));
  };
};

const nieve: Builder = (group, kit, rnd) => {
  ground(kit, 10, ["#a9cdee", "#ffffff"], ["#4d6a96", "#9dbbe0"]);
  pebbles(kit, rnd, 6, "#dcecff");
  // Iglú
  kit
    .add(new THREE.SphereGeometry(0.88, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), "#b9d9f5", { p: [-1.4, 0, -1.4], top: "#ffffff" })
    .add(cyl(0.38, 0.38, 0.62, 24), "#c6e1f8", { p: [-1.07, 0.12, -0.72], r: [Math.PI / 2, 0, -0.45], top: "#ffffff" })
    .add(cyl(0.27, 0.27, 0.64, 24), "#34507e", { p: [-1.055, 0.1, -0.7], r: [Math.PI / 2, 0, -0.45] });
  for (let row = 0; row < 3; row += 1)
    kit.add(new THREE.TorusGeometry(Math.cos(row * 0.42 + 0.16) * 0.885, 0.014, 6, 40), "#98bfe2", { p: [-1.4, Math.sin(row * 0.42 + 0.16) * 0.885, -1.4], r: [Math.PI / 2, 0, 0] });
  // Lago helado
  kit.add(cyl(0.78, 0.78, 0.03, 40), "#8fd6f5", { p: [1.75, 0.006, 0.85], s: [1, 1, 0.72], top: "#c9f2ff" });
  // Muñeco de nieve
  kit
    .add(ball(0.36), "#d3e6f8", { p: [2.0, 0.3, -0.75], top: "#ffffff" })
    .add(ball(0.25), "#d9eafa", { p: [2.0, 0.78, -0.75], top: "#ffffff" })
    .add(cone(0.045, 0.24, 10), "#ff8b3d", { p: [1.96, 0.78, -0.42], r: [Math.PI / 2, 0, 0] })
    .add(new THREE.TorusGeometry(0.21, 0.055, 10, 24), "#e8483f", { p: [2.0, 0.6, -0.75], r: [Math.PI / 2, 0, 0] })
    .add(box(0.1, 0.26, 0.06, 0.03), "#e8483f", { p: [2.14, 0.48, -0.48] })
    .add(cyl(0.18, 0.2, 0.24), "#2b2d52", { p: [2.0, 1.08, -0.75] })
    .add(cyl(0.3, 0.3, 0.04), "#2b2d52", { p: [2.0, 0.97, -0.75] });
  [-0.08, 0.08].forEach((x) => kit.add(ball(0.03, 8, 6), "#1c1230", { p: [2.0 + x, 0.86, -0.53] }));
  const pine = (s: number) => (k: Kit) => {
    k.add(cyl(0.09 * s, 0.12 * s, 0.4 * s), "#7a5540", { p: [0, 0.2 * s, 0] });
    [[0.62, 0.8, 0.62], [0.5, 0.7, 1.05], [0.36, 0.62, 1.46]].forEach(([r, h, y]) => {
      k.add(cone(r * s, h * s, 22), "#1f6f63", { p: [0, y * s, 0], top: "#4fae8e" });
      k.add(cone(r * s * 0.66, h * s * 0.56, 22), "#dcecfb", { p: [0, (y + h * 0.235) * s, 0], top: "#ffffff" });
    });
  };
  const sway = [
    swaying(group, 1.15, -2.0, pine(1.2), 0.014),
    swaying(group, 0.15, -2.35, pine(0.9), 0.018),
    swaying(group, -2.45, 0.1, pine(0.7), 0.02),
  ];
  const seeds = Array.from({ length: 90 }, () => [rnd() * 7 - 3.5, rnd() * 6, rnd() * 6 - 3, 0.5 + rnd() * 0.7]);
  const flakes = floaters(group, 90, 0.03, "#ffffff", (i, t, v) => {
    const [x, y, z, s] = seeds[i];
    v.set(x + Math.sin(t * 0.6 + y) * 0.35, 5.2 - ((t * 0.55 * s + y) % 5.6), z);
    return s;
  }, true);
  return (time) => {
    sway.forEach((f) => f(time));
    flakes.update(time);
  };
};

const luna: Builder = (group, kit, rnd) => {
  ground(kit, 13, ["#8f86b8", "#d9d3ee"], ["#3d3566", "#7a6fa8"]);
  const crater = (x: number, z: number, r: number) => {
    kit.add(new THREE.TorusGeometry(r, r * 0.24, 10, 32), "#a79fcb", { p: [x, 0, z], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.55], top: "#e2dcf4" });
    kit.add(cyl(r * 0.95, r * 0.95, 0.02, 28), "#7d74a8", { p: [x, 0.006, z] });
  };
  crater(1.75, 0.95, 0.42);
  crater(-2.05, 0.75, 0.3);
  crater(-0.5, -2.2, 0.36);
  crater(2.35, -0.35, 0.18);
  pebbles(kit, rnd, 10, "#b9b1d8");
  // Cohete
  const rocket: V3 = [-1.4, 0, -1.35];
  kit
    .add(new THREE.LatheGeometry([[0.001, 0.28], [0.3, 0.3], [0.44, 0.7], [0.46, 1.1], [0.36, 1.6], [0.2, 1.95], [0.001, 2.2]].map(([x, y]) => new THREE.Vector2(x, y)), 32), "#e8e4f7", { p: rocket, top: "#ffffff" })
    .add(cone(0.29, 0.52, 28), "#ff5470", { p: [rocket[0], 2.02, rocket[2]], top: "#ff8b8f" })
    .add(new THREE.TorusGeometry(0.17, 0.045, 10, 26), "#ff5470", { p: [rocket[0] + 0.12, 1.28, rocket[2] + 0.42], r: [0, 0.28, 0] })
    .add(ball(0.15), "#4cc9f0", { p: [rocket[0] + 0.12, 1.28, rocket[2] + 0.4], s: [1, 1, 0.35], top: "#c8f4ff" });
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    kit.add(box(0.1, 0.62, 0.42, 0.05), "#ff5470", { p: [rocket[0] + Math.cos(a) * 0.45, 0.34, rocket[2] + Math.sin(a) * 0.45], r: [0, -a + Math.PI / 2, 0] });
  }
  // Bandera
  kit.add(cyl(0.02, 0.02, 1.15, 8), "#ffffff", { p: [1.35, 0.57, -1.7] });
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.38, 14, 1),
    new THREE.MeshStandardMaterial({ color: "#ffc93c", side: THREE.DoubleSide, roughness: 0.6 })
  );
  flag.position.set(1.67, 0.95, -1.7);
  flag.castShadow = true;
  group.add(flag);
  const cloth = flag.geometry.getAttribute("position") as THREE.BufferAttribute;
  // Cristales
  const gems = new Kit();
  [[2.15, -1.35, 0.5], [2.4, -1.05, 0.32], [1.95, -1.65, 0.36], [-2.5, -0.35, 0.4], [-2.35, -0.65, 0.26]].forEach(([x, z, h], i) => {
    gems.add(cone(h * 0.3, h * 1.5, 6), i % 2 ? "#ff7de0" : "#6be4ff", { p: [x, h * 0.6, z], r: [0.16 * (i - 2), i, 0.14 * (i - 1)], top: "#ffffff" });
  });
  const crystal = gems.build({ roughness: 0.12, emissive: new THREE.Color("#8a5cff"), emissiveIntensity: 0.35 });
  group.add(crystal);
  // Planeta con anillo
  const planet = new THREE.Group();
  const pk = new Kit();
  pk.add(ball(1.15, 40, 30), "#2f7fd8", { top: "#7be0d0" });
  pk.add(new THREE.TorusGeometry(1.8, 0.16, 6, 70), "#ffd9a0", { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.14] });
  const pm = pk.build();
  pm.castShadow = false;
  planet.add(pm);
  planet.position.set(3.1, 4.4, -8);
  planet.rotation.set(0.35, 0, 0.35);
  group.add(planet);
  return (time, _dt, _night, dark) => {
    pm.rotation.y = time * 0.06;
    for (let i = 0; i < cloth.count; i += 1) {
      const x = cloth.getX(i) + 0.31;
      cloth.setZ(i, Math.sin(x * 8 - time * 2.4) * 0.07 * x * 2);
    }
    cloth.needsUpdate = true;
    (crystal.material as THREE.MeshStandardMaterial).emissiveIntensity = (0.35 + Math.sin(time * 1.4) * 0.15) * (1 - dark * 0.7);
  };
};

const guarderia: Builder = (group, kit) => {
  ground(kit, 16, ["#e88fa8", "#ffd3dc"], ["#8a4a72", "#d989a8"]);
  // Alfombra y cojín central
  ["#fff3d6", "#7fd8d0", "#fff3d6", "#ffb84d"].forEach((c, i) => kit.add(cyl(1.75 - i * 0.38, 1.75 - i * 0.38, 0.03, 48), c, { p: [0, 0.01 + i * 0.008, 0.15] }));
  const blocks: Array<[number, number, number, string, number]> = [
    [-1.75, 0.3, -1.35, "#ff6b6b", 0.2], [-1.1, 0.3, -1.8, "#4dabf7", -0.3], [-1.42, 0.88, -1.58, "#ffd43b", 0.5], [2.15, 0.24, 0.3, "#8a6bff", 0.6],
  ];
  blocks.forEach(([x, y, z, c, r]) => kit.add(box(0.58, 0.58, 0.58, 0.1), c, { p: [x, y, z], r: [0, r, 0] }));
  // Tobogán
  kit
    .add(box(0.62, 0.09, 1.7, 0.04), "#ffb84d", { p: [1.35, 0.62, -1.35], r: [0.62, 0, 0] })
    .add(box(0.08, 0.26, 1.7, 0.04), "#ff6b6b", { p: [1.03, 0.68, -1.35], r: [0.62, 0, 0] })
    .add(box(0.08, 0.26, 1.7, 0.04), "#ff6b6b", { p: [1.67, 0.68, -1.35], r: [0.62, 0, 0] });
  [1.06, 1.64].forEach((x) => kit.add(cyl(0.05, 0.05, 1.3), "#4dabf7", { p: [x, 0.62, -2.05] }));
  // Pelotas
  [["#ff6b6b", -2.3, 0.35], ["#51cf66", -2.0, 0.85], ["#4dabf7", 2.0, 1.1]].forEach(([c, x, z]) => kit.add(ball(0.2), c as string, { p: [x as number, 0.2, z as number], top: "#ffffff" }));
  // Banderines
  const flags = swaying(group, 0, -2.4, (k) => {
    const colors = ["#ff6b6b", "#ffd43b", "#51cf66", "#4dabf7", "#b583ff"];
    [-1.6, 1.6].forEach((x) => k.add(cyl(0.04, 0.05, 2.1), "#fff7ea", { p: [x, 1.05, 0] }));
    for (let i = 0; i < 9; i += 1) {
      const x = -1.4 + i * 0.35;
      k.add(cone(0.13, 0.26, 3), colors[i % 5], { p: [x, 1.72 + x * x * 0.13, 0.02], r: [Math.PI, 0, 0], s: [1, 1, 0.3] });
    }
  }, 0.008);
  return (time) => flags(time);
};

const BUILDERS: Record<IslandId, Builder> = { pradera, playa, bosque, nieve, luna, guarderia };

const SKIES: Record<IslandId, Island["sky"]> = {
  pradera: {
    day: { top: "#2f8ff0", mid: "#6cc3ff", low: "#c2eefa" },
    golden: { top: "#5a55c9", mid: "#ff9a7a", low: "#ffe09a" },
    night: { top: "#0e1140", mid: "#2a2f7a", low: "#5a5aa8" },
  },
  playa: {
    day: { top: "#0fa3d1", mid: "#52d3e0", low: "#c4f5e4" },
    golden: { top: "#7a3fb0", mid: "#ff7a6b", low: "#ffd27a" },
    night: { top: "#0a1a45", mid: "#1c4a85", low: "#4a86a8" },
  },
  bosque: {
    day: { top: "#5b4bd0", mid: "#a08af0", low: "#ffc9d6" },
    golden: { top: "#4a2a8f", mid: "#c25aa8", low: "#ffae7a" },
    night: { top: "#120a38", mid: "#36206e", low: "#5f3d94" },
  },
  nieve: {
    day: { top: "#4f8fe0", mid: "#a9d3fb", low: "#f7f3ff" },
    golden: { top: "#5a63c4", mid: "#f29ab5", low: "#ffe0c4" },
    night: { top: "#0a1438", mid: "#1d3f78", low: "#5a86b8" },
  },
  luna: {
    day: { top: "#1b1147", mid: "#4a2a94", low: "#c25fb8" },
    golden: { top: "#1b0f42", mid: "#6a2a88", low: "#ff7a8f" },
    night: { top: "#070620", mid: "#1f1656", low: "#4f3594" },
  },
  guarderia: {
    day: { top: "#ff8f6b", mid: "#ffc06b", low: "#fff0b8" },
    golden: { top: "#d9569a", mid: "#ff9a7a", low: "#ffdd9a" },
    night: { top: "#2a1450", mid: "#5f3080", low: "#a85f94" },
  },
};

export function buildIsland(id: IslandId): Island {
  const group = new THREE.Group();
  const kit = new Kit();
  const rnd = seeded(id.length * 977 + id.charCodeAt(0));
  const update = BUILDERS[id](group, kit, rnd);
  group.add(kit.build());
  update(0.4, 0, 0, 0);
  return { group, sky: SKIES[id], gravity: id === "luna" ? 3.4 : 11, update };
}

/** Caca de tres pisos, con remate. */
export function buildDropping() {
  const kit = new Kit();
  [[0.3, 0.1], [0.23, 0.26], [0.15, 0.4]].forEach(([r, y]) =>
    kit.add(new THREE.TorusGeometry(r * 0.62, r * 0.46, 12, 26), "#7d4c2a", { p: [0, y, 0], r: [Math.PI / 2, 0, 0], top: "#a86d3f" })
  );
  kit.add(ball(0.2), "#8a5530", { p: [0, 0.18, 0] }).add(cone(0.1, 0.24, 14), "#a86d3f", { p: [0.02, 0.56, 0], r: [0, 0, -0.3] });
  return kit.build({ roughness: 0.4 });
}

export function disposeTree(root: THREE.Object3D) {
  root.removeFromParent();
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
      o.geometry.dispose();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: THREE.Material) => m.dispose());
    }
  });
}
