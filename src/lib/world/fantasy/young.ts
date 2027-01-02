import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import { arm, catHead, ear, fourLegs, fuzz, hopLeg, leafEar, mouseHead, paw, pointEar, strap, tuft, upright } from "../fauna/beast";
import { radii } from "../fauna/birds";
import { batWings, both, gem, horn, leaf, mix, ramp, smooth, star } from "../mythic/kit";
import type { Host, JointName, Sculpt, V3 } from "../sculpt";

/** Fantasía, de bebé a adolescente: brote, estrella, oveja, duende, jerbo, nube, magdalena y genio. */

const cheeks = (s: Sculpt, host: Host, color: string, az = 0.84, el = -0.24) => both((side) => s.patch("head", color, host, [side * az, el], [0.16, 0.095], { lift: 0.03 }));
const front = (host: Host, el = -0.3, out = 1.03): V3 => [0, host.p[1] + host.r[1] * Math.sin(el), host.p[2] + host.r[2] * Math.cos(el) * out];

/** Rayo plano, con luz propia si se pinta en esa capa. */
function bolt(s: Sculpt, joint: JointName, color: string, p: V3, k: number, rot: V3 = [0, 0, 0]) {
  const shape = new THREE.Shape().moveTo(0.08, 0.34).lineTo(-0.13, -0.02).lineTo(-0.01, -0.02).lineTo(-0.08, -0.36).lineTo(0.15, 0.06).lineTo(0.03, 0.06).closePath();
  s.solid(joint, color, new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }).translate(0, 0, -0.03).scale(k, k, k), p, rot);
}

// ── Pipo: bulbo que empieza a brotar ──────────────────────

function pipo(s: Sculpt): Figure {
  s.pivot("head", [0, 0.2, 0]);
  const host: Host = { p: [0, 0.58, 0], r: [0.49, 0.44, 0.46] };
  // Piel de bulbo con vetas que suben hasta el cuello
  s.lathe("head", (t, a) => ramp(t, "#a9dd6a", "#e9ec8c", "#ffe08a", "#ffd166", "#f4ae4e").lerp(new THREE.Color("#e9a13f"), smooth(Math.cos(a * 9 + Math.PI), 0.86, 1) * 0.5 * smooth(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), 0.9, 1.4)), [[0.02, 1.2], [0.075, 1.14], [0.13, 1.04], [0.29, 0.92], [0.45, 0.74], [0.49, 0.56], [0.43, 0.34], [0.27, 0.2], [0.03, 0.15]], { deep: 0.94, steps: 48, seg: 90, fold: (t, a) => 0.022 * Math.cos(a * 9) * Math.sin(t * Math.PI) * smooth(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), 0.9, 1.4) });
  cheeks(s, host, "#ff9b85", 0.78, -0.22);
  both((side, tag) => {
    // Raíces que hacen de pies
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.17, 0.22, 0.05]);
    s.sweep(leg, (t) => mix("#f4ae4e", "#fff0d0", t), [[side * 0.16, 0.24, 0.04], [side * 0.2, 0.1, 0.08], [side * 0.22, 0.06, 0.24]], (t) => 0.1 - 0.03 * t, { steps: 18, seg: 14 });
    for (const [x, z] of [[0.38, 0.14], [0.31, 0.3]]) s.sweep(leg, (t) => mix("#f4ae4e", "#fff0d0", t), [[side * 0.2, 0.09, 0.1], [side * (x - 0.06), 0.045, z - 0.02], [side * x, 0.065, z]], (t) => 0.045 - 0.032 * t, { steps: 12, seg: 10 });
    // Hojas de la base, como manitas abiertas
    leaf(s, "head", "#6fc25a", [side * 0.36, 0.3, 0.16], [side, 0.28, 0.35], [-side * 0.3, 1, 0.5], 0.42, 0.12, { bend: -0.08 });
    leaf(s, "head", "#93d973", [side * 0.3, 0.27, 0.24], [side * 0.8, 0.02, 0.8], [0, 1, 0.3], 0.3, 0.095, { bend: -0.06 });
  });
  // Brote: dos hojas grandes, una tierna y el capullo
  s.pivot("earL", [0, 1.14, 0]).pivot("earR", [0, 1.14, 0]);
  s.sweep("earR", "#6fbf5a", [[0, 1.12, 0], [0.02, 1.28, 0], [0.0, 1.42, 0.02]], () => 0.04, { steps: 14, seg: 12 });
  leaf(s, "earL", "#7ed36a", [-0.01, 1.2, 0], [-1, 0.62, 0.15], [0.35, 1, 0.9], 0.58, 0.17, { bend: -0.16 });
  leaf(s, "earL", "#d6f5b0", [-0.03, 1.215, 0.022], [-1, 0.62, 0.15], [0.35, 1, 0.9], 0.46, 0.018, { bend: -0.13, thick: 0.016 });
  leaf(s, "earR", "#94e27c", [0.02, 1.26, 0], [1, 0.78, 0.1], [-0.4, 1, 0.9], 0.5, 0.155, { bend: -0.14 });
  leaf(s, "earR", "#e2f9c2", [0.04, 1.275, 0.022], [1, 0.78, 0.1], [-0.4, 1, 0.9], 0.4, 0.016, { bend: -0.11, thick: 0.016 });
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    leaf(s, "earR", i % 2 ? "#ff8fb0" : "#ffb0c8", [Math.sin(a) * 0.02, 1.4, 0.02 + Math.cos(a) * 0.02], [Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3], [Math.sin(a), -0.3, Math.cos(a)], 0.24, 0.075, { thick: 0.03, bend: -0.05 });
  }
  // Mariquita y gota de rocío
  s.blob("earR", "#e63946", [0.3, 1.5, 0.07], [0.055, 0.042, 0.06]);
  s.blob("earR", "#2b2230", [0.3, 1.5, 0.125], [0.032, 0.03, 0.026]);
  for (const d of [-1, 1]) s.blob("earR", "#2b2230", [0.3 + d * 0.028, 1.535, 0.08], [0.013, 0.011, 0.013]);
  s.as("gel", () => s.blob("earL", "#a9ecff", [-0.3, 1.44, 0.05], [0.04, 0.05, 0.04], { taper: 0.4 }));
  return { head: host, body: { p: [0, 0.5, 0], r: [0.46, 0.38, 0.44] }, eyes: [0.42, 0.06], mouth: front(host, -0.24), crown: [0, 1.06, 0], hatWidth: 0.72 };
}

// ── Lumi: la estrella es ella ─────────────────────────────

function lumi(s: Sculpt): Figure {
  const [gold, deep, pale] = ["#ffe45e", "#ffb627", "#fffbe0"];
  const host: Host = { p: [0, 0.84, 0.02], r: [0.43, 0.41, 0.34] };
  s.pivot("head", [0, 0.5, 0]);
  s.blob("head", gold, host.p, host.r);
  s.patch("head", pale, host, [0, -0.08], [0.74, 0.58], { lift: 0.018 });
  const spike = (joint: JointName, pts: V3[], r: number) => s.sweep(joint, (t) => mix(gold, deep, smooth(t, 0.45, 1)), pts, (t) => r * (1 - 0.74 * smooth(t, 0, 1)), { steps: 30, seg: 26 });
  spike("head", [[0, 0.98, 0], [0, 1.32, 0], [0.1, 1.64, -0.04]], 0.31);
  both((side, tag) => {
    s.pivot(`arm${tag}`, [side * 0.3, 0.92, 0]);
    spike(`arm${tag}`, [[side * 0.16, 0.92, 0], [side * 0.52, 0.99, 0.02], [side * 0.84, 1.1, 0.04]], 0.27);
    s.pivot(`leg${tag}`, [side * 0.18, 0.56, 0]);
    spike(`leg${tag}`, [[side * 0.13, 0.68, 0], [side * 0.28, 0.36, 0], [side * 0.4, 0.09, 0.04]], 0.27);
    s.as("glow", () => {
      s.blob(`arm${tag}`, "#fff6b8", [side * 0.87, 1.11, 0.04], [0.075, 0.075, 0.075]);
      s.blob(`leg${tag}`, "#fff6b8", [side * 0.42, 0.075, 0.05], [0.075, 0.07, 0.08]);
    });
    for (const [az, el] of [[0.95, 0.02], [0.84, 0.16], [1.06, 0.16]]) s.patch("head", deep, host, [side * az, el], [0.035, 0.035], { lift: 0.03 });
  });
  s.as("glow", () => s.blob("head", "#fff6b8", [0.11, 1.66, -0.04], [0.08, 0.08, 0.08]));
  cheeks(s, host, "#ff8cb8", 0.72, -0.24);
  // Estela de cometa: tres cintas de luz
  s.pivot("tail", [0, 0.82, -0.24]).pivot("flow", [0.5, 1.02, -0.6]);
  for (const [d, a, b] of [[0.17, "#ffd93b", "#ff9a5c"], [0, "#ff9ac4", "#ff6fae"], [-0.17, "#a7a0ff", "#74c0fc"]] as const) {
    s.sweep("tail", (t) => mix(gold, a, t), [[0, 0.84 + d * 0.4, -0.22], [0.24, 0.88 + d, -0.5], [0.52, 1.04 + d, -0.6]], (t) => 0.08 + 0.015 * t, { steps: 18, seg: 12 });
    s.sweep("flow", (t) => mix(a, b, t), [[0.48, 1.02 + d, -0.59], [0.78, 1.26 + d, -0.6], [1.02 + d * 0.3, 1.58 + d * 0.7, -0.52]], (t) => 0.095 * (1 - t * 0.9), { steps: 20, seg: 12 });
    s.as("glow", () => star(s, "flow", b, [1.04 + d * 0.5, 1.68 + d * 0.9, -0.5], 0.06, [0, 0, d * 2]));
  }
  s.pivot("orbit", [0, 0.8, 0]);
  s.as("glow", () => {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      star(s, "orbit", i % 2 ? "#ffffff" : "#fff0a0", [Math.sin(a) * 0.98, 0.7 + Math.sin(a * 2) * 0.16, Math.cos(a) * 0.98], i % 2 ? 0.035 : 0.055, [0, a, 0]);
    }
  });
  return { head: host, body: { p: [0, 0.74, 0], r: [0.44, 0.42, 0.34] }, eyes: [0.38, 0.1], mouth: front(host, -0.2, 1.05), crown: [0.03, 1.36, -0.01], hatWidth: 0.5 };
}

// ── Moko: oveja de nube ───────────────────────────────────

function moko(s: Sculpt): Figure {
  const [mint, soft, white, teal, face] = ["#8fe0c6", "#b9f1df", "#f2fffa", "#3f9d86", "#fff6e6"];
  s.pivot("head", [0, 0.92, 0.3]);
  fuzz(s, "body", [mint, soft, mint, white], [0, 0.66, -0.12], [0.44, 0.36, 0.5], 40, 0.42);
  fourLegs(s, { main: teal, sock: "#2f7f6c", x: 0.22, hip: 0.44, front: 0.16, back: -0.38, r: 0.088, from: 0.6 });
  const host: Host = { p: [0, 1.02, 0.42], r: [0.335, 0.33, 0.31] };
  s.blob("head", face, host.p, host.r, { taper: 0.08 });
  s.blob("head", "#ffffff", [0, 0.9, 0.62], [0.17, 0.12, 0.14]);
  s.blob("head", "#ff9bb5", [0, 0.955, 0.75], [0.048, 0.032, 0.028], { taper: -0.5 });
  cheeks(s, host, "#ffb0c4", 0.86, -0.18);
  // Tupé de lana y cuernos en caracol
  fuzz(s, "head", [soft, mint, white], [0, 1.3, 0.3], [0.3, 0.17, 0.24], 20, 0.72);
  both((side, tag) => {
    const spiral = Array.from({ length: 11 }, (_, i): V3 => {
      const a = i * 0.62;
      const r = 0.155 * (1 - i * 0.068);
      return [side * (0.33 + i * 0.016), 1.16 + Math.cos(a) * r, 0.26 - Math.sin(a) * r];
    });
    horn(s, "head", "#ffd98a", "#fff3cf", spiral, 0.072, 9);
    ear(s, tag, teal, "#ffb7c8", [[side * 0.3, 1.02, 0.34], [side * 0.48, 0.95, 0.36], [side * 0.62, 0.8, 0.4]], leafEar(0.105), { flat: 0.45 });
  });
  s.pivot("tail", [0, 0.78, -0.56]);
  fuzz(s, "tail", [white, soft], [0, 0.82, -0.68], [0.14, 0.13, 0.13], 12, 0.55);
  // Arcoíris que nace y muere en la lana
  [["#ff7b7b", 0.5], ["#ffb35c", 0.445], ["#ffe27a", 0.39], ["#8ce99a", 0.335], ["#74c0fc", 0.28]].forEach(([c, r]) => s.solid("body", c as string, new THREE.TorusGeometry(r as number, 0.032, 10, 40, Math.PI), [0, 0.98, -0.3], [-0.12, 0, 0]));
  both((side) => fuzz(s, "body", ["#ffffff", white], [side * 0.4, 1.0, -0.29], [0.15, 0.1, 0.12], 10, 0.62));
  // Siempre masticando: trébol en la boca
  s.sweep("head", "#5fae4e", [[0.05, 0.855, 0.75], [0.2, 0.84, 0.82], [0.32, 0.9, 0.8]], () => 0.014, { steps: 14, seg: 8 });
  for (let i = 0; i < 4; i += 1) {
    const a = i * 1.57 + 0.4;
    s.blob("head", "#7ed36a", [0.34 + Math.cos(a) * 0.055, 0.92 + Math.sin(a) * 0.055, 0.81], [0.05, 0.05, 0.016]);
  }
  return { head: host, body: { p: [0, 0.66, -0.1], r: [0.5, 0.42, 0.56] }, eyes: [0.56, 0.1], mouth: [0, 0.875, 0.765], crown: [0, 1.5, 0.3], hatWidth: 0.64 };
}

// ── Grum: duende cascarrabias ─────────────────────────────

function grum(s: Sculpt): Figure {
  const [fur, dark, pale] = ["#a987f0", "#5f45a8", "#e6dcff"];
  s.pivot("head", [0, 0.74, 0.02]);
  s.sweep("body", upright(fur, dark, pale, 0.45), [[0, 0.2, -0.05], [0, 0.44, -0.06], [0, 0.68, 0], [0, 0.86, 0.06]], radii(0.24, 0.31, 0.27, 0.2), { seg: 28 });
  const host: Host = { p: [0, 1.0, 0.1], r: [0.48, 0.32, 0.38] };
  s.blob("head", fur, host.p, host.r, { square: 2.2 });
  // Mandíbula prognata con colmillos hacia arriba
  s.blob("head", mix(fur, pale, 0.35).getStyle(), [0, 0.79, 0.2], [0.35, 0.145, 0.33], { square: 2.4 });
  both((side, tag) => {
    s.blob("head", "#fffbe8", [side * 0.145, 0.865, 0.515], [0.034, 0.06, 0.03], { taper: 0.75, rot: [0, 0, -side * 0.15] });
    // Entrecejo de piedra
    s.patch("head", dark, host, [side * 0.34, 0.58], [0.36, 0.1], { roll: side * 0.34, lift: 0.15 });
    ear(s, tag, fur, "#ff8fb0", [[side * 0.38, 1.06, 0.04], [side * 0.7, 1.16, -0.02], [side * 1.04, 1.36, -0.08]], pointEar(0.19), { flat: 0.4, tip: dark });
    for (const t of [0, 1]) tuft(s, "head", fur, [side * 0.44, 0.9 - t * 0.09, 0.12], [side, -0.5 - t * 0.3, 0.1], 0.2, 0.07);
    // Brazos largos: arrastra los nudillos
    arm(s, tag, side, fur, dark, [[side * 0.24, 0.66, 0.02], [side * 0.56, 0.5, 0.0], [side * 0.5, 0.17, 0.2]], 0.082, 0.115);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.17, 0.26, 0]);
    s.blob(leg, fur, [side * 0.17, 0.22, 0], [0.13, 0.15, 0.15]);
    paw(s, leg, dark, [side * 0.18, 0, 0.04], 0.12);
  });
  s.blob("head", "#ff7aa2", [0, 0.965, 0.485], [0.055, 0.038, 0.04]);
  cheeks(s, host, "#ff7aa2", 0.9, -0.2);
  // Un cuerno entero y otro roto con venda; cresta despeinada
  horn(s, "head", "#ffe9b8", "#e0a63a", [[0.25, 1.24, 0.1], [0.36, 1.42, 0.08], [0.32, 1.62, 0.02]], 0.085, 4);
  horn(s, "head", "#ffe9b8", "#ffe9b8", [[-0.25, 1.22, 0.1], [-0.35, 1.4, 0.08], [-0.37, 1.5, 0.07]], 0.088);
  strap(s, "head", "#ffffff", [-0.315, 1.33, 0.09], 0.068, 0.045, 1, [0, 0, 0.5]);
  for (let i = 0; i < 6; i += 1) tuft(s, "hat", i % 2 ? dark : "#7e62c7", [(i % 2 ? 1 : -1) * 0.03, 1.3 - i * 0.035, 0.24 - i * 0.1], [(i % 2 ? 0.45 : -0.45), 1, 0.35 - i * 0.24], 0.34 - Math.abs(i - 2) * 0.03, 0.08);
  // Tirita en la mejilla
  s.patch("head", "#ffd9b0", host, [-0.62, -0.36], [0.17, 0.05], { roll: 0.5, lift: 0.06 });
  s.patch("head", "#ffd9b0", host, [-0.62, -0.36], [0.17, 0.05], { roll: -0.9, lift: 0.07 });
  batWings(s, { at: [0.1, 0.72, -0.24], size: 0.5, bone: dark, inner: "#ff7aa2", outer: "#c86be0", claw: "#ffe9b8", rise: 1.1 });
  s.pivot("tail", [0, 0.34, -0.3]);
  s.sweep("tail", (t) => mix(fur, dark, t), [[0, 0.34, -0.26], [0.26, 0.18, -0.52], [0.66, 0.26, -0.5], [0.82, 0.6, -0.42]], (t) => 0.065 - 0.035 * t, { steps: 30, seg: 12 });
  s.blob("tail", "#ff5c8a", [0.84, 0.74, -0.41], [0.14, 0.15, 0.045], { taper: 0.92 });
  return { head: host, body: { p: [0, 0.5, 0], r: [0.34, 0.34, 0.3] }, eyes: [0.46, 0.24], mouth: [0, 0.825, 0.535], crown: [0, 1.31, 0.08], hatWidth: 0.8 };
}

// ── Chispa: jerbo eléctrico ───────────────────────────────

function chispa(s: Sculpt): Figure {
  const [coat, dark, cream, volt] = ["#ffb03b", "#e06a12", "#fff3d6", "#ffe03b"];
  s.pivot("head", [0, 1.1, 0.12]);
  s.sweep("body", upright(coat, dark, cream, 0.42), [[0, 0.44, -0.3], [0, 0.56, -0.12], [0, 0.84, 0.05], [0, 1.16, 0.12]], radii(0.19, 0.29, 0.24, 0.15), { steps: 40, seg: 28 });
  const { host, mouth, crown } = mouseHead(s, { at: [0, 1.38, 0.16], k: 1.06, main: coat, light: cream, nose: "#d9432f", long: 0.72, wide: 1.06, dark: "#7a3d12", blush: "#ff5c6c" });
  both((side, tag) => {
    ear(s, tag, coat, "#ffd9b0", [[side * 0.2, 1.62, 0.08], [side * 0.36, 1.94, 0.0], [side * 0.56, 2.24, -0.06]], (t) => 0.2 * radii(0.5, 0.95, 1, 0.8, 0.14)(t), { flat: 0.34, tip: dark });
    // Rayas de velocidad en las mejillas
    for (const el of [-0.02, 0.16]) s.patch("head", dark, host, [side * 1.18, el], [0.15, 0.036], { lift: 0.03, point: 0.8, roll: side * 0.15 });
    arm(s, tag, side, coat, cream, [[side * 0.17, 0.98, 0.14], [side * 0.34, 0.84, 0.22], [side * 0.25, 0.78, 0.4]], 0.05, 0.062);
    strap(s, `arm${tag}`, "#ff4d5e", [side * 0.28, 0.8, 0.35], 0.05, 0.028, 1, [1.1, 0, 0]);
    hopLeg(s, side, tag, coat, cream, 0.22, 0.56, -0.12, 0.108, 2.2, "#ff9f8a");
    // Centella en el muslo
    s.as("glow", () => bolt(s, `leg${tag}`, volt, [side * 0.385, 0.52, -0.06], 0.42, [0, side * 1.35, 0]));
  });
  // Crin erizada por la corriente
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    const sway = (i % 2 ? 1 : -1) * 0.05;
    tuft(s, i < 4 ? "hat" : "body", i % 2 ? volt : dark, i < 4 ? [sway, 1.7 - t * 0.12, 0.26 - t * 0.7] : [sway, 1.42 - t * 0.8, -0.0 - t * 0.34], [sway * 7, i < 4 ? 1 : 0.55, i < 4 ? 0.35 - t * 2 : -1], 0.34, 0.07);
  }
  // Pañuelo de corredor
  strap(s, "body", "#ff4d5e", [0, 1.1, 0.1], 0.185, 0.055);
  s.attach("flow", "body").pivot("flow", [0.04, 1.12, -0.06]);
  for (const d of [0, 1]) s.sweep("flow", (t) => mix("#ff4d5e", "#b31f3a", t), [[0.04, 1.12, -0.06], [0.2 + d * 0.06, 1.14 - d * 0.08, -0.26], [0.36 + d * 0.1, 1.04 - d * 0.14, -0.36], [0.56 + d * 0.04, 1.1 - d * 0.2, -0.44]], (t) => 0.035 + 0.03 * t, { steps: 24, seg: 10, flat: 0.45 });
  // Cola finísima rematada en relámpago
  s.pivot("tail", [0, 0.46, -0.44]);
  s.sweep("tail", (t) => mix(coat, dark, smooth(t, 0.4, 1)), [[0, 0.46, -0.4], [-0.16, 0.3, -0.78], [-0.56, 0.44, -0.86], [-0.74, 0.9, -0.7], [-0.72, 1.24, -0.62]], (t) => 0.062 - 0.03 * t, { steps: 44, seg: 12 });
  s.as("glow", () => {
    bolt(s, "tail", volt, [-0.74, 1.56, -0.58], 1.15, [0, 0, 0.18]);
    bolt(s, "tail", "#fffbd0", [-0.735, 1.56, -0.53], 0.62, [0, 0, 0.18]);
  });
  s.pivot("orbit", [0, 0.9, 0]);
  s.as("glow", () => {
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.6;
      bolt(s, "orbit", i % 2 ? "#fff6a8" : volt, [Math.sin(a) * 0.86, 0.56 + (i % 2) * 0.3, Math.cos(a) * 0.86], 0.24, [0, a, 0.3]);
    }
  });
  return { head: host, body: { p: [0, 0.72, 0], r: [0.3, 0.4, 0.34] }, eyes: [0.56, 0.1], mouth, crown };
}

// ── Nubea: un cúmulo con lluvia de cristal ────────────────

function nubea(s: Sculpt): Figure {
  const [blue, soft, white, shade] = ["#a9ddf7", "#d5f0fd", "#ffffff", "#7dbce2"];
  const host: Host = { p: [0, 1.14, 0.1], r: [0.5, 0.38, 0.4] };
  s.pivot("head", [0, 0.82, 0]);
  s.blob("head", white, host.p, host.r);
  // Cúmulos: la base azulada y las torres blancas
  for (const [x, y, z, r, c] of [[-0.48, 1.08, -0.04, 0.27, soft], [0.48, 1.08, -0.04, 0.27, soft], [-0.68, 0.98, -0.06, 0.17, blue], [0.69, 0.99, -0.06, 0.18, blue], [-0.36, 1.38, -0.06, 0.27, white], [0.36, 1.4, -0.06, 0.25, white], [0.0, 1.56, -0.06, 0.3, white], [-0.16, 1.5, 0.12, 0.17, white], [0.2, 1.47, 0.13, 0.15, white], [0, 1.26, -0.34, 0.36, soft], [-0.34, 1.1, -0.32, 0.27, blue], [0.34, 1.1, -0.32, 0.27, blue]] as const) s.blob("head", c, [x, y, z], [r, r * 0.94, r]);
  for (let i = 0; i < 13; i += 1) {
    const a = (i / 13) * Math.PI * 2;
    s.blob("body", i % 2 ? shade : blue, [Math.sin(a) * 0.5, 0.86 + (i % 2) * 0.03, -0.04 + Math.cos(a) * 0.32], [0.19, 0.14, 0.17]);
  }
  s.blob("body", shade, [0, 0.86, -0.04], [0.52, 0.13, 0.34]);
  cheeks(s, host, "#ffb3c6", 0.74, -0.24);
  // Rizo de viento en la frente
  s.sweep("head", (t) => mix(soft, shade, t), Array.from({ length: 12 }, (_, i): V3 => {
    const a = -1.2 + i * 0.55;
    const r = 0.02 + (11 - i) * 0.011;
    return [0.02 + Math.cos(a) * r, 1.5 + Math.sin(a) * r, 0.33 - i * 0.002];
  }), (t) => 0.026 * (1 - 0.5 * t), { steps: 50, seg: 10 });
  // El sol, tímido, detrás
  s.as("glow", () => {
    s.blob("hat", "#ffd86b", [0.46, 1.72, -0.3], [0.25, 0.25, 0.12]);
    for (let i = 0; i < 11; i += 1) {
      const a = (i / 11) * Math.PI * 2;
      s.blob("hat", i % 2 ? "#ffe9a0" : "#ffc34d", [0.46 + Math.sin(a) * 0.36, 1.72 + Math.cos(a) * 0.36, -0.32], [0.035, 0.085, 0.02], { rot: [0, 0, -a], taper: 0.7 });
    }
  });
  both((side, tag) => {
    // Manos de bruma
    const joint = `arm${tag}` as const;
    s.pivot(joint, [side * 0.62, 0.98, 0.06]);
    s.sweep(joint, (t) => mix(blue, white, t), [[side * 0.58, 0.96, 0.06], [side * 0.82, 0.82, 0.16], [side * 0.98, 0.92, 0.26]], (t) => 0.085 + 0.02 * t, { steps: 18, seg: 14 });
    fuzz(s, joint, [white, soft], [side * 1.0, 0.95, 0.28], [0.1, 0.09, 0.09], 9, 0.6);
  });
  // Cortina de lluvia en dos planos que se mecen a destiempo
  s.pivot("tail", [0, 0.8, -0.08]).pivot("flow", [0, 0.8, 0.12]);
  for (let i = 0; i < 11; i += 1) {
    const x = -0.45 + i * 0.09;
    const joint = i % 2 ? "flow" : "tail";
    const z = i % 2 ? 0.12 : -0.08;
    const end = 0.5 - Math.cos(x * 3.1) * 0.3 + (i % 3) * 0.05;
    s.as("gel", () => s.sweep(joint, (t) => mix("#bfe9ff", "#4aa8e8", t), [[x, 0.82, z], [x + 0.015, (0.82 + end) / 2, z], [x, end, z]], () => 0.014, { steps: 10, seg: 8 }));
    s.as("glow", () => gem(s, joint, i % 3 ? "#8fe0ff" : "#ffffff", [x, end - 0.03, z], [0.034, 0.06, 0.034]));
  }
  return { head: host, body: { p: [0, 0.92, 0], r: [0.66, 0.3, 0.42] }, eyes: [0.42, 0.04], mouth: front(host, -0.26), crown: [0, 1.78, -0.04], hatWidth: 0.66 };
}

// ── Bubu: magdalena catadora ──────────────────────────────

function bubu(s: Sculpt): Figure {
  const [pink, rose, cream, choco] = ["#ff9fcb", "#e8609f", "#fff3f8", "#8a4b2f"];
  s.pivot("head", [0, 0.92, 0]);
  // Cápsula plisada
  s.lathe("body", (_t, a) => (Math.cos(a * 20) > 0 ? "#ffd23f" : "#fff3c4"), [[0.47, 1.0], [0.5, 0.96], [0.44, 0.64], [0.36, 0.3], [0.3, 0.24], [0.02, 0.24]], { seg: 160, steps: 24, fold: (t, a) => 0.045 * Math.cos(a * 20) * (1 - smooth(t, 0.75, 0.95)) });
  s.blob("body", choco, [0, 0.96, 0], [0.5, 0.14, 0.5]);
  const host: Host = { p: [0, 1.2, 0], r: [0.53, 0.34, 0.5] };
  s.blob("head", pink, host.p, host.r, { square: 2.3 });
  // Glaseado que gotea sobre la cápsula
  for (let i = 0; i < 15; i += 1) {
    const a = (i / 15) * Math.PI * 2 + 0.2;
    const d = 0.1 + ((i * 7) % 5) * 0.022;
    s.blob("head", pink, [Math.sin(a) * 0.47, 1.0 - d * 0.35, Math.cos(a) * 0.45], [0.1, d, 0.085]);
  }
  // Remolino de nata en espiral
  s.lathe("head", (t, a) => mix(cream, pink, 0.5 + 0.5 * Math.sin(a * 5 - t * 10)), [[0.015, 1.98], [0.09, 1.88], [0.2, 1.74], [0.31, 1.6], [0.41, 1.47], [0.44, 1.38], [0.3, 1.34]], { seg: 110, steps: 40, fold: (t, a) => 0.1 * Math.sin(a * 5 - t * 10) });
  cheeks(s, host, "#ff5fa2", 0.74, -0.14);
  // Cereza con rabito, barquillo y grageas
  s.blob("hat", "#e0233f", [0, 2.0, 0], [0.115, 0.108, 0.115]);
  s.blob("hat", "#ffffff", [-0.04, 2.045, 0.085], [0.024, 0.018, 0.012]);
  s.sweep("hat", "#5a7d32", [[0, 2.08, 0], [0.05, 2.22, 0], [0.16, 2.3, 0]], () => 0.014, { steps: 12, seg: 8 });
  leaf(s, "hat", "#7ed36a", [0.15, 2.29, 0], [1, 0.1, 0.2], [0, 1, 0.5], 0.18, 0.05);
  s.solid("head", "#e2a457", new THREE.CylinderGeometry(0.058, 0.058, 0.5, 20), [-0.28, 1.78, -0.1], [0, 0, 0.42]);
  for (let i = 0; i < 4; i += 1) s.solid("head", choco, new THREE.TorusGeometry(0.06, 0.011, 8, 20), [-0.23 - i * 0.045, 1.67 + i * 0.1, -0.1], [Math.PI / 2, -0.42, 0]);
  const sprinkle = ["#ffd23f", "#74c0fc", "#8ce99a", "#ff6b6b", "#b197fc"];
  for (let i = 0; i < 22; i += 1) {
    const a = i * 2.4;
    const t = 0.18 + (i / 22) * 0.72;
    const r = 0.06 + t * 0.41;
    s.blob("head", sprinkle[i % 5], [Math.sin(a) * r, 1.94 - t * 0.56, Math.cos(a) * r], [0.016, 0.044, 0.016], { rot: [a, 0, a * 2], square: 3 });
  }
  both((side, tag) => {
    // Orejas de macaron
    const joint = `ear${tag}` as const;
    s.pivot(joint, [side * 0.4, 1.4, 0]);
    for (const [dz, c, h] of [[0.045, "#ffc4e0", 0.05], [0, cream, 0.03], [-0.045, "#ffc4e0", 0.05]] as const) s.blob(joint, c, [side * 0.5, 1.52, dz], [0.165 - (h < 0.04 ? 0.012 : 0), 0.165 - (h < 0.04 ? 0.012 : 0), h], { square: 2.4 });
    // Brazos de bastón de caramelo y manos de nube dulce
    const a = `arm${tag}` as const;
    const pts: V3[] = side < 0 ? [[-0.42, 0.82, 0.06], [-0.66, 0.72, 0.14], [-0.74, 0.88, 0.28]] : [[0.42, 0.82, 0.06], [0.68, 0.74, 0.14], [0.78, 0.9, 0.24]];
    s.pivot(a, pts[0]);
    s.sweep(a, (t) => ((t * 6) % 1 < 0.45 ? "#ff5c6c" : "#ffffff"), pts, () => 0.055, { steps: 60, seg: 14 });
    s.blob(a, cream, [pts[2][0], pts[2][1] + 0.03, pts[2][2]], [0.1, 0.1, 0.095], { square: 2.8 });
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.17, 0.3, 0]);
    s.sweep(leg, rose, [[side * 0.17, 0.32, 0], [side * 0.18, 0.12, 0.01]], () => 0.095, { steps: 10, seg: 16 });
    s.blob(leg, rose, [side * 0.19, 0.085, 0.08], [0.13, 0.085, 0.18]);
  });
  // Cucharilla de catador
  s.sweep("armR", "#dfe6f2", [[0.8, 0.8, 0.27], [0.82, 1.1, 0.28], [0.84, 1.34, 0.28]], () => 0.02, { steps: 10, seg: 10 });
  s.blob("armR", "#dfe6f2", [0.85, 1.44, 0.28], [0.08, 0.115, 0.03]);
  s.blob("armR", "#ffb7d9", [0.85, 1.47, 0.31], [0.07, 0.085, 0.05]);
  return { head: host, body: { p: [0, 0.62, 0], r: [0.48, 0.38, 0.48] }, eyes: [0.42, 0.06], mouth: front(host, -0.3), crown: [0, 1.9, 0], hatWidth: 0.46 };
}

// ── Umbra: gata genio con sombrero de aprendiz ────────────

function umbra(s: Sculpt): Figure {
  const [fur, night, pale, cyan] = ["#5b63b8", "#2b2f66", "#aab2f2", "#8ef6e4"];
  s.pivot("head", [0, 1.14, 0.06]);
  // Sin patas: el cuerpo se deshace en humo
  s.sweep("body", (t, n) => mix(fur, night, smooth(-n.z, 0, 1) * 0.5).lerp(new THREE.Color(pale), smooth(n.z, 0.55, 0.7) * (1 - smooth(t, 0.3, 0.5))).lerp(new THREE.Color(cyan), smooth(t, 0.68, 1)), [[0, 1.26, 0.08], [0, 1.02, 0.04], [0.04, 0.78, 0.02], [-0.02, 0.56, -0.02], [-0.16, 0.36, -0.06], [0.0, 0.18, -0.08], [0.3, 0.2, -0.1], [0.46, 0.42, -0.1], [0.34, 0.56, -0.1]], radii(0.15, 0.24, 0.27, 0.24, 0.18, 0.13, 0.085, 0.045, 0.015), { steps: 76, seg: 26 });
  const { host, mouth, crown } = catHead(s, { at: [0, 1.44, 0.12], k: 0.98, main: fur, light: pale, nose: cyan, dark: "#c6ceff", blush: cyan });
  both((side, tag) => {
    ear(s, tag, fur, cyan, [[side * 0.28, 1.6, 0.1], [side * 0.4, 1.82, 0.08], [side * 0.47, 2.02, 0.08]], pointEar(0.15), { flat: 0.5 });
    s.patch("head", night, host, [side * 1.1, 0.1], [0.2, 0.04], { point: 0.8, lift: 0.02 });
    s.patch("head", night, host, [side * 1.1, -0.08], [0.16, 0.035], { point: 0.8, lift: 0.02 });
    // Mangas anchas de mago
    const joint = `arm${tag}` as const;
    const hand: V3 = side < 0 ? [-0.52, 0.84, 0.3] : [0.56, 1.06, 0.26];
    s.pivot(joint, [side * 0.2, 1.1, 0.04]);
    s.sweep(joint, (t) => (t > 0.86 ? cyan : mix(night, "#434a9c", t)), [[side * 0.18, 1.1, 0.04], [side * 0.4, side < 0 ? 0.88 : 0.94, 0.14], [hand[0] * 0.96, hand[1] - 0.02, hand[2] - 0.03]], (t) => 0.08 + 0.075 * t, { steps: 26, seg: 18 });
    s.blob(joint, fur, hand, [0.085, 0.085, 0.085]);
    for (const d of [-0.6, 0, 0.6]) s.blob(joint, pale, [hand[0] + d * 0.075, hand[1] + 0.035, hand[2] + 0.06], [0.03, 0.035, 0.03]);
  });
  // Capa estrellada, con forro turquesa y bajo en jirones
  const cape = new THREE.Shape().moveTo(-0.2, 0.04).lineTo(0.2, 0.04).quadraticCurveTo(0.4, -0.3, 0.6, -0.72);
  for (let i = 0; i < 6; i += 1) cape.lineTo(0.5 - i * 0.2, i % 2 ? -0.86 : -0.68).lineTo(0.4 - i * 0.2, i % 2 ? -0.7 : -0.9);
  cape.lineTo(-0.6, -0.72).quadraticCurveTo(-0.4, -0.3, -0.2, 0.04).closePath();
  const hang = (u: number, v: number) => u * u * 0.75 + v * 0.22;
  s.sheet("body", night, cape, { at: [0, 1.2, -0.17], from: [0, -0.4], bend: hang, thick: 0.02, seg: 130 });
  s.sheet("body", "#3fb8ab", cape, { at: [0, 1.2, -0.13], from: [0, -0.4], bend: hang, thick: 0.012, seg: 130 });
  s.as("glow", () => {
    for (const [u, v, r] of [[0, -0.2, 0.06], [-0.18, -0.38, 0.045], [0.2, -0.42, 0.05], [0.02, -0.56, 0.04], [-0.34, -0.6, 0.05], [0.38, -0.62, 0.04]]) star(s, "body", "#ffe07a", [u, 1.2 + v, -0.2 + hang(u, v)], r, [0, Math.PI, 0]);
  });
  strap(s, "body", night, [0, 1.19, 0.06], 0.2, 0.06);
  s.as("glow", () => gem(s, "body", cyan, [0, 1.13, 0.27], [0.055, 0.075, 0.035]));
  // Sombrero de pico caído
  s.lathe("hat", (t) => (t > 0.3 && t < 0.62 ? "#373c80" : night), [[0.2, 0.05], [0.3, 0.02], [0.52, 0.02], [0.55, 0], [0.5, -0.025], [0.2, -0.02]], { at: [0, 1.74, 0.08], rot: [-0.1, 0, -0.06], deep: 0.92, drop: (t, a) => 0.05 * Math.sin(a * 2 + 0.6) * smooth(t, 0.1, 0.4) });
  s.sweep("hat", (t) => (t < 0.15 ? cyan : mix(night, "#434a9c", t)), [[0, 1.72, 0.08], [0.02, 1.96, 0.06], [0.1, 2.2, 0.0], [0.3, 2.3, -0.04], [0.46, 2.2, -0.02]], (t) => 0.27 * (1 - t) ** 0.85 + 0.018, { steps: 44, seg: 26 });
  s.as("glow", () => {
    star(s, "hat", "#ffe07a", [0.48, 2.13, -0.01], 0.075);
    star(s, "hat", "#ffe07a", [-0.04, 1.96, 0.27], 0.06, [-0.3, -0.1, 0.2]);
  });
  // Bastón con luna; libro y estrellas que giran a su alrededor
  s.sweep("armR", "#8a5b3a", [[0.58, 0.54, 0.3], [0.58, 1.06, 0.3], [0.56, 1.44, 0.3]], () => 0.024, { steps: 14, seg: 10 });
  s.as("glow", () => {
    const moon = new THREE.Shape().absarc(0, 0, 0.17, 0.7, Math.PI * 2 - 0.7, false).quadraticCurveTo(-0.05, 0, Math.cos(0.7) * 0.17, Math.sin(0.7) * 0.17);
    s.solid("armR", "#fff0b0", new THREE.ExtrudeGeometry(moon, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), [0.57, 1.6, 0.28], [0, 0, 0.5]);
  });
  s.pivot("orbit", [0, 0.9, 0]);
  both((side) => {
    s.blob("orbit", "#7b3fa0", [side * 0.1, 0.86, 0.93], [0.11, 0.012, 0.085], { rot: [0, 0, side * 0.3], square: 6 });
    s.blob("orbit", "#fff6df", [side * 0.095, 0.885, 0.93], [0.095, 0.014, 0.072], { rot: [0, 0, side * 0.3], square: 6 });
  });
  s.as("glow", () => {
    for (let i = 1; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      star(s, "orbit", i % 2 ? cyan : "#ffe07a", [Math.sin(a) * 0.92, 0.9 + (i % 2) * 0.25, Math.cos(a) * 0.92], 0.05, [0, a, 0]);
    }
  });
  return { head: host, body: { p: [0, 0.9, 0], r: [0.3, 0.42, 0.3] }, eyes: [0.46, 0.08], mouth, crown };
}

export const YOUNG: Record<string, Look> = {
  pipo: { main: "#ffdb75", dark: "#f2b84b", light: "#fff3cf", eye: { color: "#33230f", size: 0.92 }, mouthSize: 0.9, sculpt: pipo },
  lumi: { main: "#ffe45e", dark: "#f5b921", light: "#fffbe0", eye: { color: "#3a2208", size: 0.96 }, seat: 0.1, sculpt: lumi },
  moko: { main: "#8fe0c6", dark: "#4fb399", light: "#ffffff", eye: { color: "#274a42", size: 0.78 }, mouthSize: 0.75, fours: true, seat: 0.22, sculpt: moko },
  grum: { main: "#a987f0", dark: "#6b4fb8", light: "#e6dcff", eye: { color: "#ffd23f", pupil: "slit", size: 0.8, tilt: 0.3 }, mouthSize: 1.25, seat: 0.12, sculpt: grum },
  chispa: { main: "#ffb03b", dark: "#f27a1a", light: "#fff3d6", eye: { color: "#3b1d12", size: 0.94, tilt: 0.12 }, mouthSize: 0.72, seat: 0.1, sculpt: chispa },
  nubea: { main: "#a9ddf7", dark: "#6fb4dc", light: "#ffffff", eye: { color: "#2b6ea0", pupil: "round", size: 0.9, lashes: "#3f7fb0" }, mouthSize: 0.85, seat: 0.1, sculpt: nubea },
  bubu: { main: "#ff9fcb", dark: "#e0609f", light: "#fff0f7", eye: { color: "#4a1830", size: 0.94 }, seat: 0.14, sculpt: bubu },
  umbra: { main: "#5b63b8", dark: "#343b82", light: "#c6ceff", eye: { color: "#8ef6e4", pupil: "slit", size: 1, tilt: 0.14 }, lips: "#232659", mouthSize: 0.9, seat: 0.1, sculpt: umbra },
};
