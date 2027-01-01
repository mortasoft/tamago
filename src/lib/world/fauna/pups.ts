import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, Sculpt, V3 } from "../sculpt";
import { both, horn, mix, petal, smooth } from "../mythic/kit";
import { arm, bandana, bell, catHead, dogHead, ear, fourLegs, mane, paw, pointEar, roundEar, saddle, strap, tuft, upright } from "./beast";

/** Cachorros: a cuatro patas cuando toca, con rabos de una pieza y hocicos de verdad. */

const tongue = (s: Sculpt, [x, y, z]: V3, k = 1) => s.blob("head", "#ff7d92", [x, y - 0.065 * k, z - 0.012], [0.05 * k, 0.075 * k, 0.022 * k], { square: 2.4, rot: [-0.15, 0, 0] });

// ── Cachorrito: todo cabeza y patas ───────────────────────

function cachorrito(s: Sculpt): Figure {
  const [fur, dark, cream] = ["#f3c79b", "#a5683d", "#fff7ea"];
  s.pivot("head", [0, 0.5, 0.18]);
  s.sweep("body", saddle(fur, dark, cream), [[0, 0.3, -0.46], [0, 0.35, -0.2], [0, 0.4, 0.06], [0, 0.52, 0.2]], (t) => 0.25 + 0.05 * Math.sin(t * Math.PI), { seg: 28 });
  const { host, mouth, crown } = dogHead(s, { at: [0, 0.82, 0.24], k: 1.06, main: fur, light: cream, nose: "#4a2c20", long: 0.66 });
  s.patch("head", dark, host, [0.52, 0.14], [0.4, 0.44], { lift: 0.014 });
  tongue(s, mouth);
  for (const d of [-1, 0, 1]) tuft(s, "head", fur, [d * 0.04, 1.15, 0.24], [d * 0.8, 1, 0.3], 0.14, 0.05);
  fourLegs(s, { main: fur, sock: cream, x: 0.19, hip: 0.27, front: 0.14, back: -0.32, r: 0.088, from: 0.5 });
  both((side, tag) => {
    // Orejas que le quedan grandes
    ear(s, tag, dark, "#d99a78", [[side * 0.3, 1.06, 0.2], [side * 0.5, 1.0, 0.2], [side * 0.56, 0.78, 0.26], [side * 0.5, 0.58, 0.32]], (t) => 0.09 + 0.075 * Math.sin(t * 2.5), { flat: 0.5, inside: 0.01 });
  });
  strap(s, "body", "#ff5d6c", [0, 0.53, 0.2], 0.25, 0.04, 1, [0.35, 0, 0]);
  bell(s, [0, 0.47, 0.47], 0.062);
  s.pivot("tail", [0, 0.44, -0.6]);
  s.sweep("tail", (t) => mix(fur, cream, smooth(t, 0.6, 0.75)), [[0, 0.38, -0.58], [0, 0.56, -0.74], [0.04, 0.74, -0.7]], (t) => 0.085 - 0.03 * t, { steps: 22, seg: 14 });
  return { head: host, body: { p: [0, 0.4, 0], r: [0.3, 0.28, 0.45] }, eyes: [0.5, 0.14], mouth, crown };
}

// ── Shiba: rosca en la cola y sonrisa ─────────────────────

function shiba(s: Sculpt): Figure {
  const [fur, dark, cream] = ["#ee9a4d", "#c26a24", "#fff6e6"];
  s.pivot("head", [0, 0.9, 0.26]);
  s.sweep("body", saddle(fur, dark, cream, 0.35), [[0, 0.58, -0.56], [0, 0.6, -0.26], [0, 0.62, 0.06], [0, 0.82, 0.24], [0, 1.02, 0.28]], (t) => 0.25 + 0.06 * Math.sin(t * Math.PI), { steps: 46, seg: 30 });
  mane(s, "body", [cream, "#ffe8c9"], [0, 0.8, 0.24], 0.23, 11, 0.24, { down: 0.9, arc: 1.3, w: 0.095 });
  const { host, mouth, crown } = dogHead(s, { at: [0, 1.18, 0.32], k: 1.0, main: fur, light: cream, nose: "#33231f", long: 0.86 });
  both((side, tag) => {
    s.patch("head", cream, host, [side * 0.34, 0.66], [0.12, 0.085], { roll: -side * 0.35, lift: 0.04 });
    for (const [dy, c] of [[-0.06, fur], [-0.16, cream]] as const) tuft(s, "head", c, [side * 0.33, 1.18 + dy, 0.3], [side, -0.4, -0.25], 0.18, 0.085);
    ear(s, tag, fur, "#ffd9c0", [[side * 0.22, 1.43, 0.26], [side * 0.27, 1.57, 0.26], [side * 0.29, 1.71, 0.29]], pointEar(0.14), { flat: 0.5 });
  });
  tongue(s, mouth, 0.9);
  fourLegs(s, { main: fur, sock: cream, x: 0.2, hip: 0.5, front: 0.18, back: -0.42, r: 0.09, from: 0.5 });
  bandana(s, "#2f9e5c", "#fff2b8", [0, 0.93, 0.27], 0.27, 0.27);
  // Rosca sobre el lomo
  s.pivot("tail", [0, 0.74, -0.68]);
  s.sweep("tail", (t, n) => mix(fur, cream, Math.max(smooth(t, 0.72, 0.84), smooth(-n.y, 0.45, 0.7) * 0.5)), [[0, 0.7, -0.68], [0.04, 0.92, -0.88], [0.06, 1.18, -0.76], [0.02, 1.2, -0.48], [-0.05, 0.98, -0.42], [-0.08, 0.9, -0.58]], (t) => 0.1 + 0.055 * Math.sin(t * Math.PI), { steps: 50, seg: 20 });
  return { head: host, body: { p: [0, 0.62, 0], r: [0.3, 0.3, 0.5] }, eyes: [0.5, 0.15], mouth, crown };
}

// ── Michi: lomo arqueado y ovillo ─────────────────────────

function michi(s: Sculpt): Figure {
  const [fur, dark, white] = ["#c9d0da", "#6f7a8c", "#ffffff"];
  s.pivot("head", [0, 0.88, 0.26]);
  // Lomo arqueado de gato travieso
  s.sweep("body", (t, n) => saddle(fur, dark, white, 0.4)(t, n).lerp(new THREE.Color(dark), n.y > -0.1 && (t * 8) % 1 < 0.3 && t < 0.82 ? 0.75 : 0), [[0, 0.56, -0.54], [0, 0.74, -0.34], [0, 0.72, -0.02], [0, 0.74, 0.2], [0, 0.96, 0.27]], (t) => 0.2 + 0.055 * Math.sin(t * Math.PI), { steps: 72, seg: 30 });
  const { host, mouth, crown } = catHead(s, { at: [0, 1.16, 0.32], k: 1.0, main: fur, light: white, nose: "#ff8fa8", dark: "#525c6e" });
  for (const d of [-1, 0, 1]) s.patch("head", dark, host, [d * 0.2, 0.86], [0.045, 0.2], { point: 0.7, roll: Math.PI - d * 0.25, lift: 0.03 });
  both((side, tag) => {
    for (const d of [0, 1]) s.patch("head", dark, host, [side * 1.2, 0.12 - d * 0.26], [0.2, 0.05], { roll: side * 0.15, lift: 0.02 });
    ear(s, tag, fur, "#ffc0cc", [[side * 0.25, 1.4, 0.26], [side * 0.34, 1.57, 0.25], [side * 0.39, 1.74, 0.26]], pointEar(0.15), { flat: 0.45 });
    for (const d of [0, 1]) tuft(s, `ear${tag}`, white, [side * (0.24 + d * 0.05), 1.46, 0.33], [side * (0.1 + d * 0.3), 1, 0.3], 0.13, 0.025);
  });
  fourLegs(s, { main: fur, sock: white, x: 0.17, hip: 0.56, front: 0.16, back: -0.42, r: 0.076, from: 0.68, stripe: dark });
  strap(s, "body", "#4aa3f0", [0, 0.94, 0.27], 0.21, 0.038, 1, [0.25, 0, 0]);
  bell(s, [0, 0.87, 0.5], 0.06);
  // Cola en interrogación
  s.pivot("tail", [0, 0.64, -0.62]);
  s.sweep("tail", (t) => (t > 0.86 || (t * 10) % 1 < 0.32 ? dark : fur), [[0, 0.58, -0.6], [0, 0.72, -0.86], [0, 1.08, -0.92], [0, 1.4, -0.82], [0.1, 1.6, -0.8], [0.25, 1.58, -0.78], [0.28, 1.44, -0.77]], () => 0.066, { steps: 90, seg: 16 });
  // Ovillo junto a la zarpa: rueda con ella
  s.blob("armR", "#ff7fa6", [0.42, 0.155, 0.42], [0.155, 0.155, 0.155]);
  for (let i = 0; i < 6; i += 1) s.solid("armR", i % 2 ? "#ffb0c8" : "#e85c88", new THREE.TorusGeometry(0.154, 0.013, 6, 36), [0.42, 0.155, 0.42], [i * 0.55, i * 0.9, 0]);
  s.sweep("armR", "#ff7fa6", [[0.42, 0.02, 0.5], [0.24, 0.02, 0.66], [0.06, 0.02, 0.56], [0.02, 0.02, 0.72]], () => 0.014, { steps: 30, seg: 8 });
  return { head: host, body: { p: [0, 0.68, 0], r: [0.25, 0.27, 0.45] }, eyes: [0.46, 0.06], mouth, crown };
}

// ── Corgi: hogaza con patitas ─────────────────────────────

function corgi(s: Sculpt): Figure {
  const [fur, dark, white] = ["#f2a955", "#c8752a", "#ffffff"];
  s.pivot("head", [0, 1.04, 0.5]);
  // Larguísimo y a ras de suelo
  s.sweep("body", saddle(fur, dark, white, 0.5), [[0, 0.6, -0.9], [0, 0.6, -0.6], [0, 0.58, 0], [0, 0.72, 0.38], [0, 1.0, 0.5], [0, 1.2, 0.52]], (t) => 0.37 - 0.05 * Math.sin(t * Math.PI) - 0.09 * smooth(t, 0.6, 1), { steps: 64, seg: 34 });
  for (const [y, r, n, len] of [[1.02, 0.27, 17, 0.36], [0.82, 0.3, 11, 0.34]]) mane(s, "body", [white, "#fff3e2"], [0, y, 0.46], r, n, len, { down: 1, w: 0.12, arc: y > 0.9 ? Math.PI : 1.1 });
  const { host, mouth, crown } = dogHead(s, { at: [0, 1.38, 0.56], k: 1.1, main: fur, light: white, nose: "#2f211e", long: 0.98 });
  // Lucero de la frente al hocico
  s.patch("head", white, host, [0, 0.52], [0.11, 0.62], { lift: 0.03, point: 0.55 });
  both((side, tag) => {
    tuft(s, "head", white, [side * 0.36, 1.26, 0.54], [side, -0.5, -0.2], 0.2, 0.1);
    tuft(s, "head", fur, [side * 0.38, 1.36, 0.52], [side, -0.25, -0.3], 0.2, 0.1);
    ear(s, tag, fur, "#ffc9b3", [[side * 0.25, 1.63, 0.48], [side * 0.38, 1.88, 0.46], [side * 0.46, 2.12, 0.48]], (t) => 0.175 * (1 - t ** 1.6 * 0.92), { flat: 0.42 });
  });
  tongue(s, mouth, 1.1);
  fourLegs(s, { main: fur, sock: white, x: 0.25, hip: 0.34, front: 0.36, back: -0.68, r: 0.115, from: 0.35 });
  // Pompis blanco en corazón y rabito
  both((side) => s.blob("body", white, [side * 0.155, 0.63, -1.1], [0.215, 0.255, 0.185], { rot: [0, 0, side * 0.2] }));
  s.pivot("tail", [0, 0.86, -1.1]);
  for (const d of [-1, 0, 1]) tuft(s, "tail", d ? white : fur, [d * 0.04, 0.86, -1.12], [d * 0.5, 1, -0.7], 0.22, 0.085);
  bandana(s, "#e5484d", "#ffffff", [0, 1.14, 0.52], 0.3, 0.3);
  return { head: host, body: { p: [0, 0.62, 0], r: [0.36, 0.34, 0.8] }, eyes: [0.5, 0.15], mouth, crown };
}

// ── Calicó: gata de la suerte ─────────────────────────────

function calico(s: Sculpt): Figure {
  const [white, orange, black, cream] = ["#fffaf2", "#f29a4a", "#454152", "#f0e2d0"];
  s.pivot("head", [0, 1.16, 0.06]);
  // Sentada como un maneki-neko
  const seat: Host = { p: [0, 0.5, -0.04], r: [0.47, 0.45, 0.46] };
  const coat = upright(white, cream, white);
  const spots: [string, number, number, number][] = [[orange, 1.35, 0.5, 0.62], [black, -1.9, 0.42, 0.75], [orange, 2.9, 0.68, 0.6]];
  s.sweep("body", (t, n) => spots.reduce((c, [spot, az, at, size]) => {
    const turn = Math.atan2(n.x, n.z) - az;
    return c.lerp(new THREE.Color(spot), 1 - smooth(Math.hypot(Math.atan2(Math.sin(turn), Math.cos(turn)), (t - at) * 4.2), size - 0.05, size + 0.05));
  }, coat(t, n)), [[0, 0.1, -0.06], [0, 0.44, -0.04], [0, 0.84, 0.02], [0, 1.24, 0.06]], (t) => 0.46 - 0.27 * smooth(t, 0.2, 1), { seg: 60, steps: 60 });
  const { host, mouth, crown } = catHead(s, { at: [0, 1.5, 0.12], k: 1.08, main: white, light: white, nose: "#ff8fa8", dark: "#8a7f8f" });
  s.patch("head", orange, host, [0.72, 0.62], [0.52, 0.5], { lift: 0.014 });
  s.patch("head", black, host, [-0.78, 0.7], [0.46, 0.46], { lift: 0.014 });
  both((side, tag) => {
    ear(s, tag, side > 0 ? orange : black, "#ffc0cc", [[side * 0.28, 1.76, 0.06], [side * 0.37, 1.94, 0.05], [side * 0.42, 2.12, 0.07]], pointEar(0.16), { flat: 0.45 });
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.3, 0.28, 0.08]);
    s.blob(leg, side > 0 ? white : black, [side * 0.37, 0.28, 0.08], [0.17, 0.27, 0.3], { rot: [0, side * 0.15, 0] });
    paw(s, leg, white, [side * 0.33, 0, 0.34], 0.1, 1.35);
  });
  // Pata izquierda en el suelo, la derecha llama a la fortuna
  s.pivot("armL", [-0.17, 0.96, 0.14]);
  s.sweep("armL", white, [[-0.17, 0.96, 0.12], [-0.17, 0.6, 0.38], [-0.13, 0.16, 0.44]], (t) => 0.105 - 0.03 * t, { steps: 24, seg: 16 });
  paw(s, "armL", white, [-0.13, 0, 0.45], 0.088);
  s.pivot("armR", [0.2, 1.02, 0.1]);
  s.sweep("armR", (t) => mix(white, orange, smooth(t, 0.42, 0.52)), [[0.17, 1.0, 0.1], [0.5, 1.04, 0.24], [0.6, 1.36, 0.3], [0.58, 1.5, 0.34]], (t) => 0.105 - 0.03 * t, { steps: 28, seg: 16 });
  s.blob("armR", white, [0.58, 1.56, 0.37], [0.1, 0.095, 0.095]);
  for (const d of [-0.06, 0, 0.06]) s.blob("armR", white, [0.58 + d, 1.545, 0.46], [0.036, 0.05, 0.04]);
  s.blob("armR", "#ffb0bf", [0.58, 1.5, 0.45], [0.045, 0.032, 0.02]);
  // Collar rojo, babero, cascabel y koban de oro
  strap(s, "body", "#e23b4a", [0, 1.2, 0.07], 0.225, 0.045, 1, [0.15, 0, 0]);
  bell(s, [0, 1.1, 0.315], 0.07);
  s.blob("body", "#ffcf45", [0.02, 0.5, 0.49], [0.15, 0.235, 0.035], { rot: [-0.12, 0, -0.12] });
  s.solid("body", "#e0a021", new THREE.TorusGeometry(0.13, 0.014, 8, 40).scale(1, 1.58, 1), [0.02, 0.5, 0.515], [-0.12, 0, -0.12]);
  for (const d of [-1, 0, 1]) s.sweep("body", "#b87912", [[-0.05 + d * 0.012, 0.51 + d * 0.085, 0.527 - d * 0.01], [0.085 + d * 0.012, 0.495 + d * 0.085, 0.527 - d * 0.01]], () => 0.011, { steps: 5, seg: 6 });
  // Flor de cerezo junto a la oreja
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    s.blob("hat", "#ff9ec2", [-0.3 + Math.sin(a) * 0.06, 1.8 + Math.cos(a) * 0.06, 0.27], [0.046, 0.046, 0.02]);
  }
  s.blob("hat", "#ffe066", [-0.3, 1.8, 0.29], [0.028, 0.028, 0.02]);
  s.pivot("tail", [0, 0.24, -0.46]);
  s.sweep("tail", (t) => (t < 0.35 ? white : t < 0.68 ? orange : black), [[0, 0.2, -0.44], [-0.3, 0.14, -0.66], [-0.68, 0.24, -0.54], [-0.82, 0.58, -0.42], [-0.7, 0.86, -0.38], [-0.6, 0.76, -0.38]], () => 0.08, { steps: 64, seg: 16 });
  return { head: host, body: seat, eyes: [0.46, 0.04], mouth, crown };
}

// ── Husky: lobo de nieve ──────────────────────────────────

function husky(s: Sculpt): Figure {
  const [fur, dark, white, ice] = ["#8d9bb0", "#4b566b", "#ffffff", "#5ab8f2"];
  s.pivot("head", [0, 1.5, 0.46]);
  s.sweep("body", saddle(fur, dark, white, 0.35), [[0, 1.02, -0.78], [0, 1.0, -0.4], [0, 1.0, 0.1], [0, 1.24, 0.42], [0, 1.56, 0.5]], (t) => 0.29 + 0.1 * Math.sin(smooth(t, 0.1, 1) * Math.PI), { steps: 56, seg: 34 });
  // Pecho y cuello de lobo en tres vuelos
  for (const [y, z, r, n, len, c] of [[1.5, 0.44, 0.3, 19, 0.42, [fur, dark]], [1.3, 0.4, 0.34, 17, 0.42, [white, "#e9eef6"]], [1.08, 0.36, 0.3, 9, 0.38, [white, "#e9eef6"]]] as const) mane(s, "body", [...c], [0, y, z], r, n, len, { down: 0.85, w: 0.125, arc: y > 1.4 ? Math.PI : y > 1.2 ? 2.3 : 1.1 });
  const { host, mouth, crown } = dogHead(s, { at: [0, 1.84, 0.54], k: 1.08, main: fur, light: white, nose: "#232734", long: 1.28, wide: 0.98 });
  // Máscara ártica
  both((side, tag) => {
    s.patch("head", white, host, [side * 0.5, 0.0], [0.38, 0.42], { lift: 0.012 });
    s.patch("head", white, host, [side * 0.3, 0.72], [0.14, 0.11], { roll: -side * 0.5, lift: 0.035 });
    for (const [dy, c] of [[0.0, dark], [-0.1, fur], [-0.2, white]] as const) tuft(s, "head", c, [side * 0.35, 1.84 + dy, 0.48], [side, -0.5, -0.45], 0.28, 0.1);
    ear(s, tag, dark, "#e6edf7", [[side * 0.23, 2.1, 0.46], [side * 0.28, 2.3, 0.45], [side * 0.3, 2.52, 0.48]], pointEar(0.15), { flat: 0.5 });
  });
  s.patch("head", dark, host, [0, 0.78], [0.1, 0.5], { lift: 0.02, point: 0.7 });
  fourLegs(s, { main: fur, sock: white, x: 0.25, hip: 0.88, front: 0.32, back: -0.62, r: 0.12, from: 0.42 });
  // Arnés de trineo con placa
  strap(s, "body", ice, [0, 1.06, -0.06], 0.4, 0.045, 1, [Math.PI / 2, 0, 0]);
  s.sweep("body", ice, [[0, 1.48, -0.06], [0, 1.52, 0.16], [0, 1.6, 0.26]], () => 0.045, { steps: 14, seg: 10, flat: 0.5 });
  s.blob("body", "#ffffff", [0, 1.14, 0.84], [0.085, 0.085, 0.022]);
  for (let k = 0; k < 3; k += 1) s.blob("body", ice, [0, 1.14, 0.862], [0.012, 0.062, 0.008], { rot: [0, 0, (k * Math.PI) / 3] });
  // Cola de penacho sobre el lomo
  const plume: V3[] = [[0, 1.1, -0.98], [0, 1.34, -1.26], [0.03, 1.74, -1.2], [0.05, 1.98, -0.9], [0.05, 1.94, -0.66]];
  s.pivot("tail", plume[0]);
  const thick = (t: number) => 0.1 + 0.11 * Math.sin(t * Math.PI * 0.9);
  s.sweep("tail", (t, n) => mix(dark, white, Math.max(smooth(t, 0.66, 0.9), smooth(n.z, 0.3, 0.8) * 0.7)), plume, thick, { steps: 44, seg: 22 });
  const curve = new THREE.CatmullRomCurve3(plume.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  for (let i = 1; i < 10; i += 1) {
    const t = i / 10;
    const [p, d] = [curve.getPointAt(t), curve.getTangentAt(t)];
    for (let k = 0; k < 7; k += 1) {
      const a = (k / 7) * Math.PI * 2 + (i % 2) * 0.45;
      const out = new THREE.Vector3(Math.cos(a), 0, 0).addScaledVector(new THREE.Vector3(1, 0, 0).cross(d).normalize(), Math.sin(a));
      const r = thick(t) * 0.85;
      tuft(s, "tail", mix(k % 2 ? dark : fur, white, smooth(t, 0.55, 0.9)).getStyle(), [p.x + out.x * r, p.y + out.y * r, p.z + out.z * r], [out.x + d.x * 3.2, out.y + d.y * 3.2, out.z + d.z * 3.2], 0.36, 0.125, { detail: 6 });
    }
  }
  return { head: host, body: { p: [0, 1.04, 0], r: [0.38, 0.38, 0.7] }, eyes: [0.5, 0.12], mouth, crown };
}

// ── Panda: merienda sentado ───────────────────────────────

function panda(s: Sculpt): Figure {
  const [white, black, shade] = ["#fbfbf8", "#33333f", "#dcdfe6"];
  s.pivot("head", [0, 1.28, 0.06]);
  // Pera enorme sentada en el suelo
  const belly: Host = { p: [0, 0.62, 0], r: [0.68, 0.62, 0.6] };
  s.sweep("body", (t, n) => mix(white, shade, smooth(-n.z, 0.1, 1)).lerp(new THREE.Color(black), smooth(t, 0.6, 0.66)), [[0, 0.06, -0.06], [0, 0.46, -0.02], [0, 0.92, 0.0], [0, 1.4, 0.06]], (t) => 0.64 - 0.34 * smooth(t, 0.25, 1), { steps: 60, seg: 40 });
  // Cabeza ancha de mofletes caídos
  const host: Host = { p: [0, 1.66, 0.12], r: [0.52, 0.42, 0.42] };
  s.blob("head", white, host.p, host.r, { square: 2.2 });
  both((side, tag) => {
    s.blob("head", white, [side * 0.31, 1.5, 0.16], [0.26, 0.23, 0.27]);
    s.patch("head", black, host, [side * 0.46, 0.02], [0.3, 0.38], { roll: side * 0.55, lift: 0.022 });
    roundEar(s, tag, black, "#565664", [side * 0.43, 2.04, 0.04], 0.175, side, 0.5);
    s.patch("head", "#ffb3bd", host, [side * 0.86, -0.36], [0.17, 0.1], { lift: 0.13 });
    for (const d of [0, 1]) tuft(s, "head", white, [side * 0.5, 1.5 - d * 0.1, 0.12], [side, -0.5, -0.1], 0.18, 0.1);
    // Piernas al frente, enseñando las almohadillas
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.36, 0.3, 0.3]);
    s.sweep(leg, black, [[side * 0.36, 0.3, 0.24], [side * 0.46, 0.24, 0.56], [side * 0.48, 0.25, 0.72]], (t) => 0.235 - 0.03 * t, { steps: 20, seg: 22 });
    s.blob(leg, black, [side * 0.49, 0.29, 0.8], [0.19, 0.225, 0.11]);
    s.blob(leg, "#ffb0bb", [side * 0.49, 0.25, 0.9], [0.1, 0.085, 0.025]);
    for (const d of [-1, 0, 1]) s.blob(leg, "#ffb0bb", [side * 0.49 + d * 0.085, 0.4 - Math.abs(d) * 0.03, 0.895], [0.034, 0.036, 0.02]);
  });
  s.blob("head", white, [0, 1.52, 0.48], [0.2, 0.145, 0.13]);
  s.blob("head", "#2b2b36", [0, 1.585, 0.6], [0.072, 0.048, 0.04], { taper: -0.35 });
  arm(s, "L", -1, black, black, [[-0.4, 1.08, 0.08], [-0.66, 0.78, 0.3], [-0.32, 0.72, 0.6]], 0.16, 0.13);
  arm(s, "R", 1, black, black, [[0.4, 1.08, 0.08], [0.72, 0.84, 0.3], [0.5, 0.92, 0.62]], 0.16, 0.13);
  // Caña de bambú a medio comer
  const cane = (a: V3, b: V3, r: number) => s.sweep("armR", (t) => ((t * 4 + 0.5) % 1 < 0.09 ? "#4f8f2f" : mix("#8fd05a", "#6fb53f", t)), [a, b], (t) => r * ((t * 4 + 0.5) % 1 < 0.09 ? 1.18 : 1), { steps: 44, seg: 16 });
  const blade = petal([[0, 0], [0.05, 0.1], [0.035, 0.24], [0, 0.34], [-0.035, 0.24], [-0.05, 0.1]]);
  cane([0.52, 0.5, 0.72], [0.38, 1.44, 0.78], 0.055);
  for (const [x, y, r] of [[0.42, 1.3, -1.1], [0.4, 1.36, 0.9], [0.48, 0.86, -1.5]]) s.sheet("armR", (q) => mix("#5fae3c", "#a6e070", q), blade, { at: [x, y, 0.77], rot: [-0.2, 0, r], from: [0, 0.16], rings: 5, seg: 30 });
  // Sombrero de hoja
  s.sheet("hat", (q, _k, u) => mix("#58a83c", "#9bdc6a", Math.abs(u) < 0.012 ? 1 : q * 0.5), petal([[0, -0.34], [0.2, -0.16], [0.24, 0.08], [0.1, 0.28], [0, 0.4], [-0.1, 0.28], [-0.24, 0.08], [-0.2, -0.16]]), { at: [0.05, 2.1, 0.1], rot: [-1.5, 0.05, 0.35], bend: (u, v) => 0.06 - u * u * 1.5 - v * v * 0.6, rings: 10, seg: 50 });
  s.pivot("tail", [0, 0.26, -0.62]);
  s.blob("tail", white, [0, 0.26, -0.68], [0.12, 0.12, 0.11]);
  return { head: host, body: belly, eyes: [0.44, 0.06], mouth: [0, 1.5, 0.615], crown: [0, 2.07, 0.1] };
}

// ── Tigre: rugido tierno ──────────────────────────────────

function tigre(s: Sculpt): Figure {
  const [fur, dark, white, gold] = ["#ff9838", "#33303b", "#fffaf0", "#d9691a"];
  s.pivot("head", [0, 1.34, 0.5]);
  const stripes = saddle(fur, gold, white, 0.42);
  s.sweep("body", (t, n) => stripes(t, n).lerp(new THREE.Color(dark), n.y > -0.28 && (t * 9 + Math.abs(n.x) * 0.35) % 1 < 0.3 && t < 0.86 ? 1 : 0), [[0, 0.92, -0.82], [0, 0.94, -0.44], [0, 0.88, 0], [0, 1.08, 0.38], [0, 1.38, 0.5]], (t) => 0.33 + 0.08 * Math.sin(t * Math.PI), { steps: 120, seg: 48 });
  for (const [y, r, n, len] of [[1.4, 0.34, 21, 0.27], [1.24, 0.33, 11, 0.27]]) mane(s, "body", y > 1.3 ? [white, "#ffe9cf", fur] : [white, "#ffe9cf"], [0, y, 0.46], r, n, len, { down: 0.7, w: 0.12, arc: y > 1.3 ? Math.PI : 1.3 });
  const { host, mouth, crown } = catHead(s, { at: [0, 1.72, 0.56], k: 1.24, main: fur, light: white, nose: "#f2708a", dark: "#4a4352" });
  // Frente rayada, antifaz claro y patillas
  for (const [el, w] of [[0.62, 0.2], [0.86, 0.26], [1.1, 0.24]]) s.patch("head", dark, host, [0, el], [w, 0.052], { lift: 0.03 });
  s.patch("head", dark, host, [0, 0.84], [0.05, 0.34], { lift: 0.032 });
  both((side, tag) => {
    s.patch("head", white, host, [side * 0.44, 0.34], [0.26, 0.17], { roll: -side * 0.2, lift: 0.014 });
    for (const d of [0, 1, 2]) s.patch("head", dark, host, [side * (1.16 + d * 0.06), 0.34 - d * 0.26], [0.24, 0.06], { point: 0, roll: side * (0.3 - d * 0.22), lift: 0.03 });
    roundEar(s, tag, fur, "#fff0dc", [side * 0.43, 2.1, 0.46], 0.18, side, 0.5);
    s.blob(`ear${tag}`, dark, [side * 0.45, 2.2, 0.43], [0.13, 0.075, 0.05], { rot: [0, 0, -side * 0.5] });
    horn(s, "head", "#ffffff", "#ffffff", [[side * 0.085, 1.555, 1.03], [side * 0.088, 1.5, 1.045], [side * 0.085, 1.45, 1.03]], 0.028);
  });
  fourLegs(s, { main: fur, sock: white, x: 0.29, hip: 0.74, front: 0.34, back: -0.62, r: 0.148, from: 0.74, stripe: dark });
  s.pivot("tail", [0, 1.0, -1.06]);
  s.sweep("tail", (t) => (t > 0.9 || (t * 9) % 1 > 0.64 ? dark : fur), [[0, 0.98, -1.02], [0.08, 0.84, -1.34], [0.44, 0.8, -1.46], [0.74, 1.12, -1.34], [0.72, 1.54, -1.2], [0.86, 1.76, -1.14]], () => 0.088, { steps: 110, seg: 18 });
  return { head: host, body: { p: [0, 0.95, 0], r: [0.4, 0.4, 0.75] }, eyes: [0.45, 0.06], mouth, crown };
}

export const PUPS: Record<string, Look> = {
  cachorrito: { main: "#f3c79b", dark: "#a5683d", light: "#fff7ea", ears: "floppy", eye: { color: "#33201a", size: 0.95 }, mouthSize: 0.82, fours: true, seat: 0.1, sculpt: cachorrito },
  perrito_shiba: { main: "#ee9a4d", dark: "#c26a24", light: "#fff6e6", eye: { color: "#33201a", size: 0.86 }, mouthSize: 0.95, fours: true, seat: 0.26, sculpt: shiba },
  gatito_michi: { main: "#c9d0da", dark: "#6f7a8c", light: "#ffffff", eye: { color: "#3fae74", pupil: "slit", size: 0.94, shape: [1, 1.08], tilt: 0.1 }, mouthSize: 0.72, fours: true, seat: 0.3, sculpt: michi },
  corgi: { main: "#f2a955", dark: "#c8752a", light: "#ffffff", eye: { color: "#33201a", size: 0.9 }, mouthSize: 1, fours: true, seat: 0.12, sculpt: corgi },
  gatito_calico: { main: "#fffaf2", dark: "#454152", light: "#fffaf2", eye: { color: "#d98a1f", pupil: "slit", lashes: "#454152", size: 0.94, shape: [1, 1.08] }, mouthSize: 0.74, seat: 0.04, sculpt: calico },
  lobo_nieve: { main: "#8d9bb0", dark: "#4b566b", light: "#ffffff", eye: { color: "#4cc3ff", pupil: "round", size: 0.84, tilt: 0.12 }, mouthSize: 1, fours: true, seat: 0.5, sculpt: husky },
  panda_oso: { main: "#fbfbf8", dark: "#33333f", light: "#ffffff", eye: { color: "#15131c", size: 0.84 }, mouthSize: 0.95, seat: 0.02, sculpt: panda },
  tigre_mini: { main: "#ff9838", dark: "#33303b", light: "#fffaf0", eye: { color: "#f5b82e", pupil: "round", size: 1.0, shape: [1, 1.06], tilt: 0.1 }, mouthSize: 1, fours: true, seat: 0.42, sculpt: tigre },
};
