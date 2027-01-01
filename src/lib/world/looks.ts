import * as THREE from "three";
import type { Frame, Look } from "./anatomy";
import type { JointName, Sculpt, V3 } from "./sculpt";

/** Cómo es cada especie. Las medidas comunes de cada etapa están en `anatomy.ts`. */

type Extra = NonNullable<Look["extra"]>;
const all = (...list: Extra[]): Extra => (s, f) => list.forEach((fn) => fn(s, f));
const both = (fn: (side: -1 | 1, tag: "L" | "R") => void) => {
  fn(-1, "L");
  fn(1, "R");
};
const top = (f: Frame) => f.head.p[1] + f.head.r[1];

// ── Piezas reutilizables ──────────────────────────────────

/** Mechón sobre la frente. */
const tuft = (color: string, n = 3, size = 1): Extra => (s, f) => {
  for (let i = 0; i < n; i += 1) {
    const a = (i - (n - 1) / 2) * 0.55;
    s.blob("head", color, [Math.sin(a) * 0.14 * size, top(f) + 0.05 * size, f.head.p[2] + 0.06], [0.06 * size, 0.15 * size, 0.055 * size], { rot: [0.25, 0, -a], taper: 0.75 });
  }
};

/** Gorguera o pecho de pelo. */
const ruff = (color: string, size = 1): Extra => (s, f) => {
  const y = f.body.p[1] + f.body.r[1] * 0.72;
  for (let i = 0; i < 7; i += 1) {
    const a = (i - 3) * 0.42;
    s.blob("body", color, [Math.sin(a) * f.body.r[0] * 0.78, y - Math.cos(a) * 0.08, Math.cos(a) * f.body.r[2] * 0.82], [0.13 * size, 0.17 * size, 0.09 * size], { rot: [0.2, a, 0], taper: -0.55 });
  }
};

/** Rayas en frente, mejillas, lomo y brazos. */
const stripes = (color: string, full = true): Extra => (s, f) => {
  for (const [a, h] of [[0, 0.24], [-0.24, 0.18], [0.24, 0.18]]) s.patch("head", color, f.head, [a, 0.86], [0.055, h], { point: 0.7, roll: Math.PI });
  if (!full) return;
  both((side) => {
    for (const e of [0.12, -0.14]) s.patch("head", color, f.head, [side * 1.22, e], [0.055, 0.2], { roll: side * 1.45, point: 0.75 });
    for (const e of [0.42, 0.05, -0.32]) s.patch("body", color, f.body, [side * 1.25, e], [0.075, 0.34], { roll: side * 1.5, point: 0.75, lift: 0.03 });
  });
};

/** Cejas claras de perro. */
const brows = (color: string): Extra => (s, f) => both((side) => s.patch("head", color, f.head, [side * 0.36, 0.5], [0.09, 0.065], { roll: side * -0.3 }));

/** Media cara clara con pico hacia la frente (shiba, husky, corgi). */
const mask = (color: string, blaze = 0.09): Extra => (s, f) => {
  both((side) => s.patch("head", color, f.head, [side * 0.5, -0.36], [0.42, 0.33], { lift: 0.008 }));
  if (blaze) s.patch("head", color, f.head, [0, 0.34], [blaze, 0.62], { lift: 0.009, point: 0.5 });
};

const leaf = (s: Sculpt, joint: JointName, color: string, p: V3, size: number, rot: V3) =>
  s.blob(joint, color, p, [0.09 * size, 0.17 * size, 0.03 * size], { rot, taper: 0.55 });

/** Alas de murciélago o de ángel a la espalda. */
const backWings = (color: string, bone: string, size = 1): Extra => (s, f) =>
  both((side, tag) => {
    const joint = `wing${tag}` as const;
    const y = f.body.p[1] + f.body.r[1] * 0.45;
    const z = -f.body.r[2] * 0.85;
    s.pivot(joint, [side * 0.16, y, z]);
    for (let i = 0; i < 4; i += 1) {
      const a = 1.05 - i * 0.42;
      const len = (0.46 - i * 0.055) * size;
      s.blob(joint, i ? color : bone, [side * (0.3 + Math.cos(a) * len), y + Math.sin(a) * len, z - 0.04 - i * 0.015], [len, i ? 0.13 * size : 0.055 * size, 0.035], { rot: [0, 0, side * a] });
    }
  });

const crown = (color: string, gem: string): Extra => (s, f) => {
  const y = top(f) + 0.02;
  s.solid("hat", color, new THREE.CylinderGeometry(0.27, 0.23, 0.16, 32), [0, y + 0.03, f.head.p[2]]);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const p: V3 = [Math.sin(a) * 0.24, y + 0.16, f.head.p[2] + Math.cos(a) * 0.24];
    s.blob("hat", color, p, [0.065, 0.13, 0.05], { rot: [0, a, 0], taper: 0.8 });
    s.blob("hat", i % 2 ? gem : "#ffffff", [p[0], y + 0.29, p[2]], [0.035, 0.035, 0.035]);
    s.blob("hat", gem, [Math.sin(a) * 0.255, y + 0.04, f.head.p[2] + Math.cos(a) * 0.255], [0.032, 0.04, 0.02], { rot: [0, a, 0] });
  }
};

const star = (s: Sculpt, joint: JointName, color: string, p: V3, size: number, rot: V3 = [0, 0, 0]) => {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = size * (i % 2 ? 0.5 : 1);
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: size * 0.25, bevelEnabled: true, bevelSize: size * 0.16, bevelThickness: size * 0.14, bevelSegments: 4 });
  s.solid(joint, color, g, p, rot);
};

const scarf = (color: string): Extra => (s, f) => {
  const y = f.head.p[1] - f.head.r[1] * 0.88;
  s.solid("body", color, new THREE.TorusGeometry(f.body.r[0] * 0.66, 0.085, 14, 36), [0, y, 0.01], [Math.PI / 2, 0, 0]);
  s.blob("body", color, [0.2, y - 0.17, f.body.r[2] * 0.86], [0.08, 0.2, 0.04], { rot: [-0.12, 0.2, 0.15], square: 3 });
};

const comb = (color: string, size = 1): Extra => (s, f) => {
  for (let i = 0; i < 4; i += 1) {
    const z = 0.24 - i * 0.16;
    s.blob("hat", color, [0, top(f) + (0.03 + [0.03, 0.09, 0.07, 0][i]) * size, f.head.p[2] + z * size], [0.06 * size, [0.12, 0.17, 0.15, 0.11][i] * size, 0.1 * size]);
  }
  both((side) => s.blob("hat", color, [side * 0.055 * size, f.head.p[1] - f.head.r[1] * 0.62, f.head.p[2] + f.head.r[2] * 0.86], [0.055 * size, 0.12 * size, 0.045 * size], { taper: 0.4 }));
};

const spikesOnBack = (color: string): Extra => (s, f) => {
  for (let i = 0; i < 5; i += 1) {
    const e = 1.15 + i * 0.42;
    s.blob("head", color, [0, f.head.p[1] + Math.sin(e) * f.head.r[1] * 1.04, f.head.p[2] + Math.cos(e) * f.head.r[2] * 1.04], [0.045, 0.12, 0.09], { rot: [Math.PI / 2 - e, 0, 0], taper: 0.7 });
  }
};

/** Púas en cúpula por detrás de la cabeza y la espalda. */
const quills: Extra = (s, f) => {
  for (const [joint, host, from] of [["head", f.head, 0.25], ["body", f.body, -0.9]] as const)
    for (let i = 0; i < (joint === "head" ? 74 : 54); i += 1) {
      const u = (i + 0.5) / (joint === "head" ? 74 : 54);
      const el = from + (1.45 - from) * u;
      const az = Math.PI + (((i * 0.618) % 1) * 2 - 1) * (joint === "head" ? 2.05 : 1.75);
      // La cara queda despejada.
      if (joint === "head" && Math.cos(az) > -0.1 && el < 0.72) continue;
      const d = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
      s.blob(joint, i % 3 ? "#7d6350" : "#c9ad92", [host.p[0] + d.x * host.r[0] * 1.08, host.p[1] + d.y * host.r[1] * 1.08, host.p[2] + d.z * host.r[2] * 1.08], [0.07, 0.17, 0.07], { rot: [e.x, e.y, e.z], taper: 0.9, detail: 7 });
    }
};

/** Falda ondulada de espíritu: sustituye a las piernas. */
const wisp = (color: string, dark: string): Extra => (s, f) => {
  const y = f.body.p[1] - f.body.r[1] * 0.55;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    s.blob("body", i % 2 ? dark : color, [Math.sin(a) * f.body.r[0] * 0.66, y - 0.1, Math.cos(a) * f.body.r[2] * 0.66], [0.15, 0.24, 0.14], { taper: -0.45 });
  }
  s.pivot("tail", [0, y, 0]);
  s.tube("tail", color, [[0, y + 0.08, -0.04], [0.04, y - 0.16, -0.1], [0.18, y - 0.26, -0.06], [0.32, y - 0.2, 0]], 0.2, 0.03);
};

const cloudPuffs = (color: string): Extra => (s, f) => {
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    s.blob("body", color, [Math.sin(a) * f.body.r[0] * 0.92, f.body.p[1] - f.body.r[1] * 0.6 + (i % 2) * 0.05, Math.cos(a) * f.body.r[2] * 0.95], [0.21, 0.19, 0.2]);
  }
};

const facialDiscs = (color: string): Extra => (s, f) => both((side) => s.patch("head", color, f.head, [side * 0.44, 0.04], [0.42, 0.46], { lift: 0.02 }));

const hairPuffs = (color: string): Extra => (s, f) => {
  for (const [x, y, z, r] of [[0, 0.98, 0.1, 0.24], [-0.42, 0.84, 0.08, 0.2], [0.42, 0.84, 0.08, 0.2], [0, 0.95, -0.35, 0.24], [-0.7, 0.5, -0.15, 0.18], [0.7, 0.5, -0.15, 0.18]])
    s.blob("head", color, [f.head.r[0] * x, f.head.p[1] + f.head.r[1] * y, f.head.p[2] + z], [r, r * 0.86, r]);
};

/** Cuernos de dragón curvados y segmentados. */
const dragonHorns = (color: string, size = 1, sweep = 0.34, band?: string): Extra => (s, f) =>
  both((side) => {
    const base: V3 = [side * 0.26, top(f) - 0.01, -0.02];
    const mid: V3 = [side * (0.34 + 0.14 * size), top(f) + 0.2 * size, -0.14 * size];
    const tip: V3 = [side * (0.38 + sweep * 0.55 * size), top(f) + 0.42 * size, -0.3 * size];
    s.tube("head", color, [base, mid, tip], 0.072 * size, 0.018 * size);
    if (band) s.solid("head", band, new THREE.TorusGeometry(0.068 * size, 0.018 * size, 8, 16), mid, [0.8, 0, side * 0.4]);
  });

/** Placas ventrales segmentadas en el pecho del dragón. */
const bellyPlates = (color: string, count = 4): Extra => (s, f) => {
  if (f.stage === "baby") return;
  for (let i = 0; i < count; i += 1) {
    const t = i / Math.max(1, count - 1);
    const el = 0.38 - t * 0.92;
    const w = 0.46 + Math.sin(t * Math.PI) * 0.16;
    s.patch("body", color, f.body, [0, el], [w, 0.14], { lift: 0.032 });
  }
};

/** Pluma de fuego en 3 capas reutilizable en cola, cabeza o lomo. */
const flamePlume = (
  s: Sculpt,
  joint: JointName,
  base: string,
  mid: string,
  tip: string,
  at: V3,
  size = 1,
  rot: V3 = [0, 0, 0]
) => {
  s.blob(joint, base, at, [0.13 * size, 0.23 * size, 0.12 * size], { rot, taper: 0.8 });
  s.blob(joint, mid, [at[0], at[1] + 0.04 * size, at[2] + 0.02 * size], [0.095 * size, 0.17 * size, 0.09 * size], { rot, taper: 0.82 });
  s.blob(joint, tip, [at[0], at[1] + 0.06 * size, at[2] + 0.04 * size], [0.058 * size, 0.1 * size, 0.058 * size], { rot, taper: 0.88 });
};

/** Grupo de cristales facetados. */
const crystalCluster = (
  s: Sculpt,
  joint: JointName,
  color: string,
  glow: string,
  at: V3,
  size = 1,
  rot: V3 = [0, 0, 0]
) => {
  const gMain = new THREE.OctahedronGeometry(0.11 * size, 0);
  gMain.scale(0.55, 1.55, 0.55);
  s.solid(joint, color, gMain, at, rot);
  const gSide = new THREE.OctahedronGeometry(0.075 * size, 0);
  gSide.scale(0.55, 1.35, 0.55);
  s.solid(joint, glow, gSide, [at[0] + 0.07 * size, at[1] - 0.03 * size, at[2] + 0.02 * size], [rot[0] + 0.2, rot[1], rot[2] - 0.55]);
  s.solid(joint, color, gSide, [at[0] - 0.06 * size, at[1] - 0.04 * size, at[2] - 0.02 * size], [rot[0] - 0.15, rot[1], rot[2] + 0.48]);
};

/** Alas de dragón con membrana, costillas óseas y garra alar. */
const dragonWings = (membrane: string, bone: string, claw: string, size = 1): Extra => (s, f) =>
  both((side, tag) => {
    const joint = `wing${tag}` as const;
    const baby = f.stage === "baby";
    const y = baby ? 0.54 : f.body.p[1] + f.body.r[1] * 0.36;
    const z = baby ? -f.head.r[2] * 0.78 : -f.body.r[2] * 0.78;
    const x0 = side * 0.14;
    const k = size * (baby ? 0.62 : 1);
    s.pivot(joint, [x0, y, z]);
    const shoulder: V3 = [x0, y, z];
    const wrist: V3 = [x0 + side * 0.46 * k, y + 0.44 * k, z - 0.1 * k];
    const outer: V3 = [x0 + side * 0.98 * k, y + 0.34 * k, z - 0.16 * k];
    const mid: V3 = [x0 + side * 0.84 * k, y - 0.1 * k, z - 0.14 * k];
    const inner: V3 = [x0 + side * 0.48 * k, y - 0.18 * k, z - 0.09 * k];
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(side * 0.46 * k, 0.44 * k);
    shape.lineTo(side * 0.98 * k, 0.34 * k);
    shape.quadraticCurveTo(side * 0.76 * k, 0.1 * k, side * 0.84 * k, -0.1 * k);
    shape.quadraticCurveTo(side * 0.6 * k, 0.02 * k, side * 0.48 * k, -0.18 * k);
    shape.quadraticCurveTo(side * 0.28 * k, -0.04 * k, 0, -0.14 * k);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: false });
    s.solid(joint, membrane, g, [x0, y, z - 0.016]);
    s.tube(joint, bone, [shoulder, wrist, outer], 0.036 * k, 0.016 * k);
    s.tube(joint, bone, [wrist, mid], 0.024 * k, 0.012 * k);
    s.tube(joint, bone, [wrist, inner], 0.022 * k, 0.01 * k);
    s.blob(joint, claw, [wrist[0], wrist[1] + 0.06 * k, wrist[2] + 0.02], [0.036 * k, 0.075 * k, 0.032 * k], { rot: [0.25, 0, -side * 0.25], taper: 0.85 });
  });

/** Alas emplumadas en capas para dragones celestiales. */
const featheredWings = (primary: string, secondary: string, size = 1): Extra => (s, f) =>
  both((side, tag) => {
    const joint = `wing${tag}` as const;
    const baby = f.stage === "baby";
    const y = baby ? 0.56 : f.body.p[1] + f.body.r[1] * 0.34;
    const z = baby ? -f.head.r[2] * 0.78 : -f.body.r[2] * 0.8;
    const x0 = side * 0.14;
    const k = size * (baby ? 0.64 : 1);
    s.pivot(joint, [x0, y, z]);
    for (let i = 0; i < 4; i += 1) {
      const a = 0.55 - i * 0.36;
      const len = (0.48 - i * 0.06) * k;
      s.blob(
        joint,
        i % 2 ? secondary : primary,
        [x0 + side * Math.cos(a) * len * 0.85, y + Math.sin(a) * len * 0.85, z - 0.04 - i * 0.015],
        [len * 0.58, 0.13 * k, 0.032],
        { rot: [0, 0, side * a], taper: -0.4 }
      );
    }
    for (let i = 0; i < 3; i += 1) {
      const a = 0.3 - i * 0.34;
      const len = (0.34 - i * 0.04) * k;
      s.blob(
        joint,
        secondary,
        [x0 + side * Math.cos(a) * len * 0.62, y + Math.sin(a) * len * 0.58, z + 0.01],
        [len * 0.5, 0.1 * k, 0.028],
        { rot: [0, 0, side * a], taper: -0.35 }
      );
    }
  });

const dragonTail = (color: string, tip: string, size = 1, kind: "arrow" | "club" | "flame" | "cloud" | "whip" = "arrow"): Extra => (s, f) => {
  const baby = f.stage === "baby";
  const y = baby ? 0.38 : f.body.p[1] - 0.18;
  const z = baby ? -0.34 : -0.3;
  const k = size * (baby ? 0.72 : 1);
  s.pivot("tail", [0, y, z]);
  const pts: V3[] =
    kind === "cloud"
      ? [
          [0, y, z + 0.04],
          [0.24 * k, y + 0.08 * k, z - 0.28 * k],
          [0.54 * k, y + 0.22 * k, z - 0.2 * k],
          [0.74 * k, y + 0.48 * k, z - 0.06 * k],
          [0.92 * k, y + 0.62 * k, z + 0.04],
        ]
      : [
          [0, y, z + 0.05],
          [0.24 * k, y - 0.08 * k, z - 0.26 * k],
          [0.58 * k, y - 0.04 * k, z - 0.18 * k],
          [0.84 * k, y + 0.18 * k, z],
        ];
  s.tube("tail", color, pts, (kind === "club" ? 0.18 : 0.15) * k, (kind === "whip" ? 0.032 : 0.052) * k);
  const end = pts[pts.length - 1];
  if (kind === "flame") {
    flamePlume(s, "tail", tip, "#ffd166", "#fff8cc", [end[0] + 0.04 * k, end[1] + 0.14 * k, end[2]], 1.05 * k, [0, 0, -0.35]);
  } else if (kind === "club") {
    s.blob("tail", tip, [end[0] + 0.06 * k, end[1] + 0.08 * k, end[2]], [0.16 * k, 0.18 * k, 0.15 * k]);
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2;
      s.blob("tail", "#e2e8f0", [end[0] + 0.06 * k + Math.cos(a) * 0.14 * k, end[1] + 0.08 * k + Math.sin(a) * 0.14 * k, end[2]], [0.045 * k, 0.085 * k, 0.045 * k], { rot: [0, 0, a - Math.PI / 2], taper: 0.85 });
    }
  } else if (kind === "cloud") {
    for (const [dx, dy, r] of [[0, 0.06, 0.14], [0.1, 0.02, 0.11], [-0.08, 0.1, 0.11], [0.04, 0.16, 0.1]]) {
      s.blob("tail", tip, [end[0] + dx * k, end[1] + dy * k, end[2]], [r * k, r * k, r * 0.9 * k]);
    }
  } else if (kind === "whip") {
    s.blob("tail", tip, [end[0] + 0.06 * k, end[1] + 0.12 * k, end[2]], [0.09 * k, 0.22 * k, 0.032], { rot: [0, 0, -0.55], taper: 0.88 });
    s.blob("tail", color, [end[0] - 0.04 * k, end[1] + 0.04 * k, end[2]], [0.06 * k, 0.12 * k, 0.028], { rot: [0, 0, 0.45], taper: 0.85 });
  } else {
    s.blob("tail", tip, [end[0] + 0.05 * k, end[1] + 0.1 * k, end[2] + 0.02], [0.11 * k, 0.16 * k, 0.042], { rot: [0, 0, -0.4], taper: 0.85 });
  }
};

/** Alas de mariposa ornamentadas (opcional: colas de golondrina). */
const butterflyWings = (upper: string, lower: string, rim: string, spot: string, size = 1, swallowtail = false): Extra => (s, f) =>
  both((side, tag) => {
    const joint = `wing${tag}` as const;
    const baby = f.stage === "baby";
    const y = baby ? 0.56 : f.body.p[1] + f.body.r[1] * 0.34;
    const z = baby ? -f.head.r[2] * 0.8 : -f.body.r[2] * 0.84;
    const k = size * (baby ? 0.72 : 1);
    s.pivot(joint, [side * 0.14, y, z]);
    s.blob(joint, rim, [side * 0.44 * k, y + 0.24 * k, z - 0.055], [0.39 * k, 0.27 * k, 0.024], { rot: [0, 0, side * 0.44], taper: -0.25 });
    s.blob(joint, upper, [side * 0.42 * k, y + 0.23 * k, z - 0.036], [0.34 * k, 0.22 * k, 0.028], { rot: [0, 0, side * 0.44], taper: -0.22 });
    s.blob(joint, spot, [side * 0.54 * k, y + 0.31 * k, z - 0.015], [0.095 * k, 0.08 * k, 0.018]);
    s.blob(joint, rim, [side * 0.32 * k, y - 0.11 * k, z - 0.06], [0.27 * k, 0.19 * k, 0.022], { rot: [0, 0, -side * 0.36], taper: -0.25 });
    s.blob(joint, lower, [side * 0.31 * k, y - 0.1 * k, z - 0.042], [0.23 * k, 0.155 * k, 0.026], { rot: [0, 0, -side * 0.36], taper: -0.22 });
    if (swallowtail) {
      s.blob(joint, rim, [side * 0.44 * k, y - 0.3 * k, z - 0.05], [0.055 * k, 0.2 * k, 0.022], { rot: [0, 0, -side * 0.55], taper: 0.78 });
    }
  });

/** Alas finas de libélula (4 láminas iridiscentes). */
const dragonflyWings = (color: string, tip: string, size = 1): Extra => (s, f) =>
  both((side, tag) => {
    const joint = `wing${tag}` as const;
    const baby = f.stage === "baby";
    const y = baby ? 0.56 : f.body.p[1] + f.body.r[1] * 0.36;
    const z = baby ? -f.head.r[2] * 0.78 : -f.body.r[2] * 0.82;
    const k = size * (baby ? 0.72 : 1);
    s.pivot(joint, [side * 0.12, y, z]);
    s.blob(joint, color, [side * 0.46 * k, y + 0.14 * k, z - 0.035], [0.42 * k, 0.085 * k, 0.02], { rot: [0, 0, side * 0.24], taper: -0.35 });
    s.blob(joint, tip, [side * 0.76 * k, y + 0.21 * k, z - 0.028], [0.11 * k, 0.065 * k, 0.018], { rot: [0, 0, side * 0.24] });
    s.blob(joint, color, [side * 0.38 * k, y - 0.04 * k, z - 0.05], [0.34 * k, 0.072 * k, 0.018], { rot: [0, 0, -side * 0.16], taper: -0.35 });
  });

/** Alas redondeadas de polilla lunar o hada de bosque. */
const mothWings = (upper: string, lower: string, accent: string, size = 1, trailing = false): Extra => (s, f) =>
  both((side, tag) => {
    const joint = `wing${tag}` as const;
    const baby = f.stage === "baby";
    const y = baby ? 0.54 : f.body.p[1] + f.body.r[1] * 0.32;
    const z = baby ? -f.head.r[2] * 0.8 : -f.body.r[2] * 0.84;
    const k = size * (baby ? 0.72 : 1);
    s.pivot(joint, [side * 0.14, y, z]);
    s.blob(joint, upper, [side * 0.4 * k, y + 0.12 * k, z - 0.04], [0.34 * k, 0.26 * k, 0.028], { rot: [0, 0, side * 0.2], taper: -0.1 });
    s.blob(joint, lower, [side * 0.3 * k, y - 0.14 * k, z - 0.05], [0.24 * k, 0.2 * k, 0.024], { rot: [0, 0, -side * 0.22] });
    s.blob(joint, accent, [side * 0.46 * k, y + 0.12 * k, z - 0.018], [0.08 * k, 0.08 * k, 0.016]);
    if (trailing) {
      s.tube(joint, lower, [[side * 0.32 * k, y - 0.26 * k, z - 0.04], [side * 0.38 * k, y - 0.48 * k, z - 0.08], [side * 0.28 * k, y - 0.62 * k, z - 0.06]], 0.04 * k, 0.014 * k);
    }
  });

/** Falda de pétalos en capas, siempre elevada sobre el suelo. */
const petalSkirt = (outer: string, inner: string, layers = 1): Extra => (s, f) => {
  if (f.stage === "baby") return;
  const r = f.body.r[0];
  const y = Math.max(0.28, f.body.p[1] - f.body.r[1] * 0.34);
  for (let l = 0; l < layers; l += 1) {
    const n = l === 0 ? 8 : 7;
    const rad = r * (0.98 + l * 0.12);
    const ly = Math.max(0.22, y - l * 0.08);
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + l * 0.45;
      s.blob(
        "body",
        (i + l) % 2 ? inner : outer,
        [Math.sin(a) * rad, ly, Math.cos(a) * rad],
        [0.16 + l * 0.02, 0.14, 0.055],
        { rot: [Math.cos(a) * 0.45, a, 0.2], taper: -0.4 }
      );
    }
  }
};

/** Varita mágica en la mano derecha cuando hay brazos. */
const magicWand = (shaft: string, head: string, accent: string, kind: "star" | "daisy" | "drop" | "orb" = "star"): Extra => (s, f) => {
  if (!f.armLength) return;
  const [sx, sy, sz] = f.shoulder;
  const open = 0.58;
  const hx = sx + Math.sin(open) * f.armLength + 0.06;
  const hy = sy - Math.cos(open) * f.armLength + 0.04;
  const hz = sz + 0.12;
  s.solid("armR", shaft, new THREE.CylinderGeometry(0.022, 0.028, 0.56, 8), [hx + 0.06, hy + 0.24, hz], [0.1, 0, -0.22]);
  const topP: V3 = [hx + 0.12, hy + 0.52, hz + 0.02];
  if (kind === "star") {
    star(s, "armR", head, topP, 0.115, [0, 0, -0.2]);
    s.blob("armR", accent, [topP[0], topP[1], topP[2] + 0.02], [0.045, 0.045, 0.03]);
  } else if (kind === "daisy") {
    s.blob("armR", accent, topP, [0.065, 0.065, 0.05]);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      s.blob("armR", head, [topP[0] + Math.cos(a) * 0.09, topP[1] + Math.sin(a) * 0.09, topP[2]], [0.052, 0.034, 0.025], { rot: [0, 0, a] });
    }
  } else if (kind === "drop") {
    s.blob("armR", head, topP, [0.08, 0.12, 0.08], { taper: 0.78 });
    s.solid("armR", accent, new THREE.TorusGeometry(0.095, 0.016, 8, 20), topP, [0.2, 0.3, 0]);
  } else {
    s.blob("armR", head, topP, [0.09, 0.09, 0.09]);
    s.solid("armR", accent, new THREE.TorusGeometry(0.125, 0.015, 8, 20), topP, [Math.PI / 2 - 0.35, 0, 0]);
  }
};

/** Cinta marcial en la frente con nudo detrás. */
const headband = (color: string): Extra => (s, f) => {
  const y = f.head.p[1] + f.head.r[1] * 0.44;
  s.solid("head", color, new THREE.TorusGeometry(f.head.r[0] * 0.92, 0.055, 10, 32), [0, y, f.head.p[2]], [Math.PI / 2, 0, 0]);
  both((side) =>
    s.blob("head", color, [side * 0.09, y - 0.08, f.head.p[2] - f.head.r[2] * 0.98], [0.055, 0.16, 0.028], {
      rot: [0.35, 0, side * 0.35],
      square: 3,
    })
  );
};

/** Cinturón de dojo o campeón. */
const belt = (color: string, buckle?: string): Extra => (s, f) => {
  const y = f.body.p[1] - f.body.r[1] * 0.28;
  s.solid("body", color, new THREE.TorusGeometry(f.body.r[0] * 0.94, 0.06, 10, 32), [0, y, f.body.p[2]], [Math.PI / 2, 0, 0]);
  if (buckle) s.blob("body", buckle, [0, y, f.body.r[2] * 0.98], [0.11, 0.08, 0.035], { square: 3 });
};

/** Guantes de boxeo en las manos (solo en etapas con brazos). */
const boxingGloves = (color: string): Extra => (s, f) => {
  if (!f.armLength) return;
  both((side, tag) => {
    const [sx, sy, sz] = f.shoulder;
    const open = 0.62;
    const c: V3 = [
      side * (sx + Math.sin(open) * f.armLength),
      sy - Math.cos(open) * f.armLength,
      sz + 0.06,
    ];
    s.blob(`arm${tag}` as const, color, c, [f.armRadius * 1.65, f.armRadius * 1.55, f.armRadius * 1.55]);
  });
};

/** Antifaz de luchador en la cara. */
const luchadorMask = (color: string, accent: string): Extra => (s, f) => {
  both((side) => s.patch("head", color, f.head, [side * 0.45, 0.06], [0.32, 0.22], { lift: 0.015 }));
  s.patch("head", accent, f.head, [0, 0.6], [0.09, 0.36], { lift: 0.016, point: 0.5 });
};

/** Faldón espectral acampanado, seguro sobre el suelo en todas las etapas. */
const ghostSkirt = (color: string, dark: string, flare = 1): Extra => (s, f) => {
  const baby = f.stage === "baby";
  const host = baby ? f.head : f.body;
  const ry = baby ? 0.085 : 0.13;
  const y = baby ? 0.19 : Math.max(0.24, f.body.p[1] - f.body.r[1] * 0.42);
  const n = 9;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const wave = (i % 2 ? 0.02 : -0.02);
    s.blob(
      baby ? "head" : "body",
      i % 2 ? dark : color,
      [Math.sin(a) * host.r[0] * (0.64 + 0.08 * flare), y + wave, Math.cos(a) * host.r[2] * (0.64 + 0.08 * flare)],
      [0.145 * flare, ry, 0.135 * flare],
      { taper: -0.5 }
    );
  }
  s.pivot("tail", [0, y, -host.r[2] * 0.52]);
  s.blob("tail", color, [0.16, y + 0.04, -host.r[2] * 0.82], [0.13, 0.095, 0.16], { taper: 0.62 });
};

/** Mecha oscura + llama de 3 capas sobre la cabeza. */
const flameTop = (outer: string, mid: string, inner: string): Extra => (s, f) => {
  const y = top(f) + 0.06;
  s.solid("hat", "#35303d", new THREE.CylinderGeometry(0.018, 0.024, 0.08, 8), [0, y + 0.03, 0]);
  flamePlume(s, "hat", outer, mid, inner, [0, y + 0.17, 0], 1.05);
};

// ── Especies ──────────────────────────────────────────────

export const LOOKS: Record<string, Look> = {
  // Clásicas
  pipo: {
    main: "#ffdb75", dark: "#f2b84b", light: "#fff3cf", pink: "#ff9b85",
    extra: (s, f) => {
      s.pivot("earR", [0, top(f) - 0.02, 0]);
      s.tube("earR", "#6fbf5a", [[0, top(f) - 0.04, 0], [0.01, top(f) + 0.08, 0], [0.03, top(f) + 0.18, 0]], 0.03, 0.025);
      leaf(s, "earR", "#7ed36a", [0.13, top(f) + 0.24, 0], 0.85, [0.2, 0, -1.05]);
      leaf(s, "earR", "#94e27c", [-0.07, top(f) + 0.26, 0], 0.85, [0.2, 0, 0.95]);
    },
  },
  lumi: {
    main: "#ffe45e", dark: "#f5b921", light: "#fffbe0", pink: "#ff8cb8", hand: "#fff3a6",
    extra: (s, f) => {
      both((side, tag) => {
        s.pivot(`ear${tag}`, [side * 0.24, top(f) - 0.08, 0]);
        s.tube(`ear${tag}`, "#f5b921", [[side * 0.22, top(f) - 0.08, 0], [side * 0.3, top(f) + 0.12, 0], [side * 0.42, top(f) + 0.24, 0.02]], 0.028, 0.022);
        star(s, `ear${tag}`, "#ffc21f", [side * 0.46, top(f) + 0.33, 0], 0.11, [0, 0, side * -0.3]);
      });
      star(s, "body", "#ffc21f", [0, f.body.p[1] - 0.02, f.body.r[2] * 1.02], 0.11);
    },
  },
  moko: {
    main: "#8fe0c6", dark: "#4fb399", light: "#ffffff", pink: "#ff9bb5", ears: "nub", earSize: 1.35, tail: "puff", chub: 1.22, hand: "#5fc4aa",
    extra: all(hairPuffs("#ffffff")),
  },
  grum: {
    main: "#a987f0", dark: "#6b4fb8", light: "#e6dcff", pink: "#ff7aa2", hand: "#7e62c7", ears: "pointy", earSize: 0.8, tail: "cat", tailTip: "#6b4fb8",
    extra: (s, f) => {
      both((side) => {
        s.blob("head", "#ffe9b8", [side * 0.2, top(f) + 0.05, 0.08], [0.065, 0.16, 0.065], { rot: [0.1, 0, -side * 0.35], taper: 0.85 });
        // Ceño fruncido y colmillos
        s.patch("head", "#4b3392", f.head, [side * 0.42, 0.42], [0.2, 0.05], { roll: side * 0.42 });
        s.blob("head", "#ffffff", [side * 0.09, f.head.p[1] - 0.2, f.head.p[2] + f.head.r[2] * 0.94], [0.028, 0.045, 0.02], { taper: 0.8 });
      });
      s.blob("tail", "#6b4fb8", [0.68, f.body.p[1] + 0.56, -0.32], [0.12, 0.14, 0.05], { taper: 0.85 });
    },
  },
  chispa: {
    main: "#ffb03b", dark: "#f27a1a", light: "#fff3d6", pink: "#ff5c6c", ears: "pointy", earSize: 1.15, earColor: "#ffb03b", hand: "#f27a1a", muzzle: "cat", nose: "#d9432f",
    extra: all(tuft("#f27a1a", 3, 1.1), scarf("#ff4d5e"), (s, f) => {
      const y = f.body.p[1] - 0.12;
      s.pivot("tail", [0, y, -0.28]);
      // Cola de rayo
      const z = -0.36;
      s.blob("tail", "#ffd93b", [0.24, y + 0.08, z], [0.075, 0.26, 0.05], { rot: [0, 0, -1.1], square: 5 });
      s.blob("tail", "#ffd93b", [0.44, y + 0.32, z], [0.08, 0.22, 0.05], { rot: [0, 0, 0.35], square: 5 });
      s.blob("tail", "#ffd93b", [0.62, y + 0.58, z], [0.13, 0.27, 0.05], { rot: [0, 0, -0.75], square: 4, taper: 0.55 });
    }),
  },
  nubea: {
    main: "#a9ddf7", dark: "#6fb4dc", light: "#ffffff", pink: "#ffb3c6", feet: "none", hand: "#ffffff", arms: "paw", ears: "none",
    extra: all(hairPuffs("#ffffff"), cloudPuffs("#ffffff"), wisp("#d9f1ff", "#ffffff"), (s, f) => s.blob("hat", "#ffd9e6", [0.34, top(f) + 0.12, 0.2], [0.07, 0.07, 0.05])),
  },
  bubu: {
    main: "#ff9fcb", dark: "#e0609f", light: "#fff0f7", pink: "#ff5fa2", ears: "round", earSize: 0.95, chub: 1.38, tail: "stub", muzzle: "cat", nose: "#d9508f", hand: "#ffc4e0",
    extra: (s, f) => {
      // Lazo de caramelo y piruleta
      both((side) => s.blob("hat", "#ffd23f", [side * 0.15 + 0.3, top(f) - 0.04, 0.2], [0.13, 0.1, 0.05], { rot: [0, 0, side * 0.3 - 0.35] }));
      s.blob("hat", "#ff7a59", [0.3, top(f) - 0.04, 0.24], [0.05, 0.05, 0.045]);
      const [x, y] = [0.33 * 1.38 + 0.27, 0.52];
      s.solid("armR", "#ffffff", new THREE.CylinderGeometry(0.02, 0.02, 0.46, 8), [x + 0.02, y + 0.12, 0.2]);
      s.solid("armR", "#ff5c8a", new THREE.CylinderGeometry(0.15, 0.15, 0.07, 28), [x + 0.02, y + 0.42, 0.2], [Math.PI / 2, 0, 0]);
      s.solid("armR", "#ffffff", new THREE.TorusGeometry(0.085, 0.018, 8, 28), [x + 0.02, y + 0.42, 0.24]);
    },
  },
  umbra: {
    main: "#5b63b8", dark: "#343b82", light: "#c6ceff", pink: "#8ef6e4", feet: "none", hand: "#8ef6e4", ears: "cat", eye: { rim: "#f1f3ff" },
    extra: all(wisp("#4a529f", "#343b82"), (s, f) => {
      // Sombrero de aprendiz
      const y = top(f) - 0.07;
      s.solid("hat", "#2b2f66", new THREE.CylinderGeometry(0.5, 0.54, 0.05, 36), [0.03, y, 0], [0.04, 0, -0.1]);
      s.blob("hat", "#2b2f66", [0.06, y + 0.3, 0], [0.31, 0.36, 0.31], { taper: 0.88, bend: [0.24, -0.06], rot: [0, 0, -0.1] });
      s.solid("hat", "#8ef6e4", new THREE.TorusGeometry(0.29, 0.035, 10, 32), [0.04, y + 0.07, 0], [Math.PI / 2, 0.1, 0]);
      star(s, "hat", "#ffe07a", [0.05, y + 0.22, 0.26], 0.075, [-0.35, 0, 0]);
    }),
  },
  drako: {
    main: "#3fcdb8", dark: "#1f8f80", light: "#fff0c2", pink: "#ff9f8a", hand: "#2fae9b", chub: 1.02,
    muzzle: "dog", nose: "#1f8f80",
    extra: all(backWings("#ffd166", "#e8a92c", 1.25), spikesOnBack("#ffc23d"), (s, f) => {
      both((side) => s.blob("head", "#ffd98a", [side * 0.3, top(f) + 0.12, -0.04], [0.08, 0.27, 0.08], { rot: [-0.35, 0, -side * 0.32], taper: 0.85, bend: [0, -0.06] }));
      for (const e of [0.35, 0.05, -0.25, -0.55]) s.patch("body", "#f2cf86", f.body, [0, e], [0.42, 0.028], { lift: 0.05 });
      const y = 0.42;
      s.pivot("tail", [0, y, -0.32]);
      s.tube("tail", "#3fcdb8", [[0, y, -0.25], [0.3, y - 0.14, -0.55], [0.72, y - 0.12, -0.42], [1.0, y + 0.16, -0.2]], 0.21, 0.06);
      s.blob("tail", "#ffc23d", [1.05, y + 0.3, -0.16], [0.13, 0.17, 0.05], { rot: [0, 0, -0.4], taper: 0.8 });
    }),
  },
  ignis: {
    main: "#ff7a3d", dark: "#7a2f1d", light: "#fff3dd", pink: "#ffb199", hand: "#7a2f1d", ears: "pointy", earSize: 1.1, muzzle: "dog", nose: "#3a1a14",
    extra: all(mask("#fff3dd", 0), ruff("#fff3dd", 1.05), (s, f) => {
      const y = f.body.p[1] - 0.2;
      s.pivot("tail", [0, y, -0.36]);
      // Cola de llama
      s.blob("tail", "#ff7a3d", [0.38, y + 0.16, -0.5], [0.2, 0.4, 0.2], { rot: [0, 0, -0.95] });
      s.blob("tail", "#ff7a3d", [0.76, y + 0.66, -0.46], [0.29, 0.52, 0.25], { rot: [0, 0, -0.1], taper: 0.5 });
      s.blob("tail", "#ffb52e", [0.72, y + 0.98, -0.44], [0.21, 0.46, 0.22], { rot: [0, 0, 0.12], taper: 0.85, bend: [-0.12, 0] });
      s.blob("tail", "#ffe45e", [0.86, y + 0.82, -0.28], [0.12, 0.34, 0.11], { taper: 0.85 });
    }),
  },
  axol: {
    main: "#ffa3cd", dark: "#e0609a", light: "#fff0f7", pink: "#ff6fae", hand: "#ff8abf", ears: "none", eye: { spread: 0.66, size: 0.86 }, headSize: 1.08, chub: 0.86,
    extra: (s, f) => {
      // Branquias plumosas
      both((side, tag) => {
        s.pivot(`ear${tag}`, [side * f.head.r[0] * 0.85, f.head.p[1] + 0.1, -0.05]);
        for (const [a, len] of [[0.95, 0.4], [0.35, 0.44], [-0.25, 0.36]]) {
          const base: V3 = [side * f.head.r[0] * 0.82, f.head.p[1] + 0.12 + a * 0.18, -0.06];
          const end: V3 = [base[0] + side * Math.cos(a) * len, base[1] + Math.sin(a) * len, -0.1];
          s.tube(`ear${tag}`, "#e0609a", [base, [(base[0] + end[0]) / 2, (base[1] + end[1]) / 2 + 0.03, -0.08], end], 0.05, 0.03);
          for (let i = 1; i < 6; i += 1) {
            const t = i / 5.4;
            for (const n of [-1, 1])
              s.blob(`ear${tag}`, "#ff6fae", [base[0] + (end[0] - base[0]) * t - Math.sin(a) * n * 0.055 * side, base[1] + (end[1] - base[1]) * t + Math.cos(a) * n * 0.055 + 0.015, -0.085], [0.028, 0.062, 0.024], { rot: [0, 0, side * (a - 0.5 * n)] });
          }
        }
      });
      for (const [a, e] of [[-0.25, 0.75], [0.1, 0.9], [0.4, 0.7]]) s.patch("head", "#72efdd", f.head, [a, e], [0.06, 0.05]);
      const y = 0.46;
      s.pivot("tail", [0, y, -0.28]);
      s.tube("tail", "#ffa3cd", [[0, y, -0.2], [0.3, y - 0.12, -0.45], [0.7, y + 0.02, -0.35], [0.95, y + 0.3, -0.2]], 0.17, 0.04);
      s.blob("tail", "#72efdd", [0.72, y + 0.12, -0.33], [0.4, 0.17, 0.03], { rot: [0, 0.2, 0.62] });
    },
  },
  nimbo: {
    main: "#d3e4fb", dark: "#93b3de", light: "#ffffff", pink: "#ff9ebb", ears: "cat", earSize: 1.05, muzzle: "cat", nose: "#ff86ab", hand: "#ffffff",
    extra: all(ruff("#ffffff", 1.25), cloudPuffs("#ffffff"), stripes("#93b3de", false), (s, f) => {
      const y = f.body.p[1] - 0.15;
      s.pivot("tail", [0, y, -0.35]);
      for (const [x, h, r] of [[0.28, 0.02, 0.17], [0.52, 0.16, 0.21], [0.7, 0.42, 0.24], [0.72, 0.74, 0.27], [0.6, 1.02, 0.21]]) s.blob("tail", "#ffffff", [x, y + h, -0.46], [r, r, r * 0.9]);
    }),
  },
  buhos: {
    main: "#5f82b8", dark: "#36517f", light: "#fff1cf", pink: "#f7a98f", arms: "wing", feet: "bird", foot: "#f2a93b", ears: "none", beak: { color: "#f2a93b", kind: "hook" }, tail: "bird", chub: 1.12, eye: { size: 1.28, spread: 0.43 }, blush: false,
    extra: all(facialDiscs("#fff1cf"), (s, f) => {
      both((side, tag) => {
        s.pivot(`ear${tag}`, [side * 0.36, top(f) - 0.14, 0]);
        s.blob(`ear${tag}`, "#36517f", [side * 0.43, top(f) + 0.02, 0.02], [0.12, 0.26, 0.08], { rot: [0, 0, -side * 0.6], taper: 0.85 });
        s.patch("head", "#36517f", f.head, [side * 0.42, 0.62], [0.36, 0.09], { roll: side * -0.32, lift: 0.05 });
      });
      for (let r = 0; r < 3; r += 1)
        for (let i = 0; i <= r + 1; i += 1) s.patch("body", "#c9a45c", f.body, [(i - (r + 1) / 2) * 0.34, 0.2 - r * 0.32], [0.085, 0.07], { lift: 0.055, point: 0.6, roll: Math.PI });
    }),
  },
  slime_rey: {
    main: "#5fd977", dark: "#2f9e46", light: "#c9f7cf", pink: "#ff8fa3", feet: "none", ears: "none", belly: false, hand: "#5fd977", eye: { spread: 0.42 },
    extra: all(crown("#ffd23f", "#ff5c6c"), (s, f) => {
      // Es gelatina: un faldón en vez de piernas, y gotas alrededor.
      s.blob("body", "#5fd977", [0, 0.64, 0], [0.86, 0.66, 0.72], { taper: 0.42, square: 2.3 });
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        s.blob("body", i % 2 ? "#5fd977" : "#7fe692", [Math.sin(a) * 0.72, 0.13, Math.cos(a) * 0.6], [0.24, 0.13, 0.22]);
      }
      s.patch("head", "#eafff0", f.head, [-0.5, 0.72], [0.16, 0.09], { roll: 0.5 });
      s.patch("body", "#d9ffe2", { p: [0, 0.64, 0], r: [0.7, 0.62, 0.6] }, [-0.5, -0.05], [0.09, 0.14], { lift: 0.07 });
    }),
  },
  sombro: {
    main: "#c9ccff", dark: "#8b91ee", light: "#f5f6ff", pink: "#ff92d0", feet: "none", ears: "none", hand: "#f5f6ff",
    extra: all(wisp("#b7bbff", "#c9ccff"), (s, f) => {
      // Gorro de dormir
      const y = top(f) - 0.1;
      s.blob("hat", "#7c83e8", [0.02, y + 0.1, -0.03], [0.44, 0.24, 0.42], { taper: 0.25 });
      s.tube("hat", "#7c83e8", [[0.04, y + 0.2, -0.04], [0.3, y + 0.42, -0.06], [0.62, y + 0.28, 0], [0.74, y - 0.02, 0.06]], 0.24, 0.06);
      s.blob("hat", "#fff3c4", [0.76, y - 0.1, 0.08], [0.11, 0.11, 0.11]);
      s.solid("hat", "#ffffff", new THREE.TorusGeometry(0.43, 0.07, 12, 36), [0.01, y - 0.01, -0.01], [Math.PI / 2, 0.05, 0]);
    }),
  },
  mapache: {
    main: "#a5978c", dark: "#4a3f3a", light: "#f3e6d2", pink: "#e8a598", hand: "#4a3f3a", ears: "round", earSize: 0.85, muzzle: "dog", nose: "#2b2226", eye: { rim: "#fffaf0" }, chub: 1.08,
    extra: (s, f) => {
      both((side) => {
        s.patch("head", "#f3e6d2", f.head, [side * 0.52, 0.2], [0.42, 0.34], { roll: side * -0.4, lift: 0.006 });
        s.patch("head", "#4a3f3a", f.head, [side * 0.56, -0.02], [0.44, 0.27], { roll: side * -0.35, lift: 0.011 });
      });
      s.patch("head", "#4a3f3a", f.head, [0, 0.5], [0.07, 0.34], { point: 0.5 });
      const y = f.body.p[1] - 0.2;
      s.pivot("tail", [0, y, -0.36]);
      s.tube("tail", (t) => (Math.floor(t * 8) % 2 ? "#4a3f3a" : "#a5978c"), [[0, y, -0.3], [0.4, y - 0.02, -0.55], [0.78, y + 0.3, -0.45], [0.84, y + 0.8, -0.35]], 0.17, 0.2);
    },
  },

  // Aves
  pollito: { main: "#ffe066", dark: "#f5b82e", light: "#fff6c9", pink: "#ff9d8a", feet: "bird", foot: "#ff922b", beak: { color: "#ff922b", kind: "cone" }, extra: all(tuft("#ffd23f", 3, 0.8), (s, f) => both((side, tag) => { s.pivot(`arm${tag}`, [side * 0.58, 0.62, 0]); s.blob(`arm${tag}`, "#f9ca3f", [side * 0.65, 0.53, 0], [0.07, 0.16, 0.15], { rot: [0, 0, side * 0.5] }); })) },
  pato: { main: "#ffd93b", dark: "#f2b01e", light: "#fff3b8", pink: "#ff9d8a", arms: "wing", hand: "#f2b01e", feet: "web", foot: "#ff7a2f", beak: { color: "#ff7a2f", kind: "bill" }, tail: "bird", chub: 1.12, extra: all(tuft("#f2b01e", 2, 0.9), scarf("#4db5f0")) },
  polluelo: { main: "#f0ab66", dark: "#c96a22", light: "#fff0dc", pink: "#ff8787", arms: "wing", feet: "bird", foot: "#f2801e", beak: { color: "#f2801e", kind: "cone" }, tail: "bird", extra: all(tuft("#c96a22", 5, 1.25), (s, f) => { for (const [a, e] of [[-0.9, 0.5], [0.95, 0.35], [-0.2, 0.75]]) s.patch("head", "#c96a22", f.head, [a, e], [0.11, 0.08], { roll: 0.5 }); }) },
  halcon: {
    main: "#8f6b48", dark: "#54351f", light: "#f7ead6", pink: "#e8a07a", arms: "wing", feet: "bird", foot: "#ffc23d", beak: { color: "#ffc23d", kind: "hook" }, tail: "bird", blush: false, chub: 1.05,
    extra: all(tuft("#54351f", 4, 1.15), (s, f) => {
      both((side) => {
        s.patch("head", "#f7ead6", f.head, [side * 0.5, -0.2], [0.46, 0.42], { lift: 0.007 });
        s.patch("head", "#54351f", f.head, [side * 0.42, 0.4], [0.32, 0.07], { roll: side * 0.35, lift: 0.045 });
        s.patch("head", "#54351f", f.head, [side * 0.66, -0.32], [0.06, 0.26], { point: 0.6, roll: Math.PI });
      });
      for (let r = 0; r < 3; r += 1) for (let i = 0; i <= r + 1; i += 1) s.patch("body", "#a9825c", f.body, [(i - (r + 1) / 2) * 0.36, 0.25 - r * 0.34], [0.05, 0.09], { lift: 0.055, point: 0.7, roll: Math.PI });
    }),
  },
  gallina: { main: "#fffaf0", dark: "#e3d2ae", light: "#fff3da", pink: "#ff9ebb", arms: "wing", hand: "#eadbb9", feet: "bird", foot: "#ff9f43", beak: { color: "#ff9f43", kind: "cone" }, chub: 1.42, extra: all(comb("#f0445c", 0.85), (s, f) => { s.pivot("tail", [0, 0.72, -0.3]); for (const a of [-0.6, -0.2, 0.2, 0.6]) s.blob("tail", a * a > 0.1 ? "#e3d2ae" : "#fffaf0", [Math.sin(a) * 0.34, 0.95, -0.42], [0.12, 0.34, 0.07], { rot: [-0.55, 0, -a], taper: -0.2 }); }) },
  gallo_rey: {
    main: "#f28a2e", dark: "#a83c12", light: "#ffd98a", pink: "#ff8f8f", arms: "wing", hand: "#c4501a", feet: "bird", foot: "#ffc23d", beak: { color: "#ffc23d", kind: "cone" }, blush: false,
    extra: all(comb("#ee2f4a", 1.45), ruff("#ffc23d", 1.35), (s, f) => {
      const y = f.body.p[1];
      s.pivot("tail", [0, y, -0.38]);
      ["#146b62", "#1f9c8a", "#e0452f", "#1f9c8a", "#146b62"].forEach((c, i) => {
        const x = (i - 2) * 0.24;
        s.tube("tail", c, [[x * 0.2, y, -0.34], [x * 0.9, y + 0.55, -0.62], [x * 1.9, y + 1.0, -0.6], [x * 2.9, y + 0.85 - Math.abs(x) * 0.5, -0.5]], 0.12, 0.05);
      });
    }),
  },
  pavo_real: {
    main: "#1fa8c4", dark: "#13667f", light: "#4dd6c8", pink: "#7ee0d2", arms: "wing", hand: "#13667f", feet: "bird", foot: "#d9a441", beak: { color: "#ffd166", kind: "cone" }, chub: 0.88, headSize: 0.92, blush: false, eye: { rim: "#ffffff" },
    extra: (s, f) => {
      for (const a of [-0.35, 0, 0.35]) {
        const e: V3 = [Math.sin(a) * 0.36, top(f) + 0.26, -0.02];
        s.tube("hat", "#13667f", [[Math.sin(a) * 0.08, top(f) - 0.04, 0], [Math.sin(a) * 0.22, top(f) + 0.12, 0], e], 0.018, 0.014);
        s.blob("hat", "#ffd166", e, [0.05, 0.06, 0.04]);
      }
      // Abanico con ocelos
      const [cy, z] = [0.72, -0.44];
      s.pivot("tail", [0, cy, z]);
      for (const [n, R, off] of [[11, 1.18, 0], [10, 0.88, 0.5]] as const)
        for (let i = 0; i < n; i += 1) {
          const a = ((i + off) / (n - 1 + off * 2) - 0.5) * 3.35;
          const lay = R > 1 ? -0.06 : 0;
          const dir: V3 = [Math.sin(a), Math.cos(a), 0];
          s.blob("tail", R > 1 ? "#2aa678" : "#37c48c", [dir[0] * R * 0.58, cy + dir[1] * R * 0.58, z + lay], [0.15, R * 0.52, 0.03], { rot: [0, 0, -a], taper: -0.7 });
          for (const [c, r, up] of [["#ffd166", 0.115, 0.02], ["#2f6fe0", 0.08, 0.035], ["#13224f", 0.045, 0.05]] as const)
            s.blob("tail", c, [dir[0] * R * 0.9, cy + dir[1] * R * 0.9, z + lay + up], [r, r * 1.15, 0.02], { rot: [0, 0, -a] });
        }
    },
  },
  pinguino: {
    main: "#3b4560", dark: "#252c42", light: "#ffffff", pink: "#ff9ebb", arms: "flipper", hand: "#2c3550", feet: "web", foot: "#ff9f43", beak: { color: "#ff9f43", kind: "cone" }, tail: "stub", chub: 1.18,
    extra: all(scarf("#ff5c6c"), (s, f) => {
      both((side) => s.patch("head", "#ffffff", f.head, [side * 0.38, -0.1], [0.42, 0.52], { lift: 0.008 }));
      s.patch("body", "#ffffff", f.body, [0, -0.1], [0.86, 0.98], { lift: 0.045 });
    }),
  },

  // Conejos
  gazapo: { main: "#ffe9ef", dark: "#f3b5c9", light: "#ffffff", ears: "rabbit", earSize: 0.85, tail: "puff", feet: "rabbit" },
  conejo_miel: { main: "#f3bd84", dark: "#cc8a4e", light: "#fff4e6", ears: "rabbit", tail: "puff", feet: "rabbit", muzzle: "rabbit", nose: "#ff7fa0", hand: "#fff4e6", extra: tuft("#fff4e6", 3, 0.8) },
  conejo_lop: { main: "#cbb8ff", dark: "#9775fa", light: "#fbf8ff", ears: "lop", earColor: "#a98cf5", tail: "puff", feet: "rabbit", muzzle: "rabbit", nose: "#ff7fa0", hand: "#fbf8ff", extra: all(tuft("#fbf8ff", 3, 1), (s, f) => both((side) => s.blob("body", "#ff8cb8", [side * 0.1, f.body.p[1] + f.body.r[1] * 0.78, f.body.r[2] * 0.86], [0.1, 0.075, 0.045], { rot: [0, 0, side * 0.35] }))) },
  liebre: { main: "#d99f6c", dark: "#7d4f2e", light: "#fff1de", ears: "rabbit", earSize: 1.28, tail: "puff", tailTip: "#7d4f2e", feet: "rabbit", muzzle: "rabbit", nose: "#e0567a", hand: "#7d4f2e", chub: 0.88, extra: all((s, f) => { s.solid("head", "#ff4d4d", new THREE.TorusGeometry(f.head.r[0] * 0.93, 0.055, 12, 44), [0, f.head.p[1] + 0.2, f.head.p[2]], [Math.PI / 2 - 0.12, 0, 0]); both((side, tag) => s.blob(`ear${tag}`, "#7d4f2e", [side * (0.36 * f.head.r[0] + 0.19), top(f) + 1.0, -0.12], [0.1, 0.16, 0.075], { rot: [-0.08, 0, -side * 0.16], taper: 0.3 })); }) },
  conejo_nieve: { main: "#f4f9ff", dark: "#bcd3f2", light: "#ffffff", pink: "#ffb3d1", ears: "rabbit", earSize: 0.95, tail: "puff", feet: "rabbit", muzzle: "rabbit", nose: "#ff8fb8", hand: "#cfe2fa", chub: 1.12, extra: all(ruff("#ffffff", 1.15), scarf("#5fb3f2"), (s, f) => { for (const [a, e] of [[0, 0.68], [-0.32, 0.82], [0.32, 0.82]]) s.patch("head", "#bfe0ff", f.head, [a, e], [0.055, 0.055]); }) },
  conejo_luna: {
    main: "#ddd2ff", dark: "#9c80f0", light: "#ffffff", ears: "rabbit", earSize: 1.12, earColor: "#cbbcff", tail: "puff", tailTip: "#fff0a8", feet: "rabbit", muzzle: "rabbit", nose: "#ff8fb8", hand: "#ffffff", eye: { color: "#3a2a7a" },
    extra: all(ruff("#ffffff", 1.15), (s, f) => {
      // Luna en la frente y aureola de estrellas a la espalda
      const moon = new THREE.Shape();
      moon.absarc(0, 0, 0.12, -1.2, 1.2 + Math.PI * 0.55, false);
      moon.absarc(0.055, 0.02, 0.09, 1.2 + Math.PI * 0.45, -1.0, true);
      s.solid("head", "#ffd23f", new THREE.ExtrudeGeometry(moon, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), [0, f.head.p[1] + 0.36, f.head.p[2] + f.head.r[2] * 0.78], [-0.75, 0, 2.4]);
      s.solid("body", "#ffe07a", new THREE.TorusGeometry(0.86, 0.028, 10, 72), [0, 1.42, -0.5]);
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 6 - 0.5) * 4;
        star(s, "body", "#ffd23f", [Math.sin(a) * 0.86, 1.42 + Math.cos(a) * 0.86, -0.52], i % 2 ? 0.08 : 0.115, [0, 0, -a]);
      }
    }),
  },
  conejo_zanahoria: {
    main: "#ffd09a", dark: "#d98f4a", light: "#fff6ea", ears: "rabbit", earSize: 1.02, tail: "puff", feet: "rabbit", muzzle: "rabbit", nose: "#f0607f", chub: 1.1, belly: false,
    extra: (s, f) => {
      // Gorro de chef, delantal y zanahoria
      for (const [x, y, z, r] of [[0, 0.3, 0, 0.22], [-0.17, 0.25, 0.04, 0.17], [0.17, 0.25, 0.04, 0.17], [0, 0.25, 0.15, 0.17], [0, 0.25, -0.14, 0.17]]) s.blob("hat", "#ffffff", [x, top(f) + y, z + 0.12], [r, r * 0.8, r]);
      s.solid("hat", "#ffffff", new THREE.CylinderGeometry(0.21, 0.21, 0.24, 28), [0, top(f) + 0.06, 0.12]);
      s.patch("body", "#ffffff", f.body, [0, -0.2], [0.78, 0.86], { lift: 0.05 });
      s.patch("body", "#ff8c42", f.body, [0, -0.35], [0.26, 0.17], { lift: 0.085 });
      const [x, y] = [0.42 * 1.1 + 0.36, 0.66];
      s.blob("armR", "#ff7f24", [x + 0.02, y + 0.02, 0.24], [0.12, 0.36, 0.12], { rot: [0, 0, 2.75], taper: 0.82 });
      for (const a of [-0.5, 0, 0.5]) leaf(s, "armR", "#51b84f", [x + 0.12 + a * 0.14, y + 0.44, 0.24], 0.85, [0, 0, -a - 0.3]);
    },
  },
  conejo_bosque: {
    main: "#b48860", dark: "#70492b", light: "#f3e5d0", ears: "rabbit", earSize: 1.2, tail: "puff", feet: "rabbit", muzzle: "rabbit", nose: "#c9586e", hand: "#70492b", chub: 0.94,
    extra: all(scarf("#4fae5a"), (s, f) => {
      // Corona de hojas y mochila
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        leaf(s, "head", i % 2 ? "#5cc265" : "#3f9a4a", [Math.sin(a) * f.head.r[0] * 0.8, f.head.p[1] + 0.33, f.head.p[2] + Math.cos(a) * f.head.r[2] * 0.8], 0.85, [Math.cos(a) * 0.5, a, 0.9]);
      }
      s.blob("body", "#8a5a34", [0, 0.88, -0.5], [0.32, 0.33, 0.19], { square: 3.2 });
      s.blob("body", "#a9713f", [0, 1.06, -0.55], [0.33, 0.14, 0.18], { square: 3 });
      for (const [a, e] of [[-0.95, 0.2], [0.95, 0.2], [-1.1, -0.1], [1.1, -0.1]]) s.patch("head", "#8f6440", f.head, [a, e], [0.07, 0.05]);
    }),
  },

  // Roedores
  ratoncito: { main: "#d3dce1", dark: "#90a4ae", light: "#ffffff", ears: "round", earSize: 1.25, tail: "mouse" },
  hamster: { main: "#f5bd78", dark: "#cf8a3f", light: "#fffaf0", ears: "nub", earSize: 1.3, tail: "stub", muzzle: "mouse", nose: "#ff7f96", hand: "#ffd9c2", chub: 1.42, headSize: 1.06, extra: (s, f) => both((side) => { s.blob("head", "#fffaf0", [side * 0.4, f.head.p[1] - 0.19, f.head.p[2] + 0.2], [0.27, 0.24, 0.28]); s.patch("head", "#ff9ebb", { p: [side * 0.4, f.head.p[1] - 0.19, f.head.p[2] + 0.2], r: [0.27, 0.24, 0.28] }, [side * 0.35, 0.1], [0.36, 0.26]); s.patch("head", "#cf8a3f", f.head, [side * 0.16, 1.0], [0.05, 0.26]); }) },
  raton_pillo: { main: "#93a0ae", dark: "#55626f", light: "#eef1f4", ears: "round", earSize: 1.42, tail: "mouse", muzzle: "mouse", nose: "#ff6f9c", hand: "#ffc2d2", chub: 0.95, extra: all(scarf("#e0453f"), (s, f) => { tuft("#55626f", 3, 0.9)(s, f); s.patch("head", "#55626f", f.head, [0.47, 0.05], [0.33, 0.4], { lift: 0.009 }); s.patch("head", "#eef1f4", f.head, [0.47, 0.04], [0.23, 0.3], { lift: 0.016 }); }) },
  ardilla: { main: "#dd6f4c", dark: "#96401f", light: "#fff2df", ears: "pointy", earSize: 0.92, tail: "bushy", tailTip: "#f6b45a", muzzle: "mouse", nose: "#5a2618", hand: "#96401f", extra: (s, f) => { both((side) => s.blob(`ear${side < 0 ? "L" : "R"}`, "#96401f", [side * 0.47, top(f) + 0.4, -0.03], [0.045, 0.13, 0.04], { rot: [0, 0, -side * 0.4], taper: 0.8 })); s.blob("armL", "#a8713c", [-0.56, 0.55, 0.2], [0.12, 0.14, 0.12], { taper: -0.5 }); s.blob("armL", "#6e4524", [-0.56, 0.65, 0.2], [0.135, 0.07, 0.135]); s.blob("armL", "#6e4524", [-0.56, 0.74, 0.2], [0.02, 0.05, 0.02]); } },
  erizo: { main: "#ecd3b8", dark: "#6e5645", light: "#fff4e6", ears: "nub", earSize: 1.2, muzzle: "mouse", nose: "#3b2a26", hand: "#cfa988", chub: 1.12, extra: quills },
  capibara: {
    main: "#b97f52", dark: "#75492a", light: "#9c6740", pink: "#8f5a38", ears: "nub", earSize: 0.8, blush: false, muzzle: "capybara", nose: "#4a2c1d", hand: "#75492a", chub: 1.36, headSize: 1.04, belly: false, tail: "stub", eye: { size: 0.78, spread: 0.72 },
    extra: (s, f) => {
      // Párpados de paz absoluta
      both((side) => s.patch("head", "#a87047", f.head, [side * 0.72, 0.24], [0.2, 0.1], { roll: side * -0.2, lift: 0.1 }));
      s.patch("body", "#d19c6e", f.body, [0, -0.15], [0.68, 0.8], { lift: 0.03 });
      s.blob("hat", "#ff9326", [0, top(f) + 0.13, 0.04], [0.2, 0.185, 0.2]);
      s.blob("hat", "#5a7d32", [0, top(f) + 0.31, 0.04], [0.035, 0.03, 0.035]);
      leaf(s, "hat", "#5cc265", [0.12, top(f) + 0.33, 0.04], 0.85, [0.3, 0, -1.2]);
    },
  },
  raton_queso: {
    main: "#b3bfcb", dark: "#6d7a88", light: "#fbfcfd", ears: "round", earSize: 1.38, tail: "mouse", muzzle: "mouse", nose: "#ff6f9c", hand: "#ffc2d2", chub: 1.16,
    extra: (s, f) => {
      // Cuña de queso y servilleta
      const wedge = new THREE.Shape();
      wedge.moveTo(-0.24, -0.13).lineTo(0.24, -0.13).lineTo(0.24, 0.15).lineTo(-0.24, -0.13);
      const [x, y] = [0.42 * 1.16 + 0.36, 0.68];
      s.solid("armR", "#ffd23f", new THREE.ExtrudeGeometry(wedge, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), [x, y + 0.1, 0.18]);
      for (const [dx, dy, r] of [[0.1, 0.06, 0.045], [0.02, 0.0, 0.03], [0.17, 0.0, 0.028]]) s.blob("armR", "#e09f1f", [x + dx, y + dy + 0.03, 0.415], [r, r, 0.015]);
      s.blob("body", "#ff5c6c", [0, f.body.p[1] + 0.2, f.body.r[2] * 0.92], [0.25, 0.22, 0.05], { rot: [-0.35, 0, 0], taper: -0.8 });
      both((side) => s.blob("hat", "#ff5c6c", [side * 0.13, top(f) + 0.02, 0.2], [0.02, 0.02, 0.02]));
      s.blob("hat", "#ffffff", [0, top(f) + 0.12, 0.02], [0.27, 0.13, 0.27]);
      s.solid("hat", "#ffffff", new THREE.CylinderGeometry(0.19, 0.19, 0.12, 24), [0, top(f) + 0.02, 0.02]);
    },
  },
  chinchilla: { main: "#cfd6e2", dark: "#8d98ad", light: "#ffffff", pink: "#ff99c8", ears: "round", earSize: 1.5, earColor: "#aab4c6", muzzle: "mouse", nose: "#ff7fae", hand: "#ffd6e6", chub: 1.24, extra: all(ruff("#ffffff", 1.35), (s, f) => { const y = f.body.p[1] - 0.25; s.pivot("tail", [0, y, -0.38]); for (const [x, h, r] of [[0.3, 0.02, 0.17], [0.56, 0.18, 0.23], [0.72, 0.48, 0.25], [0.7, 0.8, 0.19]]) s.blob("tail", r > 0.22 ? "#aab4c6" : "#cfd6e2", [x, y + h, -0.46], [r, r * 1.05, r * 0.85]); both((side) => { for (const e of [-0.3, 0]) s.blob("head", "#e6ebf3", [side * f.head.r[0] * 0.95, f.head.p[1] + e * 0.6, 0], [0.15, 0.16, 0.16]); }); }) },

  // Cachorros
  cachorrito: { main: "#f2c79f", dark: "#a5683d", light: "#fff8ee", ears: "floppy", earColor: "#a5683d", tail: "dog", extra: (s, f) => s.patch("head", "#a5683d", f.head, [0.47, 0.06], [0.33, 0.38], { lift: 0.007 }) },
  perrito_shiba: { main: "#f09a4a", dark: "#c96f2d", light: "#fffaf0", ears: "cat", earSize: 0.92, tail: "curl", tailTip: "#fffaf0", muzzle: "dog", hand: "#fffaf0", extra: all(mask("#fffaf0", 0), brows("#fffaf0"), scarf("#e0453f")) },
  gatito_michi: { main: "#c3cad3", dark: "#6c7683", light: "#ffffff", ears: "cat", tail: "cat", tailTip: "#6c7683", muzzle: "cat", nose: "#ff7fa0", hand: "#ffffff", extra: all(stripes("#6c7683"), (s, f) => { s.solid("body", "#4db5f0", new THREE.TorusGeometry(f.body.r[0] * 0.6, 0.05, 12, 32), [0, f.head.p[1] - f.head.r[1] * 0.9, 0.01], [Math.PI / 2, 0, 0]); s.blob("body", "#ffd23f", [0, f.head.p[1] - f.head.r[1] * 1.02, f.body.r[2] * 0.82], [0.08, 0.08, 0.07]); }) },
  corgi: { main: "#f5a54e", dark: "#c97b2c", light: "#ffffff", ears: "pointy", earSize: 1.12, tail: "stub", muzzle: "dog", hand: "#ffffff", chub: 1.24, extra: all(mask("#ffffff", 0.15), ruff("#ffffff", 1.1)) },
  gatito_calico: { main: "#fffaf2", dark: "#4b4550", light: "#ffffff", ears: "cat", earSize: 1.05, tail: "cat", tailTip: "#4b4550", muzzle: "cat", nose: "#ff7fa0", extra: (s, f) => { s.patch("head", "#f2994a", f.head, [0.62, 0.52], [0.5, 0.46], { lift: 0.007 }); s.patch("head", "#4b4550", f.head, [-0.7, 0.62], [0.42, 0.36], { lift: 0.007, roll: 0.4 }); s.patch("body", "#f2994a", f.body, [1.1, 0.1], [0.45, 0.4]); s.patch("body", "#4b4550", f.body, [-1.2, -0.3], [0.4, 0.45]); s.blob("legR", "#f2994a", [0.18, 0.2, 0.0], [0.135, 0.13, 0.135]); s.blob("hat", "#ff5c8a", [0.34, top(f) - 0.02, 0.24], [0.045, 0.045, 0.045]); for (const a of [0.55, 2.6]) s.blob("hat", "#ff5c8a", [0.34 + Math.cos(a) * 0.1, top(f) - 0.02 + Math.sin(a) * 0.06, 0.23], [0.1, 0.075, 0.04], { rot: [0, 0, a > 1 ? -0.3 : 0.3] }); } },
  lobo_nieve: { main: "#7f8da3", dark: "#465065", light: "#ffffff", ears: "pointy", earSize: 1.02, tail: "none", muzzle: "dog", nose: "#262b38", hand: "#ffffff", eye: { color: "#1f6fc4" }, extra: all(mask("#ffffff", 0.07), brows("#ffffff"), ruff("#ffffff", 1.35), (s, f) => { const y = f.body.p[1] - 0.15; s.pivot("tail", [0, y, -0.36]); s.blob("tail", "#7f8da3", [0.34, y + 0.16, -0.48], [0.18, 0.34, 0.17], { rot: [0, 0, -0.95] }); s.blob("tail", "#7f8da3", [0.66, y + 0.6, -0.44], [0.24, 0.42, 0.21], { rot: [0, 0, -0.05], taper: 0.2 }); s.blob("tail", "#ffffff", [0.62, y + 0.96, -0.42], [0.2, 0.28, 0.19], { rot: [0, 0, 0.35], taper: 0.6 }); }) },
  panda_oso: {
    main: "#ffffff", dark: "#33363f", light: "#ffffff", ears: "round", earSize: 0.95, earColor: "#33363f", muzzle: "dog", hand: "#33363f", chub: 1.28, belly: false, tail: "stub", eye: { rim: "#ffffff" },
    extra: (s, f) => {
      both((side, tag) => {
        s.patch("head", "#33363f", f.head, [side * 0.52, -0.03], [0.32, 0.42], { roll: side * -0.5, lift: 0.011 });
        const [sx, sy, sz] = f.shoulder;
        s.blob(`arm${tag}`, "#33363f", [side * (sx + 0.13), sy - 0.18, sz + 0.02], [0.14, 0.33, 0.14], { rot: [0, 0, side * 0.62], square: 2.8 });
        s.blob(`leg${tag}`, "#33363f", [side * f.hip[0], 0.28, 0], [0.17, 0.27, 0.17], { square: 3 });
      });
      s.patch("body", "#33363f", f.body, [0, 0.95], [0.95, 0.4], { lift: 0.02 });
      const [x, y] = [0.42 * 1.28 + 0.36, 0.66];
      for (let i = 0; i < 4; i += 1) s.solid("armR", i % 2 ? "#69c15c" : "#4fa84a", new THREE.CylinderGeometry(0.05, 0.055, 0.21, 14), [x + 0.02, y - 0.26 + i * 0.21, 0.24]);
      leaf(s, "armR", "#7ed36a", [x + 0.14, y + 0.52, 0.24], 0.95, [0, 0, -0.9]);
      leaf(s, "armR", "#5cc265", [x - 0.08, y + 0.56, 0.24], 0.9, [0, 0, 0.6]);
    },
  },
  tigre_mini: { main: "#ff962e", dark: "#3a2f33", light: "#fffaf0", ears: "round", earSize: 0.88, tail: "none", muzzle: "dog", nose: "#e0607a", hand: "#fffaf0", chub: 1.08, extra: all(stripes("#3a2f33"), ruff("#fffaf0", 1), (s, f) => { const y = f.body.p[1] - 0.2; s.pivot("tail", [0, y, -0.36]); s.tube("tail", (t) => (t > 0.86 || Math.floor(t * 11) % 2 ? "#3a2f33" : "#ff962e"), [[0, y, -0.3], [0.36, y - 0.04, -0.55], [0.76, y + 0.24, -0.45], [0.76, y + 0.7, -0.35], [0.98, y + 0.96, -0.3]], 0.1, 0.115); }) },

  // Dragones
  dragoncito: {
    main: "#ff7b54", dark: "#d94e2a", light: "#fff3d6", pink: "#ff9ebb", hand: "#ffd166", eye: { color: "#a84400" },
    extra: all(
      dragonWings("#ffca6b", "#d94e2a", "#fff3d6", 0.72),
      dragonTail("#ff7b54", "#ff5722", 0.82, "flame"),
      (s, f) => {
        // Cascarón roto inclinado en la cabeza con cuernitos asomando
        const cy = top(f) - 0.03;
        s.solid("hat", "#fff8ee", new THREE.SphereGeometry(f.head.r[0] * 0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), [0.04, cy - 0.02, -0.02], [0.18, 0, -0.2]);
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          s.blob("hat", i % 2 ? "#ff922b" : "#fff8ee", [Math.sin(a) * 0.26 + 0.04, cy + 0.03, Math.cos(a) * 0.24 - 0.02], [0.065, 0.095, 0.04], { rot: [Math.cos(a) * 0.3, a, -0.2], taper: 0.8 });
        }
        both((side) => s.blob("hat", "#ffd166", [side * 0.21, top(f) + 0.1, 0.04], [0.055, 0.11, 0.055], { rot: [0.15, 0, -side * 0.35], taper: 0.82 }));
      }
    ),
  },
  draco_brasa: {
    main: "#f25c54", dark: "#b83227", light: "#fff3d6", pink: "#ff9f8a", hand: "#ff922b", muzzle: "dog", nose: "#7f1d1d",
    extra: all(
      dragonHorns("#ffd166", 0.82, 0.32),
      dragonWings("#ff922b", "#b83227", "#ffd166", 0.86),
      dragonTail("#f25c54", "#ff5722", 0.92, "flame"),
      bellyPlates("#ffe3b3", 4),
      (s, f) => {
        // Colmillos y cresta de fuego
        both((side) => s.blob("head", "#ffffff", [side * 0.11, f.head.p[1] - 0.18, f.head.p[2] + f.head.r[2] * 0.92], [0.03, 0.055, 0.022], { taper: 0.85 }));
        for (let i = 0; i < 4; i += 1) {
          const e = 1.2 - i * 0.32;
          flamePlume(
            s,
            "hat",
            "#ff5722",
            "#ff9f1c",
            "#fff3b0",
            [0, f.head.p[1] + Math.sin(e) * f.head.r[1] * 1.06, f.head.p[2] + Math.cos(e) * f.head.r[2] * 1.04 - 0.06],
            0.62 - i * 0.07,
            [0.25 - i * 0.18, 0, 0]
          );
        }
      }
    ),
  },
  draco_escama: {
    main: "#5c8099", dark: "#385266", light: "#cbd5e1", pink: "#94a3b8", hand: "#385266", chub: 1.24, belly: false,
    extra: all(
      dragonTail("#5c8099", "#385266", 0.88, "club"),
      bellyPlates("#94a3b8", 4),
      (s, f) => {
        // Cuerno nasal + ceja acorazada + placas de piedra en el lomo (sin alas)
        s.blob("head", "#cbd5e1", [0, f.head.p[1] - 0.02, f.head.p[2] + f.head.r[2] * 0.98], [0.065, 0.15, 0.065], { rot: [0.65, 0, 0], taper: 0.88 });
        s.blob("head", "#385266", [0, f.head.p[1] + 0.28, f.head.p[2] + f.head.r[2] * 0.68], [0.36, 0.075, 0.14], { square: 3.2 });
        both((side) => s.blob("head", "#cbd5e1", [side * 0.28, top(f) + 0.06, -0.02], [0.08, 0.16, 0.08], { rot: [-0.25, 0, -side * 0.55], taper: 0.78 }));
        for (let i = 0; i < 6; i += 1) {
          const e = 1.1 + i * 0.36;
          s.blob("head", i % 2 ? "#cbd5e1" : "#64748b", [0, f.head.p[1] + Math.sin(e) * f.head.r[1] * 1.05, f.head.p[2] + Math.cos(e) * f.head.r[2] * 1.05], [0.1, 0.14, 0.12], { rot: [Math.PI / 2 - e, 0, 0], square: 3.6, taper: 0.55 });
        }
      }
    ),
  },
  wyvern: {
    main: "#4ea8de", dark: "#2a6f97", light: "#e0f7ff", pink: "#72efdd", arms: "wing", hand: "#2a6f97", feet: "bird", foot: "#ffd166", muzzle: "dog", nose: "#1f4f6e", chub: 0.9,
    extra: all(
      dragonWings("#ffd166", "#2a6f97", "#e0f7ff", 1.24),
      dragonTail("#4ea8de", "#72efdd", 1.08, "whip"),
      (s, f) => {
        // Aletas de viento horizontales en la cabeza
        both((side) => {
          s.blob("head", "#72efdd", [side * 0.38, f.head.p[1] + 0.18, -0.18], [0.22, 0.075, 0.12], { rot: [0.1, -side * 0.55, side * 0.25], taper: 0.7 });
          s.blob("head", "#ffd166", [side * 0.26, top(f) + 0.1, -0.12], [0.06, 0.22, 0.06], { rot: [-0.85, 0, -side * 0.22], taper: 0.86 });
        });
      }
    ),
  },
  draco_jade: {
    main: "#48b58a", dark: "#267355", light: "#e8fff5", pink: "#80ed99", hand: "#f4e285", muzzle: "dog", nose: "#1d5b42", chub: 1.02,
    extra: all(
      ruff("#e8fff5", 1.22),
      dragonTail("#48b58a", "#e8fff5", 1.02, "cloud"),
      (s, f) => {
        // Cornamenta de ciervo oriental + bigotes largos dorados + perla de jade
        both((side) => {
          const base: V3 = [side * 0.22, top(f), -0.02];
          s.tube("hat", "#f4e285", [base, [side * 0.36, top(f) + 0.22, -0.06], [side * 0.42, top(f) + 0.44, -0.14]], 0.042, 0.018);
          s.tube("hat", "#f4e285", [[side * 0.32, top(f) + 0.18, -0.05], [side * 0.48, top(f) + 0.28, 0.04]], 0.028, 0.014);
          s.tube("head", "#f4e285", [[side * 0.16, f.head.p[1] - 0.1, f.head.p[2] + f.head.r[2] * 0.9], [side * 0.36, f.head.p[1] - 0.16, f.head.p[2] + f.head.r[2] * 0.8], [side * 0.52, f.head.p[1] - 0.28, f.head.p[2] + 0.2]], 0.024, 0.012);
        });
        if (f.armLength > 0) {
          const [sx, sy, sz] = f.shoulder;
          s.blob("armR", "#80ed99", [sx + 0.32, sy - 0.14, sz + 0.22], [0.11, 0.11, 0.11]);
          s.solid("armR", "#f4e285", new THREE.TorusGeometry(0.135, 0.016, 8, 20), [sx + 0.32, sy - 0.14, sz + 0.22], [0.3, 0.2, 0]);
        }
      }
    ),
  },
  dragon_rubi: {
    main: "#d93848", dark: "#8f1d2c", light: "#ffe5b4", pink: "#ff7b54", hand: "#8f1d2c", muzzle: "dog", nose: "#69141f", eye: { color: "#b52000", rim: "#ffd166" },
    extra: all(
      dragonHorns("#ffca3a", 1.24, 0.45, "#8f1d2c"),
      dragonWings("#ff6b4a", "#8f1d2c", "#ffca3a", 1.42),
      dragonTail("#d93848", "#ff5722", 1.14, "flame"),
      bellyPlates("#ffca3a", 4),
      spikesOnBack("#ffca3a"),
      (s, f) => {
        // Gema de rubí en el pecho + púas en mandíbula + colmillos
        if (f.stage !== "baby") {
          s.solid("body", "#ff2a4b", new THREE.OctahedronGeometry(0.13, 0), [0, f.body.p[1] + 0.12, f.body.r[2] * 0.99], [0, Math.PI / 4, 0]);
        }
        both((side) => {
          s.blob("head", "#ffca3a", [side * f.head.r[0] * 0.88, f.head.p[1] - 0.14, 0.08], [0.06, 0.14, 0.055], { rot: [0.2, 0, -side * 1.15], taper: 0.82 });
          s.blob("head", "#ffffff", [side * 0.12, f.head.p[1] - 0.19, f.head.p[2] + f.head.r[2] * 0.92], [0.032, 0.06, 0.024], { taper: 0.85 });
        });
      }
    ),
  },
  dragon_celeste: {
    main: "#56cfe1", dark: "#2b93b0", light: "#f0fdff", pink: "#90e0ef", hand: "#fff3b0", muzzle: "dog", nose: "#1e6e85", eye: { color: "#0055aa" },
    extra: all(
      dragonHorns("#f0fdff", 1.12, 0.36, "#fff3b0"),
      featheredWings("#f0fdff", "#90e0ef", 1.38),
      dragonTail("#56cfe1", "#f0fdff", 1.1, "cloud"),
      ruff("#f0fdff", 1.24),
      (s, f) => {
        // Halo celestial dorado con estrellas en la espalda
        const hy = f.head.p[1] + 0.18;
        s.solid("body", "#fff3b0", new THREE.TorusGeometry(0.76, 0.03, 10, 48), [0, hy, -0.52]);
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          star(s, "body", "#ffd166", [Math.sin(a) * 0.76, hy + Math.cos(a) * 0.76, -0.54], i % 2 ? 0.075 : 0.105, [0, 0, -a]);
        }
      }
    ),
  },
  dragon_obsidiana: {
    main: "#3d3b5c", dark: "#232138", light: "#c8c6e0", pink: "#ff8c42", hand: "#ff8c42", muzzle: "dog", nose: "#191729", chub: 1.14, eye: { color: "#ff7b00", rim: "#191729" },
    extra: all(
      dragonWings("#ff6a00", "#232138", "#ffca3a", 1.34),
      dragonTail("#3d3b5c", "#ff8c42", 1.1, "club"),
      (s, f) => {
        // Grietas de magma y racimos de cristal ámbar
        crystalCluster(s, "hat", "#ff8c42", "#ffd166", [0, top(f) + 0.1, -0.02], 1.15);
        both((side) => {
          crystalCluster(s, "head", "#ff8c42", "#ffd166", [side * 0.34, top(f) + 0.02, -0.04], 0.9, [0, 0, -side * 0.45]);
          if (f.stage !== "baby") {
            s.patch("body", "#ff7b00", f.body, [side * 0.45, 0.15], [0.06, 0.34], { lift: 0.036, roll: side * 0.55 });
            crystalCluster(s, "body", "#ff8c42", "#ffd166", [side * f.body.r[0] * 0.82, f.body.p[1] + 0.25, -0.1], 0.85, [0, 0, -side * 0.7]);
          }
        });
        s.patch("head", "#ff8c42", f.head, [0, 0.62], [0.055, 0.28], { lift: 0.025 });
      }
    ),
  },

  // Hadas
  hadita: {
    main: "#ff9ed2", dark: "#e060a8", light: "#fff5fb", pink: "#ff6fae", hand: "#fff3b0", eye: { color: "#c21875" },
    extra: all(
      butterflyWings("#fff5fb", "#ffd6eb", "#ff9ed2", "#fff3b0", 0.82),
      (s, f) => {
        // Cuello de capullo rosa y antenitas con estrella
        const y = f.stage === "baby" ? 0.24 : f.body.p[1] - f.body.r[1] * 0.28;
        const r = f.stage === "baby" ? 0.32 : f.body.r[0] * 0.92;
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          s.blob("body", i % 2 ? "#ffd6eb" : "#ff85c2", [Math.sin(a) * r, y, Math.cos(a) * r], [0.15, 0.14, 0.05], { rot: [Math.cos(a) * 0.4, a, 0], taper: -0.45 });
        }
        both((side, tag) => {
          s.pivot(`ear${tag}`, [side * 0.2, top(f) - 0.04, 0]);
          s.tube(`ear${tag}`, "#e060a8", [[side * 0.18, top(f) - 0.04, 0], [side * 0.28, top(f) + 0.14, 0.02], [side * 0.38, top(f) + 0.26, 0.04]], 0.022, 0.014);
          star(s, `ear${tag}`, "#fff3b0", [side * 0.4, top(f) + 0.31, 0.04], 0.08, [0, 0, -side * 0.3]);
        });
      }
    ),
  },
  petalo: {
    main: "#ffb3d9", dark: "#e066a3", light: "#fff7fb", pink: "#ff75b5", hand: "#8ce99a",
    extra: all(
      butterflyWings("#fff7fb", "#8ce99a", "#e066a3", "#ffd43b", 0.94),
      petalSkirt("#ff85c2", "#8ce99a", 1),
      magicWand("#40916c", "#ffffff", "#ffd43b", "daisy"),
      (s, f) => {
        // Sombrero de tulipán invertido con tallito curvo
        const y = top(f) - 0.02;
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2;
          s.blob("hat", i % 2 ? "#ff75b5" : "#ffb3d9", [Math.sin(a) * 0.24, y + 0.09, Math.cos(a) * 0.22], [0.16, 0.2, 0.06], { rot: [Math.cos(a) * 0.45, a, 0], taper: 0.72 });
        }
        s.tube("hat", "#52b788", [[0, y + 0.2, 0], [0.06, y + 0.32, -0.02], [0.14, y + 0.3, 0]], 0.026, 0.016);
      }
    ),
  },
  duendecillo: {
    main: "#80ed99", dark: "#38b000", light: "#f0fff4", pink: "#ff9ebb", hand: "#c7f9cc", ears: "pointy", earSize: 1.35,
    extra: all(
      dragonflyWings("#c7f9cc", "#ffd166", 0.98),
      (s, f) => {
        // Gorro puntiagudo de elfo con cascabel dorado y capa de hojas
        const y = top(f) - 0.04;
        s.tube("hat", "#38b000", [[0, y, -0.04], [0.08, y + 0.22, -0.14], [0.24, y + 0.32, -0.22]], 0.22, 0.03);
        s.blob("hat", "#ffd166", [0.26, y + 0.31, -0.22], [0.065, 0.065, 0.065]);
        both((side) => s.patch("head", "#2b8a3e", f.head, [side * 0.42, 0.36], [0.16, 0.045], { roll: side * 0.28 }));
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          leaf(s, "body", i % 2 ? "#52b788" : "#38b000", [Math.sin(a) * f.body.r[0] * 0.72, f.head.p[1] - f.head.r[1] * 0.88, Math.cos(a) * f.body.r[2] * 0.72], 0.72, [Math.cos(a) * 0.65, a, 0.6]);
        }
      }
    ),
  },
  silfide: {
    main: "#a0e7e5", dark: "#45b7c5", light: "#f0ffff", pink: "#ffd6e8", hand: "#f0ffff", chub: 0.88,
    extra: all(
      butterflyWings("#f0ffff", "#ffd6e8", "#45b7c5", "#fff3b0", 1.18, true),
      magicWand("#45b7c5", "#fff3b0", "#ff9ebb", "star"),
      (s, f) => {
        // Dos coletas cian flotantes + banda de viento en la cintura
        both((side) => {
          s.tube("head", "#72efdd", [[side * f.head.r[0] * 0.84, f.head.p[1] + 0.14, -0.02], [side * (f.head.r[0] + 0.22), f.head.p[1] - 0.06, -0.14], [side * (f.head.r[0] + 0.18), f.head.p[1] - 0.38, -0.18]], 0.095, 0.03);
        });
        if (f.stage !== "baby") {
          s.solid("body", "#ffd6e8", new THREE.TorusGeometry(f.body.r[0] * 0.96, 0.04, 8, 32), [0, f.body.p[1] - 0.1, 0], [Math.PI / 2 - 0.22, 0, 0]);
        }
      }
    ),
  },
  hada_rocio: {
    main: "#c77dff", dark: "#7b2cbf", light: "#f9f0ff", pink: "#e0aaff", hand: "#72efdd",
    extra: all(
      mothWings("#e0aaff", "#90e0ef", "#72efdd", 1.12),
      petalSkirt("#c77dff", "#e0aaff", 1),
      magicWand("#7b2cbf", "#72efdd", "#fff3b0", "drop"),
      (s, f) => {
        // Hoja de loto con gota de rocío brillante
        const y = top(f) + 0.02;
        s.solid("hat", "#52b788", new THREE.CylinderGeometry(0.32, 0.28, 0.05, 20), [0, y, 0.02], [0.08, 0, -0.08]);
        s.blob("hat", "#72efdd", [0.02, y + 0.16, 0.04], [0.11, 0.16, 0.11], { taper: 0.78 });
        s.blob("hat", "#ffffff", [0.05, y + 0.18, 0.12], [0.035, 0.045, 0.02]);
      }
    ),
  },
  reina_hada: {
    main: "#ff70c8", dark: "#c22585", light: "#fff0f8", pink: "#ff99d6", hand: "#ffd43b",
    extra: all(
      butterflyWings("#fff0f8", "#ff99d6", "#ffd43b", "#72efdd", 1.48, true),
      petalSkirt("#ff70c8", "#fff0f8", 2),
      crown("#ffd43b", "#72efdd"),
      magicWand("#ffd43b", "#ff70c8", "#72efdd", "star"),
      (s, f) => {
        // Rizos reales a los lados de la cabeza
        both((side) => s.blob("head", "#c22585", [side * f.head.r[0] * 0.92, f.head.p[1] - 0.06, -0.1], [0.12, 0.22, 0.12], { taper: 0.35 }));
      }
    ),
  },
  hada_aurora: {
    main: "#72efdd", dark: "#38a3a5", light: "#e8fffb", pink: "#ff9ebb", hand: "#ffd166",
    extra: all(
      dragonflyWings("#ff9ebb", "#72efdd", 1.38),
      petalSkirt("#72efdd", "#ff9ebb", 1),
      (s, f) => {
        // Cinta de aurora boreal en arco sobre la cabeza con estrellas + tiara
        const y = top(f) + 0.04;
        const g = new THREE.OctahedronGeometry(0.11, 0);
        g.scale(0.65, 1.4, 0.65);
        s.solid("hat", "#72efdd", g, [0, y + 0.1, 0.12]);
        const pts: V3[] = [
          [-0.68, f.body.p[1] + 0.1, -0.38],
          [-0.58, top(f) + 0.26, -0.3],
          [0, top(f) + 0.46, -0.26],
          [0.58, top(f) + 0.26, -0.3],
          [0.68, f.body.p[1] + 0.1, -0.38],
        ];
        s.tube("body", (t) => (t < 0.33 ? "#72efdd" : t < 0.66 ? "#ff9ebb" : "#ffd166"), pts, 0.055, 0.032);
        star(s, "body", "#fff3b0", [-0.52, top(f) + 0.32, -0.28], 0.085);
        star(s, "body", "#fff3b0", [0.52, top(f) + 0.32, -0.28], 0.085);
      }
    ),
  },
  hada_musgo: {
    main: "#52b788", dark: "#2d6a4f", light: "#d8f3dc", pink: "#ff9ebb", hand: "#ffd166",
    extra: all(
      mothWings("#d8f3dc", "#95d5b2", "#ffd166", 1.28, true),
      magicWand("#6e4524", "#ffd166", "#d8f3dc", "orb"),
      (s, f) => {
        // Sombrero grande de seta roja con lunares crema + capa de musgo
        const y = top(f) - 0.02;
        s.solid("hat", "#d64545", new THREE.SphereGeometry(f.head.r[0] * 1.02, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), [0, y - 0.02, -0.02], [0.06, 0, 0]);
        s.solid("hat", "#fff3d6", new THREE.CylinderGeometry(f.head.r[0] * 0.96, f.head.r[0] * 0.96, 0.045, 20), [0, y - 0.03, -0.02], [0.06, 0, 0]);
        for (const [dx, dy, dz, r] of [[0, 0.28, 0.14, 0.075], [-0.24, 0.18, 0.16, 0.06], [0.26, 0.2, 0.08, 0.065], [0.08, 0.24, -0.22, 0.065], [-0.18, 0.22, -0.18, 0.055]]) {
          s.blob("hat", "#fff8ee", [dx, y + dy, dz], [r, r * 0.55, r]);
        }
        ruff("#2d6a4f", 1.15)(s, f);
      }
    ),
  },

  // Pelea
  punos: {
    main: "#f4a261", dark: "#c96f2d", light: "#fff3e0", pink: "#ff9ebb", hand: "#e63946",
    extra: all(headband("#e63946"), tuft("#c96f2d", 2, 0.7)),
  },
  karatekin: {
    main: "#f4a261", dark: "#c96f2d", light: "#f8f9fa", pink: "#ff9ebb", hand: "#f8f9fa",
    extra: all(headband("#e63946"), belt("#2b2d42")),
  },
  boxin: {
    main: "#457b9d", dark: "#1d3557", light: "#f1faee", pink: "#ff9ebb", hand: "#e63946", chub: 1.08,
    extra: all(boxingGloves("#e63946"), belt("#ffd166")),
  },
  ninjato: {
    main: "#3a405a", dark: "#1f2438", light: "#f1faee", pink: "#8d99ae", hand: "#1f2438", ears: "pointy", earSize: 0.9,
    extra: all(headband("#e63946"), scarf("#e63946")),
  },
  sumoko: {
    main: "#e9c46a", dark: "#c9973e", light: "#fff8e6", pink: "#ff9ebb", hand: "#e9c46a", chub: 1.32,
    extra: all(belt("#264653", "#e76f51"), (s, f) => s.blob("hat", "#264653", [0, top(f) + 0.1, -0.02], [0.15, 0.12, 0.15], { taper: 0.4 })),
  },
  maestro_zen: {
    main: "#f4a261", dark: "#c96f2d", light: "#f1faee", pink: "#ff9ebb", hand: "#f1faee",
    extra: all(headband("#d62828"), belt("#d62828", "#ffd166"), brows("#f1faee")),
  },
  campeon_ring: {
    main: "#e63946", dark: "#9b1c26", light: "#fff8e6", pink: "#ff9ebb", hand: "#ffd166", chub: 1.15,
    extra: all(boxingGloves("#ffd166"), belt("#2b2d42", "#ffd166"), crown("#ffd166", "#e63946")),
  },
  luchador_tigre: {
    main: "#ff9f1c", dark: "#2b2d42", light: "#fff8e6", pink: "#ff9ebb", hand: "#e63946", ears: "cat", earSize: 0.95,
    extra: all(luchadorMask("#2b2d42", "#e63946"), belt("#e63946", "#ffd166")),
  },

  // Fantasma
  fantasmin: {
    main: "#e8e6ff", dark: "#b8b0f0", light: "#ffffff", pink: "#ff9ebb", feet: "none", hand: "#ffffff", eye: { rim: "#c4b5fd" },
    extra: all(
      ghostSkirt("#e8e6ff", "#b8b0f0", 1.12),
      (s, f) => {
        // Sábana clásica con parche lila cosido en la frente y mechón de tela
        s.patch("head", "#c4b5fd", f.head, [0.34, 0.56], [0.18, 0.15], { lift: 0.015, roll: 0.2 });
        s.tube("hat", "#e8e6ff", [[0, top(f) - 0.02, 0], [0.06, top(f) + 0.14, -0.04], [0.18, top(f) + 0.16, -0.08]], 0.08, 0.025);
      }
    ),
  },
  linternin: {
    main: "#a29bfe", dark: "#6c5ce7", light: "#e8fffb", pink: "#72efdd", feet: "none", hand: "#72efdd",
    extra: all(
      ghostSkirt("#a29bfe", "#6c5ce7", 0.98),
      (s, f) => {
        // Techo pagoda de hierro forjado + anilla + 4 barrotes + 2 fuegos fatuos
        const y = top(f) - 0.01;
        s.solid("hat", "#2b2d42", new THREE.CylinderGeometry(0.18, 0.54, 0.2, 6), [0, y + 0.08, 0]);
        s.solid("hat", "#2b2d42", new THREE.TorusGeometry(0.09, 0.022, 8, 18), [0, y + 0.26, 0]);
        const host = f.stage === "baby" ? f.head : f.body;
        const barH = host.r[1] * 1.45;
        for (let i = 0; i < 4; i += 1) {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          s.solid(f.stage === "baby" ? "head" : "body", "#2b2d42", new THREE.CylinderGeometry(0.024, 0.024, barH, 6), [Math.sin(a) * host.r[0] * 0.92, host.p[1], Math.cos(a) * host.r[2] * 0.92]);
        }
        both((side) => flamePlume(s, "body", "#00bbf9", "#72efdd", "#ffffff", [side * (host.r[0] + 0.3), host.p[1] + 0.28, 0.06], 0.65));
      }
    ),
  },
  espectrin: {
    main: "#6c5ce7", dark: "#4834d4", light: "#f0eeff", pink: "#ff4d94", feet: "none", ears: "pointy", earSize: 0.72, hand: "#ff4d94", eye: { rim: "#ff4d94" },
    extra: all(
      ghostSkirt("#6c5ce7", "#4834d4", 1.05),
      brows("#ff4d94"),
      (s, f) => {
        // Gorro de bufón con cascabeles + collar en zig-zag + colmillos
        both((side) => {
          s.tube("hat", "#4834d4", [[side * 0.16, top(f) - 0.02, 0], [side * 0.36, top(f) + 0.2, -0.06], [side * 0.48, top(f) + 0.1, -0.04]], 0.095, 0.03);
          s.blob("hat", "#ffd166", [side * 0.5, top(f) + 0.06, -0.02], [0.065, 0.065, 0.065]);
          s.blob("head", "#ffffff", [side * 0.09, f.head.p[1] - 0.19, f.head.p[2] + f.head.r[2] * 0.93], [0.028, 0.052, 0.022], { taper: 0.85 });
        });
        const y = f.head.p[1] - f.head.r[1] * 0.88;
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          s.blob("body", i % 2 ? "#ff4d94" : "#4834d4", [Math.sin(a) * f.body.r[0] * 0.72, y, Math.cos(a) * f.body.r[2] * 0.72], [0.1, 0.14, 0.055], { rot: [Math.cos(a) * 0.55, a, 0], taper: 0.72 });
        }
      }
    ),
  },
  polter: {
    main: "#7f5af0", dark: "#4f2cc7", light: "#f5f3ff", pink: "#2cb67d", feet: "none", hand: "#2cb67d", eye: { color: "#2cb67d" },
    extra: all(
      ghostSkirt("#7f5af0", "#4f2cc7", 1.08),
      (s, f) => {
        // Cresta ectoplásmica eléctrica + objetos orbitando (libro, dado, estrella) + anillos psíquicos
        for (const [dx, dy, dz, sz] of [[0, 0.18, 0, 1], [-0.18, 0.12, -0.04, 0.78], [0.18, 0.12, -0.04, 0.78]]) {
          s.blob("hat", "#a78bfa", [dx, top(f) + dy, dz], [0.075 * sz, 0.19 * sz, 0.075 * sz], { rot: [0, 0, -dx * 1.8], taper: 0.85 });
        }
        // Objetos telequinéticos flotando
        s.solid("hat", "#e63946", new THREE.BoxGeometry(0.18, 0.22, 0.05), [-0.58, top(f) - 0.04, 0.06], [0.2, 0.4, 0.25]);
        s.solid("hat", "#ffd166", new THREE.BoxGeometry(0.13, 0.13, 0.13), [0.58, top(f) + 0.02, 0.08], [0.4, 0.6, 0.3]);
        star(s, "hat", "#2cb67d", [0.42, top(f) + 0.34, -0.08], 0.09);
        if (f.armLength > 0) {
          both((side, tag) => {
            const [sx, sy, sz] = f.shoulder;
            s.solid(`arm${tag}` as const, "#2cb67d", new THREE.TorusGeometry(0.12, 0.02, 8, 18), [side * (sx + 0.24), sy - 0.22, sz + 0.06], [Math.PI / 2, 0, 0]);
          });
        }
      }
    ),
  },
  velita: {
    main: "#fff1d0", dark: "#e6cfa0", light: "#ffffff", pink: "#c77dff", feet: "none", hand: "#fff1d0",
    extra: all(
      flameTop("#c77dff", "#ff9f43", "#fff8cc"),
      (s, f) => {
        // Gotas de cera derretida + platillo de candelabro de latón con asa
        for (const [a, len] of [[-0.8, 0.14], [-0.35, 0.22], [0.45, 0.18], [0.95, 0.15]]) {
          s.blob("head", "#fffaf0", [Math.sin(a) * f.head.r[0] * 0.9, top(f) - 0.12 - len * 0.35, Math.cos(a) * f.head.r[2] * 0.88], [0.058, len, 0.052], { taper: -0.5 });
        }
        const sy = f.stage === "baby" ? 0.14 : Math.max(0.18, f.body.p[1] - f.body.r[1] * 0.64);
        const sr = f.stage === "baby" ? 0.42 : f.body.r[0] * 1.08;
        s.solid(f.stage === "baby" ? "head" : "body", "#d4a33b", new THREE.CylinderGeometry(sr, sr * 0.82, 0.07, 24), [0, sy, 0]);
        s.solid(f.stage === "baby" ? "head" : "body", "#d4a33b", new THREE.TorusGeometry(0.11, 0.024, 8, 18), [sr + 0.06, sy + 0.06, 0], [0, 0, -0.3]);
      }
    ),
  },
  rey_espectro: {
    main: "#5e60ce", dark: "#3a3ca0", light: "#eef2ff", pink: "#72efdd", feet: "none", hand: "#72efdd", eye: { color: "#ffd166", rim: "#1f1f4a" },
    extra: all(
      ghostSkirt("#3a3ca0", "#1f1f4a", 1.24),
      crown("#ffd166", "#72efdd"),
      magicWand("#ffd166", "#72efdd", "#3a3ca0", "orb"),
      (s, f) => {
        // Cuello alto de manto real y medallón luminoso en el pecho
        const y = f.head.p[1] - f.head.r[1] * 0.55;
        s.solid("body", "#1f1f4a", new THREE.CylinderGeometry(0.56, 0.36, 0.36, 16, 1, true, Math.PI * 0.25, Math.PI * 1.5), [0, y + 0.1, -0.14]);
        if (f.stage !== "baby") {
          s.solid("body", "#72efdd", new THREE.OctahedronGeometry(0.11, 0), [0, f.body.p[1] + 0.1, f.body.r[2] * 0.98], [0, Math.PI / 4, 0]);
        }
      }
    ),
  },
  dama_niebla: {
    main: "#c8d5f7", dark: "#8ea4d6", light: "#ffffff", pink: "#ffd6e8", feet: "none", hand: "#ffffff", eye: { color: "#3d5a99" },
    extra: all(
      ghostSkirt("#c8d5f7", "#8ea4d6", 1.18),
      (s, f) => {
        // Velo de novia translúcido + media luna dorada en la frente + anillos de niebla
        s.blob("hat", "#eef4ff", [0, top(f) + 0.04, -0.1], [0.46, 0.24, 0.32], { taper: 0.25 });
        both((side) => s.blob("head", "#eef4ff", [side * f.head.r[0] * 0.88, f.head.p[1] - 0.1, -0.12], [0.12, 0.32, 0.14], { taper: 0.25 }));
        const moon = new THREE.Shape();
        moon.absarc(0, 0, 0.1, -1.2, 1.2 + Math.PI * 0.55, false);
        moon.absarc(0.05, 0.02, 0.075, 1.2 + Math.PI * 0.45, -1.0, true);
        s.solid("head", "#ffd166", new THREE.ExtrudeGeometry(moon, { depth: 0.026, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), [0, f.head.p[1] + 0.34, f.head.p[2] + f.head.r[2] * 0.78], [-0.55, 0, 2.4]);
        const my = f.stage === "baby" ? 0.26 : Math.max(0.28, f.body.p[1] - 0.1);
        s.solid(f.stage === "baby" ? "head" : "body", "#90e0ef", new THREE.TorusGeometry(0.62, 0.022, 8, 36), [0, my, 0], [Math.PI / 2 - 0.26, 0.18, 0]);
        s.solid(f.stage === "baby" ? "head" : "body", "#eef4ff", new THREE.TorusGeometry(0.52, 0.018, 8, 36), [0, my + 0.12, 0], [Math.PI / 2 + 0.22, -0.2, 0]);
      }
    ),
  },
  calabazo: {
    main: "#ff922b", dark: "#c95f00", light: "#ffd43b", pink: "#6c5ce7", feet: "none", hand: "#6c5ce7", chub: 1.2, eye: { color: "#ffd43b", rim: "#2b1d14" },
    extra: all(
      ghostSkirt("#6c5ce7", "#3a2c8a", 1.12),
      brows("#2b1d14"),
      (s, f) => {
        // 8 costillas de calabaza + tallo retorcido + hoja otoñal + farolito en mano
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * Math.PI * 2;
          s.blob("head", i % 2 ? "#f76707" : "#ff922b", [Math.sin(a) * f.head.r[0] * 0.62, f.head.p[1], Math.cos(a) * f.head.r[2] * 0.62], [f.head.r[0] * 0.44, f.head.r[1] * 0.98, f.head.r[2] * 0.44]);
        }
        s.tube("hat", "#3f7d20", [[0, top(f) - 0.02, 0], [0.04, top(f) + 0.14, -0.02], [0.12, top(f) + 0.24, -0.04]], 0.068, 0.036);
        leaf(s, "hat", "#f4a261", [-0.14, top(f) + 0.14, 0.02], 0.9, [0.2, 0, 0.85]);
        if (f.armLength > 0) {
          const [sx, sy, sz] = f.shoulder;
          s.blob("armR", "#ff922b", [sx + 0.34, sy - 0.32, sz + 0.14], [0.11, 0.095, 0.11]);
          s.blob("armR", "#ffd43b", [sx + 0.34, sy - 0.32, sz + 0.23], [0.04, 0.035, 0.02]);
        }
      }
    ),
  },
};

export const getLook = (speciesId: string): Look => LOOKS[speciesId] ?? LOOKS.pipo;
