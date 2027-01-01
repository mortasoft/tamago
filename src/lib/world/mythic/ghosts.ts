import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, JointName, Sculpt, V3 } from "../sculpt";
import { both, flame, gem, horn, mix, ramp, shift, smooth, star, type Side } from "./kit";

/** Fantasmas: telas, farol, cera, torbellino, niebla… ninguno comparte cuerpo. */

/** Perfil de cúpula que coincide con un elipsoide, para seguir hacia abajo con la tela que se quiera. */
const dome = ({ p, r }: Host, down = 0): Array<[number, number]> =>
  [89, 72, 55, 38, 22, 8, down].map((deg) => [r[0] * Math.cos((deg * Math.PI) / 180), p[1] + r[1] * Math.sin((deg * Math.PI) / 180)]);

/** Radio de un torneado a cierta altura, para apoyar cosas encima. */
function radiusAt(profile: Array<[number, number]>, y: number) {
  for (let i = 1; i < profile.length; i += 1) {
    const [r0, y0] = profile[i - 1];
    const [r1, y1] = profile[i];
    if (y <= y0 && y >= y1 && y0 > y1) return r0 + ((r1 - r0) * (y0 - y)) / (y0 - y1);
  }
  return profile[0][0];
}

const blush = (s: Sculpt, host: Host, color: string, az = 0.72, el = -0.24) => both((side) => s.patch("head", color, host, [side * az, el], [0.16, 0.095], { lift: 0.03 }));
const front = (host: Host, el = -0.3, out = 1.02): V3 => [0, host.p[1] + host.r[1] * Math.sin(el), host.p[2] + host.r[2] * Math.cos(el) * out];

/** Mano enguantada de dibujo animado. */
function glove(s: Sculpt, joint: JointName, color: string, cuff: string | null, [x, y, z]: V3, r: number, side: Side, tilt = 0) {
  s.blob(joint, color, [x, y, z], [r, r * 1.05, r * 0.72]);
  for (const d of [-0.62, 0, 0.62]) s.blob(joint, color, [x + d * r * 0.95 + side * tilt * r, y - r * (1.15 - Math.abs(d) * 0.18), z + r * 0.12], [r * 0.34, r * 0.56, r * 0.36]);
  s.blob(joint, color, [x - side * r * 0.98, y - r * 0.05, z + r * 0.25], [r * 0.34, r * 0.5, r * 0.34], { rot: [0, 0, -side * 0.7] });
  if (cuff) s.solid(joint, cuff, new THREE.TorusGeometry(r * 0.72, r * 0.27, 10, 26), [x, y + r * 0.9, z], [Math.PI / 2, 0, 0]);
}

// ── Fantasmín: la sábana ──────────────────────────────────

function fantasmin(s: Sculpt): Figure {
  const host: Host = { p: [0, 0.78, 0], r: [0.46, 0.46, 0.44] };
  s.pivot("head", [0, 0.34, 0]);
  const cloth = (t: number, a: number) => ramp(t, "#ffffff", "#f6f4ff", "#dcd6ff", "#a99cf0").lerp(new THREE.Color("#a99cf0"), smooth(t, 0.5, 0.8) * (Math.cos(a * 7) < -0.3 ? 0.35 : 0));
  s.lathe("head", cloth, [...dome(host), [0.5, 0.56], [0.56, 0.34], [0.66, 0.15], [0.62, 0.14], [0.08, 0.34]], {
    deep: 0.96,
    fold: (t, a) => 0.1 * smooth(t, 0.52, 0.85) * Math.cos(a * 7),
    drop: (t, a) => 0.07 * smooth(t, 0.66, 0.85) * Math.cos(a * 7 + 0.4),
    steps: 50,
    seg: 112,
  });
  blush(s, host, "#ffb3d1");
  // Pico de la sábana doblado, costura y remiendo
  s.sweep("hat", (t) => mix("#ffffff", "#c9bffa", t), [[0, 1.16, 0], [0.04, 1.32, -0.02], [0.18, 1.42, -0.04], [0.3, 1.34, -0.02]], (t) => 0.15 * (1 - t) ** 1.2 + 0.02, { steps: 24 });
  s.patch("head", "#b9a8fb", host, [-0.5, 0.72], [0.2, 0.17], { lift: 0.022, roll: 0.3 });
  for (let i = 0; i < 6; i += 1) s.patch("head", "#7b68d9", host, [-0.5 + Math.cos(i * 1.05) * 0.24, 0.72 + Math.sin(i * 1.05) * 0.17], [0.014, 0.05], { roll: i * 1.05 - Math.PI / 2, lift: 0.045 });
  both((side, tag) => {
    // Manitas por debajo de la tela
    s.pivot(`arm${tag}`, [side * 0.42, 0.6, 0.16]);
    s.sweep(`arm${tag}`, (t) => mix("#f6f4ff", "#ffffff", t), [[side * 0.38, 0.58, 0.14], [side * 0.56, 0.58, 0.24], [side * 0.62, 0.68, 0.32]], (t) => 0.13 - 0.045 * t, { steps: 18 });
  });
  return { head: host, body: { p: [0, 0.4, 0], r: [0.52, 0.3, 0.5] }, eyes: [0.38, 0.02], mouth: front(host, -0.42), crown: [0, 1.22, 0] };
}

// ── Linternín: farol con el fuego fatuo dentro ─────────────

function linternin(s: Sculpt): Figure {
  const host: Host = { p: [0, 0.86, 0], r: [0.5, 0.52, 0.5] };
  const iron = "#3b3460";
  s.pivot("head", [0, 0.46, 0]);
  // Papel encerado con varillas
  s.lathe("head", (t, a) => ((t * 6) % 1 < 0.1 ? new THREE.Color("#8d84ea") : mix("#e9fffb", "#a29bfe", Math.abs(t - 0.5) * 1.5 + (Math.cos(a) < 0 ? 0.15 : 0))), [[0.02, 1.35], [0.26, 1.34], [0.42, 1.22], [0.5, 1.04], [0.51, 0.86], [0.49, 0.68], [0.41, 0.5], [0.3, 0.42]], { steps: 60, seg: 64 });
  s.lathe("head", iron, [[0.02, 0.45], [0.33, 0.45], [0.35, 0.4], [0.28, 0.33], [0.1, 0.28], [0.01, 0.2]]);
  s.solid("head", "#ffd166", new THREE.TorusGeometry(0.335, 0.03, 10, 48), [0, 0.43, 0], [Math.PI / 2, 0, 0]);
  blush(s, host, "#ff9ebb", 0.74, -0.2);
  // Tejado de pagoda con puntas levantadas y cascabeles
  s.lathe("hat", (t, a) => mix("#5a4fa0", iron, t).lerp(new THREE.Color("#8d84ea"), Math.cos(a * 6) > 0.86 ? 0.6 : 0), [[0.05, 1.68], [0.09, 1.6], [0.2, 1.5], [0.42, 1.38], [0.64, 1.33], [0.62, 1.3], [0.1, 1.3]], { fold: (t, a) => 0.16 * smooth(t, 0.35, 0.8) * Math.cos(a * 6), drop: (t, a) => 0.1 * smooth(t, 0.4, 0.8) * Math.max(0, Math.cos(a * 6)), steps: 40, seg: 96 });
  s.solid("hat", "#ffd166", new THREE.TorusGeometry(0.1, 0.026, 10, 28), [0, 1.78, 0]);
  s.as("glow", () => {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      s.blob("hat", "#ffe08a", [Math.sin(a) * 0.72, 1.36, Math.cos(a) * 0.72], [0.042, 0.052, 0.042]);
    }
  });
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.48, 0.8, 0.06]);
    s.sweep(arm, iron, [[side * 0.46, 0.8, 0.06], [side * 0.64, 0.68, 0.12], [side * 0.7, 0.54, 0.22]], () => 0.035, { steps: 16, seg: 10 });
    glove(s, arm, "#e9fffb", null, [side * 0.7, 0.48, 0.24], 0.095, side);
  });
  // La llama azul escapa por debajo y hace de cola
  s.pivot("tail", [0, 0.3, 0]).pivot("flow", [0.1, 0.1, -0.08]);
  s.as("glow", () => {
    s.sweep("tail", (t) => ramp(t, "#e9fffb", "#72efdd"), [[0, 0.3, 0], [-0.05, 0.18, 0], [0.08, 0.06, -0.06]], (t) => 0.13 - 0.03 * t, { steps: 18 });
    s.sweep("flow", (t) => ramp(t, "#72efdd", "#38b6ff", "#6c7bff"), [[0.06, 0.1, -0.05], [0.22, 0.0, -0.1], [0.4, 0.06, -0.12], [0.46, 0.2, -0.08], [0.38, 0.24, -0.04]], (t) => 0.1 * (1 - t) ** 0.8 + 0.01, { steps: 26 });
  });
  // Dos fuegos fatuos de compañía
  s.pivot("orbit", [0, 0.9, 0]);
  flame(s, "orbit", [0.98, 0.14, 0], 0.3, ["#38b6ff", "#72efdd", "#ffffff"], 0.4);
  flame(s, "orbit", [-0.98, 0.2, 0], 0.24, ["#6c7bff", "#72efdd", "#ffffff"], -0.4);
  return { head: host, body: { p: [0, 0.8, 0], r: [0.5, 0.5, 0.5] }, eyes: [0.42, 0.06], mouth: front(host, -0.3), crown: [0, 1.35, 0], hatWidth: 0.8 };
}

// ── Espectrín: diablillo bufón ────────────────────────────

function espectrin(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.06, 0.02], r: [0.52, 0.43, 0.43] };
  s.pivot("head", [0, 0.74, 0]);
  s.blob("head", "#6c5ce7", host.p, host.r, { taper: 0.12 });
  s.patch("head", "#8b7cf5", host, [0, -0.1], [0.95, 0.62], { lift: 0.012 });
  blush(s, host, "#ff6fae", 0.86, -0.2);
  // Cuerpo de lágrima que acaba en cola de diablo
  s.sweep("body", (t, n) => (n.z > 0.55 && t < 0.7 ? mix("#8b7cf5", "#a89bff", 0.5) : mix("#6c5ce7", "#4231b8", t)), [[0, 0.86, 0], [0, 0.62, 0], [0.02, 0.4, -0.02], [-0.08, 0.2, -0.06]], (t) => 0.27 * (1 - t ** 1.5 * 0.68), { steps: 34, seg: 26 });
  s.pivot("tail", [-0.06, 0.24, -0.06]).pivot("flow", [-0.5, 0.18, -0.12]);
  s.sweep("tail", "#4f3fca", [[-0.05, 0.3, -0.04], [-0.14, 0.12, -0.08], [-0.34, 0.06, -0.12], [-0.53, 0.2, -0.12]], (t) => 0.115 - 0.05 * t, { steps: 24 });
  s.sweep("flow", "#4231b8", [[-0.48, 0.14, -0.12], [-0.64, 0.32, -0.1], [-0.58, 0.5, -0.06], [-0.72, 0.62, -0.04]], () => 0.055, { steps: 20, seg: 12 });
  s.blob("flow", "#ff4d94", [-0.77, 0.69, -0.03], [0.13, 0.16, 0.05], { rot: [0, 0, 0.7], taper: 0.9 });
  // Gorro de dos colas, cada una de un color
  s.shell("hat", (_t, az) => (az < 0 ? "#ff4d94" : "#ffd166"), host, (az) => 0.62 + 0.12 * Math.cos(az * 6), { out: 1.1 });
  both((side) => {
    const c = side < 0 ? "#ff4d94" : "#ffd166";
    s.sweep("hat", (t) => mix(c, side < 0 ? "#c2256a" : "#f2a93b", t), [[side * 0.14, 1.42, 0], [side * 0.36, 1.68, -0.02], [side * 0.68, 1.62, 0.02], [side * 0.8, 1.3, 0.08]], (t) => 0.21 * (1 - t) ** 0.7 + 0.03, { steps: 34, seg: 20 });
    s.as("glow", () => s.blob("hat", side < 0 ? "#ffe08a" : "#ff8fc0", [side * 0.81, 1.22, 0.1], [0.075, 0.075, 0.075]));
    for (const [x, k] of [[0.1, 1], [0.2, 0.72]] as const) s.blob("head", "#ffffff", [side * x, 0.89, 0.41 - x * 0.18], [0.032 * k, 0.065 * k, 0.025], { taper: -0.85 });
    s.patch("head", "#2f2196", host, [side * 0.46, 0.44], [0.24, 0.06], { roll: side * 0.42, lift: 0.05 });
    // Brazos de goma con manazas
    const arm = `arm${side < 0 ? "L" : "R"}` as const;
    s.pivot(arm, [side * 0.22, 0.68, 0.04]);
    s.sweep(arm, "#5a49d6", [[side * 0.18, 0.68, 0.04], [side * 0.44, 0.52, 0.1], [side * 0.62, 0.62, 0.2], [side * 0.74, 0.56, 0.24]], () => 0.045, { steps: 22, seg: 12 });
    glove(s, arm, c, "#ffffff", [side * 0.8, 0.46, 0.26], 0.13, side, 0.1);
  });
  // Gola de picos
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    s.blob("body", i % 2 ? "#ffd166" : "#ff4d94", [Math.sin(a) * 0.27, 0.7, Math.cos(a) * 0.27], [0.1, 0.16, 0.05], { rot: [-0.95 * Math.cos(a), a, 0.95 * Math.sin(a) * 0.5], taper: -0.92 });
  }
  return { head: host, body: { p: [0, 0.55, 0], r: [0.34, 0.35, 0.3] }, eyes: [0.47, 0.06], mouth: front(host, -0.3, 1.04), crown: [0, 1.52, 0] };
}

// ── Polter: torbellino con manos sueltas ──────────────────

function polter(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.42, 0], r: [0.46, 0.42, 0.42] };
  s.pivot("head", [0, 1.06, 0]);
  s.blob("head", "#7f5af0", host.p, host.r, { square: 2.5 });
  blush(s, host, "#2cb67d", 0.8, -0.24);
  // Tornado en espiral que se retuerce hasta la punta
  const spiral = (t: number, a: number) => Math.cos(a * 2 + t * 24);
  s.lathe("body", (t, a) => mix("#7f5af0", "#3d1fa8", t * 0.7).lerp(new THREE.Color("#3ce0a0"), smooth(spiral(t, a), 0.72, 1) * 0.85), [[0.2, 1.2], [0.36, 1.06], [0.42, 0.92], [0.32, 0.7], [0.22, 0.46], [0.11, 0.22], [0.02, 0.06]], { fold: (t, a) => 0.1 * spiral(t, a), spine: (t) => [Math.sin(t * 5) * 0.11 * t, Math.cos(t * 5) * 0.07 * t], steps: 90, seg: 72 });
  for (const [y, r, x] of [[0.94, 0.56, 0], [0.62, 0.43, 0.05], [0.34, 0.29, 0.0]]) s.as("veil", () => s.solid("body", "#a78bfa", new THREE.TorusGeometry(r, 0.03, 8, 60), [x, y, 0], [Math.PI / 2 - 0.24, 0.16, 0]));
  // Pelo de punta, cargado de estática
  for (let i = 0; i < 9; i += 1) {
    const k = (i - 4) / 4;
    const h = 0.56 - Math.abs(k) * 0.22 + (i % 2) * 0.08;
    s.sweep("hat", (t) => ramp(t, "#5a36d6", "#a78bfa", "#3ce0a0"), [[k * 0.3, 1.74 - Math.abs(k) * 0.14, -0.04], [k * 0.5 + 0.06, 1.74 + h * 0.5, -0.06], [k * 0.52 - 0.04, 1.74 + h * 0.62, -0.05], [k * 0.72 + 0.04, 1.74 + h, -0.08]], (t) => 0.11 * (1 - t) + 0.008, { steps: 20, seg: 12 });
  }
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.4, 1.06, 0.04]);
    glove(s, arm, "#ffffff", "#2cb67d", [side * 0.82, 0.86, 0.2], 0.16, side, 0.1);
    s.as("glow", () => s.solid(arm, "#3ce0a0", new THREE.TorusGeometry(0.235, 0.014, 8, 40), [side * 0.82, 0.86, 0.2], [1.1, side * 0.4, 0]));
    s.patch("head", "#3d1fa8", host, [side * 0.46, 0.5], [0.2, 0.055], { roll: side * (side < 0 ? 0.1 : -0.5), lift: 0.06 });
  });
  // Trastos que hacen malabares a su alrededor
  s.pivot("orbit", [0, 1.1, 0]);
  const put = (i: number, y: number): V3 => [Math.sin(i * 1.256) * 1.02, y, Math.cos(i * 1.256) * 1.02];
  const [book, die, cup, sock, shine] = [put(0, 0.94), put(1, 0.62), put(2, 0.9), put(3, 0.66), put(4, 0.86)];
  s.solid("orbit", "#e63946", new THREE.BoxGeometry(0.24, 0.3, 0.08), book, [0.3, 0.3, 0.3]);
  s.solid("orbit", "#fff8e6", new THREE.BoxGeometry(0.21, 0.27, 0.086), shift(book, 0.018, 0, 0), [0.3, 0.3, 0.3]);
  s.solid("orbit", "#ffd166", new THREE.BoxGeometry(0.17, 0.17, 0.17), die, [0.5, 0.6, 0.2]);
  s.lathe("orbit", "#8ecae6", [[0.13, 0.1], [0.12, 0], [0.05, -0.08], [0.09, -0.1], [0.01, -0.1]], { at: cup, rot: [0.3, 0, 0.5], steps: 14, seg: 28 });
  s.solid("orbit", "#8ecae6", new THREE.TorusGeometry(0.055, 0.018, 8, 18), shift(cup, 0.14, 0.07), [0, 0, 0.5]);
  s.sweep("orbit", (t) => ((t * 6) % 1 < 0.5 ? "#ff9ebb" : "#ffffff"), [shift(sock, 0, 0.17), sock, shift(sock, 0.03, -0.1, 0.02), shift(sock, 0.16, -0.14, 0.03)], () => 0.065, { steps: 30, seg: 14 });
  s.as("glow", () => star(s, "orbit", "#3ce0a0", shine, 0.1));
  return { head: host, body: { p: [0, 0.8, 0], r: [0.42, 0.4, 0.4] }, eyes: [0.44, 0.04], mouth: front(host, -0.34), crown: [0, 1.82, 0] };
}

// ── Velita: cera que se derrite ───────────────────────────

function velita(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.34, 0], r: [0.36, 0.5, 0.36] };
  s.pivot("head", [0, 0.56, 0]);
  const drips = (a: number) => Math.max(0, Math.cos(a * 5 + 0.6)) ** 1.5 * 0.6 + Math.max(0, Math.cos(a * 3 - 1)) ** 2 * 0.5;
  // Cirio con el borde fundido
  s.lathe("head", (t) => ramp(t, "#fffdf2", "#fff1d0", "#ffe3ad"), [[0.02, 1.7], [0.2, 1.68], [0.28, 1.74], [0.35, 1.72], [0.36, 1.6], [0.35, 1.3], [0.36, 0.9], [0.4, 0.56], [0.44, 0.44]], { fold: (t, a) => 0.05 * smooth(t, 0.42, 0.5) * (1 - smooth(t, 0.9, 1)) * Math.cos(a * 4 + 1) * 0.5, drop: (t, a) => 0.05 * Math.sin(a * 3) * (1 - smooth(t, 0.3, 0.5)), steps: 50, seg: 60 });
  for (let i = 0; i < 13; i += 1) {
    const a = (i / 13) * Math.PI * 2 + 0.24;
    const facing = Math.cos(a) > 0.55;
    const len = facing ? 0.14 + (i % 2) * 0.05 : 0.24 + drips(a) * 0.5;
    const [x, z] = [Math.sin(a) * 0.36, Math.cos(a) * 0.36];
    s.sweep("head", "#fffaf0", [[x * 0.92, 1.73, z * 0.92], [x * 1.04, 1.68, z * 1.04], [x * 1.05, 1.68 - len * 0.6, z * 1.05], [x * 1.06, 1.68 - len, z * 1.06]], (t) => 0.05 + 0.022 * t ** 3, { steps: 20, seg: 12 });
  }
  blush(s, { ...host, p: [0, 1.28, 0] }, "#e3a6ff", 0.72, -0.02);
  // Mecha y llama violeta
  s.sweep("hat", "#4a3b57", [[0, 1.68, 0], [0.01, 1.78, 0], [0.03, 1.84, 0]], () => 0.022, { steps: 8, seg: 8 });
  flame(s, "hat", [0.02, 1.8, 0], 0.86, ["#a855f7", "#e9a5ff", "#fff6d8"], 0.25);
  // Palmatoria de latón, con charco de cera
  s.lathe("body", "#fff1d0", [[0.4, 0.5], [0.52, 0.4], [0.6, 0.34], [0.1, 0.33]], { fold: (t, a) => 0.1 * t * Math.cos(a * 5), seg: 70 });
  s.lathe("body", (t) => ramp(t, "#ffe9a8", "#d4a33b", "#a87422"), [[0.5, 0.36], [0.68, 0.4], [0.74, 0.46], [0.75, 0.42], [0.62, 0.3], [0.34, 0.24], [0.16, 0.2], [0.2, 0.12], [0.02, 0.08]], { steps: 46, seg: 60 });
  s.pivot("tail", [0.7, 0.38, 0]);
  s.solid("tail", "#d4a33b", new THREE.TorusGeometry(0.15, 0.035, 10, 30), [0.86, 0.4, 0]);
  s.blob("tail", "#ffe9a8", [0.86, 0.57, 0], [0.09, 0.03, 0.06]);
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.34, 1.0, 0.06]);
    s.sweep(arm, (t) => mix("#fff1d0", "#fffaf0", t), [[side * 0.32, 1.0, 0.06], [side * 0.54, 0.84, 0.1], [side * 0.58, 0.68, 0.22]], (t) => 0.06 + 0.03 * t ** 2, { steps: 20, seg: 14 });
    s.blob(arm, "#fffaf0", [side * 0.585, 0.6, 0.23], [0.045, 0.075, 0.045], { taper: -0.6 });
  });
  return { head: { ...host, p: [0, 1.28, 0] }, body: { p: [0, 0.6, 0], r: [0.42, 0.4, 0.4] }, eyes: [0.42, 0.02], mouth: [0, 1.1, 0.365], crown: [0, 1.73, 0], hatWidth: 0.74 };
}

// ── Rey Espectro: manto de estrellas y cara en sombra ──────

function rey(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.66, 0.04], r: [0.37, 0.38, 0.33] };
  s.pivot("head", [0, 1.34, 0]);
  s.blob("head", "#191845", host.p, host.r);
  s.shell("head", (t, az) => mix("#7476e8", "#3a3ca0", t).lerp(new THREE.Color("#ffd166"), t > 0.93 && Math.abs(az) < 1.3 ? 1 : 0), { p: [0, 1.66, 0], r: [0.42, 0.44, 0.42] }, (az) => (Math.abs(az) < 1.2 ? 0.62 - 0.3 * (az / 1.2) ** 4 : THREE.MathUtils.lerp(0.32, -1.2, smooth(Math.abs(az), 1.2, 1.55))), { out: 1.08 });
  // Manto con caída, forro turquesa y estrellas bordadas
  const fold = (t: number, a: number) => 0.12 * smooth(t, 0.35, 0.8) * Math.cos(a * 9) + 0.05 * smooth(t, 0.5, 0.9) * Math.cos(a * 4 + 1);
  const cloak: Array<[number, number]> = [[0.26, 1.42], [0.52, 1.32], [0.62, 1.16], [0.56, 0.86], [0.6, 0.5], [0.8, 0.16], [0.76, 0.15], [0.1, 0.5]];
  s.lathe("body", (t, a) => (Math.abs(a - Math.PI) > Math.PI - 0.2 - t * 0.16 && t < 0.72 ? mix("#1f1f55", "#2a2b78", t) : ramp(t / 0.75, "#7476e8", "#4c4ec2", "#24256b")).lerp(new THREE.Color("#72efdd"), smooth(t, 0.69, 0.72) * (1 - smooth(t, 0.76, 0.79))), cloak, { fold, drop: (t, a) => 0.1 * smooth(t, 0.55, 0.8) * Math.cos(a * 5), steps: 64, seg: 126 });
  s.as("glow", () => {
    for (let i = 0; i < 26; i += 1) {
      const a = (i * 2.399) % (Math.PI * 2);
      const y = 1.14 - ((i * 0.618) % 1) * 0.72;
      if (Math.cos(a) > 0.93) continue;
      const r = radiusAt(cloak, y) * (1 + fold(y > 0.86 ? 0.4 : 0.4 + (0.86 - y) * 0.45, a)) + 0.035;
      star(s, "body", i % 3 ? "#ffffff" : "#ffe08a", [Math.sin(a) * r, y, Math.cos(a) * r], i % 3 ? 0.022 : 0.036, [0, a, 0]);
    }
  });
  // Cuello de armiño y broche
  for (let i = 0; i < 17; i += 1) {
    const a = (i / 17) * Math.PI * 2;
    s.blob("body", i % 4 ? "#ffffff" : "#2a2b52", [Math.sin(a) * 0.44, 1.34 - Math.cos(a) * 0.05, Math.cos(a) * 0.42], [0.11, 0.1, 0.1]);
  }
  s.as("glow", () => gem(s, "body", "#72efdd", [0, 1.2, 0.56], [0.08, 0.11, 0.05]));
  // Barba de niebla
  for (const [x, len, r] of [[0, 0.56, 0.13], [-0.13, 0.42, 0.11], [0.13, 0.42, 0.11], [-0.24, 0.28, 0.085], [0.24, 0.28, 0.085]]) s.sweep("head", (t) => mix("#ffffff", "#b9c6ff", t), [[x * 0.9, 1.47, 0.32], [x * 1.1, 1.42 - len * 0.35, 0.58], [x * 0.8 + 0.03, 1.42 - len * 0.7, 0.69], [x * 1.3, 1.42 - len, 0.74]], (t) => r * (1 - t ** 1.6 * 0.93), { steps: 22, seg: 14 });
  both((side) => s.sweep("head", "#ffffff", [[side * 0.02, 1.53, 0.36], [side * 0.15, 1.52, 0.4], [side * 0.3, 1.58, 0.34]], (t) => 0.05 * (1 - t * 0.85), { steps: 14, seg: 10 }));
  // Corona alta
  s.lathe("hat", (t) => (t < 0.9 ? ramp(t, "#ffe9a8", "#ffd166", "#d99a2b") : "#a86d16"), [[0.4, 0.34], [0.34, 0.12], [0.33, 0], [0.37, -0.02], [0.3, -0.03]], { at: [0, 2.06, -0.02], drop: (t, a) => 0.2 * (1 - smooth(t, 0, 0.5)) * (Math.abs(((a / (Math.PI * 2)) * 7) % 1 - 0.5) * 2 - 0.5), steps: 30, seg: 112 });
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    s.as("glow", () => s.blob("hat", i % 2 ? "#72efdd" : "#ff9ebb", [Math.sin(a) * 0.43, 2.54, -0.02 + Math.cos(a) * 0.43], [0.045, 0.045, 0.045]));
    gem(s, "hat", i % 2 ? "#ff5fb8" : "#72efdd", [Math.sin(a) * 0.35, 2.13, -0.02 + Math.cos(a) * 0.35], [0.04, 0.05, 0.03], [0, a, 0]);
  }
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.56, 1.14, 0.08]);
    glove(s, arm, "#72efdd", "#ffd166", [side * 0.92, 0.82, 0.3], 0.14, side);
  });
  // Cetro con luna
  s.sweep("armR", "#ffd166", [[0.92, 0.36, 0.38], [0.92, 0.9, 0.4], [0.93, 1.42, 0.38]], () => 0.026, { steps: 12, seg: 10 });
  s.as("glow", () => s.solid("armR", "#ffe9a8", crescent(0.17), [0.93, 1.6, 0.36], [0, 0, 0.5]));
  return { head: host, body: { p: [0, 0.8, 0], r: [0.62, 0.6, 0.6] }, eyes: [0.42, 0.06], mouth: [0, 1.475, 0.44], crown: [0, 2.08, 0], hatWidth: 0.84 };
}

function crescent(r: number) {
  const moon = new THREE.Shape();
  moon.absarc(0, 0, r, 0.6, Math.PI * 2 - 0.6, false);
  moon.absarc(r * 0.42, 0, r * 0.72, Math.PI * 2 - 0.95, 0.95, true);
  return new THREE.ExtrudeGeometry(moon, { depth: r * 0.2, bevelEnabled: true, bevelSize: r * 0.06, bevelThickness: r * 0.06, bevelSegments: 2, curveSegments: 24 });
}

// ── Dama Niebla: melena de plata y vestido que se deshace ──

function dama(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.66, 0.03], r: [0.37, 0.38, 0.35] };
  const silver = (t: number) => ramp(t, "#ffffff", "#dfe8ff", "#a9bdec", "#90e0ef");
  s.pivot("head", [0, 1.32, 0]);
  s.blob("head", "#f3f7ff", host.p, host.r, { taper: -0.16 });
  blush(s, host, "#ffc2dc", 0.72, -0.36);
  s.shell("head", (t, az) => mix("#ffffff", "#c8d5f7", t).lerp(new THREE.Color("#8ea4d6"), Math.abs(Math.sin(az * 12)) < 0.2 ? 0.4 : 0), host, (az) => (Math.abs(az) < 1 ? 0.3 + 0.42 * (1 - Math.abs(az)) : THREE.MathUtils.lerp(0.3, -0.9, smooth(Math.abs(az), 1, 2))), { out: 1.1 });
  // Cortina de pelo hasta el suelo
  s.pivot("tail", [0, 1.5, -0.2]).pivot("flow", [0, 0.82, -0.34]);
  for (let i = 0; i < 9; i += 1) {
    const k = (i - 4) / 4;
    const sway = (i % 2 ? 1 : -1) * 0.05;
    const mid: V3 = [k * 0.44 + sway, 0.84, -0.32 - (1 - k * k) * 0.08];
    s.sweep("tail", (t) => silver(t * 0.5), [[k * 0.34, 1.72 - k * k * 0.1, -0.18], [k * 0.44, 1.3, -0.32], mid, shift(mid, 0, -0.1)], () => 0.115, { steps: 26, seg: 14 });
    s.sweep("flow", (t) => silver(0.5 + t * 0.5), [shift(mid, 0, 0.1), mid, [k * 0.5 - sway, 0.5, -0.36], [k * 0.66 + sway * 2, 0.24, -0.28]], (t) => 0.115 * (1 - t ** 2 * 0.94), { steps: 26, seg: 14 });
  }
  both((side) => s.sweep("head", silver, [[side * 0.3, 1.88, 0.16], [side * 0.43, 1.62, 0.16], [side * 0.4, 1.34, 0.18], [side * 0.47, 1.08, 0.2], [side * 0.4, 0.9, 0.22]], (t) => 0.085 * (1 - t ** 2 * 0.9), { steps: 28, seg: 14 }));
  // Vestido entallado; el bajo se vuelve bruma
  s.sweep("body", (t) => mix("#a9bdec", "#f3f7ff", smooth(t, 0.72, 0.78)), [[0, 0.9, 0], [0, 1.06, 0.01], [0, 1.22, 0], [0, 1.4, 0]], (t) => 0.13 + 0.03 * Math.sin(t * 6) - smooth(t, 0.7, 0.9) * 0.07);
  const gown = (wide: number, low: number): Array<[number, number]> => [[0.14, 1.02], [0.17, 0.92], [0.26, 0.72], [0.34 * wide, 0.46], [0.56 * wide, low], [0.52 * wide, low], [0.08, 0.5]];
  s.lathe("body", (t, a) => ramp(t, "#a9bdec", "#c8d5f7", "#ffffff").lerp(new THREE.Color("#8ea4d6"), Math.cos(a * 8) < -0.7 ? 0.3 : 0), gown(0.9, 0.24), { fold: (t, a) => 0.1 * smooth(t, 0.3, 0.75) * Math.cos(a * 8), drop: (t, a) => 0.06 * smooth(t, 0.6, 0.8) * Math.cos(a * 4), steps: 44, seg: 96 });
  s.as("veil", () => {
    s.lathe("body", (t) => ramp(t, "#ffffff", "#c9f1fb", "#90e0ef"), gown(1.3, 0.1), { fold: (t, a) => 0.15 * smooth(t, 0.3, 0.75) * Math.cos(a * 6 + 0.6), drop: (t, a) => 0.1 * smooth(t, 0.5, 0.8) * Math.cos(a * 3), steps: 44, seg: 96 });
    // Velo desde la coronilla
    s.lathe("head", (t) => ramp(t, "#ffffff", "#e3f6ff", "#c8d5f7"), [[0.02, 2.14], [0.3, 2.08], [0.48, 1.82], [0.56, 1.4], [0.7, 0.96], [0.68, 0.95]], { at: [0, 0, -0.24], deep: 0.6, fold: (t, a) => 0.07 * t * Math.cos(a * 9), drop: (t, a) => 0.06 * t * Math.cos(a * 5), steps: 30, seg: 90 });
  });
  both((side, tag) => {
    // Mangas de campana
    const arm = `arm${tag}` as const;
    const hand: V3 = [side * 0.52, 0.96, 0.24];
    s.pivot(arm, [side * 0.15, 1.24, 0]);
    s.sweep(arm, (t) => mix("#a9bdec", "#eef4ff", t), [[side * 0.13, 1.24, 0], [side * 0.32, 1.08, 0.06], [side * 0.48, 0.97, 0.2]], (t) => 0.055 + 0.085 * t ** 2, { steps: 24, seg: 18 });
    s.sheet(arm, (q) => mix("#eef4ff", "#90e0ef", q), new THREE.Shape().moveTo(0.18, -0.02).quadraticCurveTo(0.1, -0.3, 0.2, -0.56).quadraticCurveTo(0.34, -0.3, 0.38, -0.02).closePath(), { at: [0.14, 0.96, 0.16], side, from: [0.28, -0.12], bend: (_u, v) => -v * v * 0.5 });
    s.blob(arm, "#f3f7ff", hand, [0.05, 0.06, 0.045]);
    for (const d of [-0.5, 0.1, 0.7]) s.blob(arm, "#f3f7ff", [hand[0] + d * 0.05, hand[1] - 0.065, hand[2] + 0.01], [0.018, 0.045, 0.018]);
  });
  s.as("glow", () => {
    s.solid("hat", "#ffe9a8", crescent(0.13), [0.02, 2.06, 0.27], [-0.3, 0, -0.9]);
    both((side) => s.blob("head", "#bff3ff", [side * 0.37, 1.48, 0.2], [0.028, 0.05, 0.028], { taper: 0.6 }));
    s.blob("hat", "#bff3ff", [0, 1.94, 0.37], [0.03, 0.045, 0.03], { taper: 0.6 });
  });
  return { head: host, body: { p: [0, 0.8, 0], r: [0.42, 0.5, 0.4] }, eyes: [0.43, -0.12], mouth: [0, 1.48, 0.345], crown: [0, 2.08, 0] };
}

// ── Calabazo: espantapájaros de otoño ─────────────────────

function calabazo(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.46, 0], r: [0.72, 0.52, 0.66] };
  s.pivot("head", [0, 1.0, 0]);
  const rind: Array<[number, number]> = [[0.02, 1.86], [0.18, 1.95], [0.44, 1.92], [0.66, 1.7], [0.74, 1.46], [0.68, 1.2], [0.46, 1.02], [0.2, 0.97], [0.01, 1.0]];
  const ribs = (_t: number, a: number) => -0.1 * Math.abs(Math.sin(a * 5)) ** 6;
  s.lathe("head", (t, a) => ramp(t, "#ffb347", "#ff922b", "#f2761c", "#c9540a").lerp(new THREE.Color("#b8480a"), Math.abs(Math.sin(a * 5)) ** 10 * 0.8), rind, { deep: 0.92, fold: ribs, steps: 54, seg: 160 });
  // Cara tallada: la luz sale de dentro
  const carved: Host = { p: host.p, r: [0.73, 0.53, 0.68] };
  const cut = (shape: THREE.Shape, color: string, z: number) =>
    s.sheet("head", color, shape, { at: [0, 1.46, 0], from: [0, -0.24], bend: (u, v) => 0.92 * Math.sqrt(Math.max(0.01, radiusAt(rind, 1.46 + v) ** 2 - u * u)) + 0.022 + z, thick: 0.004, rings: 14, seg: 120 });
  const grin = (k: number) => {
    const m = new THREE.Shape().moveTo(-0.38 * k, -0.12);
    const teeth: Array<[number, number]> = [[-0.24, -0.2], [-0.19, -0.13], [-0.1, -0.15], [-0.07, -0.235], [0.07, -0.235], [0.1, -0.15], [0.19, -0.13], [0.24, -0.2], [0.38 * k, -0.12]];
    teeth.forEach(([x, y]) => m.lineTo(x, y));
    m.quadraticCurveTo(0.24, -0.36 * k, 0, -0.37 * k);
    m.quadraticCurveTo(-0.24, -0.36 * k, -0.38 * k, -0.12);
    return m;
  };
  cut(grin(1.05), "#5c2206", 0.0);
  s.as("glow", () => {
    cut(grin(0.97), "#ffd43b", 0.014);
    s.patch("head", "#ffd43b", carved, [0, -0.02], [0.07, 0.08], { point: 0.95, lift: 0.03 });
  });
  both((side) => s.patch("head", "#5c2206", carved, [side * 0.42, 0.22], [0.235, 0.27], { lift: 0.012 }));
  // Rabo, zarcillos y hojas
  s.sweep("hat", (t) => mix("#5b8c2a", "#3f6b1a", t), [[0, 1.84, 0], [0.02, 2.06, -0.01], [0.14, 2.2, -0.02], [0.28, 2.2, 0]], (t) => 0.105 - 0.045 * t + 0.03 * (1 - t) ** 6, { steps: 24 });
  s.sweep("hat", "#7bb33a", [[-0.04, 1.92, 0.1], [-0.24, 2.06, 0.16], [-0.36, 1.96, 0.22], [-0.28, 1.88, 0.26], [-0.24, 1.98, 0.28], [-0.36, 2.06, 0.3]], () => 0.018, { steps: 40, seg: 8 });
  for (const [x, rz, c] of [[0.2, -0.35, "#7bb33a"], [-0.18, 0.5, "#98c94f"]] as const) s.sheet("hat", (q, _k, u) => mix(c, "#3f6b1a", Math.abs(u) < 0.012 ? 0.7 : q * 0.4), new THREE.Shape().moveTo(0, 0).lineTo(0.1, 0.06).lineTo(0.17, 0.02).lineTo(0.16, 0.14).lineTo(0.26, 0.2).lineTo(0.13, 0.26).lineTo(0, 0.38).lineTo(-0.13, 0.26).lineTo(-0.26, 0.2).lineTo(-0.16, 0.14).lineTo(-0.17, 0.02).lineTo(-0.1, 0.06).closePath(), { at: [x, 1.9, 0.12], rot: [-1.05, 0, rz * 2.4], from: [0, 0.18], bend: (u, v) => -u * u * 1.5 - v * v * 0.6 });
  // Capa raída de bruja con chorreras de hojas
  s.lathe("body", (t, a) => ramp(t, "#8f7bff", "#6c5ce7", "#3b2c9c").lerp(new THREE.Color("#2a1f70"), Math.cos(a * 8) < -0.6 ? 0.35 : 0), [[0.2, 1.08], [0.36, 1.0], [0.42, 0.78], [0.46, 0.5], [0.66, 0.2], [0.62, 0.2], [0.08, 0.5]], { fold: (t, a) => 0.1 * smooth(t, 0.35, 0.8) * Math.cos(a * 8), drop: (t, a) => smooth(t, 0.55, 0.8) * (Math.abs(((a / (Math.PI * 2)) * 11) % 1 - 0.5) * 2 - 0.5) * 0.2, steps: 46, seg: 132 });
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    s.blob("body", ["#f4a261", "#e76f51", "#e9c46a"][i % 3], [Math.sin(a) * 0.35, 1.0 - (i % 2) * 0.05, Math.cos(a) * 0.35], [0.12, 0.17, 0.035], { rot: [-0.7 * Math.cos(a), a, 0.3], taper: -0.8 });
  }
  for (const [y, c] of [[0.78, "#ffd43b"], [0.62, "#ffd43b"]] as const) s.blob("body", c, [0, y, 0.44 + (0.78 - y) * 0.16], [0.05, 0.05, 0.025]);
  both((side, tag) => {
    // Brazos de rama con manos de ramitas
    const arm = `arm${tag}` as const;
    const wood = "#7a4a25";
    s.pivot(arm, [side * 0.32, 0.94, 0.04]);
    s.sweep(arm, (t) => (t < 0.5 ? "#6c5ce7" : t < 0.56 ? "#ffd43b" : wood), [[side * 0.28, 0.94, 0.04], [side * 0.56, 0.84, 0.08], [side * 0.8, 0.9, 0.2]], (t) => (t < 0.55 ? 0.085 + t * 0.05 : 0.036), { steps: 40, seg: 14 });
    for (const [dx, dy] of [[0.12, 0.13], [0.17, 0.03], [0.12, -0.07], [-0.02, 0.13]]) horn(s, arm, wood, "#a06a3a", [[side * 0.79, 0.9, 0.2], [side * (0.79 + dx * 0.6), 0.9 + dy * 0.8, 0.24], [side * (0.79 + dx), 0.9 + dy * 1.1, 0.24]], 0.026);
  });
  // Farolillo colgando de la mano
  s.sweep("armR", "#3b2c9c", [[0.84, 0.86, 0.24], [0.85, 0.74, 0.26]], () => 0.01, { steps: 4, seg: 6 });
  s.lathe("armR", "#ff922b", [[0.01, 0.1], [0.1, 0.08], [0.14, 0], [0.1, -0.09], [0.01, -0.1]], { at: [0.85, 0.63, 0.26], fold: ribs, seg: 50, steps: 16 });
  s.as("glow", () => both((side) => s.blob("armR", "#fff0a0", [0.85 + side * 0.045, 0.65, 0.385], [0.022, 0.03, 0.012])));
  return { head: carved, body: { p: [0, 0.7, 0], r: [0.5, 0.5, 0.5] }, eyes: [0.42, 0.2], mouth: [0, 1.28, 0.6], crown: [0, 1.93, 0], hatWidth: 0.95 };
}

export const GHOSTS: Record<string, Look> = {
  fantasmin: { main: "#e8e6ff", dark: "#a99cf0", light: "#ffffff", eye: { color: "#2b2350", shape: [0.9, 1.5], size: 0.98 }, mouthSize: 0.85, sculpt: fantasmin },
  linternin: { main: "#a29bfe", dark: "#3b3460", light: "#e9fffb", eye: { color: "#22307a", pupil: "round", size: 0.98, shape: [0.9, 1.2] }, mouthSize: 1, sculpt: linternin },
  espectrin: { main: "#6c5ce7", dark: "#4231b8", light: "#a89bff", eye: { color: "#ffe14d", pupil: "slit", size: 1.02, shape: [0.95, 1.2], tilt: 0.24, glow: true }, mouthSize: 1.6, sculpt: espectrin },
  polter: { main: "#7f5af0", dark: "#3d1fa8", light: "#a78bfa", eye: { color: "#3ce0a0", pupil: "round", size: 1.02, shape: [1, 1.1], glow: true }, mouthSize: 1.35, sculpt: polter },
  velita: { main: "#fff1d0", dark: "#d4a33b", light: "#fffaf0", eye: { color: "#8a3fd1", pupil: "round", size: 0.8, shape: [0.9, 1.25], lashes: "#5b2a86" }, mouthSize: 0.8, sculpt: velita },
  rey_espectro: { main: "#5e60ce", dark: "#24256b", light: "#7476e8", lips: "#ffffff", eye: { color: "#ffe08a", size: 0.82, shape: [1, 1.15], tilt: 0.12, glow: true }, mouthSize: 0.01, sculpt: rey },
  dama_niebla: { main: "#c8d5f7", dark: "#8ea4d6", light: "#f3f7ff", eye: { color: "#6f8fe0", pupil: "round", size: 0.74, shape: [0.92, 1.25], lashes: "#4a5f9c" }, mouthSize: 0.6, sculpt: dama },
  calabazo: { main: "#ff922b", dark: "#c9540a", light: "#ffd43b", lips: "#5c2206", eye: { color: "#ffd43b", pupil: "round", size: 1.05, shape: [1, 1.1], glow: true }, mouthSize: 0.01, sculpt: calabazo },
};
