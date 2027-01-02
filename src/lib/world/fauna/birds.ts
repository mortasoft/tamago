import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, JointName, Sculpt, V3 } from "../sculpt";
import { both, featherWings, mix, petal, ramp, shift, smooth } from "../mythic/kit";
import { bandana, coatOver, fuzz, mane, strap, tuft } from "./beast";

/** Aves: lomo horizontal, cuello, alas plegadas por capas y una cola distinta para cada una. */

/** Radio suave que pasa por cada valor, repartidos a lo largo del trazo. */
export const radii = (...r: number[]) => (t: number) => {
  const x = Math.min(0.9999, Math.max(0, t)) * (r.length - 1);
  const i = Math.floor(x);
  return r[i] + (r[i + 1] - r[i]) * smooth(x - i, 0, 1);
};

/** Ala plegada sobre el costado: hombro y tres órdenes de plumas hacia la cola. */
export function foldedWing(s: Sculpt, [x, y, z]: V3, k: number, [covert, mid, tip]: [string, string, string], drop = 0.3) {
  both((side, tag) => {
    const joint = `arm${tag}` as const;
    s.pivot(joint, [side * x * 0.92, y + 0.08 * k, z + 0.1 * k]);
    s.blob(joint, covert, [side * x, y, z], [0.085 * k, 0.19 * k, 0.27 * k], { rot: [0.35, side * 0.12, 0] });
    for (const [color, n, len, lift, back] of [[tip, 6, 0.5, 0.015, 0.1], [mid, 5, 0.36, 0.045, 0.04], [covert, 4, 0.24, 0.07, -0.03]] as const)
      for (let i = 0; i < n; i += 1) {
        const u = i / (n - 1);
        tuft(s, joint, i % 2 ? mix(color, "#ffffff", 0.14).getStyle() : color, [side * (x + lift * k), y + (0.1 - u * 0.22) * k, z - (back + 0.03 * (1 - u)) * k], [side * 0.06, -drop - u * 0.35, -1], len * k * (1 - u * 0.3), 0.034 * k, { flat: 2.1 });
      }
  });
}

/** Pata de ave: muslo emplumado dentro del cuerpo, caña fina y dedos con uña. */
export function birdLeg(s: Sculpt, color: string, thigh: string, [x, hip, z]: V3, r: number, { web = false, claw = "#5c4630", spur }: { web?: boolean; claw?: string; spur?: string } = {}) {
  both((side, tag) => {
    const joint = `leg${tag}` as const;
    s.pivot(joint, [side * x, hip, z]);
    s.blob(joint, thigh, [side * x, hip - r * 0.3, z], [r * 2.3, Math.max(r * 2.4, hip * 0.42), r * 2.7], { taper: -0.5 });
    s.sweep(joint, (t) => ((t * 7) % 1 < 0.2 ? mix(color, claw, 0.25) : new THREE.Color(color)), [[side * x, hip * 0.72, z], [side * x, hip * 0.4, z - r * 0.5], [side * x, r * 0.7, z + r * 0.2]], () => r * 0.66, { steps: 36, seg: 12 });
    for (const a of [-0.5, 0, 0.5]) {
      const len = r * (a ? 3.3 : 3.9);
      const end = (k: number, y: number): V3 => [side * x + Math.sin(a) * len * k, y, z + Math.cos(a) * len * k];
      s.sweep(joint, color, [end(0, r * 0.8), end(0.5, r * 0.62), end(0.95, r * 0.42)], (t) => r * (0.6 - 0.16 * t), { steps: 12, seg: 10 });
      tuft(s, joint, claw, end(0.92, r * 0.44), [Math.sin(a), -0.28, Math.cos(a)], r * 0.95, r * 0.26, { flat: 1 });
    }
    s.sweep(joint, color, [[side * x, r * 0.8, z], [side * x, r * 0.45, z - r * 1.9]], (t) => r * (0.5 - 0.2 * t), { steps: 6, seg: 10 });
    if (web) s.blob(joint, color, [side * x, r * 0.34, z + r * 2], [r * 1.85, r * 0.3, r * 1.9], { taper: 0, square: 2.3 });
    if (spur) tuft(s, joint, spur, [side * x, hip * 0.34, z - r * 0.6], [0, 0.45, -1], r * 2.4, r * 0.42, { flat: 1 });
  });
}

/** Cresta aserrada de una pieza, de frente a nuca. */
function comb(s: Sculpt, color: string, [x, y, z]: V3, long: number, peaks: number[]) {
  const shape = new THREE.Shape().moveTo(-long / 2, -0.07);
  const step = long / peaks.length;
  peaks.forEach((h, i) => {
    const a = -long / 2 + i * step;
    shape.quadraticCurveTo(a - step * 0.12, h * 0.8, a + step * 0.34, h).quadraticCurveTo(a + step * 0.86, h * 0.86, a + step, i === peaks.length - 1 ? -0.02 : h * 0.36);
  });
  shape.lineTo(long / 2, -0.07).closePath();
  s.solid("hat", color, new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.026, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -0.0225), [x, y, z], [0, -Math.PI / 2, 0]);
}

const wattles = (s: Sculpt, color: string, [x, y, z]: V3, k = 1) => both((side) => s.blob("head", color, [side * x, y, z], [0.048 * k, 0.1 * k, 0.04 * k], { taper: -0.4, rot: [0, 0, side * 0.12] }));
const cheeks = (s: Sculpt, host: Host, color = "#ff9d8a") => both((side) => s.patch("head", color, host, [side * 0.96, -0.22], [0.15, 0.095], { lift: 0.03 }));

// ── Pollito: recién salido del huevo ──────────────────────

function pollito(s: Sculpt): Figure {
  const [down, dark, pale] = ["#ffe066", "#f5b82e", "#fff3b0"];
  s.pivot("head", [0, 0.56, 0.02]);
  s.blob("body", down, [0, 0.42, 0], [0.42, 0.36, 0.4]);
  // Cascarón dentado con motas
  const zig = (a: number, n: number) => Math.abs(((((a / (Math.PI * 2)) * n) % 1) + 1) % 1 - 0.5) * 2;
  s.lathe("body", (t, a) => (Math.sin(a * 5 + t * 9) * Math.cos(t * 13 + a * 2) > 0.8 ? "#f3c98b" : t < 0.04 ? "#ffffff" : "#fff8ea"), [[0.475, 0.48], [0.5, 0.36], [0.45, 0.2], [0.28, 0.08], [0.02, 0.05]], { seg: 108, steps: 40, drop: (t, a) => (zig(a, 9) - 0.5) * 0.17 * (1 - smooth(t, 0, 0.45)) });
  const host: Host = { p: [0, 0.84, 0.05], r: [0.4, 0.36, 0.38] };
  s.blob("head", down, host.p, host.r);
  both((side) => {
    s.blob("head", down, [side * 0.22, 0.73, 0.1], [0.21, 0.19, 0.23]);
    for (const d of [0, 1, 2]) tuft(s, "head", d % 2 ? pale : down, [side * 0.37, 0.8 - d * 0.08, 0.02], [side, -0.2 - d * 0.2, -0.3], 0.16, 0.07);
  });
  mane(s, "body", [down, pale], [0, 0.66, 0.02], 0.28, 15, 0.17, { down: 0.6, w: 0.085 });
  cheeks(s, { p: [0, 0.8, 0.05], r: [0.42, 0.36, 0.38] });
  // Media cáscara de sombrero y tres plumas que la empujan
  s.lathe("hat", (t) => (t > 0.97 ? "#ffffff" : "#fff8ea"), [[0.02, 0.2], [0.13, 0.17], [0.215, 0.08], [0.24, -0.03]], { at: [0.06, 1.13, 0.01], rot: [-0.1, 0, -0.24], seg: 72, drop: (t, a) => (zig(a, 7) - 0.5) * 0.1 * smooth(t, 0.55, 1) });
  for (const d of [-1, 0, 1]) tuft(s, "head", dark, [-0.13 + d * 0.035, 1.14, 0.17], [-0.5 + d * 0.5, 1, 0.55], 0.17, 0.04);
  both((side, tag) => {
    s.pivot(`arm${tag}`, [side * 0.36, 0.6, 0.02]);
    for (const d of [0, 1, 2]) tuft(s, `arm${tag}`, d ? dark : down, [side * 0.37, 0.6 - d * 0.045, 0.06 - d * 0.03], [side, 0.35 - d * 0.35, 0.05], 0.27 - d * 0.03, 0.075, { flat: 0.7 });
  });
  birdLeg(s, "#ff922b", "#fff8ea", [0.17, 0.17, 0.07], 0.05);
  s.pivot("tail", [0, 0.5, -0.38]);
  for (const d of [-1, 0, 1]) tuft(s, "tail", d ? dark : down, [d * 0.05, 0.52, -0.38], [d * 0.5, 0.9, -1], 0.2, 0.06);
  return { head: host, body: { p: [0, 0.4, 0], r: [0.46, 0.34, 0.44] }, eyes: [0.5, 0.06], mouth: [0, 0.74, 0.41], beak: [0, 0.78, 0.43], crown: [0, 1.19, 0.03] };
}

// ── Patito: marinero con flotador ─────────────────────────

function pato(s: Sculpt): Figure {
  const [down, dark, pale] = ["#ffd93b", "#f0a81a", "#fff5c2"];
  s.pivot("head", [0, 0.84, 0.2]);
  // Casco de barca con la popa levantada
  s.sweep("body", (_t, n) => mix(down, dark, smooth(n.y, 0.4, 1) * 0.35).lerp(new THREE.Color(pale), smooth(-n.y * 0.7 + n.z * 0.7, 0.45, 0.8)), [[0, 0.66, -0.64], [0, 0.46, -0.44], [0, 0.44, -0.06], [0, 0.54, 0.18], [0, 0.82, 0.2], [0, 1.02, 0.2]], radii(0.05, 0.27, 0.36, 0.33, 0.2, 0.19), { steps: 50, seg: 32 });
  // Colita rizada
  s.pivot("tail", [0, 0.6, -0.56]);
  for (const d of [-1, 0, 1]) s.sweep("tail", (t) => mix(down, dark, t), [[d * 0.05, 0.56, -0.52], [d * 0.1, 0.72, -0.72], [d * 0.13, 0.9, -0.7], [d * 0.12, 0.89, -0.58]], (t) => 0.06 * (1 - t * 0.6), { steps: 20, seg: 12 });
  const host: Host = { p: [0, 1.13, 0.25], r: [0.36, 0.33, 0.35] };
  s.blob("head", down, host.p, host.r);
  both((side) => {
    s.blob("head", down, [side * 0.17, 1.02, 0.34], [0.21, 0.18, 0.21]);
    tuft(s, "head", dark, [side * 0.05, 1.18, -0.07], [side * 0.4, 0.5, -1], 0.17, 0.05);
  });
  cheeks(s, { p: [0, 1.08, 0.26], r: [0.39, 0.33, 0.36] });
  // Flotador a rayas, con su nudo
  const ring = new THREE.TorusGeometry(0.43, 0.105, 18, 64).scale(1, 1.22, 1);
  s.solid("body", "#ffffff", ring, [0, 0.43, -0.07], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i += 1) s.solid("body", "#ff5d5d", new THREE.TorusGeometry(0.43, 0.108, 18, 12, Math.PI / 6).rotateZ((i * Math.PI) / 3 + 0.26).scale(1, 1.22, 1), [0, 0.43, -0.07], [Math.PI / 2, 0, 0]);
  foldedWing(s, [0.31, 0.62, -0.02], 0.86, [down, "#ffc928", dark], 0.05);
  birdLeg(s, "#ff7a2f", dark, [0.17, 0.3, -0.02], 0.062, { web: true, claw: "#e2601a" });
  // Gorra marinera con lazo que cuelga
  s.lathe("hat", "#ffffff", [[0.02, 0.15], [0.24, 0.16], [0.34, 0.11], [0.32, 0.05], [0.22, 0.02], [0.215, -0.07]], { at: [0.05, 1.47, 0.22], rot: [-0.06, 0, -0.17], seg: 48 });
  strap(s, "hat", "#2563eb", [0.045, 1.445, 0.22], 0.22, 0.036, 1, [-0.06, 0, -0.17]);
  s.blob("hat", "#2563eb", [0.08, 1.64, 0.21], [0.055, 0.045, 0.055]);
  for (const d of [-1, 1]) s.sweep("hat", "#2563eb", [[0.02, 1.43, 0.0], [0.02 + d * 0.06, 1.32, -0.13], [0.02 + d * 0.11, 1.2, -0.15]], (t) => 0.02 + 0.016 * t, { steps: 12, seg: 10, flat: 0.45 });
  strap(s, "body", "#2563eb", [0, 0.82, 0.2], 0.205, 0.045);
  s.blob("body", "#ffffff", [0, 0.8, 0.43], [0.055, 0.05, 0.035]);
  return { head: host, body: { p: [0, 0.48, 0], r: [0.36, 0.33, 0.5] }, eyes: [0.56, 0.16], mouth: [0, 1.0, 0.56], beak: [0, 1.04, 0.58], crown: [0, 1.46, 0.22] };
}

// ── Polluelo: pandillero a medio emplumar ─────────────────

function polluelo(s: Sculpt): Figure {
  const [down, rust, brown, pale] = ["#f4b46c", "#d9742a", "#8f420f", "#fff0d8"];
  s.pivot("head", [0, 0.82, 0.1]);
  const fluff: Host = { p: [0, 0.5, -0.04], r: [0.36, 0.32, 0.38] };
  s.sweep("body", (_t, n) => mix(down, pale, smooth(n.z, 0.35, 0.7)), [[0, 0.4, -0.38], [0, 0.48, -0.1], [0, 0.6, 0.08], [0, 0.92, 0.12]], radii(0.12, 0.34, 0.3, 0.15), { seg: 30 });
  // Plumón revuelto: cada mechón a su aire
  coatOver(s, "body", fluff, (el, az) => (Math.sin(az * 7 + el * 5) > 0.35 ? rust : Math.cos(az) > 0.45 ? pale : down), { rows: 6, n: 16, len: 0.19, w: 0.075, down: 0.6, skip: (_az, el) => el > 1.15, detail: 6 });
  const host: Host = { p: [0, 1.12, 0.14], r: [0.38, 0.34, 0.36] };
  s.blob("head", down, host.p, host.r, { taper: -0.12 });
  cheeks(s, host, "#ff8787");
  both((side) => {
    for (const d of [0, 1, 2]) tuft(s, "head", d % 2 ? rust : down, [side * 0.35, 1.1 - d * 0.09, 0.06], [side, 0.1 - d * 0.35, -0.5], 0.2, 0.07);
    // Cejas de travesura
    s.sweep("head", brown, [[side * 0.09, 1.31, 0.45], [side * 0.2, 1.37, 0.405], [side * 0.31, 1.36, 0.32]], (t) => 0.034 * Math.sin(0.5 + t * 2.3), { steps: 14, seg: 10 });
  });
  // Cresta indomable
  for (const [x, z, dx, dz, len, c] of [[0, 0.3, -0.3, 0.6, 0.3, rust], [0.02, 0.22, 0.35, 0.3, 0.42, brown], [-0.03, 0.14, -0.5, 0, 0.46, rust], [0.04, 0.06, 0.6, -0.3, 0.42, rust], [0, -0.02, -0.15, -0.8, 0.44, brown], [-0.05, -0.08, -0.7, -1, 0.34, down]] as const) tuft(s, "hat", c, [x, 1.43, z], [dx, 1, dz], len, 0.085);
  s.sheet("hat", (q, _k, u) => mix("#5fae3c", "#c9f0a0", Math.abs(u) < 0.008 ? 0.7 : q * 0.3), petal([[0, -0.1], [0.07, 0], [0.045, 0.1], [0, 0.15], [-0.045, 0.1], [-0.07, 0]]), { at: [0.17, 1.56, 0.18], rot: [-0.3, 0.3, -0.8], rings: 5, seg: 28 });
  // Tirita en la frente
  s.patch("head", "#fff3dc", host, [-0.08, 0.72], [0.15, 0.06], { roll: 0.45, lift: 0.06 });
  s.patch("head", "#f0a87c", host, [-0.08, 0.72], [0.055, 0.055], { roll: 0.45, lift: 0.075 });
  bandana(s, "#e5484d", "#ffffff", [0, 0.83, 0.1], 0.24, 0.24);
  foldedWing(s, [0.33, 0.56, 0], 0.72, [rust, "#c2601c", brown], -0.15);
  birdLeg(s, "#f2801e", down, [0.17, 0.36, -0.02], 0.056);
  s.pivot("tail", [0, 0.44, -0.4]);
  for (const d of [-1, 0, 1]) tuft(s, "tail", d ? brown : rust, [d * 0.07, 0.46, -0.38], [d * 0.45, 0.75 + d * 0.2, -1], 0.4 - Math.abs(d) * 0.06, 0.07);
  return { head: host, body: fluff, eyes: [0.54, 0.06], mouth: [0, 1.01, 0.48], beak: [0, 1.06, 0.49], crown: [0, 1.46, 0.12] };
}

// ── Halcón: cazador con casco y bufanda ───────────────────

function halcon(s: Sculpt): Figure {
  const [back, dark, cream, rust] = ["#8a6746", "#3f2a1b", "#f8ebd4", "#c98a4b"];
  s.pivot("head", [0, 1.38, 0.12]);
  // Gota: hombros anchos y pecho barrado
  s.sweep("body", (t, n) => {
    const chest = smooth(n.z * 0.8 - n.y * 0.6, 0.18, 0.34);
    const bar = (t * 17 + Math.abs(n.x) * 0.5) % 1 < 0.26 && t < 0.72;
    return mix(back, dark, smooth(-n.z, 0.2, 1) * 0.5).lerp(new THREE.Color(bar ? dark : cream), chest);
  }, [[0, 0.66, -0.46], [0, 0.78, -0.26], [0, 1.0, -0.02], [0, 1.24, 0.08], [0, 1.48, 0.12]], radii(0.12, 0.25, 0.34, 0.31, 0.2), { steps: 110, seg: 44 });
  const host: Host = { p: [0, 1.62, 0.18], r: [0.34, 0.28, 0.36] };
  s.blob("head", cream, host.p, host.r);
  // Casco oscuro con bigotera de halcón
  s.shell("head", (t) => mix(back, dark, t * 0.6 + 0.25), host, (az) => {
    const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az)));
    return 0.34 - 0.95 * Math.exp(-(((a - 1.02) / 0.15) ** 2)) - 1.1 * smooth(a, 1.5, 1.9);
  }, { out: 1.035 });
  both((side, tag) => {
    s.sweep("head", dark, [[side * 0.07, 1.68, 0.53], [side * 0.18, 1.765, 0.48], [side * 0.3, 1.78, 0.36]], (t) => 0.045 * Math.sin(0.5 + t * 2.3), { steps: 14, seg: 10 });
    // Escapulares: los hombros mueven estas plumas
    const joint = `arm${tag}` as const;
    s.pivot(joint, [side * 0.26, 1.28, 0.04]);
    for (let i = 0; i < 6; i += 1) tuft(s, joint, i % 2 ? rust : back, [side * (0.28 + (i % 3) * 0.02), 1.26 - Math.floor(i / 3) * 0.13, 0.12 - (i % 3) * 0.11], [side * 0.25, -1, -0.25], 0.3, 0.075, { flat: 0.5 });
  });
  for (const d of [-1, 0, 1]) tuft(s, "hat", dark, [d * 0.07, 1.83, 0.02], [d * 0.35, 0.45, -1], 0.34 - Math.abs(d) * 0.06, 0.06);
  featherWings(s, [0.24, 1.26, -0.08], 0.98, { covert: back, mid: rust, tip: dark });
  // Bufanda de aviador al viento
  strap(s, "body", "#e5383b", [0, 1.43, 0.12], 0.215, 0.07);
  s.attach("flow", "body").pivot("flow", [0.1, 1.44, -0.08]);
  for (const d of [0, 1]) s.sweep("flow", (t) => ((t * 6) % 1 < 0.2 && t > 0.6 ? "#ffffff" : mix("#e5383b", "#a81d24", t)), [[0.08 + d * 0.06, 1.44, -0.06], [0.16 + d * 0.1, 1.5 - d * 0.05, -0.32], [0.14 + d * 0.16, 1.4 - d * 0.08, -0.58], [0.2 + d * 0.2, 1.48 - d * 0.1, -0.84]], (t) => 0.045 + 0.025 * t, { steps: 40, seg: 12, flat: 0.4 });
  birdLeg(s, "#ffc23d", cream, [0.17, 0.66, -0.1], 0.07, { claw: "#221a16" });
  both((side, tag) => mane(s, `leg${tag}`, [cream, rust], [side * 0.17, 0.6, -0.1], 0.08, 9, 0.26, { down: 2, w: 0.06 }));
  // Timón en abanico, anillado
  s.pivot("tail", [0, 0.72, -0.44]);
  for (const d of [-2, -1, 0, 1, 2]) {
    const dir: V3 = [d * 0.2, -0.3, -1];
    tuft(s, "tail", d % 2 ? back : dark, [d * 0.045, 0.72, -0.42], dir, 0.72 - Math.abs(d) * 0.06, 0.085, { flat: 0.25 });
    for (const k of [0.3, 0.42, 0.54]) s.blob("tail", k > 0.5 ? cream : rust, [d * 0.045 + dir[0] * k, 0.735 - 0.3 * k, -0.42 - k], [0.07, 0.02, 0.022], { rot: [-0.3, d * 0.2, 0] });
  }
  return { head: host, body: { p: [0, 1.05, 0], r: [0.34, 0.42, 0.34] }, eyes: [0.56, 0.12], mouth: [0, 1.52, 0.52], beak: [0, 1.6, 0.53], crown: [0, 1.89, 0.14] };
}

// ── Gallina: reina del corral ─────────────────────────────

function gallina(s: Sculpt): Figure {
  const [white, cream, lace, red] = ["#fffaf0", "#f0dfc0", "#6b5360", "#f0445c"];
  s.pivot("head", [0, 1.24, 0.24]);
  // Cesta ancha, cuello corto y grupa alta
  s.sweep("body", (_t, n) => mix(white, cream, smooth(n.y * 0.5 - n.z * 0.7, 0.3, 1) * 0.8), [[0, 1.1, -0.66], [0, 0.82, -0.46], [0, 0.68, -0.06], [0, 0.8, 0.22], [0, 1.12, 0.26], [0, 1.38, 0.24]], radii(0.1, 0.34, 0.48, 0.42, 0.25, 0.19), { steps: 56, seg: 38 });
  // Plumas ribeteadas
  const laced = (joint: JointName, p: V3, d: V3, len: number, w: number) => {
    const n = new THREE.Vector3(...d).normalize().multiplyScalar(len * 0.1);
    tuft(s, joint, lace, p, d, len, w, { flat: 0.34 });
    tuft(s, joint, white, [p[0] - n.x, p[1] - n.y + 0.012, p[2] - n.z + 0.016], d, len * 0.94, w * 0.84, { flat: 0.42 });
  };
  for (const [y, z, r, n, len] of [[1.02, 0.25, 0.3, 17, 0.28], [1.2, 0.25, 0.21, 14, 0.27]]) for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    laced("body", [Math.sin(a) * r, y, z + Math.cos(a) * r], [Math.sin(a) * 0.65, -1, Math.cos(a) * 0.65], len, 0.085);
  }
  const host: Host = { p: [0, 1.48, 0.28], r: [0.33, 0.31, 0.33] };
  s.blob("head", white, host.p, host.r);
  both((side) => {
    s.patch("head", "#ff8b9a", host, [side * 0.56, -0.02], [0.3, 0.32], { lift: 0.012 });
    s.blob("head", "#ffffff", [side * 0.315, 1.4, 0.22], [0.035, 0.065, 0.05]);
  });
  comb(s, red, [0, 1.77, 0.27], 0.42, [0.1, 0.19, 0.17, 0.09]);
  wattles(s, red, [0.06, 1.23, 0.555]);
  foldedWing(s, [0.43, 0.84, -0.02], 1.12, [white, cream, lace], 0.0);
  birdLeg(s, "#ff9f43", white, [0.2, 0.46, 0.02], 0.064);
  // Cola de abanico corto
  s.pivot("tail", [0, 0.98, -0.52]);
  for (let row = 0; row < 2; row += 1) for (let i = -3 + row; i <= 3 - row; i += 1) laced("tail", [i * 0.05, 0.98 + row * 0.02, -0.5 + row * 0.09], [i * 0.24, 1, -0.55], 0.56 - Math.abs(i) * 0.04 - row * 0.12, 0.105);
  // Guirnalda de margaritas
  for (let i = -3; i <= 3; i += 1) {
    const a = i * 0.4;
    const at: V3 = [Math.sin(a) * 0.34, 0.95 + Math.abs(i) * 0.035, 0.27 + Math.cos(a) * 0.36];
    const [c, r] = i % 2 ? ["#8fc7ff", 0.03] : ["#ff9ec2", 0.038];
    for (let k = 0; k < 5; k += 1) {
      const b = (k / 5) * Math.PI * 2;
      s.blob("body", c, shift(at, Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r, -Math.sin(a) * Math.sin(b) * r), [r * 0.72, r * 0.72, r * 0.5], { detail: 7 });
    }
    s.blob("body", "#ffe066", shift(at, Math.sin(a) * 0.018, 0, Math.cos(a) * 0.018), [r * 0.6, r * 0.6, r * 0.5], { detail: 7 });
  }
  return { head: host, body: { p: [0, 0.76, 0], r: [0.48, 0.42, 0.54] }, eyes: [0.56, 0.08], mouth: [0, 1.39, 0.58], beak: [0, 1.43, 0.6], crown: [0, 1.78, 0.26] };
}

// ── Gallo Rey: capa dorada y hoces iridiscentes ───────────

function galloRey(s: Sculpt): Figure {
  const [fire, ember, gold, red, teal] = ["#f07f25", "#a5330f", "#ffc53d", "#e8273f", "#0f766e"];
  s.pivot("head", [0, 1.68, 0.2]);
  // Pecho fuera, cuello erguido
  s.sweep("body", (_t, n) => mix(ember, "#5c1a12", smooth(n.z * 0.7 - n.y * 0.5, 0.1, 0.8)), [[0, 1.12, -0.58], [0, 0.96, -0.36], [0, 0.96, 0], [0, 1.2, 0.24], [0, 1.56, 0.2], [0, 1.84, 0.2]], radii(0.13, 0.32, 0.42, 0.39, 0.25, 0.19), { steps: 56, seg: 36 });
  // Golilla en cuatro caídas, del oro al fuego
  for (const [y, z, r, n, len, a, b] of [[1.2, 0.2, 0.35, 21, 0.44, ember, fire], [1.38, 0.2, 0.28, 19, 0.42, fire, "#f59a2e"], [1.56, 0.2, 0.21, 17, 0.38, "#f9ab33", gold], [1.7, 0.2, 0.16, 14, 0.3, gold, "#ffe08a"]] as const) mane(s, "body", [a, b], [0, y, z], r, n, len, { down: 1.5, w: 0.08 });
  const host: Host = { p: [0, 1.92, 0.24], r: [0.33, 0.31, 0.33] };
  s.blob("head", "#ffb638", host.p, host.r);
  both((side) => {
    s.patch("head", red, host, [side * 0.56, -0.04], [0.34, 0.36], { lift: 0.012 });
    s.blob("head", "#fff3dc", [side * 0.315, 1.81, 0.18], [0.035, 0.075, 0.055]);
  });
  comb(s, red, [0, 2.21, 0.2], 0.62, [0.14, 0.27, 0.35, 0.3, 0.18]);
  wattles(s, red, [0.075, 1.61, 0.525], 1.4);
  // Corona abrazando la cresta
  s.lathe("hat", "#ffd34d", [[0.2, 0.06], [0.215, 0], [0.205, -0.09], [0.19, -0.09]], { at: [0, 2.24, 0.2], rot: [-0.08, 0, 0], seg: 96, steps: 16, drop: (t, a) => 0.11 * Math.max(0, Math.cos(a * 7)) * (1 - smooth(t, 0, 0.5)) });
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    s.blob("hat", i % 2 ? "#4cc3ff" : "#ff5d8f", [Math.sin(a) * 0.212, 2.2, 0.2 + Math.cos(a) * 0.212], [0.028, 0.03, 0.022]);
  }
  foldedWing(s, [0.38, 1.08, -0.04], 1.28, [fire, teal, "#7a2410"], 0.18);
  birdLeg(s, gold, ember, [0.2, 0.72, -0.02], 0.074, { spur: "#fff3dc" });
  both((side, tag) => mane(s, `leg${tag}`, [ember, fire], [side * 0.2, 0.68, -0.02], 0.11, 11, 0.26, { down: 2, w: 0.07 }));
  // Hoces: suben, se abren y caen en cascada
  s.pivot("tail", [0, 1.06, -0.46]);
  for (let i = 0; i < 13; i += 1) {
    const u = (i - 6) / 6;
    const k = i % 2 ? 0.8 : 1;
    const c = [teal, "#1d4ed8", "#12a594", "#5b2a86"][i % 4];
    s.sweep("tail", (t) => ramp(t, "#0b3b3a", c, "#3ee0c0"), [[u * 0.07, 1.04, -0.42], [u * 0.24, 1.04 + 0.62 * k, -0.62], [u * 0.44, 1.04 + 0.94 * k, -0.92 * (0.9 + k * 0.1)], [u * 0.58, 1.04 + 0.62 * k, -1.26 * (0.86 + k * 0.14)], [u * 0.62, 1.04 + 0.02 * k, -1.34 * (0.86 + k * 0.14)]], (t) => 0.085 * Math.sin(0.35 + t * 2.7), { steps: 34, seg: 12, flat: 0.45 });
  }
  return { head: host, body: { p: [0, 1.02, 0], r: [0.42, 0.42, 0.5] }, eyes: [0.56, 0.1], mouth: [0, 1.82, 0.54], beak: [0, 1.87, 0.56], crown: [0, 2.22, 0.2] };
}

// ── Pavo Real: abanico de zafiros ─────────────────────────

function pavoReal(s: Sculpt): Figure {
  const [blue, navy, teal, gold] = ["#1793c9", "#123f86", "#2ec4b6", "#ffd166"];
  s.pivot("head", [0, 1.8, 0.16]);
  // Cuello de cisne con escamas que brillan
  s.sweep("body", (t, n) => {
    const scale = Math.sin(Math.atan2(n.x, n.z) * 9 + (Math.floor(t * 30) % 2) * Math.PI) * Math.sin(((t * 30) % 1) * Math.PI);
    return ramp(t, "#0f6b62", "#1aa08f", blue, "#2f7fe6").lerp(new THREE.Color(scale > 0.35 ? "#7ff0dc" : navy), scale > 0.35 ? 0.4 : 0.12);
  }, [[0, 0.98, -0.46], [0, 0.88, -0.24], [0, 0.9, 0.04], [0, 1.16, 0.24], [0, 1.48, 0.12], [0, 1.74, 0.08], [0, 1.96, 0.16]], radii(0.13, 0.3, 0.36, 0.3, 0.17, 0.13, 0.14), { steps: 140, seg: 64 });
  const host: Host = { p: [0, 2.0, 0.22], r: [0.29, 0.265, 0.3] };
  s.blob("head", "#2b83e0", host.p, host.r);
  both((side) => {
    s.patch("head", "#ffffff", host, [side * 0.58, 0.44], [0.28, 0.08], { roll: side * 0.1, lift: 0.03 });
    s.patch("head", "#ffffff", host, [side * 0.66, -0.34], [0.26, 0.1], { lift: 0.03 });
  });
  for (const a of [-0.56, -0.28, 0, 0.28, 0.56]) {
    const tip: V3 = [Math.sin(a) * 0.4, 2.24 + Math.cos(a) * 0.34, 0.14];
    s.sweep("hat", navy, [[Math.sin(a) * 0.05, 2.22, 0.18], [Math.sin(a) * 0.2, 2.24 + Math.cos(a) * 0.17, 0.17], tip], () => 0.013, { steps: 12, seg: 8 });
    s.blob("hat", teal, tip, [0.062, 0.075, 0.025], { rot: [0, 0, -a] });
    s.blob("hat", gold, shift(tip, 0, 0, 0.018), [0.036, 0.044, 0.02], { rot: [0, 0, -a] });
  }
  foldedWing(s, [0.32, 1.0, -0.02], 1.05, ["#2aa6b8", "#d98f3e", "#7a4a1e"], 0.12);
  birdLeg(s, "#c9a15a", "#0f6b62", [0.17, 0.64, -0.04], 0.06);
  // Abanico: tres vuelos de plumas, cada una con su ojo
  const [cy, cz] = [0.98, -0.4];
  s.pivot("tail", [0, cy, cz]);
  for (const [n, long, span, back, w] of [[17, 1.62, 1.72, -0.16, 0.13], [14, 1.26, 1.6, -0.08, 0.13], [11, 0.9, 1.48, 0, 0.12]]) for (let i = 0; i < n; i += 1) {
    const a = (i / (n - 1) - 0.5) * 2 * span;
    const at = (k: number, z = 0): V3 => [Math.sin(a) * long * k, cy + Math.cos(a) * long * k, cz + back - 0.16 * long * k + z];
    s.blob("tail", i % 2 ? "#15876b" : "#22a06f", at(0.54), [w, long * 0.46, 0.022], { rot: [-0.16, 0, -a], taper: -0.72, detail: 8 });
    s.sweep("tail", "#c9a84a", [at(0.1, 0.02), at(0.5, 0.03), at(0.85, 0.03)], () => 0.011, { steps: 8, seg: 6 });
    for (const [c, r, up, z] of [["#7bd66b", 1, 0.84, 0.02], [gold, 0.8, 0.84, 0.034], ["#22c3c9", 0.58, 0.835, 0.048], ["#1b2f8f", 0.36, 0.82, 0.062]] as const) s.blob("tail", c, at(up, z), [w * 0.98 * r, w * 1.2 * r, 0.018], { rot: [-0.16, 0, -a], taper: -0.15, detail: 7 });
  }
  return { head: host, body: { p: [0, 0.94, 0], r: [0.36, 0.38, 0.42] }, eyes: [0.58, 0.08], mouth: [0, 1.91, 0.49], beak: [0, 1.96, 0.5], crown: [0, 2.26, 0.18], hatWidth: 0.56 };
}

// ── Pingüino: patinador de hielo ──────────────────────────

function pinguino(s: Sculpt): Figure {
  const [ink, deep, white, gold, red] = ["#414c68", "#232a3d", "#ffffff", "#ffc94d", "#ff5568"];
  s.pivot("head", [0, 1.44, 0.03]);
  // Huso de emperador: sin cuello, con la pechera dorada
  s.lathe("body", (t, a) => mix(ink, deep, t).lerp(mix(gold, white, smooth(t, 0.14, 0.4)), smooth(Math.cos(a), 0.34, 0.44)), [[0.3, 1.52], [0.43, 1.3], [0.54, 0.98], [0.57, 0.7], [0.47, 0.42], [0.25, 0.3], [0.03, 0.29]], { deep: 0.94, steps: 44, seg: 80 });
  const host: Host = { p: [0, 1.72, 0.06], r: [0.43, 0.37, 0.4] };
  s.blob("head", ink, host.p, host.r, { taper: 0.12 });
  both((side) => {
    s.patch("head", white, host, [side * 0.42, 0.0], [0.4, 0.5], { roll: -side * 0.2, lift: 0.012 });
    s.sweep("head", (t) => mix("#ffe08a", "#ff9f1c", t), [[side * 0.38, 1.85, 0.1], [side * 0.43, 1.7, 0.12], [side * 0.37, 1.54, 0.2]], (t) => 0.075 * Math.sin(0.4 + t * 2.4), { steps: 18, seg: 14, flat: 0.5 });
  });
  cheeks(s, host, "#ff9ebb");
  // Bufanda de punto con las puntas al aire
  strap(s, "body", red, [0, 1.43, 0.04], 0.4, 0.085, 0.96);
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * Math.PI * 2;
    s.blob("body", i % 2 ? white : "#ff8291", [Math.sin(a) * 0.424, 1.43, 0.04 + Math.cos(a) * 0.41], [0.03, 0.062, 0.024], { rot: [0, a, 0.35], detail: 7 });
  }
  s.attach("flow", "body").pivot("flow", [0.2, 1.42, -0.3]);
  for (const d of [0, 1]) s.sweep("flow", (t) => ((t * 5) % 1 < 0.3 ? white : red), [[0.2, 1.42, -0.32], [0.34 + d * 0.12, 1.36, -0.56], [0.38 + d * 0.2, 1.2 - d * 0.06, -0.72], [0.52 + d * 0.22, 1.16 - d * 0.1, -0.92]], (t) => 0.06 + 0.03 * t, { steps: 50, seg: 14, flat: 0.4 });
  // Gorro de lana tejido
  s.lathe("hat", (t, a) => mix(red, "#c9304a", Math.max(0, Math.cos(a * 14)) * 0.6 + (t > 0.45 && t < 0.62 ? 0 : 0)).lerp(new THREE.Color(white), t > 0.46 && t < 0.64 ? 1 : 0), [[0.02, 0.44], [0.17, 0.4], [0.33, 0.24], [0.385, 0.02]], { at: [0, 1.95, 0.02], rot: [-0.1, 0, 0], seg: 112, steps: 30, fold: (_t, a) => 0.02 * Math.cos(a * 14) });
  s.solid("hat", white, new THREE.TorusGeometry(0.385, 0.068, 14, 48), [0, 1.96, 0.02], [Math.PI / 2 - 0.1, 0, 0]);
  fuzz(s, "hat", [white, "#eef2f8"], [0, 2.43, -0.03], [0.13, 0.13, 0.13], 24, 0.45);
  both((side, tag) => {
    // Aletas en equilibrio
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.44, 1.22, 0.02]);
    s.sweep(arm, (_t, n) => mix(deep, ink, smooth(side * n.x, -0.2, 0.6)), [[side * 0.42, 1.24, 0.02], [side * 0.62, 1.04, 0.05], [side * 0.74, 0.78, 0.08], [side * 0.88, 0.68, 0.1]], (t) => 0.15 * Math.sin(0.55 + t * 2.3), { steps: 30, seg: 20, flat: 0.45 });
    // Patines: bota, cordones y cuchilla
    const leg = `leg${tag}` as const;
    const x = side * 0.22;
    s.pivot(leg, [x, 0.42, 0.04]);
    s.blob(leg, deep, [x, 0.42, 0.03], [0.17, 0.14, 0.18]);
    s.sweep(leg, "#4cb8f0", [[x, 0.38, 0.03], [x, 0.22, 0.04]], () => 0.115, { steps: 8, seg: 20 });
    s.blob(leg, "#4cb8f0", [x, 0.19, 0.12], [0.12, 0.085, 0.21], { square: 2.5 });
    strap(s, leg, white, [x, 0.37, 0.03], 0.115, 0.035);
    for (const d of [0, 1, 2]) s.blob(leg, white, [x, 0.305 - d * 0.03, 0.155 + d * 0.045], [0.06, 0.012, 0.014]);
    s.blob(leg, "#2f6fa8", [x, 0.115, 0.11], [0.115, 0.022, 0.215], { square: 3.4 });
    s.sweep(leg, "#dbe7f2", [[x, 0.035, -0.15], [x, 0.03, 0.12], [x, 0.035, 0.34], [x, 0.1, 0.4]], () => 0.022, { steps: 24, seg: 10 });
    for (const z of [-0.03, 0.22]) s.blob(leg, "#a9bccd", [x, 0.07, z], [0.02, 0.05, 0.035]);
  });
  s.pivot("tail", [0, 0.44, -0.42]);
  for (const d of [-1, 0, 1]) tuft(s, "tail", deep, [d * 0.08, 0.46, -0.4], [d * 0.3, -0.35, -1], 0.3, 0.09);
  return { head: host, body: { p: [0, 0.82, 0], r: [0.56, 0.52, 0.52] }, eyes: [0.5, 0.06], mouth: [0, 1.6, 0.43], beak: [0, 1.66, 0.45], crown: [0, 2.06, 0.04] };
}

export const BIRDS: Record<string, Look> = {
  pollito: { main: "#ffe066", dark: "#f5b82e", light: "#fff3b0", beak: { color: "#ff922b", kind: "cone" }, eye: { color: "#33201a", size: 0.98 }, sculpt: pollito },
  pato: { main: "#ffd93b", dark: "#f0a81a", light: "#fff5c2", arms: "wing", feet: "web", beak: { color: "#ff7a2f", kind: "bill" }, eye: { color: "#2b2738", size: 0.86 }, seat: 0.12, sculpt: pato },
  polluelo: { main: "#f4b46c", dark: "#d9742a", light: "#fff0d8", arms: "wing", beak: { color: "#f2801e", kind: "cone" }, eye: { color: "#8c3b0e", pupil: "round", size: 0.9, tilt: 0.16 }, seat: 0.16, sculpt: polluelo },
  halcon: { main: "#8a6746", dark: "#3f2a1b", light: "#f8ebd4", beak: { color: "#ffc23d", kind: "hook" }, eye: { color: "#f59e0b", pupil: "round", size: 0.76, tilt: 0.2 }, flap: "beat", flies: true, seat: 0.3, sculpt: halcon },
  gallina: { main: "#fffaf0", dark: "#f0dfc0", light: "#ffffff", arms: "wing", beak: { color: "#ff9f43", kind: "cone" }, eye: { color: "#4a3728", lashes: "#4a3728", size: 0.78 }, seat: 0.24, sculpt: gallina },
  gallo_rey: { main: "#f07f25", dark: "#a5330f", light: "#ffe08a", arms: "wing", beak: { color: "#ffc23d", kind: "cone" }, eye: { color: "#7f1d1d", pupil: "round", size: 0.78, tilt: 0.14 }, seat: 0.4, sculpt: galloRey },
  pavo_real: { main: "#1793c9", dark: "#123f86", light: "#2ec4b6", arms: "wing", beak: { color: "#ffd166", kind: "cone" }, eye: { color: "#1e3a8a", pupil: "round", lashes: "#13224f", size: 0.7 }, seat: 0.36, sculpt: pavoReal },
  pinguino: { main: "#414c68", dark: "#232a3d", light: "#ffffff", arms: "flipper", feet: "web", beak: { color: "#ff9f43", kind: "cone" }, eye: { color: "#1b2030", size: 0.86 }, seat: 0.12, sculpt: pinguino },
};
