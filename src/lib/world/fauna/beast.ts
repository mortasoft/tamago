import * as THREE from "three";
import type { Host, JointName, Sculpt, V3 } from "../sculpt";
import { both, mix, shift, smooth, type Side } from "../mythic/kit";

/** Mamíferos: cráneos, patas y pelo. Cada familia tiene su cabeza; nadie comparte bola. */

type Coat = (t: number, n: THREE.Vector3) => THREE.Color;

/** Erguidos: pecho claro y lomo oscuro, con transición de pelo. */
export const upright = (main: string, dark: string, light: string, belly = 0.5): Coat => (_t, n) =>
  mix(main, dark, smooth(-n.z, 0.1, 1) * 0.5).lerp(new THREE.Color(light), smooth(n.z, belly - 0.08, belly + 0.08));
/** A cuatro patas: lomo oscuro y panza clara. */
export const saddle = (main: string, dark: string, light: string, belly = 0.45): Coat => (_t, n) =>
  mix(main, dark, smooth(n.y, 0.3, 1) * 0.6).lerp(new THREE.Color(light), smooth(-n.y, belly - 0.1, belly + 0.1));

/** Mechón cónico que nace en `p` y apunta hacia `dir`: pelo, púas, penachos. */
export function tuft(s: Sculpt, joint: JointName, color: string, p: V3, dir: V3, len: number, w: number, { flat = 0.6, detail = 7 }: { flat?: number; detail?: number } = {}) {
  const d = new THREE.Vector3(...dir).normalize();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
  s.blob(joint, color, [p[0] + d.x * len * 0.42, p[1] + d.y * len * 0.42, p[2] + d.z * len * 0.42], [w, len * 0.58, w * flat], { rot: [e.x, e.y, e.z], taper: 0.86, detail });
}

/** Collar de mechones alrededor de un punto: golas, faldones de pelo. `down` los peina. */
export function mane(s: Sculpt, joint: JointName, colors: string[], [x, y, z]: V3, r: number, n: number, len: number, { down = 1, deep = 1, arc = Math.PI, w = 0.1, turn = 0 }: { down?: number; deep?: number; arc?: number; w?: number; turn?: number } = {}) {
  for (let i = 0; i < n; i += 1) {
    const a = turn + (arc >= Math.PI ? (i / n) * Math.PI * 2 : ((i + 0.5) / n - 0.5) * 2 * arc);
    const k = 1 + (i % 2) * 0.14;
    tuft(s, joint, colors[i % colors.length], [x + Math.sin(a) * r, y + (i % 2) * 0.02, z + Math.cos(a) * r * deep], [Math.sin(a), -down, Math.cos(a) * deep], len * k, w);
  }
}

/** Cubre un elipsoide de mechones en filas, salvo donde `skip` diga que no. */
export function coatOver(s: Sculpt, joint: JointName, host: Host, color: (el: number, az: number) => string, { rows = 6, n = 16, len = 0.14, w = 0.05, down = 0.5, skip, detail = 5 }: { rows?: number; n?: number; len?: number; w?: number; down?: number; skip?: (az: number, el: number) => boolean; detail?: number }) {
  for (let row = 0; row < rows; row += 1) {
    const el = -0.75 + (row / (rows - 1)) * 2.2;
    const count = Math.max(4, Math.round(n * Math.cos(el * 0.94)));
    for (let i = 0; i < count; i += 1) {
      const az = ((i + (row % 2) * 0.5) / count) * Math.PI * 2;
      const wrapped = Math.atan2(Math.sin(az), Math.cos(az));
      if (skip?.(wrapped, el)) continue;
      const d: V3 = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
      tuft(s, joint, color(el, wrapped), [host.p[0] + d[0] * host.r[0] * 0.95, host.p[1] + d[1] * host.r[1] * 0.95, host.p[2] + d[2] * host.r[2] * 0.95], [d[0], d[1] - down, d[2]], len, w, { detail, flat: 0.85 });
    }
  }
}

/** Oreja lisa de dos tonos que sigue unos puntos. `shape` da el grosor a lo largo. */
export function ear(s: Sculpt, tag: "L" | "R", color: string, inner: string, points: V3[], shape: (t: number) => number, { flat = 0.4, tip, inside = 0.5 }: { flat?: number; tip?: string; inside?: number } = {}) {
  const joint = `ear${tag}` as const;
  s.pivot(joint, points[0]);
  s.sweep(joint, (t) => mix(color, tip ?? color, smooth(t, 0.66, 0.8)), points, shape, { steps: 30, seg: 20, flat });
  // El forro es otra hoja algo más corta, asomada por delante.
  s.sweep(joint, inner, points.map((p) => shift(p, 0, 0.012, shape(0.5) * flat * 0.8)), (t) => shape(0.08 + t * 0.84) * inside * (1 - t * 0.12) * Math.min(1, 0.4 + t * 4), { steps: 26, seg: 16, flat });
}
export const leafEar = (r: number) => (t: number) => r * (0.5 + 0.5 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.86)) * (1 - 0.35 * t);
export const pointEar = (r: number) => (t: number) => r * (1 - t * 0.92);

export function roundEar(s: Sculpt, tag: "L" | "R", color: string, inner: string, [x, y, z]: V3, r: number, side: Side, lean = 0.3) {
  const joint = `ear${tag}` as const;
  s.pivot(joint, [x - side * r * 0.5, y - r * 0.6, z]);
  s.blob(joint, color, [x, y, z], [r, r * 1.04, r * 0.3], { rot: [-0.1, side * 0.3, -side * lean] });
  s.blob(joint, inner, [x + side * r * 0.03, y - r * 0.02, z + r * 0.17], [r * 0.74, r * 0.78, r * 0.2], { rot: [-0.1, side * 0.3, -side * lean] });
}

const cheek = (s: Sculpt, host: Host, color: string, az: number, el: number) => both((side) => s.patch("head", color, host, [side * az, el], [0.16, 0.095], { lift: 0.03 }));

/** Bola de pelo: un núcleo cubierto de copos blandos. */
export function fuzz(s: Sculpt, joint: JointName, colors: string[], [x, y, z]: V3, [rx, ry, rz]: V3, n = 22, puff = 0.42) {
  s.blob(joint, colors[0], [x, y, z], [rx, ry, rz]);
  const r = Math.min(rx, ry, rz) * puff;
  for (let i = 0; i < n; i += 1) {
    const up = 1 - ((i + 0.5) / n) * 2;
    const a = i * 2.39996;
    const k = Math.sqrt(1 - up * up);
    s.blob(joint, colors[i % colors.length], [x + Math.cos(a) * k * rx * 0.84, y + up * ry * 0.84, z + Math.sin(a) * k * rz * 0.84], [r, r, r], { detail: 7 });
  }
}

export interface Head {
  host: Host;
  mouth: V3;
  crown: V3;
}
interface HeadSpec {
  at: V3;
  k: number;
  main: string;
  light: string;
  nose: string;
  blush?: string;
  /** Largo del hocico. */
  long?: number;
  wide?: number;
  dark?: string;
}

const placer = ({ at, k }: HeadSpec) => (x: number, y: number, z: number): V3 => [at[0] + x * k, at[1] + y * k, at[2] + z * k];

/** Conejo: huevo de frente estrecha, mofletes bajos, belfos partidos y paletas. */
export function rabbitHead(s: Sculpt, h: HeadSpec): Head {
  const { at, k, main, light } = h;
  const on = placer(h);
  const host: Host = { p: at, r: [0.36 * k, 0.385 * k, 0.36 * k] };
  s.blob("head", main, at, host.r, { taper: 0.22 });
  both((side) => {
    s.blob("head", main, on(side * 0.185, -0.15, 0.1), [0.205 * k, 0.185 * k, 0.215 * k]);
    s.blob("head", light, on(side * 0.072, -0.155, 0.315), [0.105 * k, 0.085 * k, 0.09 * k]);
    tuft(s, "head", light, on(side * 0.33, -0.19, 0.06), [side, -0.45, 0.1], 0.14 * k, 0.085 * k);
    tuft(s, "head", main, on(side * 0.34, -0.11, 0.02), [side, -0.15, 0.0], 0.13 * k, 0.085 * k);
  });
  s.blob("head", light, on(0, -0.225, 0.27), [0.105 * k, 0.07 * k, 0.085 * k]);
  s.blob("head", h.nose, on(0, -0.085, 0.385), [0.05 * k, 0.036 * k, 0.034 * k], { taper: -0.55 });
  both((side) => s.blob("head", "#ffffff", on(side * 0.021, -0.232, 0.362), [0.019 * k, 0.036 * k, 0.014 * k], { square: 3 }));
  cheek(s, { p: on(0, -0.06, 0), r: [0.395 * k, 0.3 * k, 0.335 * k] }, h.blush ?? "#ff9ebb", 0.92, -0.2);
  return { host: { p: at, r: [0.35 * k, 0.37 * k, 0.365 * k] }, mouth: on(0, -0.168, 0.412), crown: on(0, 0.385, 0) };
}

/** Perro: frente ancha, hocico que sale de verdad y trufa en la punta. */
export function dogHead(s: Sculpt, h: HeadSpec): Head {
  const { at, k, main, light } = h;
  const on = placer(h);
  const long = h.long ?? 1;
  const wide = h.wide ?? 1;
  const host: Host = { p: at, r: [0.39 * wide * k, 0.335 * k, 0.345 * k] };
  s.blob("head", main, at, host.r, { taper: 0.1 });
  both((side) => {
    s.blob("head", light, on(side * 0.215 * wide, -0.14, 0.1), [0.185 * k, 0.155 * k, 0.215 * k]);
    s.blob("head", light, on(side * 0.062, -0.125, 0.3 + 0.18 * long), [0.1 * k, 0.083 * k, 0.1 * k]);
  });
  s.blob("head", light, on(0, -0.095, 0.24 + 0.1 * long), [0.165 * k, 0.13 * k, 0.24 * long * k], { square: 2.3 });
  s.blob("head", light, on(0, -0.205, 0.24 + 0.1 * long), [0.115 * k, 0.065 * k, 0.17 * long * k]);
  const tip = 0.33 + 0.245 * long;
  s.blob("head", h.nose, on(0, -0.045, tip - 0.01), [0.068 * k, 0.048 * k, 0.045 * k], { taper: -0.25 });
  s.blob("head", "#ffffff", on(0.02, -0.022, tip + 0.022), [0.017 * k, 0.009 * k, 0.008 * k]);
  cheek(s, host, h.blush ?? "#ff9f9f", 0.94, -0.2);
  return { host, mouth: on(0, -0.142, tip + 0.012), crown: on(0, 0.335, 0) };
}

/** Gato: cara ancha y plana, mofletes en punta, naricilla y bigotes. */
export function catHead(s: Sculpt, h: HeadSpec): Head {
  const { at, k, main, light } = h;
  const on = placer(h);
  const wide = h.wide ?? 1;
  const host: Host = { p: at, r: [0.43 * wide * k, 0.335 * k, 0.345 * k] };
  s.blob("head", main, at, host.r, { square: 2.15 });
  both((side) => {
    for (const [dy, c] of [[-0.02, main], [-0.1, light], [-0.18, light]] as const) tuft(s, "head", c, on(side * 0.37 * wide, dy, 0.07), [side, -0.28 + dy, -0.15], 0.17 * k, 0.065 * k);
    s.blob("head", light, on(side * 0.078, -0.125, 0.32), [0.112 * k, 0.08 * k, 0.085 * k]);
    for (const dy of [0.02, -0.035]) s.sweep("head", h.dark ?? "#6b6f80", [on(side * 0.15, -0.115 + dy, 0.37), on(side * 0.36, -0.1 + dy * 1.8, 0.36), on(side * 0.54, -0.13 + dy * 2.6, 0.29)], () => 0.0075 * k, { steps: 10, seg: 6 });
  });
  s.blob("head", light, on(0, -0.2, 0.27), [0.11 * k, 0.065 * k, 0.085 * k]);
  s.blob("head", h.nose, on(0, -0.06, 0.39), [0.043 * k, 0.03 * k, 0.028 * k], { taper: -0.55 });
  cheek(s, host, h.blush ?? "#ff9ebb", 0.86, -0.28);
  return { host, mouth: on(0, -0.137, 0.408), crown: on(0, 0.335, 0) };
}

/** Ratón: gota que termina en naricilla; la boca queda debajo. */
export function mouseHead(s: Sculpt, h: HeadSpec): Head {
  const { at, k, main, light } = h;
  const on = placer(h);
  const long = h.long ?? 1;
  const wide = h.wide ?? 1;
  const host: Host = { p: at, r: [0.355 * wide * k, 0.33 * k, 0.33 * k] };
  s.blob("head", main, at, host.r);
  both((side) => s.blob("head", main, on(side * 0.17 * wide, -0.13, 0.09), [0.19 * k, 0.17 * k, 0.21 * k]));
  const tip = 0.3 + 0.27 * long;
  s.sweep("head", (_t, n) => new THREE.Color(main).lerp(new THREE.Color(light), smooth(-n.y, -0.25, 0.25)), [on(0, -0.07, 0.08), on(0, -0.1, 0.28), on(0, -0.1, tip)], (t) => (0.25 - 0.185 * t) * k, { steps: 24, seg: 22 });
  s.blob("head", light, on(0, -0.2, 0.24), [0.13 * k, 0.08 * k, 0.13 * k]);
  s.blob("head", h.nose, on(0, -0.082, tip + 0.005), [0.062 * k, 0.055 * k, 0.05 * k]);
  s.blob("head", "#ffffff", on(0.018, -0.056, tip + 0.045), [0.014 * k, 0.01 * k, 0.008 * k]);
  both((side) => {
    for (const dy of [0.03, -0.03]) s.sweep("head", h.dark ?? "#5f6b7a", [on(side * 0.09, -0.1 + dy, tip - 0.07), on(side * 0.3, -0.07 + dy * 2, tip - 0.1), on(side * 0.47, -0.12 + dy * 3, tip - 0.2)], () => 0.0075 * k, { steps: 10, seg: 6 });
    s.blob("head", "#ffffff", on(side * 0.02, -0.228, tip - 0.07), [0.018 * k, 0.034 * k, 0.014 * k], { square: 3 });
  });
  cheek(s, host, h.blush ?? "#ff9ebb", 0.95, -0.2);
  return { host, mouth: on(0, -0.18, tip - 0.025), crown: on(0, 0.33, 0) };
}

/** Zarpa con dedos, apoyada en el suelo. */
export function paw(s: Sculpt, joint: JointName, color: string, [x, , z]: V3, r: number, long = 1, toe = color) {
  s.blob(joint, color, [x, r * 0.58, z + r * 0.3 * long], [r, r * 0.6, r * 1.18 * long], { square: 2.4 });
  for (const d of [-0.58, 0, 0.58]) s.blob(joint, toe, [x + d * r, r * 0.43, z + r * (1.28 * long - Math.abs(d) * 0.28)], [r * 0.36, r * 0.42, r * 0.44]);
}

interface Quad {
  main: string;
  sock: string;
  /** Separación, altura de la cadera y posición de manos y patas. */
  x: number;
  hip: number;
  front: number;
  back: number;
  r: number;
  /** Dónde empieza el calcetín. */
  from?: number;
  stripe?: string;
}

/** Cuatro patas hundidas en el tronco: las manos son rectas; atrás, muslo y corvejón. */
export function fourLegs(s: Sculpt, q: Quad) {
  const { x, hip, r } = q;
  const from = q.from ?? 0.55;
  const tone = (t: number) => (q.stripe && t < from && (t * 8) % 1 < 0.3 ? new THREE.Color(q.stripe) : mix(q.main, q.sock, smooth(t, from, from + 0.07)));
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * x * 0.9, hip, q.front]);
    s.blob(arm, q.main, [side * x * 0.86, hip * 0.98, q.front], [r * 1.35, r * 1.7, r * 1.5]);
    s.sweep(arm, tone, [[side * x * 0.9, hip, q.front], [side * x, hip * 0.5, q.front + 0.02], [side * x, r * 0.45, q.front + 0.02]], (t) => r * (1.16 - 0.3 * Math.sin(t * 2.2)), { steps: 30, seg: 18 });
    paw(s, arm, q.sock, [side * x, 0, q.front + 0.03], r * 1.08);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * x * 0.9, hip, q.back]);
    s.blob(leg, q.main, [side * x * 0.9, hip * 0.86, q.back + 0.03], [r * 1.45, hip * 0.46, r * 2.1], { rot: [-0.25, 0, 0] });
    s.sweep(leg, tone, [[side * x, hip * 0.72, q.back + r * 0.7], [side * x * 1.04, hip * 0.36, q.back - r * 0.75], [side * x * 1.04, r * 0.45, q.back - r * 0.1]], (t) => r * (1.2 - 0.42 * Math.min(1, t * 1.5)), { steps: 30, seg: 18 });
    paw(s, leg, q.sock, [side * x * 1.04, 0, q.back], r * 1.05);
  });
}

/** Brazo blando con manita: hombro, codo y mano. */
export function arm(s: Sculpt, tag: "L" | "R", side: Side, sleeve: string, hand: string, points: [V3, V3, V3], r: number, palm = r) {
  const joint = `arm${tag}` as const;
  s.pivot(joint, points[0]);
  s.sweep(joint, sleeve, points, (t) => r * (1.12 - 0.3 * t), { steps: 24, seg: 16 });
  const [x, y, z] = points[2];
  s.blob(joint, hand, [x, y, z], [palm, palm * 0.98, palm * 0.9]);
  for (const d of [-0.58, 0, 0.58]) s.blob(joint, hand, [x + d * palm * 0.9, y - palm * 0.66, z + palm * 0.36], [palm * 0.35, palm * 0.42, palm * 0.38]);
  s.blob(joint, hand, [x - side * palm * 0.86, y + palm * 0.08, z + palm * 0.36], [palm * 0.32, palm * 0.34, palm * 0.32]);
}

/** Pata saltadora de conejo: muslo redondo pegado al cuerpo y pie larguísimo. */
export function hopLeg(s: Sculpt, side: Side, tag: "L" | "R", main: string, foot: string, x: number, hip: number, z: number, r: number, long = 2, pad = "#ffc2d1") {
  const joint = `leg${tag}` as const;
  s.pivot(joint, [side * x * 0.85, hip, z]);
  s.blob(joint, main, [side * x, hip * 0.86, z + 0.02], [r * 1.35, Math.max(r * 1.5, hip * 0.62), r * 1.85], { rot: [-0.3, 0, side * 0.12] });
  s.sweep(joint, main, [[side * x * 1.04, hip * 0.72, z + r], [side * x * 1.1, hip * 0.34, z - r * 0.5], [side * x * 1.1, r * 0.6, z]], () => r * 0.82, { steps: 18, seg: 14 });
  paw(s, joint, foot, [side * x * 1.1, 0, z + r * 0.35], r * 0.92, long);
  for (const d of [-0.5, 0, 0.5]) s.blob(joint, pad, [side * x * 1.1 + d * r * 0.95, r * 0.42, z + r * 0.35 + r * 0.92 * (1.28 * long + 0.36 - Math.abs(d) * 0.28)], [r * 0.15, r * 0.17, r * 0.06]);
}

/** Cinta, collar o faja ceñida. */
export function strap(s: Sculpt, joint: JointName, color: string, [x, y, z]: V3, r: number, h: number, deep = 1, rot: V3 = [0, 0, 0]) {
  s.lathe(joint, color, [[r * 0.92, h], [r + 0.014, h * 0.85], [r + 0.026, 0], [r + 0.014, -h * 0.85], [r * 0.92, -h]], { at: [x, y, z], rot, deep, steps: 12, seg: 52 });
}

/** Pañuelo de pico anudado detrás. */
export function bandana(s: Sculpt, color: string, dot: string, at: V3, r: number, len: number) {
  strap(s, "body", color, at, r, 0.05);
  const shape = new THREE.Shape().moveTo(-r * 0.9, 0.03).lineTo(r * 0.9, 0.03).quadraticCurveTo(r * 0.45, -len * 0.5, 0, -len).quadraticCurveTo(-r * 0.45, -len * 0.5, -r * 0.9, 0.03);
  const fall = (u: number, v: number) => Math.sqrt(Math.max(0.01, r * r - u * u)) - r + 0.05 - v * 0.14;
  s.sheet("body", color, shape, { at: [at[0], at[1], at[2] + r], from: [0, -len * 0.4], bend: fall, rings: 8, seg: 60, thick: 0.02 });
  for (const [u, v] of [[0, -0.3], [-0.35, -0.12], [0.35, -0.12], [0, -0.68]]) s.blob("body", dot, [at[0] + u * r, at[1] + v * len, at[2] + r + fall(u * r, v * len) + 0.016], [0.022, 0.022, 0.012]);
}

export function bell(s: Sculpt, [x, y, z]: V3, r: number, color = "#ffd166") {
  s.blob("body", color, [x, y, z], [r, r, r * 0.92]);
  s.blob("body", "#7a4a18", [x, y - r * 0.3, z + r * 0.84], [r * 0.5, r * 0.1, r * 0.12]);
}
