import * as THREE from "three";
import type { JointName, Sculpt, V3 } from "../sculpt";

export type Side = -1 | 1;
export const both = (fn: (side: Side, tag: "L" | "R") => void) => {
  fn(-1, "L");
  fn(1, "R");
};

/** Mezcla de colores lista para pintar vértices. */
export function mix(a: string, b: string, t: number) {
  return new THREE.Color(a).lerp(new THREE.Color(b), THREE.MathUtils.clamp(t, 0, 1));
}
export const ramp = (t: number, ...stops: string[]) => {
  const at = THREE.MathUtils.clamp(t, 0, 0.9999) * (stops.length - 1);
  return mix(stops[Math.floor(at)], stops[Math.floor(at) + 1], at % 1);
};
export const smooth = THREE.MathUtils.smoothstep;
export const flip = (side: Side, [x, y, z]: V3): V3 => [x * side, y, z];
export const shift = ([x, y, z]: V3, dx: number, dy: number, dz = 0): V3 => [x + dx, y + dy, z + dz];

/** Contorno cerrado y suave que pasa por los puntos. */
export function petal(points: Array<[number, number]>) {
  const shape = new THREE.Shape();
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, "centripetal");
  curve.getPoints(96).forEach((p, i) => (i ? shape.lineTo(p.x, p.y) : shape.moveTo(p.x, p.y)));
  return shape;
}

export function star(s: Sculpt, joint: JointName, color: string, p: V3, size: number, rot: V3 = [0, 0, 0], inner = 0.5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = size * (i % 2 ? inner : 1);
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  s.solid(joint, color, new THREE.ExtrudeGeometry(shape, { depth: size * 0.2, bevelEnabled: true, bevelSize: size * 0.14, bevelThickness: size * 0.12, bevelSegments: 3 }), p, rot);
}

/** Hoja o pétalo: lente apuntada que nace en `p`, crece hacia `dir` y mira hacia `normal`. */
export function leaf(s: Sculpt, joint: JointName, color: string, p: V3, dir: V3, normal: V3, len: number, wide: number, { thick = 0.02, bend = 0, point = 1.4, taper = 0 }: { thick?: number; bend?: number; point?: number; taper?: number } = {}) {
  const y = new THREE.Vector3(...dir).normalize();
  const z = new THREE.Vector3(...normal);
  z.addScaledVector(y, -z.dot(y)).normalize();
  const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
  s.blob(joint, color, [p[0] + (y.x * len) / 2, p[1] + (y.y * len) / 2, p[2] + (y.z * len) / 2], [wide, len / 2, thick], { rot: [e.x, e.y, e.z], square: point, taper, bend: [0, bend] });
}

export function gem(s: Sculpt, joint: JointName, color: string, p: V3, size: V3, rot: V3 = [0, 0, 0]) {
  const g = new THREE.OctahedronGeometry(1, 0);
  g.scale(...size);
  s.solid(joint, color, g, p, rot);
}

/** Llama viva en tres capas, con luz propia. `lean` la tumba hacia un lado. */
export function flame(s: Sculpt, joint: JointName, p: V3, size: number, colors: [string, string, string], lean = 0) {
  const tongue = (color: string, k: number, dy: number, dz: number) =>
    s.sweep(joint, (t) => mix(color, colors[0], t * 0.45), [shift(p, 0, dy * size, dz * size), shift(p, lean * 0.1 * size, (dy + 0.2 * k) * size, dz * size), shift(p, lean * 0.02 * size, (dy + 0.42 * k) * size, dz * size), shift(p, lean * 0.24 * size, (dy + 0.68 * k) * size, dz * size)], (t) => 0.17 * k * size * (t < 0.3 ? 0.75 + t * 0.83 : Math.max(0.02, 1 - ((t - 0.3) / 0.7) ** 0.9)), { steps: 18, seg: 12 });
  s.as("glow", () => {
    tongue(colors[0], 1, 0, 0);
    tongue(colors[1], 0.68, 0.02, 0.075);
    tongue(colors[2], 0.4, 0.04, 0.125);
  });
}

/** Cuerno, púa o garra que se afina siguiendo unos puntos. Con `rings` sale anillado. */
export function horn(s: Sculpt, joint: JointName, color: string, tip: string, points: V3[], r: number, rings = 0) {
  s.sweep(joint, (t) => mix(color, tip, smooth(t, 0.35, 1)), points, (t) => r * (1 - t * 0.93) * (rings ? 1 + Math.sin(t * rings * Math.PI * 2) * 0.09 : 1), { steps: rings ? 44 : 18, seg: 12 });
}

/** Pie con tres garras, para dragones. */
export function clawFoot(s: Sculpt, joint: JointName, color: string, claw: string, [x, , z]: V3, r: number) {
  s.blob(joint, color, [x, r * 0.62, z + r * 0.35], [r * 1.05, r * 0.66, r * 1.35], { square: 2.4 });
  for (const d of [-0.62, 0, 0.62]) {
    s.blob(joint, color, [x + d * r, r * 0.45, z + r * (1.45 - Math.abs(d) * 0.3)], [r * 0.36, r * 0.42, r * 0.46]);
    s.blob(joint, claw, [x + d * r * 1.08, r * 0.34, z + r * (1.95 - Math.abs(d) * 0.34)], [r * 0.17, r * 0.34, r * 0.17], { rot: [1.35, 0, 0], taper: 0.85 });
  }
}

export function clawHand(s: Sculpt, joint: JointName, color: string, claw: string, [x, y, z]: V3, r: number, side: Side) {
  s.blob(joint, color, [x, y, z], [r, r * 0.95, r * 0.9]);
  for (const d of [-0.6, 0, 0.6]) {
    s.blob(joint, color, [x + d * r * 0.9, y - r * 0.7, z + r * 0.45], [r * 0.34, r * 0.5, r * 0.36]);
    s.blob(joint, claw, [x + d * r * 1.02, y - r * 1.18, z + r * 0.58], [r * 0.18, r * 0.36, r * 0.18], { rot: [Math.PI - 0.3, 0, 0], taper: 0.85 });
  }
  s.blob(joint, color, [x - side * r * 0.85, y, z + r * 0.45], [r * 0.36, r * 0.34, r * 0.36]);
}

interface BatWing {
  at: V3;
  size: number;
  bone: string;
  /** Membrana junto al hueso y en el borde. */
  inner: string;
  outer: string;
  claw: string;
  /** Cuánto sube la muñeca: alas desplegadas o recogidas. */
  rise?: number;
  /** Borde roto, para dragones viejos. */
  ragged?: number;
  joints?: (tag: "L" | "R") => [JointName, JointName];
  /** La membrana deja pasar la luz. */
  veil?: boolean;
}

/** Ala de dragón: brazo, muñeca con garra, tres dedos y membrana en arcos. La mano es otra articulación. */
export function batWings(s: Sculpt, w: BatWing) {
  const k = w.size;
  const up = w.rise ?? 1;
  const elbow: [number, number] = [0.24 * k, 0.2 * k * up];
  const wrist: [number, number] = [0.5 * k, 0.56 * k * up];
  const tips: Array<[number, number]> = [[1.34 * k, 0.86 * k * up], [1.4 * k, 0.16 * k], [0.98 * k, -0.32 * k]];
  const root: [number, number] = [0.02 * k, -0.36 * k];
  const back = (u: number) => -0.16 * u - 0.05 * (u / k) ** 2 * k;
  const scallop = (shape: THREE.Shape, a: [number, number], b: [number, number], pull = 0.3) => {
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const c: [number, number] = [mx + (wrist[0] - mx) * pull * 1.5, my + (wrist[1] - my) * pull * 1.5];
    if (!w.ragged) return shape.quadraticCurveTo(c[0], c[1], b[0], b[1]);
    const q = (t: number): [number, number] => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]];
    for (let i = 1; i <= 8; i += 1) {
      const p = q(i / 8);
      const bite = i % 2 && i < 8 ? w.ragged : 0;
      shape.lineTo(p[0] + (wrist[0] - p[0]) * bite, p[1] + (wrist[1] - p[1]) * bite);
    }
    return shape;
  };
  const hand = new THREE.Shape().moveTo(...wrist).lineTo(...tips[0]);
  scallop(hand, tips[0], tips[1]);
  scallop(hand, tips[1], tips[2]);
  hand.closePath();
  const arm = new THREE.Shape().moveTo(0, 0.04 * k).lineTo(...elbow).lineTo(...wrist).lineTo(...tips[2]);
  scallop(arm, tips[2], root, 0.26);
  arm.closePath();
  const skin = (q: number) => mix(w.inner, w.outer, smooth(q, 0.1, 0.95));
  both((side, tag) => {
    const [inner, outer] = w.joints?.(tag) ?? ([`wing${tag}`, `tip${tag}`] as [JointName, JointName]);
    const p3 = ([u, v]: [number, number], dz = 0): V3 => [side * (w.at[0] + u), w.at[1] + v, w.at[2] + back(u) + dz];
    s.pivot(inner, flip(side, w.at));
    s.attach(outer, inner).pivot(outer, p3(wrist));
    const panel = () => {
      s.sheet(inner, (q) => skin(q * 0.9), arm, { at: w.at, side, from: wrist, bend: back });
      s.sheet(outer, skin, hand, { at: w.at, side, from: wrist, bend: back });
    };
    if (w.veil) s.as("veil", panel);
    else panel();
    s.sweep(inner, w.bone, [flip(side, w.at), p3(elbow, 0.02), p3(wrist, 0.02)], (t) => (0.066 - 0.026 * t) * k, { steps: 20, seg: 12 });
    s.blob(inner, w.bone, p3(wrist, 0.02), [0.058 * k, 0.058 * k, 0.058 * k]);
    horn(s, inner, w.claw, w.claw, [p3(wrist, 0.03), p3([wrist[0] + 0.02 * k, wrist[1] + 0.1 * k], 0.07), p3([wrist[0] - 0.03 * k, wrist[1] + 0.2 * k], 0.09)], 0.042 * k);
    tips.forEach((tip, i) => {
      const mid: [number, number] = [(wrist[0] + tip[0]) / 2 + 0.05 * k, (wrist[1] + tip[1]) / 2 + (0.07 - i * 0.02) * k];
      s.sweep(outer, w.bone, [p3(wrist, 0.016), p3(mid, 0.016), p3(tip, 0.008)], (t) => (0.03 - 0.02 * t) * k, { steps: 20, seg: 8 });
      s.blob(outer, w.claw, p3(tip), [0.024 * k, 0.05 * k, 0.024 * k], { rot: [0, 0, side * (-1.1 - i * 0.75)], taper: 0.8 });
    });
  });
}

/** Alas de plumas en tres filas; las remeras van en la punta articulada. */
export function featherWings(s: Sculpt, at: V3, k: number, colors: { covert: string; mid: string; tip: string }) {
  both((side, tag) => {
    const inner = `wing${tag}` as const;
    const outer = `tip${tag}` as const;
    const wrist: [number, number] = [0.52, 0.44];
    const p3 = (u: number, v: number, dz = 0): V3 => [side * (at[0] + u * k), at[1] + v * k, at[2] - 0.17 * u * k + dz];
    s.pivot(inner, flip(side, at)).pivot(outer, p3(...wrist));
    const feather = (joint: JointName, color: string, edge: string, u: number, v: number, a: number, len: number, wide: number, dz: number) => {
      const shape = petal([[0, 0], [len * 0.35, wide], [len * 0.8, wide * 0.9], [len, 0.05 * wide], [len * 0.78, -wide * 0.62], [len * 0.3, -wide * 0.7]]);
      s.sheet(joint, (q, _k, x, y) => (Math.abs(y) < wide * 0.07 && q < 0.95 ? mix(color, "#ffffff", 0.5) : mix(color, edge, smooth(x / len, 0.35, 1))), shape, { at: [at[0] + u * k, at[1] + v * k, at[2] - 0.17 * u * k + dz], side, rot: [0, 0.12, a], from: [len * 0.45, 0], bend: (x) => -0.16 * x * x, thick: 0.01, rings: 5, seg: 30 });
    };
    for (let i = 0; i < 7; i += 1) {
      const t = i / 6;
      feather(outer, colors.mid, colors.tip, wrist[0] + 0.03 * i * 0.6, wrist[1] - 0.02 * i, 0.74 - t * 1.5, (0.98 - t * 0.28) * k, 0.1 * k, -0.02 - i * 0.012);
    }
    for (let i = 0; i < 6; i += 1) {
      const t = i / 5;
      feather(inner, colors.mid, colors.tip, 0.5 - t * 0.44, 0.38 - t * 0.34, -0.95 - t * 0.22, (0.62 - t * 0.12) * k, 0.1 * k, -0.03 - i * 0.01);
    }
    for (let i = 0; i < 6; i += 1) {
      const t = i / 5;
      feather(i < 3 ? outer : inner, colors.covert, colors.mid, 0.62 - t * 0.52, 0.42 - t * 0.34, 0.3 - t * 1.2, (0.42 - t * 0.08) * k, 0.085 * k, 0.02 - i * 0.004);
    }
    s.sweep(inner, colors.covert, [flip(side, at), p3(0.26, 0.28, 0.03), p3(...wrist, 0.03)], (t) => (0.085 - 0.02 * t) * k, { steps: 18, seg: 12 });
    s.sweep(outer, colors.covert, [p3(...wrist, 0.03), p3(0.76, 0.5, 0.02), p3(1.0, 0.64)], (t) => (0.066 - 0.04 * t) * k, { steps: 16, seg: 10 });
  });
}

interface FlyWing {
  at: V3;
  size: number;
  upper: Array<[number, number]>;
  lower: Array<[number, number]>;
  /** Del cuerpo al borde. */
  colors: string[];
  lowerColors?: string[];
  rim: string;
  rimWidth?: number;
  vein?: string;
  veins?: number;
  /** Lunares claros metidos en el ribete. */
  dots?: string;
  /** Ocelo: posición en cada lámina y colores de fuera adentro. */
  eye?: { upper?: [number, number, number]; lower?: [number, number, number]; colors: string[] };
  veil?: boolean;
  sweep?: number;
}

/** Alas de insecto con venas, ribete y ocelos pintados sobre la propia lámina. */
export function flyWings(s: Sculpt, w: FlyWing) {
  const k = w.size;
  const scale = (pts: Array<[number, number]>) => petal(pts.map(([u, v]) => [u * k, v * k]));
  const paint = (colors: string[]) => (q: number, a: number) => {
    const edge = 1 - (w.rimWidth ?? 0.13);
    if (q > edge) {
      const n = (w.veins ?? 8) * 2;
      if (w.dots && q > edge + 0.02 && q < 0.97 && Math.cos(a * n * Math.PI * 2) > 0.35) return new THREE.Color(w.dots);
      return new THREE.Color(w.rim);
    }
    const base = ramp(q / edge, ...colors);
    const vein = Math.abs(Math.sin(a * (w.veins ?? 8) * Math.PI));
    return w.vein && q > 0.12 && vein < 0.16 ? base.lerp(new THREE.Color(w.vein), 0.7) : base;
  };
  both((side, tag) => {
    const joint = `wing${tag}` as const;
    const low = `tip${tag}` as const;
    s.pivot(joint, flip(side, w.at)).pivot(low, flip(side, w.at));
    const bend = (u: number, v: number) => -(w.sweep ?? 0.2) * u - 0.12 * u * u + 0.05 * v;
    const draw = () => {
      s.sheet(joint, paint(w.colors), scale(w.upper), { at: w.at, side, from: [0.05 * k, 0.03 * k], bend, rings: 15, seg: 112, thick: 0.01 });
      s.sheet(low, paint(w.lowerColors ?? w.colors), scale(w.lower), { at: shift(w.at, 0, 0, -0.03), side, from: [0.05 * k, -0.03 * k], bend, rings: 14, seg: 100, thick: 0.01 });
    };
    if (w.veil) s.as("veil", draw);
    else draw();
    // Los ocelos son discos finos que atraviesan el ala: nítidos por las dos caras.
    for (const [eye, on, dz] of [[w.eye?.upper, joint, 0], [w.eye?.lower, low, -0.03]] as const)
      if (eye && w.eye)
        w.eye.colors.forEach((color, i) => {
          const [u, v, r] = [eye[0] * k, eye[1] * k, eye[2] * k * (1 - i * 0.26)];
          const slip = i === 3 ? r * 0.7 : 0;
          s.blob(on, color, [side * (w.at[0] + u - slip), w.at[1] + v + slip, w.at[2] + bend(u, v) + dz], [r, r * 1.1, 0.016 + i * 0.006], { rot: [0, side * (0.2 + 0.24 * u), 0], detail: 9 });
        });
  });
}
