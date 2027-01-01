import type { Stage } from "@/lib/game/types";
import * as THREE from "three";
import { onSurface, Sculpt, type FaceAnchor, type Host, type V3 } from "./sculpt";

export type EarKind = "none" | "round" | "cat" | "pointy" | "rabbit" | "lop" | "floppy" | "nub";
export type TailKind = "none" | "puff" | "cat" | "curl" | "bushy" | "mouse" | "bird" | "dog" | "stub";
export type MuzzleKind = "none" | "dog" | "cat" | "rabbit" | "mouse" | "capybara";
export type ArmKind = "paw" | "wing" | "flipper";
export type FootKind = "paw" | "rabbit" | "bird" | "web" | "none";

/** Medidas de una figura en reposo. */
export interface Frame {
  stage: Stage;
  head: Host;
  body: Host;
  shoulder: V3;
  armLength: number;
  armRadius: number;
  hip: V3;
  legRadius: number;
}

/** Lo que devuelve una especie con cuerpo propio. */
export interface Figure {
  /** Donde van los ojos y el rubor. */
  head: Host;
  body: Host;
  /** Acimut y elevación de los ojos sobre la cabeza. */
  eyes: [number, number];
  mouth: V3;
  /** Dónde nace el pico, si la especie lo lleva. */
  beak?: V3;
  /** Coronilla y anchura, para los sombreros. */
  crown: V3;
  hatWidth?: number;
}

export interface EyeStyle {
  size?: number;
  color?: string;
  spread?: number;
  rim?: string;
  /** Anchura y altura del ojo; lo normal es 0.86 × 1.18. */
  shape?: [number, number];
  /** Giro hacia fuera: positivo, mirada traviesa. */
  tilt?: number;
  /** Pupila vertical de reptil o redonda sobre el iris. */
  pupil?: "slit" | "round";
  lashes?: string;
  /** Brilla en la oscuridad. */
  glow?: boolean;
}

export interface Look {
  main: string;
  /** Orejas, patas o detalles oscuros. */
  dark: string;
  /** Barriga y hocico. */
  light: string;
  pink?: string;
  /** Color de manos y pies; por defecto, el del cuerpo. */
  hand?: string;
  foot?: string;
  ears?: EarKind;
  earSize?: number;
  earColor?: string;
  tail?: TailKind;
  tailTip?: string;
  muzzle?: MuzzleKind;
  nose?: string;
  arms?: ArmKind;
  feet?: FootKind;
  beak?: { color: string; kind: "cone" | "bill" | "hook" };
  belly?: boolean;
  blush?: boolean;
  /** Anchura del cuerpo respecto a lo normal en su etapa. */
  chub?: number;
  headSize?: number;
  eye?: EyeStyle;
  mouthSize?: number;
  /** Color de la boca: clara sobre caras oscuras. */
  lips?: string;
  /** Cómo bate las alas: a golpes de dragón, o revoloteando. */
  flap?: "beat" | "flutter";
  /** Anchura de la boca abierta en los hocicos. */
  maw?: number;
  /** Cuánto baja al sentarse; si no, se calcula por las piernas. */
  seat?: number;
  /** A cuatro patas: se tumba con las delanteras estiradas. */
  fours?: boolean;
  /** Sabe echarse a volar. */
  flies?: boolean;
  /** Cuerpo propio de la especie: sustituye entera a la figura común. */
  sculpt?: (s: Sculpt, stage: Stage) => Figure;
  /** Rasgos propios de la especie. */
  extra?: (s: Sculpt, f: Frame) => void;
}

export interface Anatomy extends ReturnType<Sculpt["build"]> {
  height: number;
  halfWidth: number;
  headWidth: number;
  /** Anclas en coordenadas de la cabeza. */
  eyes: FaceAnchor[];
  mouth: FaceAnchor;
  beak: { anchor: FaceAnchor; color: string; kind: "cone" | "bill" | "hook" } | null;
  crown: FaceAnchor;
  eyeScale: number;
  eye: EyeStyle;
  mouthSize: number;
  lips?: string;
  maw?: number;
  flap: "beat" | "flutter";
}

/** De bolita con patitas a cuerpo entero: cada etapa estiriliza un poco más la figura. */
function frameFor(stage: Stage, chub: number, headSize: number): Frame {
  const k = headSize;
  if (stage === "egg" || stage === "baby")
    return {
      stage,
      head: { p: [0, 0.64, 0], r: [0.64 * k, 0.56 * k, 0.56 * k] },
      body: { p: [0, 0.5, 0], r: [0.5 * chub, 0.38, 0.44 * chub] },
      shoulder: [0.5, 0.5, 0.1],
      armLength: 0,
      armRadius: 0,
      hip: [0.22, 0.2, 0.08],
      legRadius: 0.1,
    };
  if (stage === "child")
    return {
      stage,
      head: { p: [0, 1.08, 0.02], r: [0.63 * k, 0.55 * k, 0.55 * k] },
      body: { p: [0, 0.48, 0], r: [0.4 * chub, 0.36, 0.34 * chub] },
      shoulder: [0.33 * chub, 0.6, 0.06],
      armLength: 0.33,
      armRadius: 0.095,
      hip: [0.19 * chub, 0.26, 0.02],
      legRadius: 0.125,
    };
  if (stage === "teen")
    return {
      stage,
      head: { p: [0, 1.38, 0.02], r: [0.59 * k, 0.52 * k, 0.52 * k] },
      body: { p: [0, 0.68, 0], r: [0.38 * chub, 0.45, 0.33 * chub] },
      shoulder: [0.32 * chub, 0.88, 0.04],
      armLength: 0.46,
      armRadius: 0.1,
      hip: [0.18 * chub, 0.4, 0],
      legRadius: 0.125,
    };
  return {
    stage,
    head: { p: [0, 1.6, 0.04], r: [0.62 * k, 0.55 * k, 0.55 * k] },
    body: { p: [0, 0.76, 0], r: [0.5 * chub, 0.56, 0.43 * chub] },
    shoulder: [0.42 * chub, 1.02, 0.04],
    armLength: 0.54,
    armRadius: 0.13,
    hip: [0.24 * chub, 0.42, 0],
    legRadius: 0.16,
  };
}

const SIDES = [["L", -1], ["R", 1]] as const;

function addEars(s: Sculpt, f: Frame, look: Look) {
  const kind = look.ears ?? "none";
  if (kind === "none") return;
  const { p, r } = f.head;
  const size = (look.earSize ?? 1) * ({ egg: 0.6, baby: 0.62, child: 0.85, teen: 1, adult: 1.08 } as const)[f.stage];
  const color = look.earColor ?? look.main;
  const inner = look.pink ?? "#ff9ebb";
  for (const [tag, side] of SIDES) {
    const joint = `ear${tag}` as const;
    const at = (x: number, y: number, z = 0): V3 => [p[0] + side * r[0] * x, p[1] + r[1] * y, p[2] + z];
    if (kind === "round" || kind === "nub") {
      const e = (kind === "nub" ? 0.15 : 0.25) * size;
      const c = at(0.72, 0.74 + size * 0.1, -0.02);
      s.pivot(joint, at(0.62, 0.62));
      s.blob(joint, color, c, [e, e, e * 0.42], { rot: [0, side * 0.25, -side * 0.5] });
      s.blob(joint, inner, [c[0], c[1] - e * 0.04, c[2] + e * 0.27], [e * 0.66, e * 0.66, e * 0.22], { rot: [0, side * 0.25, -side * 0.5] });
    } else if (kind === "cat" || kind === "pointy") {
      const [w, h] = kind === "cat" ? [0.23 * size, 0.27 * size] : [0.2 * size, 0.38 * size];
      const c = at(0.6, 0.88 + h * 0.45, -0.02);
      s.pivot(joint, at(0.55, 0.72));
      s.blob(joint, color, c, [w, h, w * 0.55], { rot: [-0.1, 0, -side * 0.36], taper: 0.88, square: 2.4 });
      s.blob(joint, inner, [c[0], c[1] - h * 0.12, c[2] + w * 0.32], [w * 0.62, h * 0.72, w * 0.28], { rot: [-0.1, 0, -side * 0.36], taper: 0.88, square: 2.4 });
    } else if (kind === "rabbit") {
      const [w, h] = [0.135 * Math.sqrt(size), 0.46 * size];
      const c = at(0.36, 0.86 + h * 1.5, -0.04);
      s.pivot(joint, at(0.32, 0.82, -0.04));
      s.blob(joint, color, c, [w, h, w * 0.6], { rot: [-0.08, 0, -side * 0.16], square: 2.5, taper: -0.25 });
      s.blob(joint, inner, [c[0], c[1], c[2] + w * 0.36], [w * 0.58, h * 0.78, w * 0.34], { rot: [-0.08, 0, -side * 0.16], square: 2.5, taper: -0.25 });
    } else {
      const lop = kind === "lop";
      const [w, h] = lop ? [0.16 * size, 0.5 * size] : [0.15 * size, 0.29 * size];
      const c = at(lop ? 1.02 : 0.96, 0.62 - (h * 0.72) / r[1], 0.04);
      s.pivot(joint, at(0.72, 0.66, 0.02));
      s.blob(joint, color, c, [w, h, w * 0.62], { rot: [0, side * 0.35, side * (lop ? 0.14 : 0.22)], taper: 0.4, square: 2.4 });
      if (lop) s.blob(joint, inner, [c[0] + side * 0.01, c[1] - h * 0.08, c[2] + w * 0.4], [w * 0.55, h * 0.68, w * 0.3], { rot: [0, side * 0.35, side * 0.14], taper: 0.4 });
    }
  }
}

function addLimbs(s: Sculpt, f: Frame, look: Look) {
  const feet = look.feet ?? "paw";
  const hand = look.hand ?? look.main;
  const foot = look.foot ?? look.hand ?? look.main;
  const baby = f.stage === "baby";
  for (const [tag, side] of SIDES) {
    const leg = `leg${tag}` as const;
    const [hx, hy, hz] = f.hip;
    const x = side * hx;
    const r = f.legRadius;
    if (feet !== "none") s.pivot(leg, [x, hy, hz]);
    if (feet === "bird" || feet === "web") {
      const orange = look.foot ?? "#ff9f43";
      if (!baby) s.blob(leg, look.main, [x, hy + 0.02, hz], [r * 1.05, r * 1.15, r * 1.05]);
      s.blob(leg, orange, [x, hy * 0.55, hz], [0.042, hy * 0.55, 0.042], { square: 4 });
      if (feet === "web") s.blob(leg, orange, [x + side * 0.03, 0.045, hz + 0.12], [r * 1.25, 0.045, r * 1.5], { rot: [0, side * 0.25, 0] });
      for (const a of [-0.55, 0, 0.55])
        s.blob(leg, orange, [x + Math.sin(a + side * 0.15) * 0.12, 0.04, hz + 0.02 + Math.cos(a) * 0.14], [0.042, 0.04, 0.13], { rot: [0, a + side * 0.15, 0] });
    } else if (feet !== "none") {
      const long = feet === "rabbit" ? 1.45 : 1;
      if (!baby) s.blob(leg, look.main, [x, hy * 0.62 + 0.03, hz], [r, hy * 0.62, r * 1.02], { square: 3 });
      const fr: V3 = baby ? [0.13, 0.09, 0.15 * long] : [r * 1.12, r * 0.72, r * 1.35 * long];
      const c: V3 = [x + side * 0.015, fr[1], hz + fr[2] * 0.42];
      s.blob(leg, foot, c, fr, { square: 2.3 });
      // Deditos
      if (!baby)
        for (const d of [-0.52, 0, 0.52])
          s.blob(leg, foot, [c[0] + d * fr[0], fr[1] * 0.78, c[2] + fr[2] * (0.86 - Math.abs(d) * 0.22)], [fr[0] * 0.3, fr[1] * 0.62, fr[0] * 0.34]);
    }

    if (!f.armLength) continue;
    const arm = `arm${tag}` as const;
    const [sx, sy, sz] = f.shoulder;
    const L = f.armLength;
    const R = f.armRadius;
    const kind = look.arms ?? "paw";
    const open = kind === "paw" ? 0.62 : 0.5;
    const along = (t: number, out = 0): V3 => [
      side * (sx + Math.sin(open) * L * t + Math.cos(open) * out),
      sy - Math.cos(open) * L * t + Math.sin(open) * out,
      sz + 0.05 * t,
    ];
    s.pivot(arm, [side * sx, sy, sz]);
    if (kind === "paw") {
      s.blob(arm, look.main, along(0.42), [R, L * 0.58, R], { rot: [0, 0, side * open], square: 2.8, taper: 0.12 });
      const c = along(0.98);
      s.blob(arm, hand, c, [R * 1.22, R * 1.22, R * 1.15]);
      // Pulgar y dedos: se leen como manos incluso de lejos.
      s.blob(arm, hand, [c[0] - side * R * 0.95, c[1] + R * 0.25, c[2] + R * 0.5], [R * 0.5, R * 0.42, R * 0.45]);
      for (const d of [-0.6, 0.05, 0.7]) {
        const tip = along(0.98 + (R * 1.05) / L, d * R * 0.95);
        s.blob(arm, hand, [tip[0], tip[1], tip[2] + 0.01], [R * 0.44, R * 0.5, R * 0.46]);
      }
    } else if (kind === "wing") {
      // Tres capas de plumas que se abren hacia fuera.
      s.blob(arm, look.main, along(0.5, 0.01), [R * 0.8, L * 0.72, R * 2.1], { rot: [0, 0, side * open], taper: -0.35 });
      for (let i = 0; i < 4; i += 1)
        s.blob(arm, look.hand ?? look.dark, along(0.72 + i * 0.13, 0.035), [R * 0.42, L * 0.36, R * (1.25 - i * 0.12)], { rot: [0.24 - i * 0.16, 0, side * open], taper: -0.5 });
    } else {
      s.blob(arm, look.hand ?? look.main, along(0.62, 0.02), [R * 0.62, L * 0.78, R * 1.6], { rot: [0, 0, side * open], taper: -0.45 });
    }
  }
}

function addTail(s: Sculpt, f: Frame, look: Look) {
  const kind = look.tail ?? "none";
  if (kind === "none") return;
  const baby = f.stage === "baby";
  const host = baby ? f.head : f.body;
  const z = host.p[2] - host.r[2] * 0.9;
  const y = baby ? 0.42 : f.body.p[1] - f.body.r[1] * 0.45;
  const k = { egg: 0.5, baby: 0.6, child: 0.8, teen: 1, adult: 1.15 }[f.stage];
  const tip = look.tailTip ?? look.main;
  s.pivot("tail", [0, y, z]);
  if (kind === "puff") s.blob("tail", look.tailTip ?? look.light, [0, y + 0.03, z - 0.1 * k], [0.19 * k, 0.18 * k, 0.17 * k]);
  else if (kind === "stub") s.blob("tail", look.main, [0, y + 0.06, z - 0.06 * k], [0.12 * k, 0.14 * k, 0.12 * k], { rot: [-0.7, 0, 0], taper: 0.4 });
  else if (kind === "cat")
    s.tube("tail", (t) => (t > 0.78 ? tip : look.main), [[0, y, z + 0.05], [0.28 * k, y - 0.02, z - 0.22 * k], [0.62 * k, y + 0.2 * k, z - 0.2 * k], [0.62 * k, y + 0.6 * k, z - 0.1 * k], [0.82 * k, y + 0.82 * k, z - 0.05 * k]], 0.075 * k, 0.085 * k);
  else if (kind === "mouse")
    s.tube("tail", look.tailTip ?? look.pink ?? "#ff9ebb", [[0, y, z + 0.05], [0.3 * k, y - 0.14, z - 0.2 * k], [0.66 * k, y + 0.05, z - 0.16 * k], [0.78 * k, y + 0.38 * k, z - 0.05], [0.98 * k, y + 0.52 * k, z]], 0.05 * k, 0.022 * k);
  else if (kind === "curl")
    s.tube("tail", (t) => (t > 0.62 ? tip : look.main), [[0, y, z + 0.06], [0.1 * k, y + 0.26 * k, z - 0.2 * k], [0.3 * k, y + 0.5 * k, z - 0.12 * k], [0.46 * k, y + 0.36 * k, z - 0.02], [0.34 * k, y + 0.2 * k, z + 0.02]], 0.12 * k, 0.1 * k);
  else if (kind === "dog")
    s.tube("tail", (t) => (t > 0.7 ? tip : look.main), [[0, y, z + 0.06], [0.16 * k, y + 0.12 * k, z - 0.18 * k], [0.42 * k, y + 0.42 * k, z - 0.12 * k], [0.52 * k, y + 0.72 * k, z - 0.04]], 0.075 * k, 0.06 * k);
  else if (kind === "bushy") {
    s.blob("tail", look.main, [0.34 * k, y + 0.2 * k, z - 0.12 * k], [0.18 * k, 0.32 * k, 0.17 * k], { rot: [0, 0, -0.85] });
    s.blob("tail", look.main, [0.6 * k, y + 0.62 * k, z - 0.1 * k], [0.25 * k, 0.42 * k, 0.22 * k], { rot: [0, 0, -0.1], taper: 0.3 });
    s.blob("tail", tip, [0.6 * k, y + 0.98 * k, z - 0.08 * k], [0.19 * k, 0.26 * k, 0.18 * k], { rot: [0, 0, 0.3], taper: 0.55 });
  } else
    for (const a of [-0.45, 0, 0.45])
      s.blob("tail", a ? look.dark : look.main, [Math.sin(a) * 0.16 * k, y + 0.14 * k, z - 0.12 * k], [0.075 * k, 0.24 * k, 0.05 * k], { rot: [-0.75, 0, -a], taper: 0.3 });
}

/** Hocico: devuelve dónde va la boca. */
function addMuzzle(s: Sculpt, f: Frame, look: Look): FaceAnchor {
  const kind = look.muzzle ?? "none";
  const { p, r } = f.head;
  const front = r[2] * 0.93;
  const k = r[0] / 0.6;
  const nose = look.nose ?? "#3a2a35";
  const spot = (y: number, z: number): FaceAnchor => ({ position: new THREE.Vector3(0, p[1] + y, p[2] + z), normal: new THREE.Vector3(0, 0, 1) });
  if (kind === "dog") {
    s.blob("head", look.light, [0, p[1] - 0.17 * k, p[2] + front * 0.88], [0.25 * k, 0.175 * k, 0.2 * k]);
    s.blob("head", nose, [0, p[1] - 0.075 * k, p[2] + front * 0.88 + 0.175 * k], [0.082 * k, 0.058 * k, 0.05 * k]);
    return spot(-0.2 * k, front * 0.88 + 0.2 * k);
  }
  if (kind === "capybara") {
    s.blob("head", look.light, [0, p[1] - 0.13 * k, p[2] + front * 0.78], [0.37 * k, 0.3 * k, 0.36 * k], { square: 3 });
    s.blob("head", nose, [0, p[1] + 0.06 * k, p[2] + front * 0.78 + 0.31 * k], [0.17 * k, 0.075 * k, 0.06 * k]);
    return spot(-0.17 * k, front * 0.78 + 0.37 * k);
  }
  if (kind === "mouse") {
    s.blob("head", look.light, [0, p[1] - 0.16 * k, p[2] + front * 0.9], [0.19 * k, 0.14 * k, 0.19 * k]);
    s.blob("head", nose, [0, p[1] - 0.1 * k, p[2] + front * 0.9 + 0.185 * k], [0.06 * k, 0.052 * k, 0.05 * k]);
    s.blob("head", "#ffffff", [0, p[1] - 0.285 * k, p[2] + front * 0.9 + 0.1 * k], [0.05 * k, 0.05 * k, 0.025], { square: 4 });
    return spot(-0.195 * k, front * 0.9 + 0.185 * k);
  }
  if (kind === "cat" || kind === "rabbit") {
    const w = kind === "cat" ? 0.09 : 0.08;
    for (const side of [-1, 1]) s.blob("head", look.light, [side * w * k, p[1] - 0.17 * k, p[2] + front * 0.96], [0.12 * k, 0.095 * k, 0.09 * k]);
    s.blob("head", nose, [0, p[1] - 0.095 * k, p[2] + front * 0.96 + 0.075 * k], [0.05 * k, 0.036 * k, 0.034 * k]);
    if (kind === "rabbit") s.blob("head", "#ffffff", [0, p[1] - 0.275 * k, p[2] + front * 0.96 + 0.035 * k], [0.055 * k, 0.06 * k, 0.025], { square: 4 });
    else
      for (const side of [-1, 1])
        for (const a of [-0.12, 0.14])
          s.blob("head", "#5a5368", [side * 0.36 * k, p[1] - 0.17 * k + a * 0.55, p[2] + front * 0.86], [0.13 * k, 0.009, 0.009], { rot: [0, side * 0.55, side * a], detail: 6 });
    return spot(-0.185 * k, front * 0.96 + 0.09 * k);
  }
  return onSurface(f.head, 0, -0.3);
}

/** Mide la figura y deja las anclas de la cara en coordenadas de la cabeza. */
function finish(s: Sculpt, look: Look, stage: Stage, material: THREE.Material, face: { eyes: FaceAnchor[]; mouth: FaceAnchor; beak?: FaceAnchor; crown: V3; halfWidth: number; headWidth: number }): Anatomy {
  const built = s.build(material);
  const box = new THREE.Box3().setFromObject(built.joints.root);
  const origin = built.pivotOf("head");
  const local = (a: FaceAnchor): FaceAnchor => ({ position: a.position.clone().sub(origin), normal: a.normal.clone() });
  return {
    ...built,
    height: box.max.y,
    halfWidth: face.halfWidth,
    headWidth: face.headWidth,
    eyes: face.eyes.map(local),
    mouth: local(face.mouth),
    beak: look.beak && face.beak ? { anchor: local(face.beak), color: look.beak.color, kind: look.beak.kind } : null,
    crown: local({ position: new THREE.Vector3(...face.crown), normal: new THREE.Vector3(0, 1, 0) }),
    eyeScale: (look.eye?.size ?? 1) * (stage === "baby" ? 0.92 : 1),
    eye: look.eye ?? {},
    mouthSize: look.mouthSize ?? 1,
    lips: look.lips,
    maw: look.maw,
    flap: look.flap ?? "flutter",
  };
}

export function buildAnatomy(look: Look, stage: Stage, material: THREE.Material): Anatomy {
  if (look.sculpt) {
    const s = new Sculpt();
    const { head, body, eyes, mouth, beak, crown, hatWidth } = look.sculpt(s, stage);
    return finish(s, look, stage, material, {
      eyes: [-eyes[0], eyes[0]].map((a) => onSurface(head, a, eyes[1])),
      mouth: { position: new THREE.Vector3(...mouth), normal: new THREE.Vector3(0, 0, 1) },
      beak: beak && { position: new THREE.Vector3(...beak), normal: new THREE.Vector3(0, 0, 1) },
      crown,
      halfWidth: body.r[0],
      headWidth: hatWidth ?? head.r[0] * 2,
    });
  }
  const f = frameFor(stage, look.chub ?? 1, look.headSize ?? 1);
  const s = new Sculpt();
  const baby = stage === "baby";
  s.pivot("head", [0, f.head.p[1] - f.head.r[1] * 0.85, 0]).pivot("hat", [0, f.head.p[1] + f.head.r[1], 0]);
  if (!baby) {
    s.blob("body", look.main, f.body.p, f.body.r);
    if (look.belly !== false) s.patch("body", look.light, f.body, [0, -0.12], [0.72, 0.86], { lift: 0.035 });
  }
  s.blob("head", look.main, f.head.p, f.head.r);
  addEars(s, f, look);
  addLimbs(s, f, look);
  addTail(s, f, look);
  const mouth = addMuzzle(s, f, look);
  const spread = look.eye?.spread ?? 0.47;
  const eyeAt = [-spread, spread].map((a) => onSurface(f.head, a, 0.04));
  if (look.eye?.rim) for (const a of [-spread, spread]) s.patch("head", look.eye.rim, f.head, [a, 0.04], [0.27, 0.35], { lift: 0.014 });
  if (look.blush !== false) for (const a of [-0.82, 0.82]) s.patch("head", look.pink ?? "#ff9ebb", f.head, [a, -0.27], [0.17, 0.1], { lift: 0.012 });
  look.extra?.(s, f);

  return finish(s, look, stage, material, {
    eyes: eyeAt,
    mouth,
    beak: onSurface(f.head, 0, -0.14),
    crown: [0, f.head.p[1] + f.head.r[1], f.head.p[2]],
    halfWidth: Math.max(f.head.r[0], f.body.r[0]),
    headWidth: f.head.r[0] * 2,
  });
}
