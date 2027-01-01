import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, Sculpt, V3 } from "../sculpt";
import { both, flyWings, gem, mix, petal, ramp, shift, smooth, star, type Side } from "./kit";

/** Hadas: figuras menudas con melena, vestido y alas grandes. Nada de patas ni hocicos. */

interface Body {
  /** Centro y radio de la cabeza. */
  hy: number;
  hr: number;
  skin: string;
  cheek: string;
  /** Alturas del cuerpo. */
  shoulder: number;
  hip: number;
  foot?: number;
  sleeve: string;
  stocking: string;
  shoe: string;
  top: string;
  wide?: number;
  ears?: number;
  arm?: number;
}

/** Cuerpo común de hada: barbilla fina, cuello, brazos y piernas largas que cuelgan al flotar. */
function fairy(s: Sculpt, b: Body): { host: Host; hand: (side: Side) => V3 } {
  const { hy, hr } = b;
  const wide = b.wide ?? 1;
  const host: Host = { p: [0, hy, 0.02], r: [hr * 1.06 * wide, hr, hr * 0.96] };
  const neck = hy - hr * 0.9;
  s.pivot("head", [0, neck, 0]);
  s.blob("head", b.skin, host.p, host.r, { taper: -0.16 });
  both((side) => s.patch("head", b.cheek, host, [side * 0.72, -0.36], [0.17, 0.1], { lift: 0.014 }));
  s.sweep("body", (t) => mix(b.top, b.skin, smooth(t, 0.78, 0.84)), [[0, b.hip - 0.06, 0], [0, (b.hip + b.shoulder) / 2, 0.01], [0, b.shoulder, 0], [0, neck + 0.1, 0]], (t) => hr * (0.4 - 0.1 * Math.sin(t * Math.PI) + (t > 0.55 ? 0.08 * Math.sin(((t - 0.55) / 0.45) * Math.PI) - smooth(t, 0.75, 1) * 0.2 : 0)), { seg: 20 });
  const A = (b.arm ?? 1) * hr;
  const hand = (side: Side): V3 => [side * (hr * 0.36 + A * 0.86), b.shoulder - A * 0.98, 0.12];
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    const h = hand(side);
    s.pivot(arm, [side * hr * 0.36, b.shoulder, 0]);
    s.sweep(arm, (t) => mix(b.sleeve, b.skin, smooth(t, 0.3, 0.42)), [[side * hr * 0.3, b.shoulder, 0], [side * (hr * 0.4 + A * 0.48), b.shoulder - A * 0.42, 0.01], h], (t) => hr * (0.15 - 0.055 * t), { steps: 20, seg: 12 });
    s.blob(arm, b.skin, h, [hr * 0.145, hr * 0.16, hr * 0.13]);
    for (const d of [-0.5, 0.1, 0.7]) s.blob(arm, b.skin, [h[0] + side * d * hr * 0.12 + side * 0.01, h[1] - hr * 0.15, h[2] + 0.01], [hr * 0.05, hr * 0.085, hr * 0.05]);
    s.blob(arm, b.skin, [h[0] - side * hr * 0.12, h[1] - 0.01, h[2] + hr * 0.07], [hr * 0.05, hr * 0.08, hr * 0.05], { rot: [0, 0, side * 0.6] });
    const leg = `leg${tag}` as const;
    const foot = b.foot ?? 0.05;
    const x = side * hr * 0.2;
    s.pivot(leg, [x, b.hip, 0]);
    s.sweep(leg, (t) => mix(b.stocking, b.shoe, smooth(t, 0.66, 0.72)), [[x, b.hip + 0.02, 0], [x * 1.15, (b.hip + foot) * 0.52, 0.03], [x * 1.1, foot + 0.05, -0.01], [x * 1.15, foot + 0.02, 0.1]], (t) => hr * (0.18 - 0.075 * Math.min(1, t * 1.2)), { steps: 26, seg: 14 });
    if (b.ears) {
      const ear = `ear${tag}` as const;
      const root: V3 = [side * host.r[0] * 0.9, hy - hr * 0.06, 0];
      s.pivot(ear, root);
      const e = b.ears * hr;
      s.sweep(ear, b.skin, [root, [root[0] + side * e * 0.5, root[1] + e * 0.14, -0.03], [root[0] + side * e, root[1] + e * 0.42, -0.08]], (t) => hr * 0.19 * (1 - t * 0.92), { steps: 18, seg: 12, flat: 0.55 });
      s.sweep(ear, b.cheek, [shift(root, side * e * 0.14, 0.01, 0.045), [root[0] + side * e * 0.5, root[1] + e * 0.14, 0.02], [root[0] + side * e * 0.76, root[1] + e * 0.28, -0.03]], (t) => hr * 0.095 * (1 - t * 0.92), { steps: 14, seg: 10, flat: 0.5 });
    }
  });
  return { host, hand };
}

/** Flequillo partido en mechones; por los lados tapa las sienes y por detrás la nuca. */
const fringe = (front: number, side: number, back: number, locks = 5, depth = 0.16) => (az: number) => {
  const a = Math.abs(az);
  if (a < 0.95) return front - Math.abs(Math.sin(az * locks)) ** 0.7 * depth + 0.25 * depth;
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(front, side, smooth(a, 0.95, 1.25)), back, smooth(a, 1.5, 2.4));
};
const strands = (base: string, dark: string, tip = base, n = 26) => (t: number, az: number) => mix(base, tip, t).lerp(new THREE.Color(dark), Math.abs(Math.sin(az * n * 0.5)) < 0.22 ? 0.45 : 0.06);

const lock = (s: Sculpt, joint: "head" | "tail" | "flow" | "body" | "hat", colors: string[], points: V3[], r: number, tip = 0.1) =>
  s.sweep(joint, (t) => ramp(t, ...colors), points, (t) => r * (Math.sin(0.7 + t * 1.6) * (1 - smooth(t, 0.45, 1) * (1 - tip))), { steps: 30, seg: 14 });

const face = ({ host }: { host: Host }, y = 0.46): V3 => [0, host.p[1] - host.r[1] * y, host.p[2] + host.r[2] * 0.9];
const crownOf = (h: Host, up = 0.06): V3 => [0, h.p[1] + h.r[1] + up, h.p[2]];

function flower(s: Sculpt, joint: "head" | "body" | "hat" | "armR", p: V3, r: number, color: string, tip: string, core: string, n = 6, rot: V3 = [0, 0, 0]) {
  const spin = new THREE.Euler(...rot);
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const d = new THREE.Vector3(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, 0).applyEuler(spin);
    s.blob(joint, i % 2 ? color : tip, [p[0] + d.x, p[1] + d.y, p[2] + d.z], [r * 0.5, r * 0.34, r * 0.15], { rot: [rot[0], rot[1], rot[2] + a], detail: 9 });
  }
  const d = new THREE.Vector3(0, 0, r * 0.12).applyEuler(spin);
  s.blob(joint, core, [p[0] + d.x, p[1] + d.y, p[2] + d.z], [r * 0.28, r * 0.28, r * 0.2]);
}

/** Pétalos colgando en corona: faldas y cuellos. */
function petalRing(s: Sculpt, joint: "body" | "head", y: number, r: number, len: number, n: number, open: number, colors: [string, string], twist = 0) {
  for (let i = 0; i < n; i += 1) {
    const a = ((i + twist) / n) * Math.PI * 2;
    const w = (r * Math.PI * 1.45) / n + len * 0.12;
    const shape = petal([[0, 0.02], [w, -len * 0.28], [w * 0.92, -len * 0.72], [0, -len], [-w * 0.92, -len * 0.72], [-w, -len * 0.28]]);
    s.sheet(joint, (q, _k, u, v) => mix(colors[0], colors[1], smooth(-v / len, 0.15, 1)).lerp(new THREE.Color(colors[0]), Math.abs(u) < 0.008 && q < 0.9 ? 0.6 : 0), shape, { at: [Math.sin(a) * r, y, Math.cos(a) * r], rot: [-open, a, 0], from: [0, -len * 0.45], bend: (u, v) => -u * u * 1.4 + 0.5 * v * v, rings: 8, seg: 44 });
  }
}

const BUTTERFLY: Array<[number, number]> = [[0, 0], [0.22, 0.34], [0.58, 0.74], [0.98, 0.9], [1.14, 0.7], [1.04, 0.36], [0.82, 0.08], [0.4, -0.04]];
const HIND: Array<[number, number]> = [[0, 0], [0.42, 0.0], [0.78, -0.1], [0.84, -0.38], [0.62, -0.68], [0.34, -0.66], [0.14, -0.34]];

// ── Hadita: una cara asomando de un capullo ───────────────

function hadita(s: Sculpt): Figure {
  const host: Host = { p: [0, 0.72, 0.02], r: [0.47, 0.43, 0.43] };
  s.pivot("head", [0, 0.36, 0]);
  s.blob("head", "#ffe3ec", host.p, host.r, { taper: -0.08 });
  both((side) => s.patch("head", "#ff8fb8", host, [side * 0.78, -0.34], [0.18, 0.11], { lift: 0.014 }));
  // Capucha de pétalos cerrada en punta
  const hood = (t: number, az: number) => ramp(t, "#ff5fa8", "#ff8cc6", "#ffc4e2").lerp(new THREE.Color("#e0478f"), Math.abs(Math.sin(az * 2.5 + 0.4)) < 0.1 ? 0.55 : 0);
  s.shell("head", hood, { p: [0, 0.72, -0.02], r: [0.5, 0.47, 0.47] }, (az) => (Math.abs(az) < 1.05 ? 0.66 - Math.abs(az) * 0.12 : THREE.MathUtils.lerp(0.53, -1.25, smooth(Math.abs(az), 1.05, 1.5))), { out: 1.1, lift: (t, az) => 0.62 * (1 - t) ** 3.2 + 0.035 * Math.abs(Math.cos(az * 2.5 + 0.4)) });
  lock(s, "head", ["#ffb02e", "#ffe08a"], [[0.02, 1.08, 0.34], [-0.14, 1.02, 0.47], [-0.22, 0.9, 0.46], [-0.1, 0.9, 0.5]], 0.055);
  lock(s, "head", ["#ffb02e", "#ffe08a"], [[0.02, 1.08, 0.34], [0.16, 1.04, 0.46], [0.27, 0.94, 0.42]], 0.055);
  // Sépalos y cuerpo de botón
  s.lathe("body", (t) => ramp(t, "#8ce99a", "#57c774"), [[0.3, 0.42], [0.31, 0.3], [0.22, 0.18], [0.02, 0.12]]);
  petalRing(s, "body", 0.42, 0.24, 0.3, 7, 0.75, ["#57c774", "#b9f5b0"]);
  both((side, tag) => {
    s.pivot(`leg${tag}`, [side * 0.12, 0.2, 0.05]);
    s.sweep(`leg${tag}`, "#ffe3ec", [[side * 0.12, 0.2, 0.04], [side * 0.14, 0.08, 0.05], [side * 0.15, 0.05, 0.14]], () => 0.05, { steps: 12, seg: 10 });
    s.pivot(`arm${tag}`, [side * 0.26, 0.36, 0.14]);
    s.sweep(`arm${tag}`, "#ffe3ec", [[side * 0.22, 0.36, 0.16], [side * 0.36, 0.31, 0.28], [side * 0.38, 0.36, 0.4]], () => 0.052, { steps: 12, seg: 10 });
    s.pivot(`ear${tag}`, [side * 0.12, 1.2, 0.1]);
    s.sweep(`ear${tag}`, "#57c774", [[side * 0.1, 1.16, 0.12], [side * 0.22, 1.36, 0.2], [side * 0.42, 1.4, 0.24], [side * 0.46, 1.28, 0.25]], () => 0.018, { steps: 20, seg: 8 });
    s.as("glow", () => s.blob(`ear${tag}`, "#fff0a0", [side * 0.46, 1.25, 0.25], [0.062, 0.062, 0.062]));
  });
  const round: Array<[number, number]> = [[0, 0], [0.16, 0.3], [0.44, 0.5], [0.72, 0.38], [0.74, 0.1], [0.44, -0.06]];
  flyWings(s, { at: [0.18, 0.56, -0.42], size: 0.98, upper: round, lower: round.map(([u, v]) => [u * 0.72, -v * 0.72]), colors: ["#ffffff", "#ffd6ec", "#ffb3da"], rim: "#ff8cc6", rimWidth: 0.07, vein: "#ffffff", veins: 5, veil: true });
  return { head: host, body: { p: [0, 0.3, 0], r: [0.45, 0.3, 0.4] }, eyes: [0.46, -0.08], mouth: face({ host }, 0.42), crown: [0, 1.2, 0] };
}

// ── Pétalo: falda de tulipán y moños de rosa ──────────────

function petalo(s: Sculpt): Figure {
  const f = fairy(s, { hy: 1.1, hr: 0.41, skin: "#ffe6e0", cheek: "#ff9fbe", shoulder: 0.72, hip: 0.44, sleeve: "#ff85c2", stocking: "#ffe6e0", shoe: "#57b36a", top: "#ff85c2", ears: 0.55, foot: 0.06 });
  s.shell("head", strands("#ff6fb0", "#d13f86", "#ff9dcb"), f.host, fringe(0.52, -0.25, -0.7, 4, 0.2), { out: 1.1 });
  // Moños enroscados como rosas
  both((side) => {
    const c: V3 = [side * 0.36, 1.45, -0.04];
    s.blob("head", "#ff6fb0", c, [0.19, 0.18, 0.17]);
    for (let ring = 0; ring < 3; ring += 1)
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + ring * 0.6;
        const r = 0.17 - ring * 0.055;
        s.blob("head", ring % 2 ? "#ff9dcb" : ring ? "#e0508f" : "#ffb8da", [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + 0.06 + ring * 0.055], [0.09 - ring * 0.018, 0.07 - ring * 0.012, 0.045], { rot: [0, 0, a + Math.PI / 2], detail: 8 });
      }
    for (const d of [-0.5, 0.35]) s.blob("head", "#57b36a", [side * (0.56 + d * 0.06), 1.38 + d * 0.12, -0.04], [0.15, 0.05, 0.03], { rot: [0, 0, side * (d - 0.3)], taper: 0 });
  });
  petalRing(s, "body", 0.6, 0.13, 0.46, 6, 0.62, ["#ff5fa5", "#ffd0e6"], 0.5);
  petalRing(s, "body", 0.62, 0.12, 0.36, 6, 0.8, ["#ff85c2", "#ffe6f2"]);
  petalRing(s, "body", 0.79, 0.1, 0.2, 7, 1.0, ["#57b36a", "#a9eba3"]);
  // Varita de margarita
  const h = f.hand(1);
  s.sweep("armR", "#57b36a", [[h[0], h[1] - 0.14, h[2] + 0.05], [h[0] + 0.05, h[1] + 0.16, h[2] + 0.06], [h[0] + 0.14, h[1] + 0.42, h[2] + 0.04]], () => 0.02, { steps: 14, seg: 8 });
  flower(s, "armR", [h[0] + 0.15, h[1] + 0.47, h[2] + 0.06], 0.16, "#ffffff", "#fff3f9", "#ffd43b", 8);
  // Alas de hoja
  const leaf: Array<[number, number]> = [[0, 0], [0.16, 0.34], [0.48, 0.66], [0.96, 0.82], [0.9, 0.42], [0.6, 0.1]];
  flyWings(s, { at: [0.08, 0.72, -0.14], size: 0.98, upper: leaf, lower: [[0, 0], [0.34, 0.02], [0.68, -0.18], [0.84, -0.52], [0.44, -0.46], [0.14, -0.22]], colors: ["#e9ffd9", "#a9eba3", "#6fd086"], rim: "#3f9a57", rimWidth: 0.05, vein: "#ffffff", veins: 9 });
  return { head: f.host, body: { p: [0, 0.6, 0], r: [0.34, 0.3, 0.3] }, eyes: [0.44, -0.12], mouth: face(f), crown: crownOf(f.host) };
}

// ── Duendín: orejudo, gorro largo y zapatos de punta ───────

function duende(s: Sculpt): Figure {
  const f = fairy(s, { hy: 1.0, hr: 0.4, wide: 1.22, skin: "#a8f0a4", cheek: "#ff9f80", shoulder: 0.64, hip: 0.4, sleeve: "#8a5a34", stocking: "#6fcf7a", shoe: "#8a5a34", top: "#b5793f", ears: 1.45, foot: 0.07, arm: 1.05 });
  for (const [a, e] of [[-0.62, -0.12], [-0.5, -0.2], [0.62, -0.12], [0.5, -0.2], [0.74, -0.18], [-0.74, -0.18]]) s.patch("head", "#5fb968", f.host, [a, e - 0.12], [0.03, 0.03]);
  s.blob("head", "#8fe08f", [0, 0.96, 0.44], [0.065, 0.055, 0.075]);
  both((side) => {
    s.patch("head", "#b4501f", f.host, [side * 0.46, 0.34], [0.2, 0.055], { roll: -side * 0.34, lift: 0.05 });
    s.blob("head", "#ffffff", [side * 0.075, 0.795, 0.385], [0.026, 0.045, 0.02], { taper: -0.7 });
    // Zapatos con la punta enroscada
    const x = side * 0.09;
    s.sweep(`leg${side < 0 ? "L" : "R"}`, "#8a5a34", [[x, 0.1, 0.02], [x, 0.07, 0.18], [x, 0.11, 0.3], [x, 0.2, 0.31], [x, 0.2, 0.25]], (t) => 0.075 * (1 - t * 0.7), { steps: 22, seg: 12 });
    s.as("glow", () => s.blob(`leg${side < 0 ? "L" : "R"}`, "#ffe08a", [x, 0.19, 0.24], [0.035, 0.035, 0.035]));
  });
  // Pelo naranja despeinado bajo un gorro larguísimo
  s.shell("head", strands("#d8632a", "#a8451a", "#ff9a4d"), f.host, fringe(0.56, -0.1, -0.6, 5, 0.2), { out: 1.08 });
  for (let i = 0; i < 9; i += 1) {
    const a = ((i - 4) / 4) * 1.5;
    lock(s, "head", ["#d8632a", "#ff9a4d"], [[Math.sin(a) * 0.4, 1.24, Math.cos(a) * 0.28], [Math.sin(a) * 0.5, 1.16, Math.cos(a) * 0.38], [Math.sin(a) * 0.58, 1.18 + (i % 2) * 0.07, Math.cos(a) * 0.44]], 0.075);
  }
  s.sweep("hat", (t) => ((t * 6) % 1 < 0.42 ? "#2f9e44" : "#57c763"), [[0, 1.2, -0.02], [0.02, 1.48, -0.06], [0.2, 1.72, -0.12], [0.5, 1.68, -0.1], [0.62, 1.4, -0.02]], (t) => 0.41 * (1 - t) ** 0.85 + 0.035, { steps: 50, seg: 28 });
  s.solid("hat", "#ffe08a", new THREE.TorusGeometry(0.4, 0.055, 12, 40), [0, 1.235, -0.02], [Math.PI / 2, 0, 0]);
  s.as("glow", () => s.blob("hat", "#ffd43b", [0.63, 1.33, 0], [0.075, 0.075, 0.075]));
  petalRing(s, "body", 0.56, 0.13, 0.28, 7, 0.55, ["#2f9e44", "#8fdc7f"]);
  s.solid("body", "#6b4226", new THREE.TorusGeometry(0.155, 0.028, 8, 28), [0, 0.53, 0], [Math.PI / 2, 0, 0]);
  s.blob("body", "#ffd43b", [0, 0.53, 0.17], [0.05, 0.042, 0.02], { square: 4 });
  const blade: Array<[number, number]> = [[0, 0], [0.3, 0.17], [0.82, 0.42], [1.16, 0.5], [1.14, 0.34], [0.62, 0.1]];
  flyWings(s, { at: [0.07, 0.66, -0.12], size: 0.94, upper: blade, lower: blade.map(([u, v]) => [u * 0.84, v * 0.35 - u * 0.26]), colors: ["#f6ffd8", "#c8f59a", "#8fe08f"], rim: "#4ba35a", rimWidth: 0.05, vein: "#4ba35a", veins: 12, veil: true });
  return { head: f.host, body: { p: [0, 0.55, 0], r: [0.34, 0.3, 0.3] }, eyes: [0.5, -0.04], mouth: face(f, 0.4), crown: [0, 1.4, 0.02], hatWidth: 0.86 };
}

// ── Sílfide: hecha de viento ──────────────────────────────

function silfide(s: Sculpt): Figure {
  const f = fairy(s, { hy: 1.5, hr: 0.36, skin: "#eafcff", cheek: "#ffb3cf", shoulder: 1.1, hip: 0.76, sleeve: "#a0e7e5", stocking: "#eafcff", shoe: "#45b7c5", top: "#6fd6dc", ears: 0.9, arm: 1.15, foot: 0.05 });
  s.shell("head", strands("#8ff0ea", "#3aa9bd", "#c9fff8"), f.host, (az) => (Math.abs(az) < 1 ? 0.36 + az * 0.3 - Math.abs(Math.sin(az * 4)) * 0.1 : fringe(0.4, -0.1, -0.5)(az)), { out: 1.09 });
  // Melena que el viento se lleva hacia un lado
  const gust: Array<[number, number, number]> = [[0.2, 0.3, 0.13], [0.1, 0.16, 0.14], [0.0, 0.02, 0.14], [-0.1, -0.14, 0.12], [-0.2, -0.3, 0.1], [0.28, 0.44, 0.09]];
  gust.forEach(([y, lift, r], i) =>
    lock(s, "head", ["#8ff0ea", "#6fd6dc", "#d8fffb", "#ffffff"], [[-0.16, 1.58 + y, -0.16], [-0.5, 1.6 + y * 1.2, -0.3], [-0.86, 1.5 + y + lift * 0.3, -0.24], [-1.14, 1.64 + y + lift * 0.5 + (i % 2) * 0.08, -0.1], [-1.34, 1.56 + y + lift, -0.06]], r, 0.05)
  );
  lock(s, "head", ["#8ff0ea", "#d8fffb"], [[0.16, 1.82, 0.2], [0.34, 1.66, 0.24], [0.38, 1.44, 0.2], [0.3, 1.3, 0.24]], 0.06);
  // Vestido de gasa cortado en diagonal
  const gauze = (t: number, a: number) => mix("#6fd6dc", "#f2ffff", smooth(t, 0.1, 1)).lerp(new THREE.Color("#ffd6e8"), Math.sin(a * 2 + t * 5) > 0.75 ? 0.5 : 0);
  s.lathe("body", gauze, [[0.13, 0.98], [0.12, 0.86], [0.24, 0.68], [0.42, 0.46], [0.4, 0.45], [0.05, 0.62]], { fold: (t, a) => 0.12 * smooth(t, 0.3, 0.75) * Math.cos(a * 7), drop: (t, a) => smooth(t, 0.4, 0.8) * Math.sin(a) * 0.17, steps: 34, seg: 84 });
  s.pivot("tail", [0, 0.96, -0.12]).pivot("flow", [0.56, 0.82, -0.36]);
  for (const [dy, c] of [[0, "#ffd6e8"], [-0.13, "#fff3b0"]] as const) {
    s.sweep("tail", c, [[0, 0.96 + dy * 0.4, -0.1], [0.3, 0.92 + dy, -0.34], [0.58, 0.82 + dy, -0.36]], () => 0.07, { steps: 18, seg: 12, flat: 0.35 });
    s.sweep("flow", (t) => mix(c, "#ffffff", t), [[0.54, 0.84 + dy, -0.36], [0.84, 0.66 + dy, -0.3], [1.1, 0.8 + dy * 1.6, -0.2], [1.36, 0.68 + dy * 2, -0.16]], (t) => 0.072 * (1 - t * 0.85), { steps: 24, seg: 12, flat: 0.35 });
  }
  both((side, tag) => {
    const h = f.hand(side);
    s.solid(`arm${tag}`, "#fff3b0", new THREE.TorusGeometry(0.062, 0.016, 8, 20), [h[0] - side * 0.03, h[1] + 0.08, h[2] - 0.02], [1.1, 0, side * 0.6]);
  });
  s.as("glow", () => star(s, "head", "#fff3b0", [0.1, 1.77, 0.33], 0.06, [-0.5, 0.2, 0]));
  // Alas de golondrina, largas y afiladas
  flyWings(s, { at: [0.07, 1.1, -0.12], size: 1.16, upper: [[0, 0], [0.2, 0.42], [0.58, 0.86], [1.16, 1.12], [0.98, 0.66], [0.62, 0.18]], lower: [[0, 0], [0.38, -0.04], [0.66, -0.26], [0.74, -0.6], [0.98, -1.0], [0.56, -0.74], [0.18, -0.36]], colors: ["#ffffff", "#c9fbff", "#8fe6ee"], lowerColors: ["#ffffff", "#ffe3f0", "#ffc4dd"], rim: "#45b7c5", rimWidth: 0.045, vein: "#ffffff", veins: 9, veil: true });
  return { head: f.host, body: { p: [0, 0.95, 0], r: [0.34, 0.4, 0.3] }, eyes: [0.45, -0.12], mouth: face(f), crown: crownOf(f.host) };
}

// ── Rocío: gota de agua con falda de medusa ───────────────

function rocio(s: Sculpt): Figure {
  const f = fairy(s, { hy: 1.42, hr: 0.38, skin: "#f1e4ff", cheek: "#ff9fd0", shoulder: 1.0, hip: 0.7, sleeve: "#b98aff", stocking: "#d9c2ff", shoe: "#8a4fe0", top: "#a566f0", ears: 0.5, foot: 0.08 });
  s.shell("head", strands("#a566f0", "#6a2fb8", "#7fd8f5"), f.host, fringe(0.42, -0.35, -0.85, 3, 0.18), { out: 1.08 });
  both((side) => lock(s, "head", ["#a566f0", "#8fb4f8", "#8ff0f5"], [[side * 0.34, 1.5, 0.04], [side * 0.44, 1.26, 0.08], [side * 0.4, 1.06, 0.12], [side * 0.48, 0.96, 0.12]], 0.1));
  // Una gran gota la envuelve y acaba en punta rizada
  s.as("veil", () => s.lathe("head", (t) => ramp(t, "#ffffff", "#b7f3ff", "#8fd3ff", "#cdb4ff"), [[0.01, 2.34], [0.05, 2.2], [0.16, 2.02], [0.36, 1.8], [0.5, 1.52], [0.44, 1.24], [0.3, 1.1]], { at: [0, 0, -0.2], deep: 0.72, spine: (t) => [0.16 * (1 - t) ** 3, 0], steps: 36 }));
  s.blob("head", "#ffffff", [-0.2, 1.98, 0.0], [0.035, 0.08, 0.02], { rot: [-0.4, -0.5, 0.5] });
  s.as("glow", () => s.blob("hat", "#dffcff", [0, 1.84, 0.1], [0.07, 0.1, 0.07], { taper: 0.75 }));
  // Medusa: dos campanas y flecos con gotas
  const bell = (len: number, r: number, top: number): Array<[number, number]> => [[0.12, top], [0.24, top - 0.04], [r, top - len * 0.5], [r * 1.08, top - len], [r * 0.96, top - len - 0.01], [0.1, top - len * 0.6]];
  s.lathe("body", (t, a) => ramp(t, "#8a4fe0", "#b98aff", "#8ff0f5").lerp(new THREE.Color("#ffffff"), Math.abs(Math.sin(a * 5)) < 0.12 ? 0.5 : 0), bell(0.26, 0.33, 0.9), { fold: (t, a) => 0.03 * t * Math.cos(a * 10), seg: 80 });
  s.as("veil", () => s.lathe("body", (t) => ramp(t, "#d9c2ff", "#b7f3ff", "#ffffff"), bell(0.36, 0.48, 0.88), { fold: (t, a) => 0.07 * t * Math.cos(a * 8), drop: (t, a) => -0.05 * smooth(t, 0.5, 0.75) * Math.cos(a * 8), seg: 80 }));
  for (let i = 0; i < 8; i += 1) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const x = Math.sin(a) * 0.4;
    const z = Math.cos(a) * 0.4;
    const len = i % 2 ? 0.24 : 0.14;
    s.sweep("body", "#c9f6ff", [[x, 0.56, z], [x * 1.08, 0.56 - len * 0.5, z * 1.08], [x * 1.02, 0.56 - len, z * 1.02]], () => 0.012, { steps: 10, seg: 6 });
    s.as("glow", () => s.blob("body", "#bff6ff", [x * 1.02, 0.53 - len, z * 1.02], [0.036, 0.05, 0.036], { taper: 0.6 }));
  }
  // Gotitas que la rodean
  s.pivot("orbit", [0, 1.2, 0]);
  s.as("veil", () => {
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const r = 0.05 + (i % 3) * 0.022;
      s.blob("orbit", "#bff0ff", [Math.sin(a) * 0.86, 0.94 + Math.sin(i * 2.4) * 0.2, Math.cos(a) * 0.86], [r, r * 1.3, r], { taper: 0.5 });
    }
  });
  const drop: Array<[number, number]> = [[0, 0], [0.28, 0.42], [0.66, 0.72], [0.98, 0.66], [1.02, 0.36], [0.76, 0.1], [0.36, 0]];
  flyWings(s, { at: [0.08, 1.02, -0.14], size: 1.0, upper: drop, lower: drop.map(([u, v]) => [u * 0.78, -v * 0.86]), colors: ["#ffffff", "#e6d4ff", "#b7e9ff"], rim: "#b98aff", rimWidth: 0.11, dots: "#ffffff", vein: "#ffffff", veins: 7, veil: true });
  return { head: f.host, body: { p: [0, 0.85, 0], r: [0.38, 0.4, 0.34] }, eyes: [0.45, -0.12], mouth: face(f), crown: crownOf(f.host, 0.1) };
}

// ── Reina: traje de gala, moño alto y alas de monarca ──────

function reina(s: Sculpt): Figure {
  const f = fairy(s, { hy: 1.66, hr: 0.36, skin: "#ffe4d6", cheek: "#ff9fb8", shoulder: 1.24, hip: 0.86, sleeve: "#ff70c8", stocking: "#ffe4d6", shoe: "#ffd43b", top: "#e0409f", ears: 0.7, arm: 1.12, foot: 0.06 });
  // Falda de cola con pliegues, sobrefalda de pétalos y bajo dorado
  s.lathe("body", (t, a) => (t > 0.66 && t < 0.79 ? new THREE.Color("#ffd43b") : ramp(t / 0.8, "#c22585", "#ff70c8", "#ffc4e6").lerp(new THREE.Color("#a8186e"), Math.cos(a * 9) < -0.6 ? 0.25 : 0)), [[0.13, 1.06], [0.14, 0.98], [0.3, 0.8], [0.46, 0.5], [0.58, 0.16], [0.62, 0.05], [0.5, 0.06], [0.1, 0.3]], { fold: (t, a) => 0.08 * smooth(t, 0.2, 0.7) * Math.cos(a * 9), steps: 34, seg: 90, spine: (t) => [0, -0.12 * smooth(t, 0.2, 0.8)] });
  petalRing(s, "body", 1.0, 0.13, 0.5, 7, 0.62, ["#ff8fd4", "#fff0f8"], 0.5);
  petalRing(s, "body", 1.02, 0.12, 0.3, 7, 0.85, ["#ffd43b", "#fff3c4"]);
  // Cuello de abanico
  for (let i = 0; i < 9; i += 1) {
    const a = ((i - 4) / 4) * 1.35;
    s.sheet("body", (q) => mix("#ffffff", "#ff9fdc", q), petal([[0, 0], [0.085, 0.2], [0.06, 0.4], [0, 0.46], [-0.06, 0.4], [-0.085, 0.2]]), { at: [Math.sin(a) * 0.1, 1.24 + Math.cos(a) * 0.02, -0.12], rot: [-0.35, 0, -a], from: [0, 0.2], rings: 6, seg: 30 });
  }
  gem(s, "body", "#72efdd", [0, 1.2, 0.15], [0.045, 0.06, 0.03]);
  s.shell("head", strands("#8f2f6b", "#5c1a45", "#c2508f"), f.host, fringe(0.5, -0.25, -0.75, 2, 0.24), { out: 1.1 });
  // Recogido en tres pisos y tirabuzones
  for (const [y, r] of [[2.04, 0.27], [2.2, 0.21], [2.33, 0.13]]) s.blob("head", "#8f2f6b", [0, y, -0.1], [r, r * 0.56, r]);
  for (let i = 0; i < 16; i += 1) s.blob("head", "#c2508f", [Math.sin(i * 0.9) * (0.27 - i * 0.011), 2.0 + i * 0.024, -0.1 + Math.cos(i * 0.9) * (0.27 - i * 0.011)], [0.055, 0.045, 0.055], { detail: 6 });
  both((side) => {
    for (let i = 0; i < 9; i += 1) s.blob("head", i % 2 ? "#c2508f" : "#8f2f6b", [side * (0.39 + Math.sin(i * 1.6) * 0.03), 1.56 - i * 0.062, 0.06 + Math.cos(i * 1.6) * 0.03], [0.07 - i * 0.003, 0.05, 0.07 - i * 0.003], { detail: 7 });
    s.as("glow", () => s.blob("head", "#a8fff2", [side * 0.43, 1.42, 0.18], [0.028, 0.045, 0.028], { taper: 0.6 }));
  });
  // Corona abierta
  s.solid("hat", "#ffd43b", new THREE.TorusGeometry(0.27, 0.03, 10, 48), [0, 1.96, 0.04], [Math.PI / 2 - 0.16, 0, 0]);
  for (let i = 0; i < 9; i += 1) {
    const a = ((i - 4) / 4) * 1.9;
    const h = 0.28 - Math.abs(i - 4) * 0.04;
    const at: V3 = [Math.sin(a) * 0.27, 1.97 + Math.cos(a) * 0.035 + h * 0.5, 0.04 + Math.cos(a) * 0.27];
    s.blob("hat", "#ffd43b", at, [0.04, h * 0.56, 0.026], { rot: [0.14 * Math.cos(a), a, -0.14 * Math.sin(a)], taper: 0.7, detail: 9 });
    gem(s, "hat", i % 2 ? "#ff5fb8" : "#72efdd", [at[0], at[1] + h * 0.56, at[2]], [0.03, 0.042, 0.03]);
  }
  const h = f.hand(1);
  s.sweep("armR", "#ffd43b", [[h[0], h[1] - 0.3, h[2] + 0.06], [h[0], h[1] + 0.1, h[2] + 0.06], [h[0] + 0.02, h[1] + 0.56, h[2] + 0.05]], () => 0.021, { steps: 14, seg: 10 });
  s.solid("armR", "#ffd43b", new THREE.TorusGeometry(0.13, 0.02, 8, 30), [h[0] + 0.02, h[1] + 0.7, h[2] + 0.05]);
  s.as("glow", () => star(s, "armR", "#ff9fe0", [h[0] + 0.02, h[1] + 0.7, h[2] + 0.04], 0.085));
  flyWings(s, { at: [0.08, 1.24, -0.17], size: 1.46, upper: BUTTERFLY, lower: HIND, colors: ["#fff6c9", "#ffb347", "#ff5fb0", "#d42a8c"], lowerColors: ["#fff6c9", "#ff9fd4", "#e0409f"], rim: "#4a1240", rimWidth: 0.16, vein: "#4a1240", veins: 7, dots: "#fff3c4", eye: { upper: [0.84, 0.62, 0.15], lower: [0.58, -0.36, 0.14], colors: ["#ffd43b", "#4a1240", "#72efdd", "#ffffff"] } });
  return { head: f.host, body: { p: [0, 0.9, 0], r: [0.44, 0.5, 0.4] }, eyes: [0.44, -0.12], mouth: face(f), crown: crownOf(f.host) };
}

// ── Aurora: melena de luces del norte y alas de luna ───────

function aurora(s: Sculpt): Figure {
  const f = fairy(s, { hy: 1.68, hr: 0.37, skin: "#fff0e6", cheek: "#ff9fc0", shoulder: 1.24, hip: 0.88, sleeve: "#72efdd", stocking: "#e9fffb", shoe: "#ff9ebb", top: "#4fd1c5", ears: 0.8, arm: 1.15, foot: 0.06 });
  const sky = ["#3fd6c0", "#72efdd", "#a3b8ff", "#ff9ebb", "#ffd48a"];
  s.shell("head", (t, az) => ramp(0.15 + t * 0.25 + Math.sin(az * 2) * 0.1, ...sky).lerp(new THREE.Color("#2ba99b"), Math.abs(Math.sin(az * 11)) < 0.18 ? 0.3 : 0), f.host, fringe(0.46, -0.3, -0.8, 3, 0.22), { out: 1.1 });
  // La melena cae hasta los pies y se abre como una aurora
  s.pivot("tail", [0, 1.62, -0.24]).pivot("flow", [0, 0.96, -0.5]);
  for (let i = 0; i < 9; i += 1) {
    const k = (i - 4) / 4;
    const wave = i % 2 ? 0.07 : -0.07;
    const c = [0, 0.25, 0.5, 0.75, 1].map((t) => `#${ramp((t * 0.8 + (i % 3) * 0.1) % 1, ...sky).getHexString()}`);
    const mid: V3 = [k * 0.56 + wave * 0.4, 0.98, -0.44 - (1 - k * k) * 0.08];
    s.sweep("tail", (t) => ramp(t, ...c.slice(0, 3)), [[k * 0.28, 1.74 - Math.abs(k) * 0.12, -0.24], [k * 0.46 + wave, 1.34, -0.42], mid, [mid[0] + k * 0.03, 0.8, mid[2]]], (t) => 0.1 + 0.03 * t, { steps: 30, seg: 14 });
    s.sweep("flow", (t) => ramp(t, ...c.slice(2)), [shift(mid, -k * 0.02, 0.14, 0.01), mid, [k * 0.68 - wave, 0.66, -0.48], [k * 0.86 + wave * 1.5, 0.38, -0.4], [k * 1.06 - wave, 0.2, -0.3]], (t) => 0.13 * (1 - t ** 1.7 * 0.95), { steps: 34, seg: 14 });
  }
  both((side) => lock(s, "head", ["#72efdd", "#a3b8ff", "#ff9ebb"], [[side * 0.34, 1.72, 0.1], [side * 0.42, 1.48, 0.14], [side * 0.34, 1.24, 0.2], [side * 0.42, 1.06, 0.2]], 0.08));
  s.lathe("body", (t, a) => ramp(t, "#4fd1c5", "#a3e8ff", "#d6c4ff", "#ffb8d2", "#ffe3a8").lerp(new THREE.Color("#ffffff"), Math.cos(a * 8) > 0.8 ? 0.4 : 0), [[0.13, 1.08], [0.13, 0.98], [0.22, 0.78], [0.3, 0.52], [0.46, 0.28], [0.43, 0.27], [0.06, 0.5]], { fold: (t, a) => 0.11 * smooth(t, 0.35, 0.8) * Math.cos(a * 8), steps: 40, seg: 96 });
  s.as("glow", () => {
    star(s, "hat", "#fff6c9", [0, 2.02, 0.28], 0.085, [-0.35, 0, 0]);
    both((side) => {
      star(s, "hat", "#ffd0e2", [side * 0.17, 1.98, 0.27], 0.05, [-0.3, side * 0.5, 0]);
      star(s, "hat", "#b8fff4", [side * 0.29, 1.89, 0.22], 0.04, [-0.2, side * 0.9, 0]);
    });
  });
  // Alas de polilla luna con colas larguísimas
  flyWings(s, { at: [0.08, 1.26, -0.2], size: 1.32, upper: [[0, 0], [0.18, 0.36], [0.56, 0.66], [1.08, 0.74], [1.26, 0.52], [1.02, 0.3], [0.78, 0.04], [0.36, -0.06]], lower: [[0, 0], [0.42, -0.02], [0.7, -0.16], [0.7, -0.42], [0.62, -0.64], [0.78, -0.86], [0.62, -0.94], [0.42, -0.7], [0.3, -0.46], [0.12, -0.2]], colors: ["#ffffff", "#c9fff2", "#8ff0d8", "#b6c8ff"], lowerColors: ["#ffffff", "#c9fff2", "#ffc4dc", "#ffe3a8"], rim: "#ff9ebb", rimWidth: 0.06, vein: "#ffffff", veins: 8, eye: { upper: [0.74, 0.42, 0.11], lower: [0.46, -0.28, 0.1], colors: ["#ffd48a", "#ff6f9f", "#3a2a6b", "#ffffff"] }, veil: true });
  return { head: f.host, body: { p: [0, 1, 0], r: [0.4, 0.5, 0.36] }, eyes: [0.44, -0.13], mouth: face(f), crown: crownOf(f.host) };
}

// ── Musguina: seta viviente ───────────────────────────────

function musgo(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.22, 0.02], r: [0.47, 0.46, 0.44] };
  s.pivot("head", [0, 0.84, 0]);
  s.blob("head", "#fdf3dd", host.p, host.r);
  both((side) => s.patch("head", "#ff9f8f", host, [side * 0.74, -0.32], [0.17, 0.1], { lift: 0.014 }));
  // Sombrero enorme, algo ladeado, con láminas por debajo
  const spots: Array<[number, number, number]> = [[0.3, 0.34, 0.17], [-0.7, 0.52, 0.2], [1.3, 0.55, 0.19], [2.4, 0.4, 0.18], [-1.9, 0.5, 0.2], [0.1, 0.74, 0.11], [-1.25, 0.28, 0.1], [0.85, 0.26, 0.1], [3.0, 0.72, 0.13], [-2.7, 0.3, 0.12], [-0.2, 0.12, 0.1]];
  const cap = (t: number, a: number) => {
    for (const [sa, st, r] of spots) {
      const da = Math.atan2(Math.sin(a - sa), Math.cos(a - sa)) * Math.sin(Math.min(1, st * 1.5) * 1.5) * 0.75;
      const d = Math.hypot(da, (t * 1.45 - st) * 1.15);
      if (d < r + 0.02) return mix("#fff6e0", "#d93a3a", smooth(d, r - 0.02, r + 0.02));
    }
    return t < 0.7 ? ramp(t / 0.7, "#ff6b5e", "#d93a3a", "#b02230") : Math.cos(a * 34) > 0.1 ? new THREE.Color("#ffe9c9") : new THREE.Color("#e5bd8f");
  };
  s.lathe("head", cap, [[0.01, 2.16], [0.3, 2.11], [0.62, 1.94], [0.86, 1.66], [0.95, 1.43], [0.9, 1.35], [0.6, 1.42], [0.34, 1.5]], { at: [0, 0.1, 0], rot: [-0.04, 0, -0.07], fold: (t, a) => 0.025 * Math.cos(a * 5) * t, steps: 64, seg: 140 });
  // Setitas y hojas sobre el sombrero
  for (const [x, y, z, k] of [[-0.4, 2.17, 0.22, 1], [-0.58, 2.05, 0.16, 0.7]]) {
    s.sweep("head", "#fdf3dd", [[x, y - 0.1, z], [x - 0.02, y + 0.08 * k, z]], () => 0.035 * k, { steps: 8, seg: 10 });
    s.lathe("head", "#ffb04d", [[0.01, 0.1 * k], [0.08 * k, 0.06 * k], [0.1 * k, 0], [0.02, 0.01]], { at: [x - 0.02, y + 0.06 * k, z], steps: 12, seg: 20 });
  }
  // Cuerpo de tallo con delantal de musgo y cestita
  s.lathe("body", (t) => ramp(t, "#fdf3dd", "#f3e2bd"), [[0.28, 0.96], [0.33, 0.7], [0.42, 0.4], [0.4, 0.24], [0.05, 0.2]], { fold: (_t, a) => 0.02 * Math.cos(a * 11) });
  for (let row = 0; row < 3; row += 1)
    for (let i = 0; i < 16; i += 1) {
      const a = ((i + row * 0.5) / 16) * Math.PI * 2;
      const r = 0.34 + row * 0.05;
      s.blob("body", ["#2d6a4f", "#40916c", "#74c69d"][(i + row) % 3], [Math.sin(a) * r, 0.84 - row * 0.1 - (i % 2) * 0.02, Math.cos(a) * r], [0.085, 0.1, 0.06], { rot: [0.25, a, 0], taper: -0.4, detail: 7 });
    }
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.32, 0.8, 0.04]);
    s.sweep(arm, (t) => mix("#40916c", "#fdf3dd", smooth(t, 0.3, 0.45)), [[side * 0.28, 0.8, 0.04], [side * 0.5, 0.66, 0.1], [side * 0.58, 0.48, 0.18]], (t) => 0.085 - 0.02 * t, { steps: 18, seg: 14 });
    s.blob(arm, "#fdf3dd", [side * 0.59, 0.46, 0.19], [0.085, 0.085, 0.08]);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.16, 0.3, 0.02]);
    s.sweep(leg, "#f3e2bd", [[side * 0.16, 0.3, 0.02], [side * 0.17, 0.1, 0.03]], () => 0.085, { steps: 8, seg: 14 });
    s.blob(leg, "#8a5a34", [side * 0.17, 0.08, 0.08], [0.11, 0.08, 0.15]);
    // Trenzas de musgo con flor
    for (let i = 0; i < 5; i += 1) s.blob("head", i % 2 ? "#74c69d" : "#40916c", [side * (0.45 + i * 0.014), 1.24 - i * 0.1, 0.16], [0.085 - i * 0.006, 0.075, 0.08 - i * 0.006]);
    flower(s, "head", [side * 0.5, 0.78, 0.22], 0.08, "#ffffff", "#ffe3ec", "#ffd43b", 5);
  });
  s.shell("head", strands("#52b788", "#2d6a4f", "#95d5b2", 20), host, fringe(0.34, -0.1, -0.6, 4, 0.2), { out: 1.06 });
  // Farol de luciérnagas
  s.sweep("armR", "#6b4226", [[0.6, 0.36, 0.22], [0.62, 0.5, 0.24], [0.66, 0.36, 0.26]], () => 0.014, { steps: 14, seg: 8 });
  s.as("glow", () => s.blob("armR", "#ffe98a", [0.63, 0.27, 0.24], [0.085, 0.1, 0.085]));
  s.lathe("armR", "#6b4226", [[0.01, 0.06], [0.1, 0.01], [0.09, 0]], { at: [0.63, 0.35, 0.24], steps: 8, seg: 18 });
  const moth: Array<[number, number]> = [[0, 0], [0.16, 0.26], [0.5, 0.44], [0.94, 0.4], [1.06, 0.14], [0.78, -0.08], [0.36, -0.08]];
  flyWings(s, { at: [0.2, 0.84, -0.32], size: 1.14, upper: moth, lower: [[0, 0], [0.4, -0.04], [0.74, -0.16], [0.78, -0.4], [0.5, -0.56], [0.2, -0.36]], colors: ["#f5ffe6", "#c9ecb4", "#8fcf97", "#52a074"], rim: "#2d6a4f", rimWidth: 0.1, dots: "#ffe08a", vein: "#e9ffd9", veins: 8, eye: { upper: [0.72, 0.18, 0.13], lower: [0.52, -0.3, 0.1], colors: ["#2d6a4f", "#ffd43b", "#8a3b1e", "#ffffff"] } });
  return { head: host, body: { p: [0, 0.6, 0], r: [0.46, 0.45, 0.44] }, eyes: [0.45, -0.06], mouth: [0, 1.04, 0.43], crown: [0.07, 2.23, 0], hatWidth: 0.72 };
}

const gaze = (color: string, lashes: string, size = 0.8) => ({ color, pupil: "round" as const, lashes, size, shape: [0.92, 1.3] as [number, number] });

export const FAIRIES: Record<string, Look> = {
  hadita: { main: "#ff9ed2", dark: "#e0478f", light: "#ffe3ec", eye: gaze("#e0409f", "#8f2f6b", 0.98), mouthSize: 0.8, flies: true, seat: 0.2, sculpt: hadita },
  petalo: { main: "#ff85c2", dark: "#d13f86", light: "#ffe6e0", eye: gaze("#3fae62", "#8f2f6b", 0.84), mouthSize: 0.75, flies: true, seat: 0.2, sculpt: petalo },
  duendecillo: { main: "#80ed99", dark: "#2f9e44", light: "#f0fff4", eye: { color: "#ffb52e", pupil: "round", size: 0.86, shape: [1, 1.1], tilt: 0.2 }, mouthSize: 1.25, flies: true, seat: 0.2, sculpt: duende },
  silfide: { main: "#a0e7e5", dark: "#45b7c5", light: "#eafcff", eye: gaze("#22a7c4", "#1c6e8c", 0.74), mouthSize: 0.62, flies: true, seat: 0.2, sculpt: silfide },
  hada_rocio: { main: "#c77dff", dark: "#6a2fb8", light: "#f1e4ff", eye: gaze("#7b3fe0", "#4a1f8a", 0.78), mouthSize: 0.66, flies: true, seat: 0.2, sculpt: rocio },
  reina_hada: { main: "#ff70c8", dark: "#a8186e", light: "#ffe4d6", eye: gaze("#d42a8c", "#4a1240", 0.74), mouthSize: 0.64, flies: true, seat: 0.2, sculpt: reina },
  hada_aurora: { main: "#72efdd", dark: "#2ba99b", light: "#fff0e6", eye: gaze("#4f7df0", "#3a2a6b", 0.76), mouthSize: 0.64, flies: true, seat: 0.2, sculpt: aurora },
  hada_musgo: { main: "#52b788", dark: "#2d6a4f", light: "#fdf3dd", eye: gaze("#3b7d4f", "#4a2f1c", 0.86), mouthSize: 0.8, flies: true, seat: 0.16, sculpt: musgo },
};
