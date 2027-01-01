import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, Sculpt, V3 } from "../sculpt";
import { both, gem, mix, petal, shift, smooth } from "../mythic/kit";
import { arm, coatOver, ear, fourLegs, fuzz, mouseHead, paw, roundEar, saddle, strap, tuft, upright, pointEar } from "./beast";

/** Roedores: gotas, nueces, cúpulas de púas y un capibara como un sofá. */

const PINK = "#ffb0c0";

/** Cola fina de ratón, anillada. */
const thinTail = (s: Sculpt, points: V3[], r: number) => {
  s.pivot("tail", points[0]);
  s.sweep("tail", (t) => mix(PINK, "#e2899d", (t * 22) % 1 < 0.3 ? 0.7 : t * 0.3), points, (t) => r * (1 - t * 0.72), { steps: 70, seg: 12 });
};

const shortLeg = (s: Sculpt, main: string, foot: string, x: number, hip: number, z: number, r: number) =>
  both((side, tag) => {
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * x * 0.9, hip, z]);
    s.blob(leg, main, [side * x, hip * 0.82, z + 0.02], [r * 1.5, hip * 0.66, r * 1.75]);
    paw(s, leg, foot, [side * x * 1.04, 0, z + r * 0.5], r, 1.25);
  });

// ── Ratoncito: gota con orejas ────────────────────────────

function ratoncito(s: Sculpt): Figure {
  const [fur, dark, white] = ["#d3dde4", "#94a6b4", "#ffffff"];
  s.pivot("head", [0, 0.44, 0.1]);
  // Agachado: el lomo es un arco que baja hacia la cola
  s.sweep("body", saddle(fur, dark, white), [[0, 0.24, -0.52], [0, 0.35, -0.34], [0, 0.4, -0.06], [0, 0.48, 0.16]], (t) => 0.2 + 0.15 * Math.sin(t * Math.PI * 0.86), { seg: 30 });
  const { host, mouth, crown } = mouseHead(s, { at: [0, 0.68, 0.2], k: 1.02, main: fur, light: white, nose: "#ff7f9f" });
  both((side, tag) => {
    roundEar(s, tag, fur, PINK, [side * 0.37, 1.04, 0.08], 0.27, side, 0.45);
    s.pivot(`arm${tag}`, [side * 0.15, 0.36, 0.3]);
    s.sweep(`arm${tag}`, fur, [[side * 0.19, 0.38, 0.28], [side * 0.18, 0.25, 0.42], [side * 0.08, 0.27, 0.52]], () => 0.05, { steps: 12, seg: 12 });
    s.blob(`arm${tag}`, PINK, [side * 0.07, 0.27, 0.54], [0.052, 0.05, 0.05]);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.25, 0.2, -0.06]);
    s.blob(leg, fur, [side * 0.27, 0.22, -0.1], [0.13, 0.19, 0.22]);
    paw(s, leg, PINK, [side * 0.29, 0, 0.0], 0.075, 1.7);
  });
  tuft(s, "head", white, [0, 0.99, 0.24], [-0.3, 1, 0.3], 0.15, 0.04);
  tuft(s, "head", fur, [0.03, 0.99, 0.2], [0.4, 1, 0.1], 0.15, 0.04);
  // Su miguita de queso
  s.blob("armR", "#ffcf4d", [0, 0.32, 0.58], [0.075, 0.06, 0.055], { square: 3 });
  s.blob("armR", "#e5a91f", [0.02, 0.33, 0.632], [0.02, 0.018, 0.01]);
  thinTail(s, [[0, 0.24, -0.58], [0.16, 0.1, -0.84], [0.5, 0.1, -0.78], [0.66, 0.34, -0.62], [0.52, 0.5, -0.56], [0.48, 0.34, -0.58]], 0.046);
  return { head: host, body: { p: [0, 0.38, 0], r: [0.34, 0.3, 0.5] }, eyes: [0.6, 0.12], mouth, crown };
}

// ── Hámster: una nuez con mofletes ────────────────────────

function hamster(s: Sculpt): Figure {
  const [fur, dark, cream] = ["#f6bd73", "#d28836", "#fffaf0"];
  // Cabeza y cuerpo son la misma bola
  const host: Host = { p: [0, 0.94, 0.06], r: [0.47, 0.44, 0.43] };
  s.pivot("head", [0, 0.6, 0]);
  s.lathe("body", (_t, a) => mix(cream, fur, smooth(-Math.cos(a), -0.62, -0.42)), [[0.3, 0.9], [0.47, 0.74], [0.56, 0.5], [0.5, 0.26], [0.3, 0.13], [0.03, 0.12]], { deep: 0.94, seg: 64, steps: 34 });
  s.blob("head", fur, host.p, host.r);
  s.patch("head", cream, host, [0, -0.42], [0.62, 0.5], { lift: 0.02 });
  s.patch("head", dark, host, [0, 1.05], [0.13, 0.52], { lift: 0.022, point: 0.5, roll: Math.PI });
  s.sweep("body", dark, [[0, 0.98, -0.34], [0, 0.72, -0.49], [0, 0.42, -0.52]], () => 0.075, { steps: 20, seg: 12, flat: 0.5 });
  both((side, tag) => {
    // Mofletes llenos de provisiones
    s.blob("head", "#fff1d8", [side * 0.34, 0.77, 0.2], [0.27, 0.235, 0.25]);
    s.patch("head", "#ffa9a0", { p: [side * 0.34, 0.77, 0.2], r: [0.27, 0.235, 0.25] }, [side * 0.5, 0.24], [0.28, 0.19], { lift: 0.03 });
    s.blob("head", cream, [side * 0.055, 0.855, 0.47], [0.085, 0.065, 0.06]);
    s.blob("head", "#ffffff", [side * 0.02, 0.785, 0.495], [0.019, 0.036, 0.014], { square: 3 });
    roundEar(s, tag, fur, PINK, [side * 0.33, 1.34, 0.0], 0.135, side, 0.45);
    arm(s, tag, side, fur, PINK, [[side * 0.4, 0.62, 0.18], [side * 0.46, 0.46, 0.38], [side * 0.14, 0.45, 0.58]], 0.085, 0.065);
  });
  s.blob("head", "#f2788c", [0, 0.905, 0.515], [0.04, 0.028, 0.026], { taper: -0.5 });
  // Pipa de girasol, casi tan grande como él
  s.blob("body", "#2f2a33", [0, 0.49, 0.66], [0.115, 0.2, 0.06], { taper: 0.5 });
  for (const x of [-0.055, 0, 0.055]) s.sweep("body", "#f4efe2", [[x * 1.2, 0.35, 0.705], [x, 0.49, 0.722], [x * 0.3, 0.62, 0.695]], (t) => 0.014 * Math.sin(0.3 + t * 2.5), { steps: 14, seg: 8 });
  shortLeg(s, cream, PINK, 0.24, 0.2, 0.1, 0.1);
  s.pivot("tail", [0, 0.3, -0.46]);
  s.blob("tail", cream, [0, 0.3, -0.53], [0.07, 0.07, 0.075]);
  return { head: host, body: { p: [0, 0.5, 0], r: [0.55, 0.45, 0.5] }, eyes: [0.5, 0.18], mouth: [0, 0.825, 0.535], crown: [0, 1.38, 0.05] };
}

// ── Ratón Pillo: aventurero ───────────────────────────────

function ratonPillo(s: Sculpt): Figure {
  const [fur, dark, pale] = ["#96a3b3", "#5a6675", "#eef2f6"];
  s.pivot("head", [0, 0.92, 0.06]);
  s.sweep("body", upright(fur, dark, pale, 0.5), [[0, 0.24, -0.06], [0, 0.46, 0], [0, 0.72, 0.03], [0, 1.0, 0.06]], (t) => 0.25 + 0.035 * Math.sin(t * Math.PI) - 0.12 * smooth(t, 0.5, 1), { seg: 28 });
  // Chaleco de bolsillos
  s.lathe("body", (_t, a) => (Math.cos(a) > 0.95 ? "#6e4a2c" : "#c98f4e"), [[0.17, 0.92], [0.265, 0.8], [0.305, 0.58], [0.31, 0.44], [0.28, 0.43]], { at: [0, 0, 0.01], seg: 60, drop: (_t, a) => -0.05 * smooth(Math.cos(a), 0.8, 1) });
  both((side) => s.blob("body", "#a87238", [side * 0.17, 0.56, 0.265], [0.07, 0.065, 0.025], { square: 4, rot: [0, side * 0.55, 0] }));
  const { host, mouth, crown } = mouseHead(s, { at: [0, 1.16, 0.12], k: 0.98, main: fur, light: pale, nose: "#ff6f91", long: 1.3, dark: "#333a46" });
  strap(s, "body", "#ef4444", [0, 0.9, 0.05], 0.19, 0.055);
  for (const d of [-1, 1]) s.sweep("body", "#ef4444", [[-0.14, 0.9, 0.17], [-0.2 + d * 0.04, 0.78, 0.25], [-0.22 + d * 0.08, 0.68, 0.27]], (t) => 0.03 + 0.02 * t, { steps: 12, seg: 10, flat: 0.5 });
  // Gafas de explorador en la frente
  strap(s, "head", "#6e4a2c", [0, 1.36, 0.1], 0.3, 0.035, 0.98, [-0.2, 0, 0]);
  both((side, tag) => {
    s.solid("head", "#e0a63a", new THREE.TorusGeometry(0.09, 0.026, 10, 28), [side * 0.11, 1.42, 0.37], [-0.5, side * 0.2, 0]);
    s.blob("head", "#8fe3ff", [side * 0.11, 1.42, 0.365], [0.082, 0.082, 0.03], { rot: [-0.5, side * 0.2, 0] });
    s.blob("head", "#ffffff", [side * 0.11 - 0.025, 1.455, 0.39], [0.022, 0.016, 0.01], { rot: [-0.5, 0, 0.6] });
    roundEar(s, tag, fur, PINK, [side * 0.42, 1.46, 0.0], 0.25, side, 0.5);
    arm(s, tag, side, fur, PINK, side < 0 ? [[-0.2, 0.8, 0.05], [-0.44, 0.68, 0.04], [-0.31, 0.5, 0.18]] : [[0.2, 0.8, 0.05], [0.44, 0.74, 0.1], [0.5, 0.94, 0.22]], 0.058, 0.062);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.13, 0.3, 0]);
    s.sweep(leg, dark, [[side * 0.13, 0.34, 0], [side * 0.18, 0.2, 0.05], [side * 0.17, 0.08, 0]], () => 0.08, { steps: 14, seg: 14 });
    paw(s, leg, PINK, [side * 0.18, 0, 0.02], 0.08, 1.6);
  });
  // Mordisco en la oreja, tirita y mechones
  s.blob("earR", "#fff0cf", [0.58, 1.58, 0.06], [0.075, 0.026, 0.05], { rot: [0, 0.3, 0.7], square: 3 });
  for (const d of [-1, 0, 1]) tuft(s, "hat", dark, [d * 0.05, 1.47, 0.12], [d * 0.7, 1, -0.3], 0.2, 0.05);
  // Lupa en alto y morral
  s.solid("armR", "#e0a63a", new THREE.TorusGeometry(0.115, 0.022, 10, 32), [0.53, 1.22, 0.27]);
  s.as("veil", () => s.blob("armR", "#c6f3ff", [0.53, 1.22, 0.27], [0.105, 0.105, 0.02]));
  s.sweep("armR", "#6e4a2c", [[0.5, 0.88, 0.24], [0.52, 1.1, 0.27]], () => 0.022, { steps: 6, seg: 10 });
  s.sweep("body", "#6e4a2c", [[0.16, 0.94, 0.14], [0, 0.72, 0.325], [-0.24, 0.48, 0.24]], () => 0.02, { steps: 20, seg: 8 });
  s.blob("body", "#8a5b34", [-0.32, 0.4, 0.05], [0.09, 0.13, 0.15], { square: 3.4 });
  thinTail(s, [[0, 0.3, -0.24], [-0.1, 0.12, -0.5], [-0.46, 0.14, -0.62], [-0.72, 0.44, -0.54], [-0.66, 0.84, -0.46], [-0.84, 1.1, -0.44]], 0.045);
  return { head: host, body: { p: [0, 0.6, 0], r: [0.3, 0.36, 0.3] }, eyes: [0.6, 0.06], mouth, crown };
}

// ── Ardilla: la cola es la mitad ──────────────────────────

function ardilla(s: Sculpt): Figure {
  const [fur, dark, cream, gold] = ["#e0724a", "#a8431f", "#fff1dc", "#ffcf70"];
  s.pivot("head", [0, 1.14, 0.12]);
  s.sweep("body", upright(fur, dark, cream, 0.5), [[0, 0.2, -0.1], [0, 0.48, -0.04], [0, 0.86, 0.06], [0, 1.24, 0.12]], (t) => 0.34 - 0.18 * smooth(t, 0.15, 1), { seg: 30 });
  const { host, mouth, crown } = mouseHead(s, { at: [0, 1.44, 0.18], k: 0.98, main: fur, light: cream, nose: "#5b2b20", long: 0.86, dark: "#6e2c16" });
  both((side, tag) => {
    s.patch("head", cream, host, [side * 0.56, 0.06], [0.32, 0.36], { lift: 0.014 });
    fuzz(s, "head", [cream, "#ffe3c2"], [side * 0.27, 1.29, 0.22], [0.13, 0.12, 0.12], 12, 0.45);
    ear(s, tag, fur, "#ffb59a", [[side * 0.18, 1.7, 0.1], [side * 0.26, 1.86, 0.07], [side * 0.31, 2.0, 0.05]], pointEar(0.12));
    for (const d of [-1, 0, 1]) tuft(s, `ear${tag}`, dark, [side * 0.3, 1.96, 0.05], [side * (0.3 + d * 0.3), 1, -0.1], 0.24, 0.032);
    arm(s, tag, side, fur, dark, [[side * 0.2, 0.98, 0.12], [side * 0.38, 0.78, 0.22], [side * 0.13, 0.78, 0.44]], 0.068, 0.062);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.24, 0.34, 0]);
    s.blob(leg, fur, [side * 0.3, 0.32, 0.02], [0.17, 0.27, 0.26], { rot: [-0.25, 0, side * 0.14] });
    paw(s, leg, dark, [side * 0.33, 0, 0.14], 0.09, 1.9);
  });
  // Bellota recién cosechada
  s.blob("body", "#c98a3c", [0, 0.78, 0.5], [0.12, 0.155, 0.12], { taper: -0.4 });
  s.lathe("body", (t, a) => (Math.cos(a * 12) * Math.cos(t * 16) > 0.1 ? "#7a4a26" : "#5c3419"), [[0.01, 0.99], [0.1, 0.965], [0.15, 0.88], [0.13, 0.85]], { at: [0, 0, 0.5], seg: 72, steps: 20 });
  s.sweep("body", "#5c3419", [[0, 0.98, 0.5], [0.02, 1.05, 0.5]], () => 0.018, { steps: 5, seg: 8 });
  // Cola de fuego: sube, se abre y se enrosca; mechones a lo largo
  const plume: V3[] = [[0, 0.3, -0.34], [0.02, 0.44, -0.72], [0.02, 0.96, -0.84], [0, 1.52, -0.66], [0, 1.92, -0.64], [0, 2.1, -0.9], [0, 1.92, -1.06]];
  const thick = (t: number) => 0.13 + 0.25 * Math.sin(Math.min(1, t * 1.16) * Math.PI * 0.9) ** 0.9;
  s.pivot("tail", plume[0]);
  s.sweep("tail", (t, n) => mix(fur, gold, smooth(t, 0.55, 1) * 0.9).lerp(new THREE.Color(dark), smooth(n.z, 0.2, 0.9) * 0.4), plume, thick, { steps: 60, seg: 26 });
  const curve = new THREE.CatmullRomCurve3(plume.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  for (let i = 1; i < 12; i += 1) {
    const t = i / 12;
    const p = curve.getPointAt(t);
    const d = curve.getTangentAt(t);
    const r = thick(t);
    for (let k = 0; k < 9; k += 1) {
      const a = (k / 9) * Math.PI * 2 + (i % 2) * 0.35;
      const out = new THREE.Vector3(Math.cos(a), 0, 0).addScaledVector(new THREE.Vector3(1, 0, 0).cross(d).normalize(), Math.sin(a));
      tuft(s, "tail", mix((i + k) % 2 ? fur : "#f08a55", gold, smooth(t, 0.45, 0.95)).getStyle(), [p.x + out.x * r * 0.86, p.y + out.y * r * 0.86, p.z + out.z * r * 0.86], [out.x + d.x * 3.4, out.y + d.y * 3.4, out.z + d.z * 3.4], 0.36, 0.13, { detail: 6 });
    }
  }
  return { head: host, body: { p: [0, 0.6, 0], r: [0.34, 0.45, 0.32] }, eyes: [0.58, 0.06], mouth, crown };
}

// ── Erizo: cúpula de púas ─────────────────────────────────

function erizo(s: Sculpt): Figure {
  const [face, quill, tip, cream] = ["#f0d6b8", "#7d5f4e", "#f8ead6", "#fff6ea"];
  const dome: Host = { p: [0, 0.86, -0.16], r: [0.62, 0.68, 0.56] };
  s.pivot("head", [0, 0.9, 0.16]);
  s.sweep("body", upright(face, "#c9a27f", cream, 0.3), [[0, 0.14, 0.04], [0, 0.42, 0.06], [0, 0.76, 0.08], [0, 1.0, 0.12]], (t) => 0.4 - 0.08 * t, { seg: 30 });
  s.blob("body", "#5f4639", dome.p, dome.r);
  // Púas bicolores: base oscura y punta clara
  for (const [color, len, w] of [[quill, 0.3, 0.072], [tip, 0.4, 0.034]] as const)
    coatOver(s, "body", dome, () => color, { rows: 11, n: 30, len, w, down: 0.15, skip: (az, el) => Math.abs(az) < 0.92 - Math.max(0, el - 0.55) * 1.1 });
  const { host, mouth, crown } = mouseHead(s, { at: [0, 1.22, 0.24], k: 1.04, main: face, light: cream, nose: "#4a332c", long: 1.15, blush: "#ff9d9d", dark: "#8c6a55" });
  // Flequillo de púas alrededor de la cara
  for (let i = 0; i < 15; i += 1) {
    const a = ((i - 7) / 7) * 1.75;
    const p: V3 = [Math.sin(a) * 0.37, 1.24 + Math.cos(a) * 0.33, 0.16];
    tuft(s, "head", i % 2 ? quill : "#a58268", p, [Math.sin(a) * 1.1, Math.cos(a) * 1.1, -0.35], 0.36, 0.085);
    tuft(s, "head", tip, shift(p, 0, 0, -0.02), [Math.sin(a) * 1.1, Math.cos(a) * 1.1, -0.5], 0.42, 0.034);
  }
  both((side, tag) => {
    roundEar(s, tag, face, "#ffc0b5", [side * 0.34, 1.47, 0.24], 0.105, side, 0.5);
    arm(s, tag, side, face, "#e0b695", [[side * 0.3, 0.86, 0.22], [side * 0.44, 0.68, 0.34], [side * 0.15, 0.64, 0.5]], 0.075, 0.07);
  });
  shortLeg(s, face, "#e0b695", 0.22, 0.26, 0.12, 0.105);
  // Manzana abrazada, y el bosque enganchado en las púas
  s.lathe("body", (t) => mix("#ff6b5e", "#d62f3f", t), [[0.01, 0.13], [0.07, 0.165], [0.15, 0.13], [0.165, 0.02], [0.12, -0.11], [0.03, -0.14]], { at: [0, 0.66, 0.56], seg: 36 });
  s.sweep("body", "#6b452c", [[0, 0.79, 0.56], [0.02, 0.88, 0.55]], () => 0.014, { steps: 5, seg: 8 });
  s.blob("body", "#7ccf4d", [0.07, 0.86, 0.56], [0.07, 0.022, 0.04], { rot: [0.2, 0, 0.35] });
  const leaf = petal([[0, -0.12], [0.09, -0.02], [0.05, 0.1], [0, 0.16], [-0.05, 0.1], [-0.09, -0.02]]);
  for (const [x, y, z, c, r] of [[-0.42, 1.56, -0.26, "#e8893a", 0.5], [0.52, 1.38, -0.32, "#d9532f", -0.7], [0.2, 1.74, -0.34, "#f2b632", -0.2]] as const) s.sheet("body", (q, _k, u) => mix(c, "#fff0b8", Math.abs(u) < 0.008 ? 0.6 : q * 0.1), leaf, { at: [x, y, z], rot: [-0.5, 0, r], rings: 6, seg: 36 });
  s.pivot("tail", [0, 0.3, -0.6]);
  tuft(s, "tail", face, [0, 0.3, -0.6], [0, 0.1, -1], 0.16, 0.06);
  return { head: host, body: { p: [0, 0.7, 0], r: [0.5, 0.6, 0.5] }, eyes: [0.58, 0.08], mouth, crown };
}

// ── Capibara: maestro del baño termal ─────────────────────

function capibara(s: Sculpt): Figure {
  const [fur, dark, pale] = ["#b9804f", "#7d4f2c", "#d9a877"];
  const at: V3 = [0, 1.5, 0.5];
  s.pivot("head", [0, 1.24, 0.36]);
  // Tronco de barril, más alto de grupa
  s.sweep("body", saddle(fur, dark, pale, 0.5), [[0, 0.78, -0.78], [0, 0.88, -0.5], [0, 0.88, 0], [0, 1.06, 0.34], [0, 1.3, 0.46]], (t) => 0.3 + 0.24 * Math.sin(Math.min(1, t * 1.05 + 0.18) * Math.PI * 0.84), { steps: 56, seg: 36 });
  // Cabeza de ladrillo, con morro cuadrado
  const host: Host = { p: at, r: [0.37, 0.33, 0.42] };
  s.blob("head", fur, at, host.r, { square: 2.7 });
  s.blob("head", fur, [0, 1.42, 0.8], [0.295, 0.265, 0.27], { square: 3.2 });
  s.blob("head", "#94603a", [0, 1.45, 0.99], [0.215, 0.19, 0.105], { square: 3 });
  both((side, tag) => {
    s.blob("head", "#3b2418", [side * 0.088, 1.535, 1.083], [0.042, 0.026, 0.016], { rot: [0, 0, side * 0.45] });
    s.patch("head", "#f09a84", { p: [0, 1.42, 0.78], r: [0.305, 0.275, 0.28] }, [side * 1.05, -0.05], [0.2, 0.13], { lift: 0.03 });
    roundEar(s, tag, fur, "#8a5631", [side * 0.3, 1.84, 0.28], 0.105, side, 0.55);
    for (const d of [0, 1]) s.sweep("head", "#5c3a22", [[side * 0.17, 1.4 - d * 0.05, 1.05], [side * 0.36, 1.4 - d * 0.08, 1.0], [side * 0.48, 1.36 - d * 0.11, 0.92]], () => 0.007, { steps: 8, seg: 6 });
  });
  fourLegs(s, { main: fur, sock: "#6b4327", x: 0.34, hip: 0.6, front: 0.28, back: -0.5, r: 0.135, from: 0.62 });
  // Pelo de cepillo por el lomo
  for (let i = 0; i < 26; i += 1) {
    const t = i / 25;
    const a = (i % 3) - 1;
    tuft(s, "body", i % 2 ? dark : "#a06d42", [a * 0.2, 1.33 - Math.abs(a) * 0.07 + 0.05 * Math.sin(t * 3), 0.1 - t * 0.84], [a * 0.4, 0.7, -1], 0.17, 0.085);
  }
  // Toalla doblada, naranja y un pollito de pasajero
  s.blob("hat", "#ffffff", [0, 1.855, 0.48], [0.25, 0.05, 0.19], { square: 3.4 });
  s.blob("hat", "#7cc4f5", [0, 1.875, 0.48], [0.255, 0.02, 0.194], { square: 3.4 });
  s.blob("hat", "#ff922b", [0, 2.03, 0.48], [0.165, 0.15, 0.165]);
  s.blob("hat", "#5b8c2a", [0, 2.18, 0.48], [0.03, 0.018, 0.03]);
  s.blob("hat", "#7ccf4d", [0.085, 2.2, 0.48], [0.095, 0.02, 0.05], { rot: [0, 0.3, 0.3] });
  const chick: V3 = [0, 1.52, -0.36];
  s.blob("body", "#ffdf5e", chick, [0.15, 0.135, 0.165]);
  s.blob("body", "#ffdf5e", shift(chick, 0, 0.16, 0.07), [0.11, 0.105, 0.105]);
  s.blob("body", "#ff922b", shift(chick, 0, 0.145, 0.185), [0.03, 0.02, 0.04]);
  both((side) => {
    s.blob("body", "#2b2033", shift(chick, side * 0.052, 0.185, 0.155), [0.016, 0.02, 0.014]);
    s.blob("body", "#f5b82e", shift(chick, side * 0.14, 0.01, -0.02), [0.035, 0.075, 0.095], { rot: [0.3, 0, side * 0.3] });
  });
  s.pivot("tail", [0, 0.8, -1.02]);
  s.blob("tail", dark, [0, 0.82, -1.04], [0.07, 0.07, 0.07]);
  return { head: host, body: { p: [0, 0.9, 0], r: [0.52, 0.5, 0.7] }, eyes: [0.72, 0.36], mouth: [0, 1.36, 1.095], crown: [0, 1.82, 0.46], hatWidth: 0.68 };
}

// ── Ratón Gourmet: todo un señor ──────────────────────────

function ratonQueso(s: Sculpt): Figure {
  const [fur, pale] = ["#bcc7d2", "#f7f9fb"];
  s.pivot("head", [0, 1.42, 0.08]);
  // Panza de sibarita con chaleco y frac
  const belly: Host = { p: [0, 0.84, 0.04], r: [0.5, 0.5, 0.48] };
  s.blob("body", "#ffffff", [0, 1.14, 0.02], [0.3, 0.36, 0.28]);
  s.blob("body", "#8f2d4a", belly.p, belly.r, { taper: 0.2 });
  for (let i = 0; i < 4; i += 1) s.patch("body", "#ffd166", belly, [0, 0.5 - i * 0.28], [0.055, 0.055], { lift: 0.05 });
  s.lathe("body", "#2c3350", [[0.19, 1.43], [0.37, 1.28], [0.5, 1.0], [0.55, 0.72], [0.5, 0.5], [0.47, 0.5]], { deep: 0.96, seg: 84, drop: (t, a) => (Math.cos(a) > 0 ? 0.3 : -0.26) * smooth(t, 0.5, 1) * Math.abs(Math.cos(a)), fold: (_t, a) => (Math.cos(a) > 0.72 ? -0.28 * smooth(Math.cos(a), 0.72, 0.84) : 0) });
  both((side) => s.sweep("body", "#3e4870", [[side * 0.13, 1.42, 0.16], [side * 0.24, 1.24, 0.34], [side * 0.27, 1.0, 0.45]], (t) => 0.055 * Math.sin(0.4 + t * 2.4), { steps: 16, seg: 12, flat: 0.5 }));
  // Cadena de reloj
  s.sweep("body", "#ffd166", [[0.06, 0.82, 0.525], [0.18, 0.72, 0.51], [0.32, 0.8, 0.42]], () => 0.014, { steps: 20, seg: 8 });
  const { host, mouth, crown } = mouseHead(s, { at: [0, 1.7, 0.16], k: 1.04, main: fur, light: pale, nose: "#f0637f", long: 1.1, dark: "#566070" });
  both((side) => {
    s.blob("body", "#e23a55", [side * 0.11, 1.38, 0.34], [0.115, 0.075, 0.045], { rot: [0, side * 0.3, side * 0.25] });
    // Bigote encerado
    s.sweep("head", "#5a4636", [[side * 0.02, 1.535, 0.665], [side * 0.14, 1.5, 0.64], [side * 0.27, 1.53, 0.56], [side * 0.3, 1.63, 0.54], [side * 0.23, 1.66, 0.56]], (t) => 0.036 * (1 - t * 0.85), { steps: 22, seg: 10 });
  });
  s.blob("body", "#ff7288", [0, 1.38, 0.365], [0.045, 0.05, 0.04]);
  // Monóculo y boina
  s.solid("head", "#ffd166", new THREE.TorusGeometry(0.125, 0.014, 8, 36), [0.225, 1.745, 0.5], [0, 0.56, 0]);
  s.sweep("head", "#ffd166", [[0.33, 1.7, 0.44], [0.4, 1.5, 0.38], [0.32, 1.32, 0.34]], () => 0.007, { steps: 16, seg: 6 });
  s.blob("hat", "#8f2d4a", [-0.07, 2.08, 0.12], [0.33, 0.105, 0.3], { rot: [0.05, 0, 0.2] });
  strap(s, "hat", "#6f1f37", [0, 2.0, 0.13], 0.22, 0.035, 1, [0.05, 0, 0.14]);
  s.sweep("hat", "#6f1f37", [[-0.08, 2.17, 0.12], [-0.06, 2.25, 0.12]], () => 0.018, { steps: 5, seg: 8 });
  both((side, tag) => {
    roundEar(s, tag, fur, PINK, [side * 0.47, 1.98, 0.02], 0.27, side, 0.6);
    arm(s, tag, side, "#2c3550", "#ffffff", side < 0 ? [[-0.34, 1.24, 0.04], [-0.64, 1.02, 0.08], [-0.58, 0.9, 0.34]] : [[0.34, 1.24, 0.04], [0.68, 1.1, 0.08], [0.72, 1.26, 0.32]], 0.085, 0.082);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.18, 0.42, 0]);
    s.sweep(leg, "#4a5270", [[side * 0.18, 0.46, 0], [side * 0.2, 0.26, 0.02], [side * 0.2, 0.1, 0]], (t) => 0.12 - 0.04 * t, { steps: 14, seg: 16 });
    s.blob(leg, "#ffffff", [side * 0.2, 0.13, 0.05], [0.1, 0.075, 0.13]);
    s.blob(leg, "#2b2033", [side * 0.2, 0.07, 0.1], [0.11, 0.07, 0.2], { square: 2.4 });
  });
  // Bandeja con la cuña de queso
  s.lathe("armR", "#eef2f7", [[0.02, 0.01], [0.28, 0.015], [0.32, 0.04], [0.31, 0.02], [0.02, -0.015]], { at: [0.72, 1.36, 0.36], seg: 44 });
  const wedge = new THREE.Shape().moveTo(-0.2, 0).lineTo(0.2, 0).lineTo(0.2, 0.22).closePath();
  s.solid("armR", "#ffd043", new THREE.ExtrudeGeometry(wedge, { depth: 0.2, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 2 }), [0.72, 1.395, 0.27]);
  for (const [x, y, r] of [[0.82, 1.46, 0.036], [0.74, 1.44, 0.022], [0.87, 1.55, 0.024], [0.66, 1.42, 0.016]]) s.blob("armR", "#dc9f16", [x, y, 0.484], [r, r, 0.008]);
  thinTail(s, [[0, 0.5, -0.44], [0.1, 0.2, -0.72], [0.48, 0.18, -0.74], [0.74, 0.46, -0.6], [0.66, 0.7, -0.54], [0.56, 0.54, -0.56]], 0.05);
  return { head: host, body: belly, eyes: [0.56, 0.1], mouth, crown };
}

// ── Chinchilla: nube de terciopelo ────────────────────────

function chinchilla(s: Sculpt): Figure {
  const [fur, dark, white, pearl] = ["#d3dae6", "#929fb5", "#ffffff", "#fff6fb"];
  s.pivot("head", [0, 1.28, 0.06]);
  // Cuerpo de huevo cubierto de copos, más oscuro en el lomo
  const cloud: Host = { p: [0, 0.72, -0.04], r: [0.56, 0.58, 0.52] };
  s.blob("body", fur, cloud.p, cloud.r, { taper: 0.14 });
  for (let i = 0; i < 96; i += 1) {
    const up = 1 - ((i + 0.5) / 96) * 1.86;
    const a = i * 2.39996;
    const k = Math.sqrt(Math.max(0, 1 - up * up)) * (1 - 0.07 * (up + 1));
    const back = smooth(-Math.cos(a), -0.1, 0.9);
    const r = 0.19 + (i % 4) * 0.012;
    s.blob("body", mix(Math.cos(a) * k > 0.5 && up < 0.45 ? white : fur, dark, back * 0.6).getStyle(), [Math.sin(a) * k * 0.45, 0.72 + up * 0.46, -0.04 + Math.cos(a) * k * 0.41], [r, r, r], { detail: 7 });
  }
  const { host, mouth, crown } = mouseHead(s, { at: [0, 1.58, 0.12], k: 1.06, main: fur, light: white, nose: "#f58aa8", long: 0.74, wide: 1.08, blush: "#ffb0cf", dark: "#7d889c" });
  both((side, tag) => {
    fuzz(s, "head", [white, "#eef1f8"], [side * 0.3, 1.42, 0.16], [0.17, 0.16, 0.16], 16, 0.48);
    roundEar(s, tag, dark, "#ffc4da", [side * 0.48, 1.94, 0.0], 0.29, side, 0.5);
    arm(s, tag, side, fur, "#ffc9da", [[side * 0.36, 1.06, 0.16], [side * 0.54, 0.88, 0.32], [side * 0.26, 0.86, 0.54]], 0.09, 0.07);
  });
  // Rizo en la frente, collar de perlas y borla de polvos
  fuzz(s, "hat", [white, fur], [0, 1.95, 0.14], [0.13, 0.09, 0.11], 12, 0.5);
  for (let i = 0; i < 15; i += 1) {
    const a = ((i - 7) / 7) * 1.35;
    s.blob("body", i === 7 ? "#ff99c8" : pearl, [Math.sin(a) * 0.42, 1.24 - Math.cos(a) * 0.1, Math.cos(a) * 0.45 + 0.07], i === 7 ? [0.06, 0.065, 0.05] : [0.043, 0.043, 0.043]);
  }
  fuzz(s, "armR", ["#ffb7d8", "#ffd3e8"], [0.2, 0.96, 0.62], [0.13, 0.11, 0.11], 18, 0.48);
  s.pivot("orbit", [0, 1, 0]);
  s.as("glow", () => {
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      gem(s, "orbit", i % 2 ? "#fff4c9" : "#ffe0f0", [Math.sin(a) * 0.95, 0.5 + ((i * 3) % 7) * 0.13, Math.cos(a) * 0.95], [0.03, 0.05, 0.03]);
    }
  });
  shortLeg(s, fur, "#ffc9da", 0.28, 0.26, 0.16, 0.115);
  // Cola de plumero
  s.pivot("tail", [0, 0.4, -0.5]);
  s.sweep("tail", (t) => mix(fur, dark, t), [[0, 0.36, -0.48], [0.18, 0.34, -0.8], [0.5, 0.62, -0.84], [0.62, 1.02, -0.72], [0.52, 1.3, -0.66]], (t) => 0.1 + 0.07 * Math.sin(t * Math.PI), { steps: 40, seg: 18 });
  for (const [x, y, z, r] of [[0.3, 0.42, -0.86, 0.15], [0.52, 0.66, -0.84, 0.18], [0.62, 0.94, -0.75, 0.19], [0.58, 1.2, -0.68, 0.17]]) fuzz(s, "tail", ["#b9c3d4", "#a9b4c8"], [x, y, z], [r, r, r], 16, 0.62);
  return { head: host, body: cloud, eyes: [0.56, 0.08], mouth, crown };
}

export const RODENTS: Record<string, Look> = {
  ratoncito: { main: "#d3dde4", dark: "#94a6b4", light: "#ffffff", eye: { color: "#2b2738", size: 0.9 }, mouthSize: 0.6, sculpt: ratoncito },
  hamster: { main: "#f6bd73", dark: "#d28836", light: "#fffaf0", eye: { color: "#33201a", size: 0.96 }, mouthSize: 0.66, seat: 0.06, sculpt: hamster },
  raton_pillo: { main: "#96a3b3", dark: "#5a6675", light: "#eef2f6", eye: { color: "#2b2738", size: 0.84, tilt: 0.16 }, mouthSize: 0.66, seat: 0.14, sculpt: ratonPillo },
  ardilla: { main: "#e0724a", dark: "#a8431f", light: "#fff1dc", eye: { color: "#3b1d12", size: 0.88 }, mouthSize: 0.64, seat: 0.08, sculpt: ardilla },
  erizo: { main: "#f0d6b8", dark: "#7d5f4e", light: "#fff6ea", eye: { color: "#33221c", size: 0.86 }, mouthSize: 0.64, seat: 0.08, sculpt: erizo },
  capibara: { main: "#b9804f", dark: "#7d4f2c", light: "#d9a877", eye: { color: "#2e1b12", size: 0.62, shape: [1, 0.82] }, mouthSize: 1, fours: true, seat: 0.3, sculpt: capibara },
  raton_queso: { main: "#bcc7d2", dark: "#7f8c9b", light: "#f7f9fb", eye: { color: "#2b2738", size: 0.84 }, mouthSize: 0.66, seat: 0.2, sculpt: ratonQueso },
  chinchilla: { main: "#d3dae6", dark: "#929fb5", light: "#ffffff", eye: { color: "#5b3a78", pupil: "round", lashes: "#4b3a66", size: 0.92 }, mouthSize: 0.64, seat: 0.08, sculpt: chinchilla },
};
