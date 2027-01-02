import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, JointName, Sculpt, V3 } from "../sculpt";
import { batWings, both, clawFoot, clawHand, featherWings, flame, gem, horn, mix, ramp, shift, smooth, star } from "./kit";

/** Dragones: hocico largo, ceño, pupila de reptil y un cuerpo distinto para cada uno. */

const FIRE: [string, string, string] = ["#ff4d1c", "#ff9f1c", "#fff0a3"];

interface Muzzle {
  at: V3;
  k: number;
  main: string;
  light: string;
  dark: string;
  /** Largo y ancho del hocico. */
  long?: number;
  wide?: number;
  /** Altura del cráneo. */
  tall?: number;
  brow?: string;
}

/** Cráneo bajo con hocico: la cara se lee de dragón, no de oso. Devuelve dónde va todo. */
export function dragonHead(s: Sculpt, m: Muzzle): { host: Host; mouth: V3; crown: V3 } {
  const { at, k, main, light, dark } = m;
  const long = m.long ?? 1;
  const wide = m.wide ?? 1;
  const host: Host = { p: at, r: [0.42 * k, 0.37 * (m.tall ?? 1) * k, 0.42 * k] };
  const on = (x: number, y: number, z: number): V3 => [at[0] + x * k, at[1] + y * k, at[2] + z * k];
  s.blob("head", main, at, host.r, { taper: 0.1 });
  // Mofletes y mandíbula ancha.
  both((side) => s.blob("head", main, on(side * 0.22 * wide, -0.14, 0.08), [0.185 * k, 0.16 * k, 0.27 * k]));
  s.blob("head", main, on(0, -0.1, 0.32 * long), [0.27 * wide * k, 0.18 * k, 0.34 * long * k], { square: 2.5 });
  s.blob("head", light, on(0, -0.235, 0.27 * long), [0.25 * wide * k, 0.115 * k, 0.34 * long * k], { square: 2.4 });
  const front = 0.62 * long;
  both((side) => {
    s.blob("head", main, on(side * 0.125 * wide, 0.005, front - 0.07), [0.085 * k, 0.07 * k, 0.095 * k]);
    s.blob("head", dark, on(side * 0.13 * wide, 0.012, front + 0.012), [0.026 * k, 0.02 * k, 0.016 * k], { rot: [0, 0, side * 0.5] });
    // Ceja de hueso pegada al cráneo, algo caída hacia el hocico
    s.patch("head", m.brow ?? dark, host, [side * 0.6, 0.8], [0.36, 0.1], { roll: -side * 0.16, lift: 0.13 });
  });
  return { host, mouth: on(0, -0.13, front + 0.045), crown: on(0, 0.37 * (m.tall ?? 1), 0) };
}

/** Piel con panza clara de placas, que se pinta según hacia dónde mira cada punto. */
export const hide = (main: string, dark: string, light: string, plates = 9) => (t: number, n: THREE.Vector3) => {
  if (n.z > 0.5) return (t * plates) % 1 < 0.16 ? mix(light, dark, 0.35) : new THREE.Color(light);
  return mix(main, dark, smooth(-n.z, 0.1, 1) * 0.55);
};

/** Crestas en fila, de mayor a menor. */
function crest(s: Sculpt, joint: JointName, color: string, tip: string, points: Array<[V3, number, number]>) {
  for (const [p, size, lean] of points) s.blob(joint, mix(color, tip, 0.5).getStyle(), p, [0.045 * size, 0.17 * size, 0.1 * size], { rot: [lean, 0, 0], taper: 0.85 });
}

const fangs = (s: Sculpt, [x, y, z]: V3, gap: number, size = 1) =>
  both((side) => s.blob("head", "#ffffff", [x + side * gap, y - 0.025, z - 0.03], [0.026 * size, 0.055 * size, 0.022 * size], { taper: -0.85 }));

// ── Cría: asoma de su huevo ───────────────────────────────

function dragoncito(s: Sculpt): Figure {
  s.pivot("head", [0, 0.44, 0]);
  const shell = (t: number, a: number) => {
    const spot = Math.sin(a * 3 + 1) * Math.sin(t * 9) > 0.62;
    return new THREE.Color(spot ? "#ffb26b" : t < 0.06 ? "#ffffff" : "#fff3dd");
  };
  s.lathe("body", shell, [[0.47, 0.5], [0.53, 0.36], [0.47, 0.18], [0.26, 0.05], [0.02, 0.03]], { drop: (t, a) => (Math.abs(((a / (Math.PI * 2)) * 9) % 1 - 0.5) * 2 - 0.5) * 0.17 * (1 - smooth(t, 0, 0.2)), seg: 90 });
  s.blob("body", "#ff7b54", [0, 0.42, 0], [0.43, 0.3, 0.4]);
  s.patch("body", "#fff0c9", { p: [0, 0.42, 0], r: [0.43, 0.3, 0.4] }, [0, 0.5], [0.6, 0.5]);
  both((side, tag) => {
    s.pivot(`leg${tag}`, [side * 0.22, 0.14, 0.3]);
    clawFoot(s, `leg${tag}`, "#ff7b54", "#fff8e0", [side * 0.22, 0, 0.36], 0.1);
    s.pivot(`arm${tag}`, [side * 0.34, 0.5, 0.26]);
    clawHand(s, `arm${tag}`, "#ff8f6b", "#fff8e0", [side * 0.33, 0.52, 0.42], 0.075, side);
  });
  const { host, mouth, crown } = dragonHead(s, { at: [0, 0.86, 0.02], k: 1.12, main: "#ff7b54", light: "#fff0c9", dark: "#b8401f", long: 0.72, wide: 0.86, tall: 1.08, brow: "#ff9a73" });
  // Trozo de cáscara por sombrero.
  s.lathe("hat", shell, [[0.02, 0.2], [0.17, 0.16], [0.27, 0.03], [0.28, -0.04]], { at: [0.06, crown[1] - 0.03, -0.02], rot: [0.1, 0, -0.24], drop: (t, a) => (Math.abs(((a / (Math.PI * 2)) * 7) % 1 - 0.5) * 2 - 0.5) * 0.1 * smooth(t, 0.75, 1), seg: 70 });
  both((side, tag) => {
    horn(s, "head", "#ffd166", "#fff6d0", [[side * 0.32, crown[1] - 0.14, -0.06], [side * 0.43, crown[1] - 0.02, -0.1], [side * 0.45, crown[1] + 0.09, -0.06]], 0.06);
    // Orejitas de membrana
    s.pivot(`ear${tag}`, [side * 0.42, 0.9, -0.08]);
    s.sheet(`ear${tag}`, (q) => mix("#ffca6b", "#ff8a3c", q), new THREE.Shape().moveTo(0, -0.08).lineTo(0.3, 0.06).quadraticCurveTo(0.2, 0.08, 0.27, 0.2).quadraticCurveTo(0.1, 0.16, 0, 0.1).closePath(), { at: [0.4, 0.88, -0.08], side, from: [0.02, 0.01], bend: (u) => -u * 0.5 });
  });
  batWings(s, { at: [0.3, 0.55, -0.3], size: 0.5, bone: "#e0592f", inner: "#ff9a4d", outer: "#ffdd8a", claw: "#fff3d6" });
  s.pivot("tail", [0, 0.34, -0.42]);
  s.sweep("tail", "#ff7b54", [[0, 0.34, -0.38], [0.3, 0.26, -0.6], [0.66, 0.34, -0.46], [0.78, 0.58, -0.3]], (t) => 0.13 - 0.085 * t);
  flame(s, "tail", [0.78, 0.56, -0.3], 0.48, FIRE, 1);
  return { head: host, body: { p: [0, 0.3, 0], r: [0.53, 0.3, 0.5] }, eyes: [0.56, 0.2], mouth, crown };
}

// ── Brasita: dinosaurio panzón con melena de fuego ─────────

function brasa(s: Sculpt): Figure {
  s.pivot("head", [0, 0.84, 0.02]);
  s.sweep("body", hide("#f25c54", "#b02c22", "#ffe2a8", 7), [[0, 0.2, -0.04], [0, 0.44, 0], [0, 0.72, -0.02], [0, 0.98, 0.02]], (t) => 0.36 + Math.sin(t * Math.PI * 0.9) * 0.1 - t * 0.17, { seg: 32 });
  both((side, tag) => {
    s.pivot(`leg${tag}`, [side * 0.27, 0.36, 0]);
    s.blob(`leg${tag}`, "#f25c54", [side * 0.3, 0.3, 0.02], [0.17, 0.23, 0.22]);
    clawFoot(s, `leg${tag}`, "#d9443b", "#fff3d6", [side * 0.31, 0, 0.06], 0.14);
    s.pivot(`arm${tag}`, [side * 0.3, 0.74, 0.12]);
    s.sweep(`arm${tag}`, "#f25c54", [[side * 0.28, 0.74, 0.1], [side * 0.43, 0.64, 0.2], [side * 0.4, 0.6, 0.34]], () => 0.07);
    clawHand(s, `arm${tag}`, "#ff8a3c", "#fff3d6", [side * 0.4, 0.59, 0.38], 0.075, side);
  });
  const { host, mouth, crown } = dragonHead(s, { at: [0, 1.16, 0.06], k: 1.06, main: "#f25c54", light: "#ffe2a8", dark: "#8f1d16", long: 0.94, wide: 1.06, brow: "#ff8a3c" });
  fangs(s, mouth, 0.15, 1.1);
  // Cresta de llamas de la frente a la espalda
  const mane: Array<[V3, number]> = [[[0, 1.48, 0.12], 0.42], [[0, 1.5, -0.1], 0.62], [[0, 1.34, -0.3], 0.56], [[0, 1.08, -0.38], 0.46]];
  for (const [p, size] of mane) flame(s, p[1] > 1.2 ? "hat" : "body", p, size, FIRE, p[2] > 0 ? 0.3 : -0.3);
  both((side) => {
    horn(s, "head", "#ffd166", "#fff4c4", [[side * 0.28, crown[1] - 0.1, -0.04], [side * 0.46, crown[1] + 0.02, -0.14], [side * 0.5, crown[1] + 0.2, -0.08]], 0.075, 4);
    for (const d of [0, 1]) s.blob("head", "#ff8a3c", [side * (0.43 - d * 0.03), 1.06 - d * 0.12, -0.06], [0.05, 0.15, 0.06], { rot: [-0.5, 0, -side * (1.3 + d * 0.3)], taper: 0.85 });
    for (const [a, e] of [[1.1, 0.35], [1.35, 0.1], [1.2, -0.15]]) s.patch("body", "#ff8a3c", { p: [0, 0.5, 0], r: [0.46, 0.5, 0.46] }, [side * a, e], [0.09, 0.07]);
  });
  batWings(s, { at: [0.2, 0.84, -0.3], size: 0.62, bone: "#b02c22", inner: "#ff7a2f", outer: "#ffd166", claw: "#ffe9b0" });
  s.pivot("tail", [0, 0.32, -0.3]);
  s.sweep("tail", "#f25c54", [[0, 0.34, -0.22], [0.2, 0.2, -0.62], [0.68, 0.2, -0.56], [0.94, 0.48, -0.34]], (t) => 0.24 - 0.18 * t, { seg: 22 });
  flame(s, "tail", [0.94, 0.45, -0.34], 0.72, FIRE, 0.8);
  return { head: host, body: { p: [0, 0.5, 0], r: [0.46, 0.5, 0.42] }, eyes: [0.58, 0.2], mouth, crown };
}

// ── Escamín: acorazado a cuatro patas ─────────────────────

function escama(s: Sculpt): Figure {
  s.pivot("head", [0, 0.76, 0.34]);
  const dome: Host = { p: [0, 0.62, -0.22], r: [0.62, 0.48, 0.72] };
  s.blob("body", "#5c8099", [0, 0.52, -0.16], [0.52, 0.34, 0.66]);
  s.patch("body", "#cbd5e1", { p: [0, 0.52, -0.16], r: [0.52, 0.34, 0.66] }, [0, -0.35], [0.7, 0.5]);
  // Caparazón de placas en hileras, cada una con su púa roma
  s.blob("body", "#35505f", dome.p, [0.6, 0.45, 0.7]);
  for (let row = 0; row < 5; row += 1) {
    const el = 0.12 + row * 0.3;
    const n = [15, 13, 10, 6, 1][row];
    for (let i = 0; i < n; i += 1) {
      const az = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
      const e = Math.min(el, Math.PI / 2);
      if (Math.cos(az) > 0.72 && e < 0.5) continue;
      const d = new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e));
      const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
      const p = (k: number): V3 => [dome.p[0] + d.x * dome.r[0] * k, dome.p[1] + d.y * dome.r[1] * k, dome.p[2] + d.z * dome.r[2] * k];
      s.blob("body", (i + row) % 3 ? "#7f9fb3" : "#9db6c6", p(0.99), [0.135, 0.07, 0.135], { rot: [q.x, q.y, q.z], square: 3.2, detail: 10 });
      s.blob("body", "#e8eef4", p(1.11), [0.05, row === 0 ? 0.13 : 0.085, 0.05], { rot: [q.x, q.y, q.z], taper: 0.8, detail: 7 });
    }
  }
  both((side, tag) => {
    for (const [joint, x, z] of [[`arm${tag}`, 0.36, 0.26], [`leg${tag}`, 0.38, -0.56]] as const) {
      s.pivot(joint, [side * x, 0.42, z]);
      s.sweep(joint, (t) => mix("#5c8099", "#45677d", t), [[side * x, 0.5, z], [side * (x + 0.05), 0.26, z], [side * (x + 0.03), 0.06, z + 0.02]], (t) => 0.17 - 0.03 * t);
      clawFoot(s, joint, "#45677d", "#e8eef4", [side * (x + 0.03), 0, z + 0.02], 0.15);
    }
  });
  const { host, mouth, crown } = dragonHead(s, { at: [0, 0.98, 0.5], k: 1.02, main: "#6a90a9", light: "#d5dfe8", dark: "#2f4756", long: 0.82, wide: 1.22, tall: 0.92, brow: "#35505f" });
  // Yelmo de piedra, cuerno en la nariz y cuernos cortos en las sienes
  s.shell("head", (t, az) => ((Math.abs(az) * 4 + t * 3) % 1 < 0.14 ? "#35505f" : "#9db6c6"), host, (az) => (Math.abs(az) < 1 ? 0.62 : -0.1), { out: 1.06 });
  horn(s, "head", "#f1f5f9", "#ffffff", [[0, 1.0, 0.98], [0, 1.1, 1.08], [0, 1.24, 1.07]], 0.085);
  both((side) => {
    horn(s, "head", "#cbd5e1", "#ffffff", [[side * 0.36, 1.12, 0.4], [side * 0.56, 1.18, 0.38], [side * 0.66, 1.34, 0.42]], 0.085, 3);
    s.blob("head", "#cbd5e1", [side * 0.43, 0.84, 0.42], [0.06, 0.14, 0.07], { rot: [0, 0, -side * 2], taper: 0.8 });
  });
  s.pivot("tail", [0, 0.46, -0.84]);
  s.sweep("tail", (t) => ((t * 7) % 1 < 0.2 ? "#35505f" : "#5c8099"), [[0, 0.46, -0.76], [0.36, 0.42, -1.06], [0.8, 0.62, -0.82], [0.9, 0.98, -0.56]], (t) => 0.2 - 0.12 * t);
  s.blob("tail", "#45677d", [0.91, 1.04, -0.53], [0.19, 0.17, 0.17]);
  for (const a of [-1.3, -0.4, 0.5, 1.4]) s.blob("tail", "#e8eef4", [0.91 + Math.sin(a) * 0.2, 1.04 + Math.cos(a) * 0.19, -0.5], [0.055, 0.12, 0.055], { rot: [0, 0, -a], taper: 0.85 });
  return { head: host, body: { p: [0, 0.6, -0.2], r: [0.6, 0.5, 0.7] }, eyes: [0.62, 0.1], mouth, crown: shift(crown, 0, 0.03) };
}

// ── Wyvern: sus brazos son las alas ───────────────────────

function wyvern(s: Sculpt): Figure {
  s.pivot("head", [0, 1.28, 0.2]);
  s.sweep("body", hide("#3d9bd6", "#1f5f8a", "#dff6ff", 12), [[0, 0.56, -0.2], [0, 0.72, -0.02], [0, 1.0, 0.04], [0, 1.2, -0.06], [0, 1.44, 0.08], [0, 1.56, 0.2]], (t) => (t < 0.42 ? 0.2 + Math.sin((t / 0.42) * Math.PI * 0.75) * 0.11 : 0.28 - smooth(t, 0.42, 0.72) * 0.14), { steps: 56, seg: 28 });
  both((side, tag) => {
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.18, 0.66, -0.08]);
    s.blob(leg, "#3d9bd6", [side * 0.22, 0.58, -0.04], [0.14, 0.22, 0.18], { rot: [-0.35, 0, 0] });
    s.sweep(leg, (t) => mix("#3d9bd6", "#ffd166", smooth(t, 0.3, 0.6)), [[side * 0.24, 0.46, 0.06], [side * 0.25, 0.3, -0.14], [side * 0.25, 0.08, -0.02]], (t) => 0.085 - 0.035 * Math.min(1, t * 1.6), { steps: 20, seg: 12 });
    clawFoot(s, leg, "#ffd166", "#1f3f57", [side * 0.25, 0, -0.04], 0.105);
  });
  const { host, mouth, crown } = dragonHead(s, { at: [0, 1.66, 0.3], k: 0.84, main: "#4ea8de", light: "#dff6ff", dark: "#173f5c", long: 1.24, wide: 0.72, tall: 0.94, brow: "#ffd166" });
  // Penacho de viento echado hacia atrás
  both((side, tag) => {
    horn(s, "head", "#ffd166", "#fff4c4", [[side * 0.17, crown[1] - 0.06, 0.2], [side * 0.28, crown[1] + 0.16, -0.06], [side * 0.34, crown[1] + 0.24, -0.38]], 0.06, 5);
    s.pivot(`ear${tag}`, [side * 0.3, 1.66, 0.16]);
    s.sheet(`ear${tag}`, (q) => mix("#2f86bd", "#8ff3e2", q), new THREE.Shape().moveTo(0, -0.1).lineTo(0.2, -0.16).lineTo(0.26, 0).lineTo(0.42, 0.06).lineTo(0.34, 0.14).lineTo(0.44, 0.34).quadraticCurveTo(0.14, 0.26, 0, 0.12).closePath(), { at: [0.28, 1.66, 0.14], side, from: [0.02, 0], bend: (u) => -u * 0.75 });
  });
  for (const [y, z, k] of [[1.94, 0.1, 1], [1.8, -0.06, 0.9], [1.56, -0.08, 0.85], [1.34, -0.18, 0.8], [1.14, -0.24, 0.75]]) s.blob(y > 1.6 ? "head" : "body", "#8ff3e2", [0, y, z], [0.035, 0.15 * k, 0.1 * k], { rot: [-0.9, 0, 0], taper: 0.8 });
  batWings(s, { at: [0.22, 1.08, -0.02], size: 1.04, bone: "#2a77ab", inner: "#f4a92e", outer: "#ffe08a", claw: "#173f5c", joints: (tag) => [`arm${tag}`, `tip${tag}`] });
  s.pivot("tail", [0, 0.58, -0.28]);
  s.sweep("tail", "#3d9bd6", [[0, 0.58, -0.2], [-0.16, 0.42, -0.58], [-0.6, 0.38, -0.66], [-0.98, 0.66, -0.44], [-1.02, 0.98, -0.3]], (t) => 0.17 - 0.14 * t, { steps: 50 });
  s.sheet("tail", (q) => mix("#4ea8de", "#8ff3e2", q), new THREE.Shape().moveTo(0, -0.05).lineTo(0.17, 0.16).lineTo(0, 0.46).lineTo(-0.17, 0.16).closePath(), { at: [-1.02, 0.96, -0.3], rot: [0, 0, 0.12], from: [0, 0.15] });
  return { head: host, body: { p: [0, 0.9, 0], r: [0.34, 0.4, 0.34] }, eyes: [0.62, 0.22], mouth, crown };
}

// ── Jadeín: serpiente oriental enroscada en el aire ────────

function jade(s: Sculpt): Figure {
  s.pivot("head", [0, 1.32, 0.14]);
  const path: V3[] = [[0.62, 0.3, -0.42], [0.66, 0.2, 0.0], [0.24, 0.18, 0.34], [-0.34, 0.24, 0.3], [-0.58, 0.4, -0.08], [-0.2, 0.58, -0.38], [0.34, 0.72, -0.22], [0.38, 0.9, 0.1], [0.04, 1.04, 0.2], [-0.06, 1.22, 0.04], [0, 1.42, 0.12]];
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  const scales = (t: number, n: THREE.Vector3) => {
    if (n.z > 0.45 && n.y < 0.75) return (t * 34) % 1 < 0.2 ? "#cfe9c2" : "#f4f7d8";
    return mix((t * 34) % 1 < 0.28 ? "#2f9b70" : "#48b58a", "#1c6b4b", smooth(n.y, 0.3, 1) * 0.5);
  };
  s.sweep("body", scales, path, (t) => 0.085 + Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) * 0.115 - smooth(t, 0.8, 1) * 0.04, { steps: 130, seg: 24 });
  // Crin dorada a lo largo del lomo
  for (let i = 2; i < 28; i += 1) {
    const t = i / 28;
    const p = curve.getPointAt(t);
    const dir = curve.getTangentAt(t);
    const r = 0.085 + Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) * 0.115;
    const up = new THREE.Vector3(p.x * 0.5, 1, p.z * 0.5 - 0.3).addScaledVector(dir, -new THREE.Vector3(p.x * 0.5, 1, p.z * 0.5 - 0.3).dot(dir)).normalize();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up.clone().addScaledVector(dir, -0.6).normalize()));
    s.blob("body", i % 2 ? "#ffe79a" : "#f4cf5d", [p.x + up.x * r * 1.05, p.y + up.y * r * 1.05, p.z + up.z * r * 1.05], [0.05, 0.12, 0.06], { rot: [e.x, e.y, e.z], taper: 0.85, detail: 8 });
  }
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.14, 1.06, 0.18]);
    s.sweep(arm, "#48b58a", [[side * 0.1, 1.06, 0.16], [side * 0.34, 0.98, 0.28], [side * 0.3, 0.96, 0.46]], () => 0.058, { steps: 18, seg: 12 });
    clawHand(s, arm, "#f4cf5d", "#ffffff", [side * 0.28, 0.97, 0.5], 0.068, side);
    const leg = `leg${tag}` as const;
    const lx = side < 0 ? -0.34 : 0.28;
    s.pivot(leg, [lx, 0.2, 0.36]);
    s.sweep(leg, "#48b58a", [[lx, 0.24, 0.34], [lx + side * 0.08, 0.14, 0.5], [lx + side * 0.08, 0.06, 0.48]], () => 0.06, { steps: 14, seg: 10 });
    clawFoot(s, leg, "#f4cf5d", "#ffffff", [lx + side * 0.08, 0, 0.48], 0.075);
  });
  const { host, mouth, crown } = dragonHead(s, { at: [0, 1.6, 0.22], k: 0.94, main: "#48b58a", light: "#f4f7d8", dark: "#175239", long: 1.1, wide: 0.92, tall: 0.94, brow: "#f4cf5d" });
  // Melena, cornamenta de ciervo y bigotes que ondean
  for (let i = 0; i < 11; i += 1) {
    const a = ((i - 5) / 5) * 2.1;
    const base: V3 = [Math.sin(a) * 0.36, 1.6 + Math.cos(a) * 0.3, 0.06];
    s.sweep("head", (t) => mix("#f4cf5d", "#fff6cf", t), [base, [base[0] * 1.35, base[1] + 0.03, -0.14], [base[0] * 1.65 + Math.sin(a) * 0.08, base[1] - 0.06 + Math.cos(a) * 0.08, -0.34]], (t) => 0.085 * (1 - t * 0.9), { steps: 16, seg: 10 });
  }
  both((side) => {
    horn(s, "hat", "#d9a441", "#ffe9a8", [[side * 0.16, crown[1] - 0.05, 0.14], [side * 0.24, crown[1] + 0.2, 0.08], [side * 0.4, crown[1] + 0.36, 0.0], [side * 0.42, crown[1] + 0.58, -0.02]], 0.05);
    horn(s, "hat", "#d9a441", "#ffe9a8", [[side * 0.23, crown[1] + 0.17, 0.09], [side * 0.14, crown[1] + 0.3, 0.14], [side * 0.14, crown[1] + 0.44, 0.14]], 0.036);
    horn(s, "hat", "#d9a441", "#ffe9a8", [[side * 0.38, crown[1] + 0.33, 0.01], [side * 0.54, crown[1] + 0.38, 0.04], [side * 0.62, crown[1] + 0.5, 0.04]], 0.032);
    s.sweep("head", "#ffe79a", [[side * 0.13, 1.57, 0.84], [side * 0.34, 1.64, 0.86], [side * 0.56, 1.5, 0.74], [side * 0.72, 1.58, 0.58], [side * 0.9, 1.5, 0.5]], (t) => 0.026 * (1 - t * 0.75), { steps: 30, seg: 8 });
  });
  s.blob("head", "#ffe79a", shift(mouth, 0, -0.19, -0.12), [0.07, 0.15, 0.06], { taper: -0.8 });
  // Perla de la suerte
  s.as("glow", () => s.blob("armR", "#b8ffe0", [0.3, 1.0, 0.64], [0.105, 0.105, 0.105]));
  s.pivot("tail", [0.62, 0.3, -0.4]);
  for (const [x, y, k] of [[0.02, 0.2, 1], [0.16, 0.14, 0.8], [-0.12, 0.13, 0.8]]) s.sweep("tail", (t) => mix("#f4cf5d", "#fff6cf", t), [[0.62, 0.3, -0.42], [0.62 + x, 0.34 + y, -0.56], [0.62 + x * 2.6, 0.42 + y * 2, -0.5]], (t) => 0.1 * k * Math.sin(0.5 + t * 2.6), { steps: 18, seg: 12 });
  return { head: host, body: { p: [0, 0.6, 0], r: [0.5, 0.5, 0.4] }, eyes: [0.6, 0.2], mouth, crown };
}

// ── Rubí: el gran dragón alado ────────────────────────────

function rubi(s: Sculpt): Figure {
  s.pivot("head", [0, 1.62, 0.1]);
  s.sweep("body", hide("#d93848", "#7d1424", "#ffd98a", 13), [[0, 0.34, -0.12], [0, 0.62, 0], [0, 0.98, 0.02], [0, 1.28, -0.06], [0, 1.56, -0.02], [0, 1.8, 0.14]], (t) => (t < 0.5 ? 0.32 + Math.sin((t / 0.5) * Math.PI) * 0.1 : 0.32 - smooth(t, 0.5, 0.85) * 0.14), { steps: 60, seg: 34 });
  both((side, tag) => {
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.3, 0.56, -0.02]);
    s.blob(leg, "#c62c3d", [side * 0.34, 0.46, 0.02], [0.2, 0.32, 0.27], { rot: [-0.15, 0, side * 0.12] });
    s.sweep(leg, "#a32032", [[side * 0.37, 0.3, 0.02], [side * 0.38, 0.1, -0.02]], () => 0.12, { steps: 10 });
    clawFoot(s, leg, "#a32032", "#fff0cf", [side * 0.38, 0, 0.02], 0.17);
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.34, 1.16, 0.06]);
    s.sweep(arm, (t) => mix("#d93848", "#a32032", t), [[side * 0.3, 1.16, 0.04], [side * 0.54, 0.98, 0.08], [side * 0.56, 0.82, 0.28]], (t) => 0.115 - 0.03 * t);
    clawHand(s, arm, "#a32032", "#fff0cf", [side * 0.56, 0.79, 0.32], 0.11, side);
    // Hombreras de oro
    s.blob(arm, "#ffca3a", [side * 0.38, 1.2, 0.05], [0.15, 0.09, 0.15], { rot: [0, 0, -side * 0.6], square: 2.6 });
    horn(s, arm, "#ffca3a", "#fff4c4", [[side * 0.42, 1.25, 0.05], [side * 0.55, 1.36, 0.03], [side * 0.6, 1.5, 0.02]], 0.055);
  });
  const { host, mouth, crown } = dragonHead(s, { at: [0, 1.94, 0.26], k: 1, main: "#d93848", light: "#ffd98a", dark: "#5c0c19", long: 1.16, wide: 0.94, tall: 0.96, brow: "#ffca3a" });
  fangs(s, mouth, 0.14, 1.3);
  both((side) => {
    // Cuernos de carnero que vuelven hacia delante
    horn(s, "head", "#ffca3a", "#fff8dc", [[side * 0.2, crown[1] - 0.08, 0.16], [side * 0.38, crown[1] + 0.14, -0.06], [side * 0.62, crown[1] + 0.2, -0.16], [side * 0.74, crown[1] + 0.42, -0.04], [side * 0.64, crown[1] + 0.62, 0.06]], 0.1, 9);
    for (let i = 0; i < 3; i += 1) horn(s, "head", "#ffca3a", "#fff8dc", [[side * (0.36 - i * 0.02), 1.9 - i * 0.12, 0.16], [side * (0.52 - i * 0.03), 1.92 - i * 0.17, 0.02], [side * (0.64 - i * 0.07), 2.0 - i * 0.2, -0.1]], 0.05 - i * 0.008);
  });
  gem(s, "head", "#ff2a4b", [0, 2.2, 0.56], [0.06, 0.09, 0.04], [-0.6, 0, 0]);
  crest(s, "body", "#ffca3a", "#ff7a2f", [[[0, 1.74, -0.08], 0.9, -0.9], [[0, 1.5, -0.22], 1.1, -1], [[0, 1.24, -0.38], 1.3, -1.1], [[0, 0.96, -0.42], 1.4, -1.3], [[0, 0.68, -0.42], 1.3, -1.5]]);
  batWings(s, { at: [0.2, 1.24, -0.32], size: 1.36, rise: 1.05, bone: "#7d1424", inner: "#c2253a", outer: "#ff9457", claw: "#ffca3a" });
  s.pivot("tail", [0, 0.46, -0.36]);
  s.sweep("tail", hide("#d93848", "#7d1424", "#d93848"), [[0, 0.5, -0.26], [0.24, 0.24, -0.74], [0.8, 0.2, -0.7], [1.14, 0.44, -0.4], [1.2, 0.8, -0.28]], (t) => 0.28 - 0.22 * t, { steps: 50, seg: 22 });
  for (let i = 0; i < 4; i += 1) s.blob("tail", "#ffca3a", [[0.3, 0.45, -0.76], [0.62, 0.4, -0.76], [0.94, 0.42, -0.6], [1.12, 0.6, -0.44]][i] as V3, [0.04, 0.12 - i * 0.012, 0.07], { rot: [-0.4, 0, -0.3], taper: 0.85 });
  flame(s, "tail", [1.2, 0.74, -0.28], 0.95, FIRE, 0.5);
  return { head: host, body: { p: [0, 0.8, 0], r: [0.46, 0.6, 0.44] }, eyes: [0.6, 0.22], mouth, crown };
}

// ── Celeste: corcel de nubes con alas de pluma ─────────────

function celeste(s: Sculpt): Figure {
  s.pivot("head", [0, 1.62, 0.32]);
  const coat = (t: number, n: THREE.Vector3) => mix(n.z > 0.35 ? "#f4feff" : "#6fdcee", "#2f9fc4", smooth(-n.z, 0, 1) * 0.45 + (n.z > 0.35 ? 0 : (1 - t) * 0.15));
  s.sweep("body", coat, [[0, 0.86, -0.74], [0, 0.88, -0.42], [0, 0.9, 0], [0, 1.02, 0.2], [0, 1.3, 0.26], [0, 1.58, 0.26], [0, 1.78, 0.38]], (t) => (t < 0.5 ? 0.24 + Math.sin(t * 2 * Math.PI) * 0.05 : 0.27 - smooth(t, 0.5, 0.8) * 0.13), { steps: 60, seg: 28 });
  both((side, tag) => {
    for (const [joint, x, z, hind] of [[`arm${tag}`, 0.17, 0.12, 0], [`leg${tag}`, 0.19, -0.62, 1]] as const) {
      s.pivot(joint, [side * x, 0.82, z]);
      if (hind) s.blob(joint, "#6fdcee", [side * 0.2, 0.74, z], [0.15, 0.25, 0.22]);
      s.sweep(joint, (t) => mix("#6fdcee", "#f4feff", smooth(t, 0.35, 0.8)), [[side * x, 0.82, z], [side * (x + 0.03), 0.46, z + (hind ? 0.1 : 0.03)], [side * (x + 0.02), 0.26, z - (hind ? 0.08 : 0)], [side * (x + 0.02), 0.06, z + 0.02]], (t) => 0.115 - 0.05 * Math.min(1, t * 1.5), { steps: 26, seg: 14 });
      // Cascos dorados con pelusa de nube
      s.blob(joint, "#ffe08a", [side * (x + 0.02), 0.07, z + 0.05], [0.095, 0.075, 0.11], { taper: 0.2 });
      for (let i = 0; i < 6; i += 1) s.blob(joint, "#ffffff", [side * (x + 0.02) + Math.sin(i * 1.05) * 0.08, 0.17, z + 0.02 + Math.cos(i * 1.05) * 0.08], [0.05, 0.06, 0.05]);
    }
  });
  const { host, mouth, crown } = dragonHead(s, { at: [0, 1.92, 0.46], k: 0.9, main: "#7fe3f2", light: "#f4feff", dark: "#1c6e8c", long: 1.12, wide: 0.78, tall: 0.98, brow: "#f4feff" });
  // Pechera y crin de nube
  for (let i = 0; i < 13; i += 1) {
    const a = (i / 13) * Math.PI * 2;
    const lower = Math.cos(a) > 0 ? 0.1 : 0;
    s.blob("body", i % 2 ? "#ffffff" : "#dff8ff", [Math.sin(a) * 0.23, 1.12 - lower, 0.22 + Math.cos(a) * 0.24], [0.115, 0.15, 0.11], { taper: -0.3 });
  }
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    const sway = (i % 2 ? 1 : -1) * 0.1;
    s.sweep(t < 0.45 ? "head" : "body", (q) => ramp(q, "#ffffff", "#c9f4ff", "#8fd9f5"), [[sway * 0.4, 2.2 - t * 0.95, 0.34 - t * 0.28], [sway, 2.2 - t * 0.95, 0.12 - t * 0.28], [sway * 2.2, 2.0 - t * 0.95, -0.08 - t * 0.2]], (q) => 0.1 * Math.sin(0.55 + q * 2.5), { steps: 16, seg: 12 });
  }
  both((side, tag) => {
    horn(s, "head", "#ffe08a", "#ffffff", [[side * 0.15, crown[1] - 0.06, 0.44], [side * 0.22, crown[1] + 0.2, 0.34], [side * 0.34, crown[1] + 0.46, 0.34]], 0.05, 8);
    s.pivot(`ear${tag}`, [side * 0.32, 1.98, 0.36]);
    s.sheet(`ear${tag}`, (q) => mix("#ffffff", "#8fd9f5", q), new THREE.Shape().moveTo(0, -0.06).quadraticCurveTo(0.24, -0.1, 0.42, 0.14).quadraticCurveTo(0.16, 0.16, 0, 0.08).closePath(), { at: [0.3, 1.98, 0.34], side, from: [0.04, 0.01], bend: (u) => -u * 0.5 });
  });
  s.as("glow", () => star(s, "head", "#fff3a8", [0, crown[1] - 0.07, 0.78], 0.07, [-0.5, 0, 0]));
  featherWings(s, [0.18, 1.06, -0.12], 1.22, { covert: "#ffffff", mid: "#c9f4ff", tip: "#4fb8e0" });
  // Cola de tres cintas que se mecen
  s.pivot("tail", [0, 0.9, -0.86]).pivot("flow", [0.5, 0.86, -1.02]);
  for (const [d, c] of [[0.16, "#8fd9f5"], [0, "#ffffff"], [-0.16, "#ffe9a3"]] as const) {
    s.sweep("tail", c, [[0, 0.9, -0.82], [0.26, 0.98 + d, -1.06], [0.52, 0.86 + d, -1.02]], (t) => 0.08 + 0.02 * t, { steps: 16, seg: 12 });
    s.sweep("flow", (t) => mix(c, "#8fd9f5", t * 0.6), [[0.46, 0.89 + d, -1.03], [0.8, 0.7 + d * 1.6, -0.86], [1.06, 0.86 + d * 2, -0.62], [1.26, 0.78 + d * 2.6, -0.46]], (t) => 0.1 * (1 - t * 0.9), { steps: 24, seg: 12 });
  }
  // Estrellas que lo orbitan
  s.pivot("orbit", [0, 1.5, -0.1]);
  s.as("glow", () => {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      star(s, "orbit", i % 2 ? "#ffffff" : "#ffe08a", [Math.sin(a) * 1.02, 1.5 + Math.sin(a * 2) * 0.16, -0.1 + Math.cos(a) * 1.02], i % 2 ? 0.045 : 0.07, [0, a, 0]);
    }
  });
  return { head: host, body: { p: [0, 0.95, -0.2], r: [0.32, 0.4, 0.5] }, eyes: [0.6, 0.18], mouth, crown };
}

// ── Obsidiana: mole volcánica ─────────────────────────────

function obsidiana(s: Sculpt): Figure {
  s.pivot("head", [0, 1.26, 0.46]);
  const rock = (t: number, n: THREE.Vector3) => mix("#4b4870", "#1d1b30", smooth(n.y * -1 + t * 0.2, -0.6, 0.9));
  s.sweep("body", rock, [[0, 0.6, -0.72], [0, 0.82, -0.36], [0, 1.16, 0.04], [0, 1.32, 0.34]], (t) => 0.34 + Math.sin(t * Math.PI * 0.86) * 0.24 - smooth(t, 0.7, 1) * 0.16, { steps: 40, seg: 36 });
  const chest: Host = { p: [0, 1.0, 0.04], r: [0.6, 0.54, 0.52] };
  s.blob("body", "#2f2c49", chest.p, chest.r);
  // Grietas por donde se ve el magma
  s.as("glow", () => {
    for (const [a, e, w, h, r] of [[0, -0.1, 0.05, 0.42, 0.15], [0.26, 0.12, 0.04, 0.3, -0.7], [-0.24, 0.0, 0.04, 0.32, 0.8], [0.4, -0.34, 0.035, 0.26, 0.5], [-0.42, -0.36, 0.035, 0.24, -0.5], [0.9, 0.1, 0.035, 0.36, 0.5], [-0.95, 0.15, 0.035, 0.34, -0.5]]) s.patch("body", "#ff7a1a", chest, [a, e], [w, h], { roll: r, lift: 0.02, point: 0.6 });
  });
  both((side, tag) => {
    // Brazos de gorila: apoya los nudillos
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.56, 1.14, 0.12]);
    s.blob(arm, "#3d3b5c", [side * 0.6, 1.1, 0.1], [0.28, 0.3, 0.28]);
    s.sweep(arm, rock, [[side * 0.62, 1.06, 0.12], [side * 0.76, 0.66, 0.16], [side * 0.72, 0.26, 0.34]], (t) => 0.19 + Math.sin(t * Math.PI) * 0.03);
    s.blob(arm, "#26243c", [side * 0.72, 0.19, 0.38], [0.23, 0.19, 0.23], { square: 2.6 });
    for (const d of [-0.62, 0, 0.62]) s.blob(arm, "#ffb04d", [side * 0.72 + d * 0.22, 0.1, 0.6], [0.045, 0.1, 0.045], { rot: [1.4, 0, 0], taper: 0.85 });
    for (const [dx, dy, r] of [[0.12, 1.36, 0.3], [0.26, 1.22, 0.8], [0.0, 1.42, -0.1]]) horn(s, arm, "#26243c", "#ff8c42", [[side * (0.56 + dx), dy - 0.1, 0.04], [side * (0.58 + dx * 1.3), dy + 0.06, 0], [side * (0.6 + dx * 1.7 + r * 0.03), dy + 0.22, -0.04]], 0.075);
    s.as("glow", () => s.patch(arm, "#ff7a1a", { p: [side * 0.6, 1.1, 0.1], r: [0.28, 0.3, 0.28] }, [side * 0.35, 0], [0.09, 0.6], { roll: side * 0.5, point: 0.7 }));
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.34, 0.52, -0.5]);
    s.blob(leg, "#3d3b5c", [side * 0.38, 0.42, -0.5], [0.23, 0.34, 0.28]);
    clawFoot(s, leg, "#26243c", "#ffb04d", [side * 0.38, 0, -0.44], 0.19);
  });
  const { host, mouth, crown } = dragonHead(s, { at: [0, 1.52, 0.6], k: 1.02, main: "#3d3b5c", light: "#5b5880", dark: "#15131f", long: 0.92, wide: 1.26, tall: 0.94, brow: "#1d1b30" });
  both((side) => {
    // Colmillos hacia arriba y cuernos de toro
    s.blob("head", "#fff0d9", [side * 0.2, mouth[1] + 0.01, mouth[2] - 0.05], [0.036, 0.1, 0.034], { taper: 0.85 });
    horn(s, "head", "#26243c", "#ff8c42", [[side * 0.3, crown[1] - 0.1, 0.5], [side * 0.6, crown[1] - 0.04, 0.46], [side * 0.76, crown[1] + 0.14, 0.56], [side * 0.68, crown[1] + 0.34, 0.66]], 0.12);
  });
  // Cristales ardientes en el lomo
  const shards: Array<[number, number, number, number, number, number]> = [[0, 1.66, 0.14, 0.34, -0.3, 0], [-0.2, 1.56, 0.0, 0.3, -0.45, 0.4], [0.22, 1.54, -0.02, 0.28, -0.45, -0.4], [0, 1.5, -0.24, 0.42, -0.75, 0], [-0.24, 1.28, -0.38, 0.3, -0.9, 0.5], [0.24, 1.28, -0.38, 0.3, -0.9, -0.5], [0, 1.16, -0.64, 0.32, -1.2, 0]];
  s.as("glow", () => shards.forEach(([x, y, z, h, rx, rz], i) => gem(s, "body", i % 2 ? "#ffb04d" : "#ff7a1a", [x, y, z], [h * 0.26, h, h * 0.26], [rx, i, rz])));
  batWings(s, { at: [0.3, 1.34, -0.24], size: 1.0, rise: 1.25, ragged: 0.13, bone: "#1d1b30", inner: "#35304f", outer: "#ff7a1a", claw: "#ffb04d" });
  s.pivot("tail", [0, 0.56, -0.86]);
  s.sweep("tail", rock, [[0, 0.6, -0.74], [-0.3, 0.3, -1.1], [-0.88, 0.24, -0.9], [-1.16, 0.5, -0.58]], (t) => 0.28 - 0.15 * t, { steps: 40, seg: 22 });
  s.blob("tail", "#26243c", [-1.18, 0.6, -0.54], [0.22, 0.2, 0.2], { square: 2.8 });
  s.as("glow", () => {
    for (let i = 0; i < 5; i += 1) gem(s, "tail", "#ff8c42", [-1.18 + Math.cos(i * 1.256) * 0.2, 0.6 + Math.sin(i * 1.256) * 0.2, -0.5], [0.055, 0.15, 0.055], [0, 0, i * 1.256 - Math.PI / 2]);
  });
  return { head: host, body: { p: [0, 1, 0], r: [0.62, 0.6, 0.6] }, eyes: [0.58, 0.14], mouth, crown, hatWidth: 0.8 };
}

export const DRAGONS: Record<string, Look> = {
  dragoncito: { main: "#ff7b54", dark: "#d94e2a", light: "#fff0c9", eye: { color: "#ffb52e", pupil: "round", size: 1.2 }, flap: "beat", mouthSize: 0.8, maw: 1.5, sculpt: dragoncito },
  draco_brasa: { main: "#f25c54", dark: "#b02c22", light: "#ffe2a8", eye: { color: "#ffc53d", pupil: "slit", size: 1.06 }, flap: "beat", flies: true, maw: 1.5, sculpt: brasa },
  draco_escama: { main: "#5c8099", dark: "#35505f", light: "#cbd5e1", eye: { color: "#7ee0c0", pupil: "slit", size: 0.92, shape: [0.98, 0.96] }, mouthSize: 1.15, maw: 1.5, fours: true, seat: 0.24, sculpt: escama },
  wyvern: { main: "#4ea8de", dark: "#1f5f8a", light: "#dff6ff", arms: "wing", eye: { color: "#ffcf3d", pupil: "slit", size: 0.84, tilt: 0.22 }, mouthSize: 0.75, flap: "beat", flies: true, maw: 1.5, sculpt: wyvern },
  draco_jade: { main: "#48b58a", dark: "#1c6b4b", light: "#f4f7d8", eye: { color: "#ffd54a", pupil: "slit", size: 0.88 }, mouthSize: 0.85, flies: true, maw: 1.5, seat: 0.2, sculpt: jade },
  dragon_rubi: { main: "#d93848", dark: "#7d1424", light: "#ffd98a", eye: { color: "#ffb52e", pupil: "slit", size: 0.94, tilt: 0.16 }, flap: "beat", flies: true, maw: 1.5, sculpt: rubi },
  dragon_celeste: { main: "#56cfe1", dark: "#2f9fc4", light: "#f4feff", eye: { color: "#3b82f6", pupil: "round", size: 0.9, lashes: "#1c6e8c" }, mouthSize: 0.75, flap: "beat", flies: true, maw: 1.5, fours: true, seat: 0.5, sculpt: celeste },
  dragon_obsidiana: { main: "#3d3b5c", dark: "#1d1b30", light: "#5b5880", lips: "#ff9a4d", eye: { color: "#ffa62b", pupil: "slit", size: 0.9, shape: [1, 0.95], tilt: 0.2, glow: true }, mouthSize: 1.15, flap: "beat", flies: true, maw: 1.5, seat: 0.24, sculpt: obsidiana },
};

