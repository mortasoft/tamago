import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, Sculpt, V3 } from "../sculpt";
import { both, gem, horn, mix, petal, ramp, shift, smooth, star } from "../mythic/kit";
import { arm, ear, fuzz, hopLeg, leafEar, mane, rabbitHead, strap, tuft, upright } from "./beast";

/** Conejos: de la bola de algodón a la liebre corredora, cada uno con su postura. */

const pompom = (s: Sculpt, color: string, at: V3, r: number) => {
  s.pivot("tail", shift(at, 0, 0, r));
  fuzz(s, "tail", [color], at, [r, r, r], 20);
};

// ── Gazapo: bola de algodón ───────────────────────────────

function gazapo(s: Sculpt): Figure {
  const [pink, white, rose] = ["#ffe3ec", "#ffffff", "#ffb8cf"];
  const wool: Host = { p: [0, 0.38, -0.06], r: [0.45, 0.33, 0.44] };
  s.pivot("head", [0, 0.44, 0.06]);
  s.blob("body", pink, wool.p, wool.r);
  // Vellón a bolitas, como una nube
  for (let row = 0; row < 4; row += 1) {
    const el = -0.35 + row * 0.42;
    const n = [13, 13, 10, 6][row];
    for (let i = 0; i < n; i += 1) {
      const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
      const r = 0.125 + ((i * 7 + row * 3) % 5) * 0.009;
      s.blob("body", (i + row) % 3 ? pink : white, [Math.sin(a) * Math.cos(el) * 0.43, 0.38 + Math.sin(el) * 0.32, -0.06 + Math.cos(a) * Math.cos(el) * 0.42], [r, r, r], { detail: 9 });
    }
  }
  const { host, mouth, crown } = rabbitHead(s, { at: [0, 0.76, 0.14], k: 0.98, main: pink, light: white, nose: "#ff7fa6" });
  // Flequillo de rizos y orejas cortas, aún sin estirar
  for (const [x, y, z, r] of [[0, 1.09, 0.2, 0.1], [-0.12, 1.07, 0.15, 0.085], [0.12, 1.07, 0.15, 0.085], [0, 1.13, 0.08, 0.09]]) s.blob("head", white, [x, y, z], [r, r * 0.85, r]);
  both((side, tag) => {
    ear(s, tag, pink, rose, [[side * 0.15, 1.02, 0.08], [side * 0.25, 1.22, 0.02], [side * 0.36, 1.34, -0.08]], leafEar(0.115));
    s.pivot(`arm${tag}`, [side * 0.18, 0.34, 0.34]);
    s.blob(`arm${tag}`, white, [side * 0.16, 0.3, 0.44], [0.09, 0.08, 0.1]);
    s.pivot(`leg${tag}`, [side * 0.22, 0.14, 0.2]);
    s.blob(`leg${tag}`, white, [side * 0.24, 0.075, 0.33], [0.095, 0.075, 0.19], { square: 2.4 });
    for (const d of [-0.5, 0, 0.5]) s.blob(`leg${tag}`, rose, [side * 0.24 + d * 0.09, 0.08, 0.51], [0.02, 0.022, 0.012]);
  });
  pompom(s, white, [0, 0.42, -0.58], 0.15);
  return { head: host, body: wool, eyes: [0.62, 0.02], mouth, crown };
}

// ── Conejo Miel: goloso con su tarro ──────────────────────

function conejoMiel(s: Sculpt): Figure {
  const [fur, dark, cream, honey] = ["#f0b878", "#c98443", "#fff4e0", "#ffb01f"];
  s.pivot("head", [0, 0.86, 0.04]);
  s.sweep("body", upright(fur, dark, cream, 0.56), [[0, 0.14, -0.02], [0, 0.42, 0], [0, 0.72, 0.02], [0, 0.96, 0.04]], (t) => 0.4 - 0.2 * smooth(t, 0.35, 1), { seg: 32 });
  const { host, mouth, crown } = rabbitHead(s, { at: [0, 1.16, 0.1], k: 1.04, main: fur, light: cream, nose: "#e0607a" });
  // Miel que le chorrea por la coronilla
  s.shell("head", (t) => mix("#ffcf4d", honey, t), { p: [0, 1.16, 0.1], r: [0.35, 0.39, 0.365] }, (az) => 0.86 - 0.3 * Math.max(0, Math.cos(az * 5 + 0.7)) ** 2 - 0.1 * Math.cos(az * 2), { out: 1.06 });
  both((side, tag) => {
    // Una oreja tiesa y la otra doblada
    const pts: V3[] = side < 0 ? [[-0.13, 1.47, 0.06], [-0.2, 1.72, 0.03], [-0.25, 1.98, 0.02]] : [[0.13, 1.47, 0.06], [0.22, 1.76, 0.02], [0.4, 1.84, 0.06], [0.52, 1.66, 0.14]];
    ear(s, tag, fur, "#ffc4ac", pts, leafEar(0.125), { tip: cream });
    arm(s, tag, side, fur, cream, [[side * 0.25, 0.8, 0.06], [side * 0.43, 0.62, 0.16], [side * 0.25, 0.53, 0.42]], 0.09, 0.085);
    hopLeg(s, side, tag, fur, cream, 0.27, 0.26, 0.02, 0.13, 1.9);
  });
  mane(s, "body", [cream, "#ffe7c4"], [0, 0.9, 0.05], 0.17, 15, 0.17, { down: 0.9, w: 0.07 });
  // Tarro de barro rebosante y cucharón
  s.lathe("body", (t) => (t > 0.16 && t < 0.24 ? new THREE.Color("#ffe2b0") : mix("#d9824a", "#a9562a", t)), [[0.12, 0.66], [0.15, 0.65], [0.13, 0.6], [0.19, 0.52], [0.195, 0.4], [0.13, 0.31], [0.02, 0.3]], { at: [0, 0, 0.46], seg: 40 });
  s.lathe("body", honey, [[0.01, 0.69], [0.1, 0.685], [0.155, 0.655], [0.165, 0.6], [0.15, 0.57]], { at: [0, 0, 0.46], drop: (t, a) => -0.09 * smooth(t, 0.6, 1) * Math.max(0, Math.cos(a * 4 + 0.5)), seg: 48 });
  s.sweep("body", "#b57a45", [[0.03, 0.66, 0.46], [0.12, 0.84, 0.5]], () => 0.018, { steps: 6, seg: 8 });
  pompom(s, cream, [0, 0.34, -0.48], 0.14);
  return { head: host, body: { p: [0, 0.5, 0], r: [0.4, 0.4, 0.4] }, eyes: [0.62, 0.05], mouth, crown };
}

// ── Orejudo: orejas que arrastran ─────────────────────────

function conejoLop(s: Sculpt): Figure {
  const [fur, dark, white] = ["#cdbcff", "#9a7cf0", "#fbf8ff"];
  s.pivot("head", [0, 0.84, 0.04]);
  s.sweep("body", upright(fur, dark, white, 0.55), [[0, 0.14, -0.04], [0, 0.4, 0], [0, 0.66, 0.02], [0, 0.92, 0.04]], (t) => 0.35 - 0.17 * smooth(t, 0.3, 1), { seg: 30 });
  const { host, mouth, crown } = rabbitHead(s, { at: [0, 1.14, 0.1], k: 1.06, main: fur, light: white, nose: "#ff7fa6" });
  // Melena de rizos entre las orejas
  for (let i = 0; i < 9; i += 1) {
    const a = ((i - 4) / 4) * 1.15;
    s.sweep("head", i % 2 ? white : "#e9e0ff", [[Math.sin(a) * 0.1, 1.53, 0.08], [Math.sin(a) * 0.27, 1.52 - Math.abs(a) * 0.04, 0.3 * Math.cos(a) + 0.1], [Math.sin(a) * 0.35, 1.36 - Math.abs(a) * 0.06, 0.37 * Math.cos(a) + 0.1]], (t) => 0.07 * (1 - t * 0.7), { steps: 14, seg: 10 });
  }
  both((side, tag) => {
    // Del cráneo al suelo, abriéndose en campana
    ear(s, tag, fur, "#ffc2d9", [[side * 0.2, 1.42, 0.06], [side * 0.5, 1.36, 0.06], [side * 0.66, 0.98, 0.1], [side * 0.68, 0.52, 0.14], [side * 0.8, 0.15, 0.24]], (t) => 0.1 + 0.11 * Math.sin(Math.min(1, t * 1.05) * 2.2), { flat: 0.42, tip: dark, inside: 0.66 });
    arm(s, tag, side, fur, white, [[side * 0.2, 0.76, 0.05], [side * 0.36, 0.58, 0.14], [side * 0.3, 0.46, 0.3]], 0.08, 0.078);
    hopLeg(s, side, tag, fur, white, 0.23, 0.24, 0.02, 0.12, 2);
    // Lazo en cada oreja
    s.blob(`ear${tag}`, "#ff7fb0", [side * 0.6, 1.2, 0.17], [0.05, 0.05, 0.045]);
    for (const d of [-1, 1]) s.blob(`ear${tag}`, "#ff9ec6", [side * 0.6 + d * 0.085, 1.2 + d * side * 0.03, 0.17], [0.08, 0.06, 0.035], { rot: [0, 0, d * 0.25] });
  });
  // Cuello de encaje
  s.lathe("body", (t) => mix("#ffffff", "#ffd3e4", smooth(t, 0.7, 0.95)), [[0.15, 0.94], [0.24, 0.88], [0.35, 0.79], [0.34, 0.78]], { at: [0, 0, 0.04], drop: (t, a) => 0.03 * t * Math.cos(a * 12), fold: (t, a) => 0.05 * t * Math.cos(a * 12), seg: 96, steps: 20 });
  gem(s, "body", "#ff7fb0", [0, 0.82, 0.37], [0.05, 0.06, 0.03]);
  pompom(s, white, [0, 0.32, -0.42], 0.13);
  return { head: host, body: { p: [0, 0.5, 0], r: [0.35, 0.38, 0.35] }, eyes: [0.62, 0.02], mouth, crown };
}

// ── Liebre: velocista ─────────────────────────────────────

function liebre(s: Sculpt): Figure {
  const [fur, dark, cream] = ["#dca873", "#7d4f2e", "#fff1de"];
  s.pivot("head", [0, 1.36, 0.16]);
  // Torso espigado, inclinado hacia la meta
  const coat = upright(fur, dark, cream, 0.62);
  s.sweep("body", (t, n) => (t > 0.3 && t < 0.86 ? new THREE.Color(t < 0.335 || t > 0.825 || Math.abs(n.x) > 0.95 ? "#ffffff" : "#ff5d3a") : coat(t, n)), [[0, 0.62, -0.14], [0, 0.84, -0.04], [0, 1.12, 0.08], [0, 1.42, 0.16]], (t) => 0.2 + 0.045 * Math.sin(t * Math.PI) - 0.08 * smooth(t, 0.6, 1) + (t > 0.3 && t < 0.86 ? 0.014 : 0), { seg: 40, steps: 80 });
  // Camiseta de tirantes con dorsal
  s.blob("body", "#ffffff", [0, 1.03, 0.295], [0.115, 0.1, 0.022], { square: 4, rot: [0.3, 0, 0] });
  s.sweep("body", "#2b2d42", [[-0.03, 1.06, 0.33], [0.012, 1.09, 0.345], [0.012, 0.97, 0.298]], () => 0.014, { steps: 14, seg: 8 });
  const { host, mouth, crown } = rabbitHead(s, { at: [0, 1.62, 0.24], k: 0.9, main: fur, light: cream, nose: "#8a3b2e" });
  strap(s, "head", "#ff3b3b", [0, 1.8, 0.235], 0.285, 0.04, 1.03);
  s.attach("flow", "head").pivot("flow", [0, 1.8, -0.07]);
  for (const dx of [-0.07, 0.07]) s.sweep("flow", (t) => mix("#ff3b3b", "#b3161f", t), [[0, 1.8, -0.06], [dx * 2, 1.82, -0.24], [dx * 3, 1.72, -0.4], [dx * 4, 1.78, -0.56]], (t) => 0.026 + 0.018 * t, { steps: 20, seg: 10, flat: 0.5 });
  both((side, tag) => {
    // Orejas al viento
    ear(s, tag, fur, "#f5b79c", [[side * 0.1, 1.9, 0.18], [side * 0.17, 2.18, 0.04], [side * 0.22, 2.42, -0.2], [side * 0.24, 2.5, -0.42]], leafEar(0.115), { tip: dark });
    arm(s, tag, side, fur, cream, [[side * 0.2, 1.24, 0.1], [side * 0.43, 1.02, side * 0.06], [side * 0.38, 0.98, 0.26 + side * 0.06]], 0.062, 0.068);
    // Patas de galgo: muslo, corvejón alto y zapatilla
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.14, 0.7, -0.12]);
    s.blob(leg, fur, [side * 0.19, 0.6, -0.08], [0.145, 0.26, 0.2], { rot: [-0.45, 0, side * 0.08] });
    s.sweep(leg, (t) => (t > 0.72 ? "#ffffff" : fur), [[side * 0.2, 0.46, 0.06], [side * 0.22, 0.34, -0.16], [side * 0.22, 0.14, -0.06]], (t) => 0.085 - 0.03 * t, { steps: 24, seg: 14 });
    s.blob(leg, "#ff3b3b", [side * 0.22, 0.1, 0.06], [0.088, 0.078, 0.23], { square: 2.4 });
    s.blob(leg, "#ffffff", [side * 0.22, 0.035, 0.06], [0.096, 0.034, 0.245], { square: 3 });
    s.sweep(leg, "#ffd166", [[side * 0.312, 0.13, 0.12], [side * 0.316, 0.08, 0.04], [side * 0.308, 0.14, -0.06]], () => 0.014, { steps: 12, seg: 8 });
  });
  s.pivot("tail", [0, 0.72, -0.3]);
  tuft(s, "tail", dark, [0, 0.7, -0.28], [0, 0.9, -1], 0.26, 0.085);
  tuft(s, "tail", cream, [0, 0.66, -0.29], [0, 0.6, -1], 0.24, 0.085);
  return { head: host, body: { p: [0, 0.98, 0], r: [0.25, 0.42, 0.25] }, eyes: [0.66, 0.06], mouth, crown };
}

// ── Copo: angora de nieve ─────────────────────────────────

function conejoNieve(s: Sculpt): Figure {
  const [snow, blue, ice] = ["#f6faff", "#c3d8f5", "#8fd3ff"];
  s.pivot("head", [0, 1.14, 0.04]);
  // Abrigo de pelo en tres capas, como un abeto nevado
  const coat: Host = { p: [0, 0.6, -0.02], r: [0.5, 0.5, 0.46] };
  s.blob("body", snow, coat.p, coat.r, { taper: 0.28 });
  for (const [y, r, n, len] of [[0.42, 0.4, 24, 0.34], [0.72, 0.34, 21, 0.33], [1.0, 0.24, 17, 0.32]]) mane(s, "body", [snow, "#e6f0fd", snow], [0, y, -0.01], r, n, len, { down: 0.85, w: 0.095 });
  const { host, mouth, crown } = rabbitHead(s, { at: [0, 1.44, 0.1], k: 1.02, main: snow, light: "#ffffff", nose: "#ff8fb0", blush: "#ffb3d1" });
  both((side, tag) => {
    ear(s, tag, snow, "#ffcfe0", [[side * 0.13, 1.75, 0.06], [side * 0.22, 2.0, 0.03], [side * 0.28, 2.24, 0.0]], leafEar(0.13), { tip: ice });
    tuft(s, `ear${tag}`, ice, [side * 0.27, 2.18, 0], [side * 0.3, 1, -0.1], 0.2, 0.05);
    // Orejeras de lana
    fuzz(s, "head", ["#5aa9f0", "#8cc4f7"], [side * 0.4, 1.47, 0.08], [0.095, 0.15, 0.15], 26, 0.5);
    arm(s, tag, side, snow, "#5aa9f0", [[side * 0.26, 0.98, 0.06], [side * 0.5, 0.8, 0.14], [side * 0.55, 0.64, 0.3]], 0.1, 0.1);
    mane(s, `arm${tag}`, ["#ffffff"], [side * 0.54, 0.73, 0.25], 0.06, 9, 0.09, { down: 0.1, w: 0.045 });
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.2, 0.3, 0.02]);
    s.sweep(leg, snow, [[side * 0.2, 0.36, 0.02], [side * 0.22, 0.2, 0.04], [side * 0.22, 0.1, 0.04]], () => 0.13, { steps: 12, seg: 16 });
    s.blob(leg, blue, [side * 0.22, 0.09, 0.13], [0.145, 0.09, 0.24], { square: 2.4 });
  });
  s.sweep("head", "#3f8fe0", [[-0.39, 1.56, 0.06], [-0.27, 1.82, 0.05], [0, 1.89, 0.05], [0.27, 1.82, 0.05], [0.39, 1.56, 0.06]], () => 0.032, { steps: 32, seg: 10 });
  // Cristales alrededor
  s.pivot("orbit", [0, 0.9, 0]);
  s.as("glow", () => {
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const p: V3 = [Math.sin(a) * 0.95, 0.72 + (i % 2) * 0.42, Math.cos(a) * 0.95];
      for (let k = 0; k < 3; k += 1) s.blob("orbit", "#dff3ff", p, [0.012, 0.085, 0.012], { rot: [0, a, (k * Math.PI) / 3] });
    }
  });
  gem(s, "hat", ice, [0, 1.86, 0.3], [0.05, 0.08, 0.035], [-0.3, 0, 0]);
  pompom(s, "#ffffff", [0, 0.52, -0.6], 0.18);
  return { head: host, body: coat, eyes: [0.62, 0.02], mouth, crown };
}

// ── Conejo Lunar: sentado en la luna ──────────────────────

function conejoLuna(s: Sculpt): Figure {
  const [fur, dark, silver, gold] = ["#e3d9ff", "#a794e0", "#fbfaff", "#ffd86b"];
  s.pivot("head", [0, 1.4, 0.02]);
  // Media luna que le sirve de columpio
  const moon = new THREE.Shape();
  for (let i = 0; i <= 48; i += 1) {
    const a = Math.PI * (-1.1 + (i / 48) * 1.2);
    if (i) moon.lineTo(Math.cos(a) * 0.86, Math.sin(a) * 0.86);
    else moon.moveTo(Math.cos(a) * 0.86, Math.sin(a) * 0.86);
  }
  for (let i = 1; i < 48; i += 1) {
    const a = -0.175 - (i / 48) * (Math.PI - 0.35);
    moon.lineTo(Math.cos(a) * 0.831, 0.411 + Math.sin(a) * 0.831);
  }
  s.as("glow", () => s.solid("body", "#ffe597", new THREE.ExtrudeGeometry(moon, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 20 }), [0, 0.98, -0.1]));
  s.sweep("body", upright(fur, dark, silver, 0.56), [[0, 0.56, -0.02], [0, 0.78, 0], [0, 1.08, 0.01], [0, 1.46, 0.02]], (t) => 0.27 - 0.14 * smooth(t, 0.2, 1), { seg: 28 });
  const { host, mouth, crown } = rabbitHead(s, { at: [0, 1.7, 0.08], k: 1, main: fur, light: silver, nose: "#d977a8", blush: "#f0a8d0" });
  s.as("glow", () => {
    s.sweep("head", gold, [[0.075, 1.985, 0.34], [-0.035, 1.97, 0.37], [-0.045, 1.865, 0.41], [0.065, 1.84, 0.425]], (t) => 0.005 + 0.026 * Math.sin(t * Math.PI), { steps: 24, seg: 10 });
    // Aureola de estrellas detrás de la cabeza
    s.solid("head", "#ffe597", new THREE.TorusGeometry(0.6, 0.014, 8, 72), [0, 1.74, -0.22]);
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      star(s, "head", i % 3 ? "#fff3c0" : gold, [Math.sin(a) * 0.6, 1.74 + Math.cos(a) * 0.6, -0.23], i % 3 ? 0.04 : 0.075);
    }
  });
  both((side, tag) => {
    ear(s, tag, fur, "#f6d7ff", [[side * 0.11, 2.02, 0.05], [side * 0.2, 2.34, 0.0], [side * 0.34, 2.62, -0.02], [side * 0.5, 2.72, 0.0]], leafEar(0.115), { tip: "#8f7ad6" });
    s.as("glow", () => s.solid(`ear${tag}`, gold, new THREE.TorusGeometry(0.1, 0.014, 8, 26), [side * 0.17, 2.24, 0.02], [Math.PI / 2, side * 0.3, 0]));
    arm(s, tag, side, fur, silver, [[side * 0.17, 1.26, 0.02], [side * 0.42, 1.08, 0.08], [side * 0.5, 0.94, 0.22]], 0.07, 0.072);
    // Piernas que cuelgan
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.14, 0.62, 0.1]);
    s.sweep(leg, (t) => mix(fur, silver, smooth(t, 0.6, 0.75)), [[side * 0.14, 0.62, 0.06], [side * 0.18, 0.6, 0.34], [side * 0.18, 0.36, 0.42], [side * 0.18, 0.22, 0.42]], (t) => 0.12 - 0.05 * t, { steps: 26, seg: 16 });
    s.blob(leg, silver, [side * 0.18, 0.19, 0.5], [0.08, 0.07, 0.18], { rot: [0.35, 0, 0] });
  });
  // Capa de gasa estrellada
  s.as("veil", () => s.lathe("body", (t) => ramp(t, "#ffffff", "#d3c4ff", "#8f7ad6"), [[0.15, 1.42], [0.27, 1.3], [0.39, 1.06], [0.56, 0.76], [0.55, 0.75]], { fold: (t, a) => 0.09 * t * Math.cos(a * 8), drop: (t, a) => 0.16 * smooth(Math.cos(a), 0.3, 0.95) * t, seg: 96, steps: 30 }));
  mane(s, "body", [silver, "#eee7ff"], [0, 1.4, 0.03], 0.13, 15, 0.17, { down: 0.8, w: 0.062 });
  s.as("glow", () => gem(s, "body", "#9ee7ff", [0, 1.22, 0.24], [0.045, 0.065, 0.03]));
  pompom(s, silver, [0, 0.72, -0.38], 0.14);
  return { head: host, body: { p: [0, 0.96, 0], r: [0.28, 0.45, 0.28] }, eyes: [0.62, 0.02], mouth, crown };
}

// ── Conejo Chef: barrigón con gran zanahoria ───────────────

function conejoZanahoria(s: Sculpt): Figure {
  const [fur, cream, orange] = ["#f7c795", "#fff6ea", "#ff7a1f"];
  s.pivot("head", [0, 1.3, 0.06]);
  // Casaca cruzada sobre una barriga de buen comer
  s.lathe("body", (t, a) => mix("#ffffff", "#dfe3ee", smooth(-Math.cos(a), 0, 1) * 0.8 + (Math.abs(a - 0.34) < 0.035 && t < 0.86 ? 0.9 : 0)), [[0.17, 1.38], [0.33, 1.26], [0.46, 1.0], [0.55, 0.68], [0.5, 0.42], [0.36, 0.3], [0.05, 0.28]], { deep: 0.95, seg: 90, steps: 40 });
  both((side) => {
    for (let i = 0; i < 3; i += 1) s.blob("body", orange, [side * 0.12, 1.02 - i * 0.16, [0.43, 0.49, 0.515][i]], [0.034, 0.034, 0.02]);
  });
  // Delantal y pañuelo
  strap(s, "body", orange, [0, 0.5, 0], 0.53, 0.05, 0.95);
  strap(s, "body", orange, [0, 1.32, 0.05], 0.2, 0.06);
  for (const d of [-1, 1]) s.sweep("body", orange, [[0, 1.28, 0.27], [d * 0.06, 1.2, 0.36], [d * 0.12, 1.12, 0.4]], (t) => 0.035 + 0.022 * t, { steps: 12, seg: 12, flat: 0.5 });
  s.blob("body", "#ff9a4d", [0, 1.29, 0.27], [0.05, 0.045, 0.04]);
  const { host, mouth, crown } = rabbitHead(s, { at: [0, 1.6, 0.12], k: 1.1, main: fur, light: cream, nose: "#d9546a" });
  // Bigote de chef
  both((side) => s.sweep("head", "#a8673a", [[side * 0.03, 1.5, 0.555], [side * 0.15, 1.475, 0.56], [side * 0.26, 1.52, 0.5], [side * 0.28, 1.6, 0.48]], (t) => 0.034 * (1 - t * 0.85), { steps: 18, seg: 10 }));
  // Gorro alto
  s.lathe("hat", "#ffffff", [[0.02, 0.5], [0.2, 0.5], [0.33, 0.4], [0.31, 0.26], [0.2, 0.19], [0.205, 0], [0.19, -0.04]], { at: [0, 1.97, 0.08], rot: [-0.06, 0, 0.08], fold: (t, a) => 0.1 * (1 - smooth(t, 0.5, 0.68)) * Math.cos(a * 7), seg: 84, steps: 40 });
  strap(s, "hat", orange, [0, 1.99, 0.08], 0.2, 0.03, 1, [-0.06, 0, 0.08]);
  both((side, tag) => {
    ear(s, tag, fur, "#ffb9a0", [[side * 0.22, 1.9, 0.04], [side * 0.4, 2.14, 0.0], [side * 0.5, 2.44, -0.02]], leafEar(0.13));
    const points: [V3, V3, V3] = side < 0 ? [[-0.33, 1.18, 0.04], [-0.6, 0.96, 0.1], [-0.62, 0.84, 0.32]] : [[0.33, 1.18, 0.04], [0.64, 1.0, 0.06], [0.68, 0.94, 0.28]];
    arm(s, tag, side, "#ffffff", fur, points, 0.115, 0.1);
    strap(s, `arm${tag}`, "#eceff6", shift(points[2], -side * 0.01, 0.04, -0.09), 0.105, 0.035, 1, [1.1, 0, 0]);
    hopLeg(s, side, tag, fur, cream, 0.26, 0.32, 0.02, 0.145, 1.8);
  });
  // Zanahoria de concurso apoyada como un bastón
  s.lathe("armR", (t) => ((t * 11) % 1 < 0.13 ? new THREE.Color("#d9570c") : mix("#ff9440", orange, t)), [[0.02, 1.36], [0.11, 1.33], [0.165, 1.2], [0.14, 0.9], [0.08, 0.5], [0.02, 0.16]], { at: [0.78, 0, 0.36], rot: [0, 0, 0], steps: 60, seg: 30 });
  for (const [dx, dz, h] of [[0, 0, 0.5], [-0.13, 0.03, 0.4], [0.14, -0.02, 0.42], [0.04, 0.12, 0.34]]) s.sweep("armR", (t) => mix("#3f8f2f", "#7ccf4d", t), [[0.78, 1.33, 0.36], [0.78 + dx * 0.6, 1.33 + h * 0.55, 0.36 + dz], [0.78 + dx * 1.5, 1.33 + h, 0.36 + dz * 1.6]], (t) => 0.022 + 0.05 * Math.sin(t * Math.PI), { steps: 18, seg: 10, flat: 0.5 });
  pompom(s, cream, [0, 0.52, -0.62], 0.17);
  return { head: host, body: { p: [0, 0.75, 0], r: [0.54, 0.5, 0.52] }, eyes: [0.62, 0.06], mouth, crown, hatWidth: 0.72 };
}

// ── Liebre Silvestre: jackalope exploradora ───────────────

function conejoBosque(s: Sculpt): Figure {
  const [fur, dark, cream, moss] = ["#b98d68", "#6b452c", "#f3e2c8", "#5fae57"];
  s.pivot("head", [0, 1.5, 0.06]);
  s.sweep("body", upright(fur, dark, cream, 0.58), [[0, 0.6, -0.08], [0, 0.84, 0], [0, 1.18, 0.02], [0, 1.54, 0.06]], (t) => 0.25 + 0.05 * Math.sin(t * Math.PI) - 0.11 * smooth(t, 0.6, 1), { seg: 28 });
  const { host, mouth, crown } = rabbitHead(s, { at: [0, 1.78, 0.14], k: 0.98, main: fur, light: cream, nose: "#4a2c22", blush: "#e58e73" });
  both((side, tag) => {
    // Cornamenta con brotes
    horn(s, "head", "#8a6240", "#e6c99a", [[side * 0.1, 2.1, 0.12], [side * 0.2, 2.3, 0.1], [side * 0.44, 2.44, 0.08], [side * 0.48, 2.7, 0.06]], 0.048);
    horn(s, "head", "#8a6240", "#e6c99a", [[side * 0.24, 2.33, 0.1], [side * 0.22, 2.48, 0.12], [side * 0.27, 2.62, 0.12]], 0.034);
    horn(s, "head", "#8a6240", "#e6c99a", [[side * 0.4, 2.42, 0.08], [side * 0.54, 2.46, 0.1], [side * 0.62, 2.56, 0.1]], 0.03);
    for (const [x, y] of [[0.3, 2.43], [0.5, 2.6]]) s.blob("head", "#8fd66b", [side * x, y, 0.13], [0.045, 0.026, 0.06], { rot: [0.4, side * 0.5, 0] });
    ear(s, tag, fur, "#e8ab90", [[side * 0.19, 2.02, 0.06], [side * 0.46, 2.12, 0.0], [side * 0.74, 2.1, -0.04]], leafEar(0.115), { tip: dark, flat: 0.45 });
    arm(s, tag, side, fur, dark, side < 0 ? [[-0.23, 1.34, 0.02], [-0.48, 1.12, 0.06], [-0.5, 0.94, 0.24]] : [[0.23, 1.34, 0.02], [0.5, 1.16, 0.08], [0.58, 1.14, 0.32]], 0.08, 0.08);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.16, 0.66, -0.06]);
    s.blob(leg, fur, [side * 0.2, 0.56, -0.02], [0.155, 0.26, 0.21], { rot: [-0.35, 0, side * 0.08] });
    s.sweep(leg, (t) => mix(fur, dark, smooth(t, 0.3, 0.7)), [[side * 0.22, 0.42, 0.1], [side * 0.24, 0.3, -0.12], [side * 0.24, 0.1, -0.02]], (t) => 0.1 - 0.03 * t, { steps: 20, seg: 14 });
    s.blob(leg, dark, [side * 0.24, 0.07, 0.12], [0.09, 0.07, 0.25], { square: 2.4 });
    for (const d of [-0.5, 0, 0.5]) s.blob(leg, dark, [side * 0.24 + d * 0.095, 0.05, 0.36 - Math.abs(d) * 0.04], [0.034, 0.042, 0.045]);
  });
  // Capa de hojas en dos vuelos
  for (const [y, r, n, len, c] of [[1.2, 0.3, 15, 0.4, ["#4a9146", moss, "#3c7a3b"]], [1.4, 0.19, 13, 0.36, [moss, "#7cc96a", "#4a9146"]]] as const)
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + y;
      if (Math.cos(a) > 0.86 && y < 1.3) continue;
      const leaf = petal([[0, 0], [0.105, -len * 0.36], [0.07, -len * 0.74], [0, -len], [-0.07, -len * 0.74], [-0.105, -len * 0.36]]);
      s.sheet("body", (q, _k, u) => mix(c[i % 3], "#c9f0a0", Math.abs(u) < 0.008 ? 0.5 : q * 0.15), leaf, { at: [Math.sin(a) * r, y, Math.cos(a) * r + 0.02], rot: [-0.48, a, 0], from: [0, -len * 0.45], bend: (u, v) => -u * u * 2 + v * v * 0.4, rings: 6, seg: 32 });
    }
  s.blob("body", "#ffd166", [0, 1.36, 0.24], [0.05, 0.05, 0.028]);
  // Mochila con esterilla
  s.blob("body", "#a5673a", [0, 1.02, -0.4], [0.24, 0.27, 0.17], { square: 3 });
  s.blob("body", "#7d4a27", [0, 1.16, -0.43], [0.25, 0.13, 0.17], { square: 3 });
  s.sweep("body", (t) => (t < 0.06 || t > 0.94 ? "#ffe3b0" : "#e2703a"), [[-0.32, 1.36, -0.4], [0.32, 1.36, -0.4]], () => 0.095, { steps: 20, seg: 18 });
  // Bastón de rama
  s.sweep("armR", (t) => mix("#6b452c", "#9a6a42", t), [[0.6, 0.06, 0.4], [0.62, 0.7, 0.38], [0.6, 1.3, 0.38], [0.66, 1.72, 0.36], [0.56, 1.84, 0.36], [0.5, 1.74, 0.37]], () => 0.034, { steps: 50, seg: 10 });
  s.blob("armR", "#8fd66b", [0.72, 1.66, 0.38], [0.05, 0.085, 0.022], { rot: [0, 0, -0.7] });
  s.pivot("tail", [0, 0.72, -0.3]);
  tuft(s, "tail", dark, [0, 0.66, -0.26], [0, 0.8, -1], 0.24, 0.09);
  tuft(s, "tail", cream, [0, 0.62, -0.27], [0, 0.45, -1], 0.22, 0.09);
  return { head: host, body: { p: [0, 1, 0], r: [0.3, 0.45, 0.28] }, eyes: [0.64, 0.05], mouth, crown };
}

export const RABBITS: Record<string, Look> = {
  gazapo: { main: "#ffe3ec", dark: "#ffb8cf", light: "#ffffff", eye: { color: "#4a2438", size: 0.95 }, mouthSize: 0.7, sculpt: gazapo },
  conejo_miel: { main: "#f0b878", dark: "#c98443", light: "#fff4e0", eye: { color: "#5a3014", size: 0.92 }, mouthSize: 0.72, seat: 0.1, sculpt: conejoMiel },
  conejo_lop: { main: "#cdbcff", dark: "#9a7cf0", light: "#fbf8ff", ears: "lop", eye: { color: "#5b21b6", pupil: "round", lashes: "#4c1d95", size: 0.9 }, mouthSize: 0.7, seat: 0.08, sculpt: conejoLop },
  liebre: { main: "#dca873", dark: "#7d4f2e", light: "#fff1de", eye: { color: "#c2620c", pupil: "round", size: 0.82, tilt: 0.14 }, mouthSize: 0.72, sculpt: liebre },
  conejo_nieve: { main: "#f6faff", dark: "#c3d8f5", light: "#ffffff", eye: { color: "#3b82f6", pupil: "round", lashes: "#33558f", size: 0.9 }, mouthSize: 0.7, seat: 0.12, sculpt: conejoNieve },
  conejo_luna: { main: "#e3d9ff", dark: "#a794e0", light: "#fbfaff", eye: { color: "#7c5cd6", pupil: "round", lashes: "#4b3a8f", size: 0.88 }, mouthSize: 0.7, seat: 0.04, sculpt: conejoLuna },
  conejo_zanahoria: { main: "#f7c795", dark: "#cf8f55", light: "#fff6ea", eye: { color: "#4a2a14", size: 0.92 }, mouthSize: 0.76, seat: 0.16, sculpt: conejoZanahoria },
  conejo_bosque: { main: "#b98d68", dark: "#6b452c", light: "#f3e2c8", eye: { color: "#2f8f4e", pupil: "round", size: 0.86, tilt: 0.1 }, mouthSize: 0.72, sculpt: conejoBosque },
};
