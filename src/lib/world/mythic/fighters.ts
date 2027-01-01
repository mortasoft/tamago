import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, JointName, Sculpt, V3 } from "../sculpt";
import { both, gem, horn, mix, shift, smooth, star, type Side } from "./kit";

/** Pelea: cada luchador es un animal distinto, con el cuerpo que pide su estilo. */

/** Banda ceñida a cualquier altura de un cuerpo torneado: cintas, fajas, vendas. */
function band(s: Sculpt, joint: JointName, color: string, y: number, r: number, h: number, { at = [0, 0, 0], deep = 1, rot }: { at?: V3; deep?: number; rot?: V3 } = {}) {
  s.lathe(joint, color, [[r * 0.94, h], [r + 0.018, h * 0.8], [r + 0.026, 0], [r + 0.018, -h * 0.8], [r * 0.94, -h]], { at: shift(at, 0, y), deep, rot, steps: 12, seg: 52 });
}

/** Cinta de la frente, a la medida de la cabeza, con dos cabos que ondean por detrás. */
function headband(s: Sculpt, color: string, dark: string, host: Host, lift: number, h = 0.05) {
  const k = Math.sqrt(1 - lift * lift);
  const y = host.p[1] + host.r[1] * lift;
  band(s, "head", color, y, host.r[0] * k + 0.012, h, { at: [host.p[0], 0, host.p[2]], deep: host.r[2] / host.r[0] });
  const knot: V3 = [0, y, host.p[2] - host.r[2] * k - 0.04];
  s.blob("head", color, knot, [0.07, 0.06, 0.05]);
  s.attach("flow", "head").pivot("flow", knot);
  for (const [dx, dy] of [[0.34, -0.1], [0.24, -0.32]]) s.sweep("flow", (t) => mix(color, dark, t), [knot, shift(knot, dx * 0.5, dy * 0.3 + 0.05, -0.12), shift(knot, dx, dy, -0.16), shift(knot, dx * 1.5, dy * 1.25, -0.26)], (t) => 0.034 + 0.016 * t, { steps: 24, seg: 10, flat: 0.5 });
}

/** Lazada de cinturón con sus dos puntas. */
function knot(s: Sculpt, color: string, [x, y, z]: V3, k = 1) {
  s.blob("body", color, [x, y, z], [0.06 * k, 0.05 * k, 0.045 * k], { square: 2.8 });
  both((side) => s.sweep("body", color, [[x, y, z], [x + side * 0.05 * k, y - 0.09 * k, z + 0.03 * k], [x + side * 0.085 * k, y - 0.23 * k, z + 0.02 * k]], () => 0.032 * k, { steps: 12, seg: 10, flat: 0.5 }));
}

/** Guante de boxeo con pulgar, puño y cordones. */
function glove(s: Sculpt, joint: JointName, color: string, cuff: string, [x, y, z]: V3, r: number, side: Side) {
  s.blob(joint, color, [x, y + r * 0.12, z], [r, r * 1.06, r * 1.04], { square: 2.3 });
  s.blob(joint, color, [x - side * r * 0.72, y - r * 0.05, z + r * 0.42], [r * 0.38, r * 0.62, r * 0.42], { rot: [0.2, 0, side * 0.24] });
  s.blob(joint, cuff, [x, y - r * 0.98, z - r * 0.12], [r * 0.72, r * 0.36, r * 0.72], { square: 3.4 });
  for (const d of [0, 1]) s.blob(joint, cuff, [x, y - r * (0.42 - d * 0.3), z + r * 1.0], [r * 0.24, r * 0.05, r * 0.06]);
}

const mitt = (s: Sculpt, joint: JointName, color: string, [x, y, z]: V3, r: number, side: Side) => {
  s.blob(joint, color, [x, y, z], [r, r * 0.98, r * 0.92]);
  for (const d of [-0.6, 0, 0.6]) s.blob(joint, color, [x + d * r * 0.92, y - r * 0.72, z + r * 0.3], [r * 0.36, r * 0.46, r * 0.4]);
  s.blob(joint, color, [x - side * r * 0.9, y + r * 0.05, z + r * 0.4], [r * 0.34, r * 0.42, r * 0.34]);
};

/** Kimono cruzado: solapas en V y faldón corto. */
function gi(s: Sculpt, cloth: string, shade: string, profile: Array<[number, number]>, deep: number) {
  s.lathe("body", (t, a) => mix(cloth, shade, smooth(t, 0.1, 1) * 0.5 + (Math.cos(a * 9) < -0.75 && t > 0.6 ? 0.3 : 0)), profile, { deep, fold: (t, a) => 0.035 * smooth(t, 0.6, 1) * Math.cos(a * 9), seg: 72, steps: 36 });
}

const cheeks = (s: Sculpt, color: string, host: Host, az = 0.76, el = -0.28, k = 1) => both((side) => s.patch("head", color, host, [side * az, el], [0.17 * k, 0.1 * k], { lift: 0.03 }));

// ── Puñito: un puño con piernas ───────────────────────────

function punito(s: Sculpt): Figure {
  const host: Host = { p: [0, 0.58, 0.05], r: [0.47, 0.4, 0.4] };
  s.pivot("head", [0, 0.24, 0]);
  s.blob("head", "#f4a261", [0, 0.56, -0.08], [0.46, 0.38, 0.34], { square: 3 });
  // Cuatro dedos cerrados con los nudillos arriba
  [-0.345, -0.115, 0.115, 0.345].forEach((x, i) => {
    const tall = [0, 0.04, 0.03, -0.03][i];
    s.sweep("head", (t) => mix("#f9b27a", "#ee9450", t), [[x, 0.84 + tall, -0.18], [x, 0.93 + tall, 0.02], [x, 0.86 + tall, 0.24], [x, 0.62, 0.325], [x, 0.4, 0.27]], (t) => 0.126 - 0.01 * t, { steps: 34, seg: 18 });
  });
  // El pulgar cruza por debajo, como una barbilla
  s.sweep("head", (t) => mix("#ee9450", "#f9b27a", t), [[-0.46, 0.52, -0.02], [-0.44, 0.34, 0.24], [-0.18, 0.27, 0.42], [0.14, 0.29, 0.43]], (t) => 0.125 - 0.012 * t, { steps: 34, seg: 18 });
  s.blob("head", "#ffe0c2", [0.15, 0.315, 0.53], [0.085, 0.062, 0.03], { rot: [-0.25, 0.1, 0.08] });
  cheeks(s, "#ff8a7a", { ...host, r: [0.5, 0.41, 0.42] }, 0.78, -0.14);
  // Cinta roja, vendas en la muñeca y zapatillas
  band(s, "head", "#e63946", 0.83, 0.5, 0.045, { at: [0, 0, 0.03], deep: 0.79, rot: [0.1, 0, 0] });
  s.pivot("tail", [0.3, 0.84, -0.34]);
  for (const dy of [0.02, -0.16]) s.sweep("tail", (t) => mix("#e63946", "#a81d2b", t), [[0.28, 0.84, -0.34], [0.5, 0.9 + dy, -0.42], [0.68, 0.84 + dy, -0.4], [0.84, 0.9 + dy * 1.6, -0.44]], (t) => 0.034 + 0.018 * t, { steps: 22, seg: 10, flat: 0.5 });
  s.lathe("body", (t) => ((t * 5) % 1 < 0.16 ? new THREE.Color("#d8cbb8") : new THREE.Color("#fff8ec")), [[0.3, 0.34], [0.36, 0.28], [0.36, 0.2], [0.33, 0.12], [0.05, 0.1]], { deep: 0.85, steps: 40 });
  both((side, tag) => {
    s.pivot(`leg${tag}`, [side * 0.18, 0.16, 0.04]);
    s.blob(`leg${tag}`, "#e63946", [side * 0.19, 0.085, 0.1], [0.125, 0.085, 0.17], { square: 2.4 });
    s.blob(`leg${tag}`, "#ffffff", [side * 0.19, 0.03, 0.11], [0.13, 0.032, 0.18], { square: 3 });
  });
  return { head: host, body: { p: [0, 0.4, 0], r: [0.44, 0.3, 0.38] }, eyes: [0.42, 0.13], mouth: [0, 0.48, 0.455], crown: [0, 1.0, 0], hatWidth: 0.84 };
}

// ── Karatekín: grulla de cabeza roja ───────────────────────

function karatekin(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.36, 0.07], r: [0.32, 0.3, 0.3] };
  s.pivot("head", [0, 1.06, 0.02]);
  s.blob("body", "#ffffff", [0, 0.66, -0.03], [0.31, 0.3, 0.33]);
  gi(s, "#ffffff", "#c9d3ec", [[0.13, 0.99], [0.25, 0.9], [0.315, 0.72], [0.3, 0.57], [0.36, 0.42], [0.34, 0.41], [0.1, 0.5]], 1.02);
  // Cuello negro y largo, como el de una grulla de verdad
  s.sweep("head", (t) => mix("#2b2d42", "#ffffff", smooth(t, 0.72, 0.84)), [[0, 0.9, 0], [0, 1.02, -0.03], [0, 1.16, 0.0], [0, 1.3, 0.05]], (t) => 0.135 - 0.03 * Math.sin(t * Math.PI), { steps: 24 });
  s.blob("head", "#ffffff", host.p, host.r);
  s.shell("head", (_t, az) => (Math.abs(az) < 1.1 ? "#e63946" : "#2b2d42"), host, (az) => (Math.abs(az) < 1.1 ? 1.05 : 0.5 - 0.5 * smooth(Math.abs(az), 1.1, 2.2)), { out: 1.035 });
  cheeks(s, "#ffb3c1", host);
  headband(s, "#e63946", "#a81d2b", host, 0.52, 0.042);
  // Solapas del kimono y cinturón
  for (const side of [1, -1] as const) s.sweep("body", "#dfe6f6", [[side * 0.14, 0.97, 0.06], [side * 0.1, 0.86, 0.27], [-side * 0.05, 0.7, 0.345], [-side * 0.12, 0.62, 0.33]], () => 0.034, { steps: 22, seg: 10, flat: 0.7 });
  band(s, "body", "#e63946", 0.575, 0.305, 0.045, { deep: 1.06 });
  knot(s, "#e63946", [0, 0.575, 0.36], 1.05);
  both((side, tag) => {
    // Alas en guardia de grulla: manga corta y remeras negras
    const arm = `arm${tag}` as const;
    const at: V3 = [side * 0.24, 0.87, 0];
    s.pivot(arm, at);
    s.sweep(arm, (t) => (t < 0.42 ? "#ffffff" : t < 0.47 ? "#e63946" : "#ffffff"), [at, [side * 0.46, 0.86, 0.03], [side * 0.64, 0.98, 0.05], [side * 0.72, 1.16, 0.06]], (t) => (t < 0.45 ? 0.1 + t * 0.06 : 0.085 - (t - 0.45) * 0.05), { steps: 34, seg: 16 });
    for (let i = 0; i < 7; i += 1) {
      const t = i / 6;
      const a = -0.25 + t * 1.5;
      const root: V3 = [side * (0.5 + t * 0.21), 0.86 + t * t * 0.28, 0.02 - i * 0.008];
      const len = 0.17 + Math.sin(t * 2.4) * 0.07;
      s.blob(arm, i < 2 ? "#ffffff" : "#2b2d42", [root[0] + side * Math.sin(a) * len, root[1] - Math.cos(a) * len, root[2]], [0.055, len, 0.022], { rot: [0, 0, side * a], taper: 0.35 });
    }
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.13, 0.48, 0]);
    s.sweep(leg, "#eef2fb", [[side * 0.12, 0.5, 0], [side * 0.145, 0.38, 0.01], [side * 0.15, 0.3, 0.0]], (t) => 0.115 - 0.02 * t, { steps: 14, seg: 16 });
    s.sweep(leg, "#3d4058", [[side * 0.15, 0.32, 0], [side * 0.15, 0.18, -0.03], [side * 0.15, 0.04, 0.0]], () => 0.034, { steps: 12, seg: 10 });
    for (const d of [-0.5, 0, 0.5]) s.sweep(leg, "#3d4058", [[side * 0.15, 0.035, 0], [side * 0.15 + d * 0.11, 0.035, 0.1], [side * 0.15 + d * 0.19, 0.025, 0.18]], (t) => 0.033 - 0.012 * t, { steps: 10, seg: 8 });
  });
  s.pivot("tail", [0, 0.56, -0.28]);
  for (const k of [-1, -0.5, 0, 0.5, 1]) s.blob("tail", Math.abs(k) > 0.7 ? "#4a4e69" : "#2b2d42", [k * 0.12, 0.52 - Math.abs(k) * 0.02, -0.42], [0.07, 0.24, 0.045], { rot: [0.95, 0, -k * 0.5], taper: -0.5 });
  return { head: host, body: { p: [0, 0.7, 0], r: [0.32, 0.3, 0.32] }, eyes: [0.55, 0.04], mouth: [0, 1.23, 0.36], beak: [0, 1.3, 0.35], crown: [0, 1.66, 0.05] };
}

// ── Boxín: canguro boxeador ───────────────────────────────

function boxin(s: Sculpt): Figure {
  const [fur, dark, pale] = ["#5d93b5", "#2f5876", "#eaf4f6"];
  const host: Host = { p: [0, 1.24, 0.08], r: [0.33, 0.3, 0.31] };
  s.pivot("head", [0, 1.0, 0.04]);
  // Torso de pera: hombros estrechos y cadera enorme
  s.sweep("body", (t, n) => (n.z > 0.45 ? new THREE.Color(pale) : mix(fur, dark, smooth(-n.z, 0.2, 1) * 0.5)), [[0, 0.26, -0.1], [0, 0.48, -0.04], [0, 0.78, 0.02], [0, 1.08, 0.04]], (t) => 0.35 - 0.19 * smooth(t, 0.2, 1), { seg: 32 });
  // Bolsa, y alguien que se asoma
  const pouch: Host = { p: [0, 0.44, 0.1], r: [0.26, 0.2, 0.24] };
  s.blob("body", "#cfe3ea", pouch.p, pouch.r);
  s.sweep("body", "#8fbdd6", [[-0.235, 0.58, 0.16], [-0.13, 0.545, 0.325], [0, 0.53, 0.365], [0.13, 0.545, 0.325], [0.235, 0.58, 0.16]], () => 0.026, { steps: 24, seg: 10 });
  s.blob("body", "#8fbdd6", [0, 0.67, 0.25], [0.115, 0.105, 0.1]);
  s.blob("body", pale, [0, 0.64, 0.335], [0.055, 0.042, 0.045]);
  s.blob("body", "#241733", [0, 0.655, 0.378], [0.018, 0.013, 0.012]);
  both((side) => {
    s.blob("body", "#241733", [side * 0.05, 0.69, 0.337], [0.017, 0.022, 0.012]);
    s.blob("body", "#8fbdd6", [side * 0.065, 0.79, 0.23], [0.03, 0.075, 0.02], { rot: [0, 0, -side * 0.25] });
  });
  s.blob("head", fur, host.p, host.r);
  s.blob("head", pale, [0, 1.145, 0.33], [0.175, 0.13, 0.19], { square: 2.3 });
  s.blob("head", "#241733", [0, 1.215, 0.5], [0.062, 0.042, 0.04]);
  cheeks(s, "#ff9ebb", host, 0.82, -0.16);
  // Casco de entrenamiento
  s.shell("head", (t, az) => mix("#f0525d", "#b3202d", smooth(t, 0.5, 1) * 0.5 + (Math.abs(az) < 0.1 ? 0.5 : 0)), host, (az) => {
    const a = Math.abs(az);
    return a < 0.85 ? 0.62 : THREE.MathUtils.lerp(0.62, a > 1.9 ? -0.2 : -0.62, smooth(a, 0.85, 1.1));
  }, { out: 1.13 });
  s.patch("head", "#ffffff", { p: host.p, r: [0.375, 0.34, 0.35] }, [0, 0.86], [0.34, 0.1], { lift: 0.03 });
  // Tirita de campeón travieso
  s.blob("head", "#ffe0b8", [0.15, 1.16, 0.47], [0.062, 0.022, 0.014], { rot: [0, 0.7, 0.5], square: 3 });
  both((side, tag) => {
    const ear = `ear${tag}` as const;
    s.pivot(ear, [side * 0.15, 1.5, 0.02]);
    s.sweep(ear, (_t, n) => (n.z > 0.5 ? "#ffc2d4" : fur), [[side * 0.14, 1.46, 0.02], [side * 0.22, 1.66, 0], [side * 0.27, 1.88, 0.02]], (t) => 0.035 + 0.065 * Math.sin(0.35 + t * 2.5), { steps: 24, seg: 16, flat: 0.55 });
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.2, 0.94, 0.06]);
    s.sweep(arm, fur, [[side * 0.18, 0.94, 0.06], [side * 0.37, 0.76, 0.14], [side * 0.36, 0.78, 0.34]], () => 0.065, { steps: 20, seg: 14 });
    glove(s, arm, "#e63946", "#ffffff", [side * 0.36, 0.95, 0.4], 0.165, side);
    // Muslazo y pie largo de saltador
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.27, 0.4, -0.04]);
    s.blob(leg, fur, [side * 0.31, 0.34, -0.02], [0.17, 0.25, 0.25], { rot: [-0.3, 0, side * 0.1] });
    s.sweep(leg, fur, [[side * 0.33, 0.22, 0.1], [side * 0.34, 0.12, -0.08], [side * 0.34, 0.07, 0.04]], () => 0.07, { steps: 14, seg: 12 });
    s.blob(leg, fur, [side * 0.35, 0.07, 0.2], [0.095, 0.072, 0.29], { square: 2.5 });
    for (const d of [-0.55, 0, 0.55]) s.blob(leg, dark, [side * 0.35 + d * 0.1, 0.06, 0.48 - Math.abs(d) * 0.05], [0.034, 0.036, 0.05]);
  });
  s.pivot("tail", [0, 0.32, -0.34]);
  s.sweep("tail", (t) => mix(fur, dark, smooth(t, 0.5, 1)), [[0, 0.36, -0.28], [0.14, 0.16, -0.62], [0.48, 0.1, -0.78], [0.84, 0.24, -0.66]], (t) => 0.2 - 0.14 * t, { seg: 22 });
  return { head: host, body: { p: [0, 0.6, 0], r: [0.36, 0.45, 0.34] }, eyes: [0.56, 0.12], mouth: [0, 1.11, 0.515], crown: [0, 1.57, 0.05] };
}

// ── Ninjato: camaleón ninja ───────────────────────────────

function ninjato(s: Sculpt): Figure {
  const [suit, night, skin, pale] = ["#454c70", "#23273f", "#4fc3a1", "#d8ffe9"];
  const host: Host = { p: [0, 1.6, 0.16], r: [0.36, 0.29, 0.36] };
  s.pivot("head", [0, 1.34, 0.06]);
  s.sweep("body", (_t, n) => mix(suit, night, smooth(-n.z, 0, 1)), [[0, 0.62, -0.08], [0, 0.84, 0], [0, 1.1, 0.02], [0, 1.36, 0.06]], (t) => 0.2 + 0.05 * Math.sin(t * Math.PI) - 0.06 * smooth(t, 0.7, 1), { seg: 26 });
  // Traje cruzado, faja y guardas
  for (const side of [1, -1] as const) s.sweep("body", night, [[side * 0.15, 1.28, 0.08], [side * 0.04, 1.12, 0.265], [-side * 0.15, 0.92, 0.215]], () => 0.03, { steps: 18, seg: 10, flat: 0.6 });
  band(s, "body", "#e63946", 0.82, 0.24, 0.055);
  knot(s, "#e63946", [0.1, 0.82, 0.25], 0.95);
  // Cabeza triangular con casco de camaleón y embozo
  s.blob("head", skin, host.p, host.r);
  s.sweep("head", (t, n) => (n.y > 0.72 ? new THREE.Color("#e63946") : mix(suit, night, t * 0.6)), [[0, 1.74, 0.32], [0, 1.9, 0.04], [0, 2.04, -0.24], [0, 1.98, -0.34]], (t) => 0.1 + 0.07 * Math.sin(t * Math.PI), { steps: 30, seg: 20 });
  s.shell("head", suit, host, (az) => (Math.abs(az) < 1.3 ? 0.56 : THREE.MathUtils.lerp(0.56, -1.1, smooth(Math.abs(az), 1.3, 1.6))), { out: 1.07 });
  s.blob("head", night, [0, 1.47, 0.27], [0.3, 0.16, 0.29], { square: 2.4 });
  s.patch("head", "#9aa5c4", { p: host.p, r: [0.385, 0.31, 0.385] }, [0, 0.78], [0.26, 0.13], { lift: 0.06 });
  star(s, "head", "#e63946", [0, 1.845, 0.42], 0.045, [-0.75, 0, 0], 0.42);
  // Ojos de torreta, cada uno en su cono
  both((side) => {
    s.blob("head", skin, [side * 0.235, 1.645, 0.36], [0.155, 0.16, 0.13]);
    s.blob("head", pale, [side * 0.24, 1.645, 0.405], [0.125, 0.135, 0.105]);
  });
  // Bufanda larguísima
  s.solid("body", "#e63946", new THREE.TorusGeometry(0.17, 0.075, 12, 36), [0, 1.35, 0.05], [Math.PI / 2 + 0.15, 0, 0]);
  s.attach("flow", "body").pivot("flow", [-0.12, 1.34, -0.14]);
  for (const [dy, k] of [[0, 1], [-0.22, 0.8]]) s.sweep("flow", (t) => mix("#e63946", "#8f1624", t), [[-0.1, 1.34, -0.14], [-0.42 * k, 1.36 + dy * 0.5, -0.32], [-0.74 * k, 1.22 + dy, -0.3], [-1.06 * k, 1.36 + dy, -0.38]], (t) => 0.05 + 0.045 * t, { steps: 34, seg: 12, flat: 0.45 });
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    const hand: V3 = [side * 0.5, 0.88, 0.26];
    s.pivot(arm, [side * 0.2, 1.22, 0.02]);
    s.sweep(arm, (t) => (t < 0.45 ? suit : t < 0.5 ? "#e63946" : t < 0.86 ? night : skin), [[side * 0.17, 1.22, 0.02], [side * 0.42, 1.02, 0.04], hand], (t) => (t < 0.48 ? 0.085 : 0.066), { steps: 40, seg: 14 });
    // Manos de pinza con ventosas
    for (const [dx, dy, dz] of [[-0.06, -0.08, 0.05], [0.06, -0.08, 0.05], [0, 0.0, 0.1]]) {
      const tip = shift(hand, dx, dy, dz);
      s.sweep(arm, skin, [hand, tip], () => 0.036, { steps: 6, seg: 10 });
      s.blob(arm, pale, tip, [0.045, 0.045, 0.045]);
    }
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.14, 0.68, -0.04]);
    s.sweep(leg, (t) => (t < 0.62 ? suit : night), [[side * 0.13, 0.68, -0.04], [side * 0.28, 0.44, 0.12], [side * 0.25, 0.24, -0.06], [side * 0.26, 0.08, 0.0]], (t) => 0.125 - 0.06 * smooth(t, 0.1, 0.8), { steps: 34, seg: 16 });
    for (const d of [-0.6, 0.6]) s.blob(leg, skin, [side * 0.26 + d * 0.09, 0.055, 0.12], [0.062, 0.055, 0.12], { rot: [0, d * 0.5, 0] });
  });
  // Cola en espiral con anillos
  s.pivot("tail", [0, 0.66, -0.24]);
  const coil: V3[] = [[0, 0.7, -0.18], [0.2, 0.5, -0.4], [0.5, 0.42, -0.46]];
  for (let i = 0; i <= 16; i += 1) {
    const a = -Math.PI / 2 + (i / 16) * Math.PI * 3.6;
    const r = 0.34 * (1 - i / 16) + 0.06;
    coil.push([0.78 + Math.cos(a) * r, 0.76 + Math.sin(a) * r, -0.46]);
  }
  s.sweep("tail", (t) => ((t * 15) % 1 < 0.3 ? mix("#2c8f78", "#1f6f66", t) : mix(skin, "#8ff0c8", t)), coil, (t) => 0.135 - 0.095 * t, { steps: 110, seg: 16 });
  // Katana cruzada a la espalda
  s.sweep("body", night, [[-0.36, 0.72, -0.26], [0, 1.1, -0.28], [0.3, 1.42, -0.26]], () => 0.042, { steps: 16, seg: 12 });
  s.blob("body", "#ffd166", [0.315, 1.435, -0.26], [0.085, 0.022, 0.07], { rot: [0, 0, -0.78] });
  s.sweep("body", (t) => ((t * 7) % 1 < 0.35 ? "#ffffff" : "#e63946"), [[0.32, 1.44, -0.26], [0.52, 1.66, -0.25]], () => 0.034, { steps: 42, seg: 10 });
  return { head: { p: host.p, r: [0.39, 0.3, 0.42] }, body: { p: [0, 1, 0], r: [0.26, 0.4, 0.26] }, eyes: [0.62, 0.16], mouth: [0, 1.45, 0.565], crown: [0, 1.88, 0.06] };
}

// ── Sumoko: hipopótamo de sumo ────────────────────────────

function sumoko(s: Sculpt): Figure {
  const [hide, dark, pale] = ["#e9c46a", "#b98a35", "#fff1cf"];
  const belly: Host = { p: [0, 0.78, 0.02], r: [0.7, 0.58, 0.6] };
  const host: Host = { p: [0, 1.52, 0.04], r: [0.42, 0.34, 0.36] };
  s.pivot("head", [0, 1.22, 0.02]);
  s.blob("body", hide, belly.p, belly.r, { taper: 0.14 });
  s.patch("body", pale, belly, [0, -0.02], [0.82, 0.72], { lift: 0.03 });
  s.patch("body", dark, belly, [0, 0.02], [0.05, 0.05], { lift: 0.05 });
  both((side) => s.blob("body", hide, [side * 0.27, 1.13, 0.27], [0.27, 0.17, 0.2], { rot: [0.3, 0, -side * 0.15] }));
  // Mawashi con flecos
  band(s, "body", "#264653", 0.5, 0.655, 0.12, { deep: 0.87 });
  band(s, "body", "#3d6b7d", 0.57, 0.685, 0.018, { deep: 0.87 });
  s.blob("body", "#264653", [0, 0.36, 0.52], [0.2, 0.22, 0.09], { square: 3, rot: [0.25, 0, 0] });
  s.blob("body", "#e76f51", [0, 0.53, 0.63], [0.13, 0.085, 0.045], { square: 3 });
  for (let i = 0; i < 9; i += 1) {
    const a = ((i - 4) / 4) * 0.92;
    if (Math.abs(a) < 0.3) continue;
    s.sweep("body", i % 2 ? "#e76f51" : "#f4a261", [[Math.sin(a) * 0.66, 0.43, Math.cos(a) * 0.6], [Math.sin(a) * 0.71, 0.3, Math.cos(a) * 0.63], [Math.sin(a) * 0.69, 0.19, Math.cos(a) * 0.61]], () => 0.026, { steps: 10, seg: 8 });
  }
  // Cabezota con hocico de hipopótamo
  s.blob("head", hide, host.p, host.r);
  s.blob("head", hide, [0, 1.37, 0.34], [0.43, 0.215, 0.29], { square: 2.5 });
  s.blob("head", pale, [0, 1.265, 0.32], [0.38, 0.135, 0.28], { square: 2.5 });
  both((side, tag) => {
    s.blob("head", hide, [side * 0.17, 1.475, 0.53], [0.1, 0.07, 0.09]);
    s.blob("head", dark, [side * 0.175, 1.49, 0.612], [0.036, 0.026, 0.016], { rot: [-0.3, 0, side * 0.4] });
    s.blob("head", "#ffffff", [side * 0.2, 1.315, 0.605], [0.042, 0.055, 0.03], { square: 3 });
    s.patch("head", "#ff9f8a", { p: [0, 1.37, 0.34], r: [0.43, 0.215, 0.29] }, [side * 0.98, 0.1], [0.17, 0.25], { lift: 0.04 });
    const ear = `ear${tag}` as const;
    s.pivot(ear, [side * 0.33, 1.74, -0.04]);
    s.blob(ear, hide, [side * 0.37, 1.79, -0.04], [0.085, 0.095, 0.05], { rot: [0, 0, -side * 0.6] });
    s.blob(ear, "#ffb59e", [side * 0.375, 1.79, -0.005], [0.05, 0.06, 0.03], { rot: [0, 0, -side * 0.6] });
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.5, 1.12, 0.02]);
    s.sweep(arm, hide, [[side * 0.45, 1.1, 0.02], [side * 0.78, 0.94, 0.08], [side * 0.88, 0.7, 0.22]], (t) => 0.2 - 0.075 * t, { steps: 24, seg: 20 });
    mitt(s, arm, hide, [side * 0.89, 0.63, 0.26], 0.125, side);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.34, 0.42, 0]);
    s.blob(leg, hide, [side * 0.38, 0.26, 0.02], [0.25, 0.26, 0.27], { square: 2.5 });
    for (const d of [-0.6, 0, 0.6]) s.blob(leg, pale, [side * 0.39 + d * 0.2, 0.07, 0.25 - Math.abs(d) * 0.05], [0.07, 0.062, 0.05]);
  });
  // Moño de luchador
  s.shell("head", "#264653", host, (az) => 1.0 + 0.05 * Math.cos(az * 3), { out: 1.045 });
  s.sweep("hat", "#264653", [[0, 1.84, -0.06], [0, 1.98, -0.1], [0, 2.05, 0.0], [0, 2.02, 0.16]], (t) => 0.075 + 0.045 * Math.sin(t * Math.PI), { steps: 24, seg: 18 });
  s.solid("hat", "#ffffff", new THREE.TorusGeometry(0.075, 0.026, 8, 24), [0, 1.9, -0.07], [Math.PI / 2 - 0.2, 0, 0]);
  s.pivot("tail", [0, 0.7, -0.56]);
  s.sweep("tail", dark, [[0, 0.72, -0.54], [0.06, 0.74, -0.68], [0.13, 0.68, -0.74]], (t) => 0.06 - 0.02 * t, { steps: 12, seg: 10 });
  return { head: host, body: belly, eyes: [0.5, 0.34], mouth: [0, 1.365, 0.64], crown: [0, 1.87, 0] };
}

// ── Maestro Ki: tortuga anciana que levita ─────────────────

function maestro(s: Sculpt): Figure {
  const [skin, dark, pale] = ["#8fbf7a", "#4f7d4a", "#fbf3d9"];
  const host: Host = { p: [0, 1.82, 0.16], r: [0.35, 0.31, 0.36] };
  s.pivot("head", [0, 1.3, 0.02]);
  // Caparazón con placas hexagonales
  const shell: Host = { p: [0, 0.92, -0.2], r: [0.64, 0.64, 0.44] };
  s.blob("body", "#6b4b2e", shell.p, shell.r);
  for (const [az, el, k] of [[0, 0, 1], [0, 0.72, 0.9], [0, -0.72, 0.9], [0.85, 0.34, 0.95], [-0.85, 0.34, 0.95], [0.85, -0.38, 0.95], [-0.85, -0.38, 0.95]]) {
    s.patch("body", "#a8793f", shell, [Math.PI + az, el], [0.34 * k, 0.32 * k], { lift: 0.07 });
    s.patch("body", "#d6a55a", shell, [Math.PI + az, el], [0.2 * k, 0.19 * k], { lift: 0.1 });
  }
  s.solid("body", "#d6a55a", new THREE.TorusGeometry(0.62, 0.07, 12, 56), [0, 0.92, -0.14]);
  // Túnica blanca y roja
  s.lathe("body", (t, a) => mix("#ffffff", "#d3dce6", smooth(t, 0.3, 1) * 0.6 + (Math.cos(a * 7) < -0.7 && t > 0.5 ? 0.3 : 0)), [[0.15, 1.38], [0.36, 1.26], [0.48, 1.0], [0.47, 0.74], [0.56, 0.44], [0.5, 0.36], [0.1, 0.36]], { deep: 0.84, fold: (t, a) => 0.03 * smooth(t, 0.5, 1) * Math.cos(a * 7), seg: 76, steps: 40 });
  for (const side of [1, -1] as const) s.sweep("body", "#d62828", [[side * 0.2, 1.33, 0.08], [side * 0.14, 1.18, 0.33], [-side * 0.04, 0.96, 0.415], [-side * 0.14, 0.8, 0.4]], () => 0.045, { steps: 22, seg: 10, flat: 0.6 });
  band(s, "body", "#d62828", 0.73, 0.475, 0.075, { deep: 0.86 });
  s.blob("body", "#ffd166", [0, 0.73, 0.43], [0.085, 0.085, 0.03]);
  // Cuello arrugado y cabeza de tortuga
  s.sweep("head", (t) => ((t * 7) % 1 < 0.18 ? dark : skin), [[0, 1.26, 0], [0, 1.44, -0.02], [0, 1.62, 0.05], [0, 1.76, 0.12]], (t) => 0.18 - 0.03 * Math.sin(t * Math.PI), { steps: 40 });
  s.blob("head", skin, host.p, host.r);
  s.blob("head", skin, [0, 1.74, 0.38], [0.25, 0.17, 0.2], { square: 2.3 });
  for (const [az, el, k] of [[1.5, 0.3, 1], [1.9, -0.05, 0.8], [1.25, 0.72, 0.7]]) both((side) => s.patch("head", dark, host, [side * az, el], [0.17 * k, 0.15 * k], { lift: 0.02 }));
  both((side) => s.blob("head", dark, [side * 0.05, 1.81, 0.565], [0.016, 0.012, 0.01]));
  cheeks(s, "#f2a08a", host, 0.9, -0.16, 0.9);
  // Cejas caídas, bigotes y barba hasta la faja
  const white = (t: number) => mix("#ffffff", "#cfdbe8", t);
  both((side) => {
    s.sweep("head", white, [[side * 0.08, 2.0, 0.47], [side * 0.24, 2.03, 0.42], [side * 0.4, 1.93, 0.34], [side * 0.47, 1.72, 0.32], [side * 0.45, 1.56, 0.34]], (t) => 0.052 * (1 - t ** 2 * 0.9), { steps: 28, seg: 12 });
    s.sweep("head", white, [[side * 0.03, 1.745, 0.575], [side * 0.17, 1.73, 0.56], [side * 0.27, 1.58, 0.53], [side * 0.3, 1.38, 0.55]], (t) => 0.045 * (1 - t ** 1.6 * 0.92), { steps: 24, seg: 12 });
  });
  for (const [x, len, r] of [[0, 0.72, 0.085], [-0.09, 0.56, 0.075], [0.09, 0.56, 0.075], [-0.16, 0.38, 0.06], [0.16, 0.38, 0.06]]) s.sweep("head", white, [[x, 1.64, 0.45], [x * 1.25, 1.6 - len * 0.35, 0.52], [x * 0.9 + 0.02, 1.6 - len * 0.7, 0.55], [x * 0.5 - 0.02, 1.6 - len, 0.56]], (t) => r * (1 - t ** 1.8 * 0.93), { steps: 24, seg: 12 });
  // Sombrero de paja
  s.lathe("hat", (t, a) => mix("#f2d28b", "#b98a3e", (t * 9) % 1 < 0.2 ? 0.6 : Math.cos(a * 40) > 0.75 ? 0.25 : t * 0.15), [[0.01, 0.34], [0.2, 0.22], [0.44, 0.07], [0.64, -0.05], [0.6, -0.06], [0.3, 0.04], [0.01, 0.07]], { at: [0, 2.07, 0.12], rot: [-0.06, 0, 0], steps: 54, seg: 80 });
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.36, 1.2, 0.04]);
    s.sweep(arm, (t) => (t > 0.9 ? new THREE.Color("#d62828") : mix("#ffffff", "#d3dce6", t * 0.6)), [[side * 0.32, 1.2, 0.04], [side * 0.6, 0.98, 0.1], [side * 0.68, 0.78, 0.28]], (t) => 0.12 + 0.07 * t ** 2, { steps: 28, seg: 20 });
    mitt(s, arm, skin, [side * 0.69, 0.68, 0.34], 0.085, side);
    // Piernas cruzadas en loto
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.26, 0.44, 0.1]);
    s.sweep(leg, (t) => (t < 0.72 ? "#f1f4f8" : skin), [[side * 0.24, 0.42, 0.06], [side * 0.62, 0.36, 0.24], [side * 0.42, 0.32, 0.5], [-side * 0.04, 0.33 + side * 0.03, 0.56 + side * 0.02]], (t) => 0.165 - 0.07 * t, { steps: 34, seg: 18 });
    for (const d of [0, 1, 2]) s.blob(leg, pale, [-side * (0.06 + d * 0.012), 0.38 + side * 0.03 - d * 0.045, 0.63], [0.03, 0.024, 0.03]);
  });
  s.pivot("tail", [0, 0.4, -0.5]);
  s.sweep("tail", skin, [[0, 0.44, -0.46], [0, 0.34, -0.66], [0.06, 0.36, -0.82]], (t) => 0.08 * (1 - t * 0.85), { steps: 14, seg: 12 });
  // Bastón de bambú con calabaza
  s.sweep("armR", (t) => ((t * 6) % 1 < 0.07 ? "#7c9a3d" : "#b9cf6a"), [[0.71, 0.2, 0.43], [0.72, 1.1, 0.43], [0.76, 1.96, 0.4]], () => 0.034, { steps: 66, seg: 12 });
  s.blob("armR", "#e07a2f", [0.9, 1.66, 0.4], [0.085, 0.09, 0.085]);
  s.blob("armR", "#e07a2f", [0.9, 1.78, 0.4], [0.055, 0.06, 0.055]);
  s.sweep("armR", "#d62828", [[0.9, 1.83, 0.4], [0.86, 1.9, 0.4], [0.8, 1.9, 0.39]], () => 0.014, { steps: 8, seg: 8 });
  // Ki: esferas que lo orbitan y un anillo de energía bajo el asiento
  s.pivot("orbit", [0, 0.6, 0]);
  s.as("glow", () => {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      s.blob("orbit", i % 2 ? "#ff9f43" : "#ffe08a", [Math.sin(a) * 1.04, 0.46 + (i % 2) * 0.12, Math.cos(a) * 1.04], [0.07, 0.07, 0.07]);
    }
    s.solid("body", "#ffd166", new THREE.TorusGeometry(0.5, 0.016, 8, 60), [0, 0.13, 0.08], [Math.PI / 2, 0, 0]);
    s.solid("body", "#ffb347", new THREE.TorusGeometry(0.34, 0.012, 8, 48), [0, 0.04, 0.08], [Math.PI / 2, 0, 0]);
  });
  return { head: host, body: { p: [0, 0.9, 0], r: [0.5, 0.5, 0.44] }, eyes: [0.58, 0.16], mouth: [0, 1.685, 0.575], crown: [0, 2.11, 0.12], hatWidth: 0.7 };
}

// ── Campeón: toro del ring ────────────────────────────────

function campeon(s: Sculpt): Figure {
  const [hide, dark, pale] = ["#d8323f", "#8c1823", "#ffe3cf"];
  const host: Host = { p: [0, 1.82, 0.2], r: [0.36, 0.33, 0.33] };
  const chest: Host = { p: [0, 1.28, -0.02], r: [0.64, 0.42, 0.42] };
  s.pivot("head", [0, 1.52, 0.1]);
  // Torso en uve: espalda enorme sobre cintura estrecha
  s.sweep("body", (_t, n) => mix(hide, dark, smooth(-n.z, 0.1, 1) * 0.5), [[0, 0.62, 0], [0, 0.86, 0], [0, 1.1, 0], [0, 1.3, 0]], (t) => 0.33 + 0.1 * t, { seg: 30 });
  s.blob("body", hide, chest.p, chest.r);
  s.blob("body", dark, [0, 1.58, -0.14], [0.4, 0.22, 0.28]);
  both((side) => {
    s.blob("body", "#e6505b", [side * 0.23, 1.24, 0.26], [0.27, 0.2, 0.19], { rot: [0, side * 0.2, -side * 0.1] });
    for (const row of [0, 1]) s.blob("body", "#e6505b", [side * 0.1, 0.98 - row * 0.13, 0.36], [0.095, 0.068, 0.06]);
  });
  // Calzón y cinturón de campeón
  s.lathe("body", (_t, a) => (Math.abs(Math.sin(a)) > 0.93 ? "#ffd166" : "#2b2d42"), [[0.35, 0.8], [0.4, 0.68], [0.43, 0.52], [0.4, 0.5], [0.1, 0.56]], { deep: 0.95, seg: 72 });
  band(s, "body", "#1c1e30", 0.8, 0.375, 0.095);
  s.blob("body", "#ffd166", [0, 0.8, 0.41], [0.22, 0.165, 0.045], { square: 2.5 });
  s.blob("body", "#f2a93b", [0, 0.8, 0.44], [0.165, 0.12, 0.03], { square: 2.3 });
  star(s, "body", "#fff6d0", [0, 0.8, 0.462], 0.085);
  both((side) => {
    s.blob("body", "#ffd166", [side * 0.3, 0.8, 0.27], [0.085, 0.1, 0.035], { rot: [0, side * 0.85, 0], square: 2.5 });
    gem(s, "body", "#4cc9f0", [side * 0.33, 0.8, 0.3], [0.035, 0.045, 0.025], [0, side * 0.85, 0]);
  });
  // Cabeza de toro: frente ancha, morro claro, aro y cornamenta
  s.blob("head", hide, host.p, host.r, { taper: -0.1 });
  s.blob("head", pale, [0, 1.67, 0.46], [0.25, 0.165, 0.19], { square: 2.5 });
  both((side, tag) => {
    s.blob("head", dark, [side * 0.1, 1.725, 0.638], [0.04, 0.028, 0.016], { rot: [0, 0, side * 0.5] });
    horn(s, "head", "#fff1d6", "#4a3b3b", [[side * 0.22, 2.0, 0.14], [side * 0.52, 2.06, 0.12], [side * 0.74, 2.2, 0.18], [side * 0.72, 2.46, 0.26]], 0.115, 0);
    s.solid("head", "#ffd166", new THREE.TorusGeometry(0.1, 0.022, 8, 24), [side * 0.42, 2.03, 0.13], [0, Math.PI / 2, 0]);
    s.patch("head", dark, host, [side * 0.5, 0.56], [0.28, 0.1], { roll: -side * 0.3, lift: 0.09 });
    const ear = `ear${tag}` as const;
    s.pivot(ear, [side * 0.34, 1.88, 0.1]);
    s.blob(ear, hide, [side * 0.49, 1.83, 0.08], [0.17, 0.075, 0.05], { rot: [0, 0, -side * 0.35] });
    s.blob(ear, "#ffb3a7", [side * 0.5, 1.828, 0.115], [0.11, 0.042, 0.03], { rot: [0, 0, -side * 0.35] });
  });
  s.solid("head", "#ffd166", new THREE.TorusGeometry(0.052, 0.015, 10, 30), [0, 1.69, 0.655], [-0.2, 0, 0]);
  for (const [x, y, z, k] of [[0, 2.12, 0.3, 1], [-0.1, 2.14, 0.24, 0.9], [0.1, 2.14, 0.24, 0.9], [0, 2.18, 0.14, 1]]) s.blob("head", "#5a0f18", [x, y, z], [0.1 * k, 0.085 * k, 0.11 * k]);
  // Toalla al cuello
  s.sweep("body", (t) => ((t > 0.06 && t < 0.1) || (t > 0.9 && t < 0.94) ? "#4cc9f0" : "#ffffff"), [[-0.3, 1.06, 0.45], [-0.33, 1.34, 0.4], [-0.3, 1.64, 0.1], [0, 1.72, -0.2], [0.3, 1.64, 0.1], [0.33, 1.34, 0.4], [0.3, 1.06, 0.45]], () => 0.085, { steps: 80, seg: 14, flat: 0.55 });
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.6, 1.36, 0]);
    s.blob(arm, hide, [side * 0.66, 1.36, 0], [0.22, 0.22, 0.22]);
    s.sweep(arm, hide, [[side * 0.66, 1.36, 0], [side * 0.84, 1.08, 0.04], [side * 0.8, 0.94, 0.28], [side * 0.76, 1.0, 0.42]], (t) => 0.175 - 0.055 * t, { steps: 28, seg: 20 });
    glove(s, arm, "#ffd166", "#2b2d42", [side * 0.74, 1.2, 0.5], 0.215, side);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.2, 0.58, 0]);
    s.sweep(leg, (t) => (t < 0.45 ? hide : "#2b2d42"), [[side * 0.2, 0.6, 0], [side * 0.25, 0.36, 0.03], [side * 0.25, 0.1, 0]], (t) => 0.165 - 0.045 * t, { steps: 30, seg: 18 });
    s.blob(leg, "#2b2d42", [side * 0.25, 0.1, 0.08], [0.145, 0.1, 0.2], { square: 2.4 });
    s.blob(leg, "#ffd166", [side * 0.25, 0.03, 0.09], [0.15, 0.032, 0.21], { square: 3 });
    for (const d of [0, 1, 2]) s.blob(leg, "#ffffff", [side * 0.25, 0.32 - d * 0.065, 0.145 + d * 0.012], [0.055, 0.012, 0.014]);
  });
  s.pivot("tail", [0, 0.76, -0.32]);
  s.sweep("tail", hide, [[0, 0.76, -0.3], [0.24, 0.7, -0.56], [0.54, 0.52, -0.54], [0.72, 0.64, -0.5]], (t) => 0.055 - 0.02 * t, { steps: 28, seg: 12 });
  s.blob("tail", "#5a0f18", [0.79, 0.72, -0.49], [0.09, 0.15, 0.09], { rot: [0, 0, -0.7], taper: 0.7 });
  return { head: host, body: { p: [0, 1.1, 0], r: [0.56, 0.5, 0.42] }, eyes: [0.56, 0.16], mouth: [0, 1.585, 0.64], crown: [0, 2.17, 0.16], hatWidth: 0.62 };
}

// ── Enmascarado: tigre de lucha libre ─────────────────────

function enmascarado(s: Sculpt): Figure {
  const [fur, ink, pale] = ["#ff9f1c", "#2b2d42", "#fff8e6"];
  const host: Host = { p: [0, 1.74, 0.06], r: [0.42, 0.36, 0.37] };
  s.pivot("head", [0, 1.44, 0]);
  const torso: Host = { p: [0, 1.08, 0], r: [0.37, 0.4, 0.29] };
  s.sweep("body", (t, n) => (n.z > 0.55 ? new THREE.Color(pale) : Math.abs(n.x) > 0.5 && (t * 7) % 1 < 0.24 ? new THREE.Color(ink) : new THREE.Color(fur)), [[0, 0.62, 0], [0, 0.84, 0], [0, 1.12, 0.01], [0, 1.44, 0]], (t) => 0.25 + 0.12 * Math.sin(smooth(t, 0.15, 1) * 2.5) - 0.06 * smooth(t, 0.8, 1), { steps: 70, seg: 64, flat: 0.8 });
  // Máscara con llamas alrededor de los ojos y cordones detrás
  s.blob("head", fur, host.p, host.r);
  s.shell("head", (t, az) => (Math.abs(az) < 0.09 ? new THREE.Color("#ffd166") : t > 0.94 ? new THREE.Color("#ffd166") : mix("#3a3f66", ink, t)), host, (az) => (Math.abs(az) < 0.8 ? -0.16 - 0.1 * Math.abs(az) : THREE.MathUtils.lerp(-0.24, -0.62, smooth(Math.abs(az), 0.8, 1.5))), { out: 1.05 });
  const over: Host = { p: host.p, r: [host.r[0] * 1.05, host.r[1] * 1.05, host.r[2] * 1.05] };
  both((side) => {
    for (const [az, el, roll, w, h] of [[0.84, 0.5, -0.7, 0.16, 0.34], [0.98, 0.22, -1.25, 0.15, 0.32], [0.56, 0.62, -0.25, 0.14, 0.3]]) s.patch("head", "#e63946", over, [side * az, el], [w, h], { roll: side * roll, point: 0.9, lift: 0.03 });
    s.patch("head", "#e63946", over, [side * 0.5, 0.1], [0.37, 0.43], { lift: 0.035 });
    s.patch("head", pale, over, [side * 0.49, 0.09], [0.3, 0.36], { lift: 0.05 });
  });
  star(s, "head", "#ffd166", [0, 1.99, 0.345], 0.07, [-0.6, 0, 0]);
  // Hocico, bigotes y patillas de tigre
  both((side, tag) => {
    s.blob("head", pale, [side * 0.095, 1.585, 0.4], [0.125, 0.095, 0.09]);
    for (const dy of [0.02, -0.035]) s.sweep("head", ink, [[side * 0.17, 1.6 + dy, 0.45], [side * 0.36, 1.61 + dy * 2, 0.43], [side * 0.5, 1.58 + dy * 3, 0.38]], () => 0.007, { steps: 10, seg: 6 });
    for (const d of [0, 1, 2]) s.blob("head", d === 1 ? ink : d ? pale : fur, [side * (0.41 - d * 0.035), 1.62 - d * 0.085, 0.08], [0.07, 0.17, 0.07], { rot: [0, 0, -side * (1.75 + d * 0.22)], taper: 0.85 });
    const ear = `ear${tag}` as const;
    s.pivot(ear, [side * 0.27, 2.0, 0]);
    s.blob(ear, fur, [side * 0.3, 2.06, 0], [0.135, 0.145, 0.06], { rot: [0, 0, -side * 0.35] });
    s.blob(ear, ink, [side * 0.325, 2.14, -0.01], [0.085, 0.07, 0.058], { rot: [0, 0, -side * 0.35] });
    s.blob(ear, "#ffb3c1", [side * 0.3, 2.05, 0.035], [0.08, 0.09, 0.035], { rot: [0, 0, -side * 0.35] });
  });
  s.blob("head", pale, [0, 1.49, 0.33], [0.14, 0.075, 0.09]);
  s.blob("head", "#e0607a", [0, 1.655, 0.48], [0.055, 0.036, 0.035], { taper: -0.5 });
  // Mallas, cinturón y botas
  s.lathe("body", (t) => (t > 0.5 && t < 0.62 ? "#ffd166" : "#e63946"), [[0.28, 0.82], [0.31, 0.72], [0.32, 0.6], [0.25, 0.52], [0.06, 0.52]], { deep: 0.95, seg: 48 });
  band(s, "body", ink, 0.84, 0.295, 0.06);
  s.blob("body", "#ffd166", [0, 0.84, 0.32], [0.13, 0.1, 0.035], { square: 2.4 });
  gem(s, "body", "#e63946", [0, 0.84, 0.36], [0.05, 0.06, 0.03]);
  // Capa con forro dorado y cuello alto
  s.attach("flow", "body").pivot("flow", [0, 1.4, -0.16]);
  const cape = new THREE.Shape().moveTo(-0.3, 0.02).quadraticCurveTo(0, 0.06, 0.3, 0.02).quadraticCurveTo(0.5, -0.5, 0.74, -1.08).quadraticCurveTo(0.56, -1.2, 0.37, -1.1).quadraticCurveTo(0.18, -1.24, 0, -1.12).quadraticCurveTo(-0.18, -1.24, -0.37, -1.1).quadraticCurveTo(-0.56, -1.2, -0.74, -1.08).quadraticCurveTo(-0.5, -0.5, -0.3, 0.02);
  const fall = (u: number, v: number) => -0.13 * smooth(-v, 0, 0.3) + 0.2 * v + 0.24 * u * u * (1 + v) - 0.05 * v * Math.cos(u * 17);
  s.sheet("flow", (q) => (q > 0.94 ? new THREE.Color("#ffd166") : mix("#5b2a86", "#8e3bb8", smooth(Math.cos(q * 9), -1, 1))), cape, { at: [0, 1.4, -0.23], from: [0, -0.6], bend: fall, rings: 18, seg: 130, thick: 0.02 });
  star(s, "flow", "#ffd166", [0, 0.86, -0.53], 0.18, [0.2, Math.PI, 0]);
  s.lathe("body", (_t, a) => (Math.cos(a) > -0.9 ? "#8e3bb8" : "#5b2a86"), [[0.36, 1.58], [0.3, 1.46], [0.24, 1.36], [0.22, 1.38], [0.29, 1.5], [0.355, 1.58]], { at: [0, 0, -0.03], drop: (t, a) => -0.17 * (0.5 + 0.5 * Math.cos(a)) * (Math.abs(t - 0.5) * 2), seg: 56 });
  s.blob("body", "#ffd166", [0, 1.36, 0.25], [0.07, 0.07, 0.03]);
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.34, 1.3, 0]);
    s.sweep(arm, (t) => (t > 0.66 ? (t < 0.71 ? "#ffd166" : "#e63946") : (t * 9) % 1 < 0.28 ? ink : fur), [[side * 0.31, 1.3, 0], [side * 0.58, 1.1, 0.02], [side * 0.68, 0.86, 0.16]], (t) => 0.125 - 0.03 * t, { steps: 60, seg: 18 });
    mitt(s, arm, fur, [side * 0.69, 0.79, 0.19], 0.105, side);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.16, 0.6, 0]);
    s.sweep(leg, (t) => (t > 0.5 ? (t < 0.56 ? "#ffd166" : "#e63946") : (t * 10) % 1 < 0.28 ? ink : fur), [[side * 0.16, 0.62, 0], [side * 0.22, 0.36, 0.04], [side * 0.22, 0.1, -0.01]], (t) => 0.145 - 0.04 * t, { steps: 60, seg: 18 });
    s.blob(leg, "#e63946", [side * 0.22, 0.09, 0.07], [0.125, 0.09, 0.19], { square: 2.4 });
    for (const d of [0, 1, 2]) s.blob(leg, "#ffffff", [side * 0.22, 0.27 - d * 0.06, 0.125 + d * 0.016], [0.045, 0.011, 0.014]);
  });
  s.pivot("tail", [0, 0.72, -0.24]);
  s.sweep("tail", (t) => (t > 0.88 || (t * 8) % 1 < 0.34 ? ink : fur), [[0, 0.7, -0.2], [-0.3, 0.5, -0.66], [-0.78, 0.56, -0.66], [-0.98, 0.92, -0.5], [-0.86, 1.2, -0.42]], () => 0.075, { steps: 90, seg: 16 });
  return { head: over, body: torso, eyes: [0.49, 0.08], mouth: [0, 1.555, 0.475], crown: [0, 2.11, 0.04] };
}

export const FIGHTERS: Record<string, Look> = {
  punos: { main: "#f4a261", dark: "#c96f2d", light: "#fff3e0", eye: { color: "#4a2412", size: 0.92, shape: [0.9, 1.2] }, mouthSize: 0.95, sculpt: punito },
  karatekin: { main: "#ffffff", dark: "#2b2d42", light: "#f8f9fa", beak: { color: "#f2b134", kind: "cone" }, eye: { color: "#33415e", size: 0.82, pupil: "round" }, sculpt: karatekin },
  boxin: { main: "#5d93b5", dark: "#2f5876", light: "#eaf4f6", eye: { color: "#3a2a1e", size: 0.84, tilt: 0.1 }, mouthSize: 0.85, seat: 0.16, sculpt: boxin },
  ninjato: { main: "#4fc3a1", dark: "#23273f", light: "#d8ffe9", lips: "#d8ffe9", eye: { color: "#ffb703", pupil: "slit", size: 0.84, shape: [0.98, 1.05], glow: true }, mouthSize: 0.8, sculpt: ninjato },
  sumoko: { main: "#e9c46a", dark: "#b98a35", light: "#fff1cf", eye: { color: "#3b2a1a", size: 0.78 }, mouthSize: 1.5, maw: 1.7, seat: 0.14, sculpt: sumoko },
  maestro_zen: { main: "#8fbf7a", dark: "#4f7d4a", light: "#fbf3d9", eye: { color: "#8a4b1f", pupil: "round", size: 0.74, shape: [0.95, 1.05] }, mouthSize: 0.8, seat: 0.05, sculpt: maestro },
  campeon_ring: { main: "#d8323f", dark: "#8c1823", light: "#ffe3cf", eye: { color: "#ffb703", pupil: "round", size: 0.82, tilt: -0.08 }, mouthSize: 1.1, maw: 1.3, seat: 0.26, sculpt: campeon },
  luchador_tigre: { main: "#ff9f1c", dark: "#2b2d42", light: "#fff8e6", eye: { color: "#20402c", size: 0.8, tilt: 0.14 }, mouthSize: 0.9, sculpt: enmascarado },
};
