import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import { arm, bell, catHead, dogHead, ear, fourLegs, fuzz, mane, paw, pointEar, roundEar, saddle, strap, tuft } from "../fauna/beast";
import { birdLeg, foldedWing, radii } from "../fauna/birds";
import { dragonHead, hide } from "../mythic/dragons";
import { batWings, both, clawFoot, flame, gem, horn, leaf, mix, ramp, smooth, star } from "../mythic/kit";
import type { Host, JointName, Sculpt, V3 } from "../sculpt";

/** Fantasía adulta: guardián sentado, zorro de cinco colas, ajolote que nada, gato en su nube, sabio, gelatina, dormilón y bandido. */

const cheeks = (s: Sculpt, host: Host, color: string, az = 0.84, el = -0.24) => both((side) => s.patch("head", color, host, [side * az, el], [0.15, 0.09], { lift: 0.03 }));
const front = (host: Host, el = -0.3, out = 1.03): V3 => [0, host.p[1] + host.r[1] * Math.sin(el), host.p[2] + host.r[2] * Math.cos(el) * out];

// ── Drako: guardián sentado, con las alas abiertas ────────

function drako(s: Sculpt): Figure {
  const [jade, deep, cream, gold, ice] = ["#3fcdb8", "#157a6e", "#fff0c2", "#ffc94d", "#7ee6ff"];
  s.pivot("head", [0, 1.72, 0.2]);
  s.sweep("body", hide(jade, deep, cream, 13), [[0, 0.3, -0.4], [0, 0.52, -0.26], [0, 0.88, 0.0], [0, 1.24, 0.12], [0, 1.58, 0.12], [0, 1.88, 0.24]], radii(0.24, 0.4, 0.37, 0.33, 0.2, 0.17), { steps: 60, seg: 32 });
  const { host, mouth, crown } = dragonHead(s, { at: [0, 2.0, 0.34], k: 0.95, main: jade, light: cream, dark: deep, long: 1.02, wide: 0.86, brow: "#1f9c8a" });
  both((side, tag) => {
    // Ancas en el cuerpo; solo el pie se mueve, para que siempre esté sentado
    s.blob("body", jade, [side * 0.36, 0.34, -0.14], [0.2, 0.33, 0.36], { rot: [0.25, side * 0.2, 0] });
    for (const [y, z] of [[0.46, 0.02], [0.34, 0.1], [0.5, -0.16], [0.3, -0.08]]) s.blob("body", "#2fae9b", [side * 0.53, y, z], [0.03, 0.05, 0.055]);
    s.pivot(`leg${tag}`, [side * 0.4, 0.1, 0.04]);
    clawFoot(s, `leg${tag}`, jade, "#fff7dd", [side * 0.43, 0, 0.1], 0.135);
    const fore = `arm${tag}` as const;
    s.pivot(fore, [side * 0.25, 1.0, 0.16]);
    s.blob(fore, jade, [side * 0.27, 0.98, 0.15], [0.14, 0.22, 0.17]);
    s.sweep(fore, (t) => mix(jade, deep, smooth(t, 0.55, 1) * 0.5), [[side * 0.28, 0.98, 0.16], [side * 0.29, 0.56, 0.24], [side * 0.24, 0.1, 0.34]], (t) => 0.125 - 0.035 * t, { steps: 24, seg: 16 });
    clawFoot(s, fore, jade, "#fff7dd", [side * 0.23, 0, 0.34], 0.115);
    strap(s, fore, gold, [side * 0.255, 0.26, 0.315], 0.105, 0.04);
    // Astas doradas de tres puntas
    horn(s, "head", gold, "#fffbe6", [[side * 0.16, crown[1] - 0.06, 0.24], [side * 0.3, crown[1] + 0.2, 0.1], [side * 0.28, crown[1] + 0.52, 0.0]], 0.07, 5);
    horn(s, "head", gold, "#fffbe6", [[side * 0.27, crown[1] + 0.14, 0.12], [side * 0.46, crown[1] + 0.26, 0.14], [side * 0.52, crown[1] + 0.42, 0.12]], 0.045);
    s.pivot(`ear${tag}`, [side * 0.34, 2.02, 0.22]);
    for (let i = 0; i < 3; i += 1) leaf(s, `ear${tag}`, i % 2 ? gold : "#ffe08a", [side * 0.33, 2.04 - i * 0.07, 0.24], [side, 0.55 - i * 0.42, -0.6], [0, 0.4, 1], 0.36 - i * 0.05, 0.065, { thick: 0.025 });
  });
  batWings(s, { at: [0.2, 1.3, -0.14], size: 1.02, bone: gold, inner: "#ffb52e", outer: "#fff2b8", claw: "#fff7dd", rise: 1.35 });
  // Cresta de cristal de la frente a la cola
  s.as("glow", () => {
    for (const [y, z, k, lean] of [[2.36, 0.24, 0.7, 0.1], [2.24, 0.0, 0.95, -0.7], [1.98, -0.08, 1.05, -1.1], [1.68, -0.14, 1.1, -1.2], [1.34, -0.24, 1.1, -1.2], [0.98, -0.4, 1, -1.1], [0.66, -0.64, 0.8, -1]] as const) gem(s, y > 1.9 ? "head" : "body", y > 1.9 ? ice : "#b8fff4", [0, y, z], [0.035 * k, 0.15 * k, 0.07 * k], [lean, 0, 0]);
    // Constelación en el pecho
    const sky: V3[] = [[-0.14, 1.2, 0.44], [0.02, 1.06, 0.43], [0.15, 0.9, 0.38], [-0.05, 0.76, 0.35], [-0.16, 0.92, 0.37]];
    for (const p of sky) star(s, "body", "#fff6b0", p, 0.045);
    for (let i = 1; i < sky.length; i += 1) s.sweep("body", "#ffe07a", [sky[i - 1], sky[i]], () => 0.007, { steps: 4, seg: 6 });
    gem(s, "body", ice, [0, 1.44, 0.34], [0.085, 0.12, 0.06]);
  });
  strap(s, "body", gold, [0, 1.52, 0.12], 0.215, 0.045, 1, [0.25, 0, 0]);
  // La cola rodea las patas y sostiene un lucero
  s.pivot("tail", [0, 0.28, -0.5]);
  s.sweep("tail", (t, n) => (n.y < -0.5 ? new THREE.Color(cream) : mix(jade, deep, t * 0.8)), [[0, 0.3, -0.44], [0.3, 0.17, -0.72], [0.78, 0.15, -0.52], [0.94, 0.15, 0.0], [0.8, 0.24, 0.42], [0.86, 0.5, 0.56]], (t) => 0.18 - 0.135 * t, { steps: 50, seg: 18 });
  for (const d of [-1, 1]) leaf(s, "tail", gold, [0.86, 0.5, 0.56], [d * 0.7, 0.8, 0.1], [0, 0, 1], 0.28, 0.07, { thick: 0.03 });
  s.as("glow", () => star(s, "tail", "#fff6b0", [0.87, 0.76, 0.56], 0.13));
  return { head: host, body: { p: [0, 0.85, 0], r: [0.42, 0.55, 0.42] }, eyes: [0.58, 0.16], mouth, crown };
}

// ── Ignis: zorro solar de cinco colas ─────────────────────

function ignis(s: Sculpt): Figure {
  const [fur, dark, cream, sun] = ["#ff7a3d", "#6b2415", "#fff3dd", "#ffe45e"];
  s.pivot("head", [0, 1.5, 0.42]);
  s.sweep("body", saddle(fur, "#d84e1c", cream, 0.4), [[0, 0.98, -0.66], [0, 0.96, -0.34], [0, 0.98, 0.08], [0, 1.2, 0.36], [0, 1.56, 0.44]], radii(0.2, 0.26, 0.28, 0.24, 0.16), { steps: 52, seg: 30 });
  for (const [y, z, r, len, n] of [[1.44, 0.42, 0.18, 0.34, 15], [1.26, 0.42, 0.21, 0.36, 13], [1.08, 0.38, 0.16, 0.32, 7]] as const) mane(s, "body", [cream, "#ffe3bd"], [0, y, z], r, n, len, { down: 0.95, w: 0.1, arc: y > 1.4 ? Math.PI : y > 1.2 ? 1.9 : 1.0 });
  const { host, mouth, crown } = dogHead(s, { at: [0, 1.82, 0.5], k: 1.0, main: fur, light: cream, nose: "#3a1a14", long: 1.34, wide: 0.9, blush: "#ffb199" });
  both((side, tag) => {
    for (const [dy, c, len] of [[0.02, fur, 0.26], [-0.08, cream, 0.32], [-0.17, cream, 0.26]] as const) tuft(s, "head", c, [side * 0.3, 1.8 + dy, 0.48], [side, -0.25 + dy * 2, -0.35], len, 0.09);
    ear(s, tag, fur, "#ffe3bd", [[side * 0.2, 2.06, 0.44], [side * 0.31, 2.36, 0.4], [side * 0.37, 2.68, 0.38]], pointEar(0.17), { flat: 0.5, tip: dark });
    // Trazos de máscara ritual
    s.patch("head", "#d8311c", host, [side * 1.02, 0.04], [0.2, 0.045], { point: 0.8, lift: 0.03, roll: side * 0.25 });
    s.patch("head", "#d8311c", host, [side * 0.26, 0.78], [0.07, 0.15], { point: 0.8, lift: 0.03, roll: side * -0.35 });
  });
  // Sol en la frente
  s.as("glow", () => {
    s.blob("head", sun, [0, 2.06, 0.755], [0.05, 0.05, 0.03]);
    for (let i = 0; i < 8; i += 1) s.blob("head", "#ffb52e", [Math.sin(i * 0.785) * 0.085, 2.06 + Math.cos(i * 0.785) * 0.085, 0.745], [0.012, 0.028, 0.012], { rot: [0, 0, -i * 0.785] });
  });
  fourLegs(s, { main: fur, sock: dark, x: 0.2, hip: 0.84, front: 0.28, back: -0.5, r: 0.095, from: 0.38 });
  // Brasas en los tobillos
  both((side, tag) => {
    for (const [joint, x, z] of [[`arm${tag}`, 0.2, 0.26], [`leg${tag}`, 0.208, -0.58]] as const) flame(s, joint, [side * (x + 0.07), 0.2, z - 0.03], 0.42, ["#ff5a1c", "#ffb52e", "#fff3a6"], side);
  });
  // Abanico de colas: cada una acaba ardiendo
  s.pivot("tail", [0, 1.04, -0.78]).pivot("flow", [0, 1.04, -0.78]);
  for (let i = 0; i < 5; i += 1) {
    const a = (i - 2) * 0.52;
    const joint: JointName = i % 2 ? "flow" : "tail";
    const z = -1.0 - (i % 2) * 0.12;
    const at = (r: number, lift = 0): V3 => [Math.sin(a) * r, 1.1 + Math.cos(a) * r * 0.95 + lift, z];
    const tip = at(1.3);
    s.sweep(joint, (t) => ramp(t, "#d84e1c", fur, fur, "#ffb52e", sun), [[0, 1.02, -0.74], [Math.sin(a) * 0.3, 1.02, -0.98], at(0.62, -0.04), at(1.02), tip], (t) => 0.06 + 0.15 * Math.sin(smooth(t, 0, 1) * Math.PI * 0.86), { steps: 40, seg: 18 });
    flame(s, joint, [tip[0] - Math.sin(a) * 0.14, tip[1] - 0.16, z + 0.02], 0.95, ["#ff8a1c", "#ffc53a", "#fff6b8"], Math.sin(a) * 0.9);
  }
  s.pivot("orbit", [0, 1.1, 0]);
  s.as("glow", () => {
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      s.blob("orbit", i % 2 ? "#ffb52e" : sun, [Math.sin(a) * 1.0, 0.9 + (i % 3) * 0.28, Math.cos(a) * 1.0], [0.024, 0.036, 0.024], { taper: 0.6 });
    }
  });
  return { head: host, body: { p: [0, 1.0, 0], r: [0.3, 0.34, 0.6] }, eyes: [0.52, 0.12], mouth, crown };
}

// ── Axol: ajolote que nada en el aire ─────────────────────

function axol(s: Sculpt): Figure {
  const [skin, rose, pale, mint] = ["#ffa3cd", "#e0609a", "#fff0f7", "#72efdd"];
  s.pivot("head", [0, 1.38, 0.2]);
  const along: V3[] = [[0, 1.44, 0.3], [0, 1.22, 0.1], [-0.02, 0.94, -0.12], [0.06, 0.62, -0.28], [0.36, 0.34, -0.36], [0.78, 0.42, -0.36], [1.02, 0.82, -0.36], [0.94, 1.22, -0.36]];
  s.sweep("body", (t, n) => mix(skin, rose, smooth(-n.z, 0.1, 1) * 0.35 + t * 0.2).lerp(new THREE.Color(pale), smooth(n.z, 0.35, 0.55)), along.slice(0, 4), radii(0.27, 0.29, 0.27, 0.18), { steps: 46, seg: 30 });
  s.pivot("tail", [0.06, 0.66, -0.26]);
  s.sweep("tail", (t) => mix(skin, rose, 0.1 + t * 0.6), [[0.03, 0.78, -0.22], ...along.slice(3)], (t) => 0.2 * (1 - t * 0.9), { steps: 46, seg: 20 });
  // Aleta de cristal que recorre la cola por los dos cantos
  const curve = new THREE.CatmullRomCurve3(along.slice(3).map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal");
  const edge = (side: number) => Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const [p, d] = [curve.getPointAt(t), curve.getTangentAt(t)];
    const w = 0.13 * (1 - t) + 0.2 * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.7 * (1 + 0.1 * Math.cos(t * 34)) * (t > 0.02 ? 1 : 0);
    return new THREE.Vector2(p.x - d.y * side * w, p.y + d.x * side * w);
  });
  const last = curve.getPointAt(1);
  const ring = [...edge(1), new THREE.Vector2(last.x - 0.1, last.y + 0.24), ...edge(-1).reverse()];
  s.as("gel", () => {
    // Por tramos: la aleta es curva y no se puede rellenar desde un solo centro
    for (let i = 0; i < 24; i += 1) {
      const quad = new THREE.Shape([ring[i], ring[i + 1], ring[ring.length - 2 - i], ring[ring.length - 1 - i]]);
      const g = new THREE.ShapeGeometry(quad);
      for (const turn of [0, Math.PI]) s.solid("tail", i % 2 ? "#5fe3d0" : mint, turn ? flipFace(g.clone()) : g.clone(), [0, 0, -0.36]);
    }
  });
  leaf(s, "tail", mint, [last.x + 0.02, last.y - 0.04, -0.36], [-0.3, 1, 0], [0, 0, 1], 0.4, 0.1, { thick: 0.02 });
  // Cabeza ancha y plana
  const host: Host = { p: [0, 1.66, 0.4], r: [0.54, 0.33, 0.4] };
  s.blob("head", skin, host.p, host.r, { square: 2.2 });
  s.blob("head", pale, [0, 1.52, 0.5], [0.37, 0.17, 0.3]);
  cheeks(s, host, "#ff6fae", 0.98, -0.16);
  both((side, tag) => {
    // Branquias como helechos
    const joint = `ear${tag}` as const;
    s.pivot(joint, [side * 0.44, 1.72, 0.28]);
    for (const [a, len] of [[1.02, 0.62], [0.4, 0.68], [-0.22, 0.54]]) {
      const at = (t: number): V3 => [side * (0.42 + Math.cos(a) * len * t), 1.7 + a * 0.1 + Math.sin(a) * len * t + 0.14 * t * t, 0.26 - 0.22 * t];
      s.sweep(joint, (t) => mix(skin, rose, smooth(t, 0, 0.4)), [at(0), at(0.5), at(1)], (t) => 0.062 - 0.045 * t, { steps: 18, seg: 10 });
      for (let i = 1; i < 9; i += 1) {
        const t = i / 8.6;
        for (const n of [-1, 1]) {
          const b = a + n * 1.0;
          tuft(s, joint, i % 2 ? "#ff5fa2" : "#ff8fc4", at(t), [side * Math.cos(b), Math.sin(b) + 0.2, -0.1], 0.2 - t * 0.08, 0.03, { detail: 5 });
        }
      }
      s.as("glow", () => s.blob(joint, mint, at(1), [0.034, 0.034, 0.034]));
    }
    // Manitas que reman y patas recogidas
    const hand = `arm${tag}` as const;
    s.pivot(hand, [side * 0.24, 1.18, 0.16]);
    s.sweep(hand, skin, [[side * 0.2, 1.18, 0.16], [side * 0.44, 1.04, 0.24], [side * 0.56, 1.1, 0.38]], (t) => 0.075 - 0.02 * t, { steps: 18, seg: 14 });
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.18, 0.74, -0.16]);
    s.sweep(leg, skin, [[side * 0.1, 0.76, -0.16], [side * 0.34, 0.62, -0.08], [side * 0.42, 0.5, 0.06]], (t) => 0.085 - 0.03 * t, { steps: 18, seg: 14 });
    for (const [j, x, y, z] of [[hand, 0.57, 1.11, 0.39], [leg, 0.42, 0.49, 0.07]] as const) for (const d of [-0.9, -0.3, 0.3, 0.9]) tuft(s, j, "#ff8abf", [side * x, y, z], [side * (0.6 + Math.cos(d) * 0.4), Math.sin(d), 0.6], 0.13, 0.03, { flat: 1 });
    for (const [az, el, r] of [[0.5, 0.78, 0.05], [0.84, 0.56, 0.035], [0.16, 0.66, 0.03]]) s.patch("head", mint, host, [side * az, el], [r, r], { lift: 0.03 });
  });
  // Diadema y espinazo de cristal
  s.as("glow", () => {
    for (const [x, k] of [[-0.24, 0.7], [-0.12, 0.95], [0, 1.25], [0.12, 0.95], [0.24, 0.7]]) gem(s, "hat", x ? mint : "#d6fff8", [x, 1.98 + 0.04 * k - x * x * 0.5, 0.34], [0.042 * k, 0.13 * k, 0.042 * k], [0, 0, -x * 1.5]);
    for (const [y, z, k] of [[1.34, -0.2, 1], [1.1, -0.34, 0.95], [0.84, -0.44, 0.8]]) gem(s, "body", "#b8fff4", [0, y, z], [0.04 * k, 0.15 * k, 0.07 * k], [-0.9, 0, 0]);
  });
  s.pivot("orbit", [0, 1.1, 0]);
  s.as("gel", () => {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const r = 0.045 + ((i * 5) % 4) * 0.022;
      s.blob("orbit", i % 2 ? "#c9f7ff" : "#e6fbff", [Math.sin(a) * 1.0, 0.8 + ((i * 3) % 5) * 0.2, Math.cos(a) * 1.0], [r, r, r], { detail: 12 });
    }
  });
  return { head: host, body: { p: [0, 1.0, 0], r: [0.32, 0.5, 0.32] }, eyes: [0.72, 0.12], mouth: front(host, -0.18, 1.05), crown: [0, 1.98, 0.36], hatWidth: 0.86 };
}

/** La misma lámina vista por detrás. */
function flipFace(g: THREE.BufferGeometry) {
  const index = [...g.index!.array];
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  return g.setIndex(index);
}

// ── Nimbo: gato tumbado en su nube ────────────────────────

function nimbo(s: Sculpt): Figure {
  const [fur, stripe, white, shade] = ["#c3d8f7", "#7f9fd0", "#ffffff", "#b5cdee"];
  s.pivot("head", [0, 1.16, 0.28]);
  // La nube
  fuzz(s, "body", [white, "#eef5ff", white, shade], [0, 0.52, -0.04], [0.76, 0.24, 0.52], 44, 0.78);
  for (const [x, z, r] of [[-0.74, 0.02, 0.23], [0.76, -0.02, 0.22], [-0.52, 0.34, 0.2], [0.54, 0.32, 0.2], [0, 0.44, 0.2]]) s.blob("body", white, [x, 0.52, z], [r, r * 0.9, r]);
  // Gato en postura de hogaza, atigrado
  s.sweep("body", (t, n) => ((t * 9) % 1 < 0.36 && n.y > 0.1 && t < 0.72 ? new THREE.Color(stripe) : mix(fur, white, smooth(-n.y, 0.2, 0.5))), [[0, 0.9, -0.54], [0, 0.96, -0.22], [0, 1.0, 0.08], [0, 1.24, 0.26]], radii(0.26, 0.35, 0.32, 0.21), { steps: 60, seg: 30 });
  const { host, mouth, crown } = catHead(s, { at: [0, 1.52, 0.34], k: 1.1, main: fur, light: white, nose: "#ff86ab", dark: "#7f93b8" });
  both((side, tag) => {
    ear(s, tag, fur, "#ffb3cb", [[side * 0.28, 1.74, 0.3], [side * 0.38, 1.94, 0.28], [side * 0.44, 2.14, 0.3]], pointEar(0.165), { flat: 0.5, tip: stripe });
    for (const [az, el, w] of [[1.18, 0.14, 0.2], [1.2, -0.04, 0.17]]) s.patch("head", stripe, host, [side * az, el], [w, 0.045], { point: 0.7, lift: 0.025 });
    s.patch("head", stripe, host, [side * 0.2, 0.92], [0.05, 0.2], { point: 0.7, lift: 0.025, roll: side * 0.15 });
    // Manos colgando por el borde
    const a = `arm${tag}` as const;
    s.pivot(a, [side * 0.2, 0.9, 0.34]);
    s.sweep(a, (t) => mix(fur, white, smooth(t, 0.4, 0.55)), [[side * 0.2, 0.92, 0.26], [side * 0.22, 0.86, 0.54], [side * 0.23, 0.6, 0.67]], () => 0.1, { steps: 26, seg: 18 });
    s.blob(a, white, [side * 0.23, 0.55, 0.69], [0.115, 0.11, 0.1]);
    for (const d of [-0.55, 0, 0.55]) s.blob(a, white, [side * 0.23 + d * 0.11, 0.49, 0.75], [0.04, 0.05, 0.045]);
    // Patas traseras asomando
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.3, 0.78, -0.4]);
    s.blob(leg, fur, [side * 0.34, 0.82, -0.32], [0.17, 0.22, 0.26]);
    s.blob(leg, white, [side * 0.44, 0.7, -0.08], [0.1, 0.085, 0.16]);
  });
  s.patch("head", stripe, host, [0, 0.96], [0.05, 0.24], { point: 0.7, lift: 0.025 });
  strap(s, "body", "#ff86ab", [0, 1.24, 0.27], 0.215, 0.05, 1, [0.35, 0, 0]);
  bell(s, [0, 1.15, 0.51], 0.07);
  // Cola que se vuelve cúmulo
  s.pivot("tail", [0.16, 0.9, -0.62]);
  s.sweep("tail", (t) => ((t * 6) % 1 < 0.35 ? stripe : fur), [[0.08, 0.92, -0.58], [0.46, 0.94, -0.82], [0.72, 1.2, -0.78]], () => 0.095, { steps: 40, seg: 16 });
  for (const [x, y, r] of [[0.78, 1.34, 0.19], [0.72, 1.58, 0.22], [0.86, 1.78, 0.2], [0.68, 1.86, 0.2], [0.78, 2.02, 0.15]]) s.blob("tail", y > 1.7 ? white : "#eef5ff", [x, y, -0.76], [r, r * 0.95, r]);
  // Aureola, llovizna y un rayito juguetón
  s.as("glow", () => {
    s.solid("hat", "#ffe38a", new THREE.TorusGeometry(0.23, 0.028, 12, 44), [0, 2.16, 0.26], [1.3, 0, 0]);
    const zap = new THREE.Shape().moveTo(0.05, 0.16).lineTo(-0.07, -0.01).lineTo(0, -0.01).lineTo(-0.04, -0.17).lineTo(0.08, 0.03).lineTo(0.01, 0.03).closePath();
    s.solid("body", "#ffd93b", new THREE.ExtrudeGeometry(zap, { depth: 0.04, bevelEnabled: false }), [-0.52, 0.2, 0.3], [0, 0, -0.15]);
    for (const [x, z, y] of [[0.5, 0.3, 0.2], [0.24, 0.42, 0.13], [-0.2, 0.4, 0.17], [0.62, 0, 0.12]]) s.blob("body", "#7cc4ff", [x, y, z], [0.028, 0.055, 0.028], { taper: 0.7 });
  });
  return { head: host, body: { p: [0, 0.7, 0], r: [0.6, 0.36, 0.5] }, eyes: [0.47, 0.06], mouth, crown };
}

// ── Búhos: el sabio del Bestiario ─────────────────────────

function buhos(s: Sculpt): Figure {
  const [indigo, night, cream, gold] = ["#5f82b8", "#2c4472", "#fff1cf", "#f2b84b"];
  s.pivot("head", [0, 1.42, 0.04]);
  s.sweep("body", (t, n) => {
    return mix(indigo, night, smooth(-n.z, 0, 1) * 0.6).lerp(mix(cream, "#f3d9a0", 1 - t), smooth(n.z, 0.3, 0.42));
  }, [[0, 0.44, -0.14], [0, 0.72, -0.08], [0, 1.1, -0.02], [0, 1.5, 0.02]], radii(0.28, 0.46, 0.47, 0.34), { steps: 96, seg: 48 });
  // Pechera de plumas en escama
  const chest: Host = { p: [0, 1.0, -0.05], r: [0.47, 0.6, 0.465] };
  for (let row = 0; row < 5; row += 1)
    for (let i = 0; i < 5 - (row % 2); i += 1) s.patch("body", row % 2 ? "#dda24c" : "#c98a3a", chest, [(i - (4 - (row % 2)) / 2) * 0.36, 0.34 - row * 0.24], [0.1, 0.085], { lift: 0.03, point: 0.75, roll: Math.PI });
  const host: Host = { p: [0, 1.74, 0.06], r: [0.5, 0.37, 0.41] };
  s.blob("head", indigo, host.p, host.r, { square: 2.2 });
  s.shell("head", (t) => mix(indigo, night, t * 0.7), host, (az) => 0.62 - 1.1 * smooth(Math.abs(Math.atan2(Math.sin(az), Math.cos(az))), 1.1, 1.7), { out: 1.03 });
  both((side, tag) => {
    // Disco facial con rayos de pluma
    s.patch("head", "#c9964a", host, [side * 0.44, 0.0], [0.5, 0.56], { lift: 0.03 });
    s.patch("head", cream, host, [side * 0.43, 0.0], [0.44, 0.5], { lift: 0.055 });
    for (let i = 0; i < 9; i += 1) {
      const a = -1.5 + i * 0.37;
      s.patch("head", "#e9c98d", host, [side * (0.43 + Math.cos(a) * 0.33), Math.sin(a) * 0.38], [0.085, 0.018], { roll: side * a, lift: 0.075 });
    }
    // Cejas-penacho de sabio
    const joint = `ear${tag}` as const;
    s.pivot(joint, [side * 0.26, 1.98, 0.2]);
    for (let i = 0; i < 4; i += 1) tuft(s, joint, i % 2 ? cream : night, [side * (0.12 + i * 0.075), 1.97 + i * 0.015, 0.36 - i * 0.055], [side * 0.85, 0.5 + i * 0.13, -0.25], 0.5 - i * 0.05, 0.065, { flat: 0.5 });
    // Gafas de montura dorada
    const [x, z] = [host.r[0] * Math.sin(0.43), host.p[2] + host.r[2] * Math.cos(0.43)];
    s.solid("head", "#ffce4f", new THREE.TorusGeometry(0.178, 0.02, 10, 40), [side * x * 1.05, 1.755, z + 0.075], [0, side * 0.34, 0]);
  });
  s.sweep("head", "#ffce4f", [[-0.05, 1.77, 0.53], [0, 1.795, 0.545], [0.05, 1.77, 0.53]], () => 0.018, { steps: 8, seg: 8 });
  foldedWing(s, [0.45, 1.12, -0.04], 1.28, [indigo, night, gold], 0.62);
  s.as("glow", () => both((side, tag) => {
    for (const [y, z, r] of [[1.2, 0.06, 0.045], [1.06, -0.08, 0.035], [0.96, 0.05, 0.03]]) star(s, `arm${tag}`, "#ffe9a0", [side * 0.57, y, z], r, [0, side * 1.5, 0]);
  }));
  birdLeg(s, gold, cream, [0.2, 0.58, -0.02], 0.088, { claw: "#33251a" });
  both((side, tag) => mane(s, `leg${tag}`, [cream, "#e9c98d"], [side * 0.2, 0.48, -0.02], 0.1, 10, 0.26, { down: 1.8, w: 0.065 }));
  s.pivot("tail", [0, 0.6, -0.42]);
  for (const d of [-2, -1, 0, 1, 2]) {
    tuft(s, "tail", d % 2 ? indigo : night, [d * 0.06, 0.62, -0.4], [d * 0.16, -0.62, -0.85], 0.56 - Math.abs(d) * 0.04, 0.09, { flat: 0.3 });
    s.blob("tail", gold, [d * 0.115, 0.36, -0.75], [0.06, 0.024, 0.03], { rot: [0.6, 0, 0] });
  }
  // Birrete con borla
  s.lathe("hat", night, [[0.3, 0.13], [0.33, 0.0], [0.34, -0.06], [0.3, -0.07]], { at: [0, 2.06, 0.02], rot: [-0.08, 0, 0.05], deep: 0.9, steps: 12, seg: 44 });
  s.solid("hat", "#24365c", new THREE.BoxGeometry(0.78, 0.035, 0.78), [0, 2.2, 0.01], [-0.08, Math.PI / 4, 0.05]);
  s.blob("hat", gold, [0, 2.23, 0.01], [0.035, 0.022, 0.035]);
  s.sweep("hat", gold, [[0, 2.235, 0.01], [0.28, 2.245, 0.18], [0.4, 2.18, 0.24], [0.41, 2.02, 0.25]], () => 0.012, { steps: 20, seg: 8 });
  for (let i = 0; i < 6; i += 1) s.sweep("hat", i % 2 ? gold : "#ffd98a", [[0.41, 2.03, 0.25], [0.41 + Math.cos(i) * 0.03, 1.87, 0.25 + Math.sin(i) * 0.03]], () => 0.014, { steps: 5, seg: 6 });
  // Correa con el Bestiario colgado y pergaminos a la espalda
  s.sweep("body", "#7a4a28", [[-0.34, 1.42, 0.2], [-0.06, 1.2, 0.465], [0.24, 0.92, 0.42], [0.4, 0.74, 0.22]], () => 0.026, { steps: 26, seg: 8 });
  s.blob("body", "#8c2f4b", [0.36, 0.66, 0.34], [0.14, 0.17, 0.055], { rot: [0, 0.6, 0.1], square: 8 });
  s.blob("body", "#fff6df", [0.372, 0.66, 0.345], [0.13, 0.155, 0.042], { rot: [0, 0.6, 0.1], square: 8 });
  s.as("glow", () => star(s, "body", "#ffe07a", [0.395, 0.67, 0.392], 0.06, [0, 0.6, 0.1]));
  for (const [x, y, lean] of [[-0.16, 1.3, 0.35], [0.0, 1.36, 0.1], [0.15, 1.3, -0.25]]) {
    s.solid("body", "#fff1cf", new THREE.CylinderGeometry(0.06, 0.06, 0.62, 18), [x, y, -0.5], [0.12, 0, lean]);
    s.solid("body", "#d94f5c", new THREE.TorusGeometry(0.062, 0.014, 8, 20), [x, y + 0.06, -0.49], [Math.PI / 2 + 0.12, lean, 0]);
  }
  return { head: host, body: { p: [0, 1.0, 0], r: [0.46, 0.5, 0.44] }, eyes: [0.43, 0.02], mouth: [0, 1.62, 0.5], beak: [0, 1.67, 0.49], crown: [0, 2.06, 0.04] };
}

// ── Slime Real: gelatina con tesoro dentro ────────────────

function slimeRey(s: Sculpt): Figure {
  const [jelly, deep, pale, gold] = ["#63e37f", "#1f9a45", "#d6ffdd", "#ffd23f"];
  s.pivot("head", [0, 0.12, 0]);
  const host: Host = { p: [0, 1.1, 0.06], r: [0.66, 0.6, 0.6] };
  const profile: Array<[number, number]> = [[0.02, 1.76], [0.2, 1.72], [0.42, 1.58], [0.58, 1.36], [0.66, 1.08], [0.72, 0.76], [0.84, 0.42], [0.98, 0.16], [0.96, 0.06], [0.7, 0.02], [0.03, 0.02]];
  s.as("gel", () => s.lathe("head", (t, a) => ramp(t, pale, "#8ff0a2", jelly, "#45cf66", deep).lerp(new THREE.Color(pale), smooth(Math.cos(a + 0.9), 0.9, 1) * 0.5 * (1 - t)), profile, { steps: 60, seg: 84, deep: 0.92, fold: (t, a) => 0.07 * smooth(t, 0.55, 0.85) * Math.cos(a * 7 + 0.5) }));
  // Corazón denso: da cuerpo y sostiene la cara
  s.lathe("head", (t) => ramp(t, "#a5f5b3", "#58d874", "#2fb455"), [[0.02, 1.62], [0.2, 1.57], [0.38, 1.42], [0.5, 1.18], [0.56, 0.86], [0.66, 0.5], [0.82, 0.18], [0.7, 0.05], [0.02, 0.05]], { steps: 40, seg: 60, deep: 0.9, fold: (t, a) => 0.07 * smooth(t, 0.55, 0.85) * Math.cos(a * 7 + 0.5) });
  // Lo que se ha tragado: cereza, caramelo, estrella, moneda y burbujas
  s.blob("head", "#e0233f", [-0.44, 0.92, 0.22], [0.085, 0.08, 0.085]);
  s.sweep("head", "#3c6b2b", [[-0.44, 0.99, 0.22], [-0.42, 1.08, 0.22], [-0.37, 1.13, 0.2]], () => 0.011, { steps: 8, seg: 6 });
  s.blob("head", "#ff8fc4", [0.5, 0.62, 0.3], [0.085, 0.07, 0.07]);
  both((side) => s.blob("head", "#ff5c9a", [0.5 + side * 0.115, 0.62, 0.3], [0.055, 0.06, 0.02]));
  s.solid("head", gold, new THREE.CylinderGeometry(0.1, 0.1, 0.03, 28), [-0.58, 0.44, 0.36], [1.3, 0, 0.5]);
  s.as("glow", () => star(s, "head", "#fff3a0", [0.46, 1.16, 0.14], 0.085, [0, 0.3, 0.3]));
  for (const [x, y, z, r] of [[-0.3, 1.46, 0.2, 0.05], [0.26, 1.5, 0.16, 0.036], [0.52, 0.9, 0.24, 0.045], [-0.56, 0.68, 0.24, 0.036], [0.14, 1.6, 0.1, 0.028], [0.66, 0.38, 0.36, 0.04]]) s.blob("head", "#f0fff3", [x, y, z], [r, r, r]);
  cheeks(s, host, "#ff8fa3", 0.66, -0.2);
  // Brillo de gelatina recién desmoldada
  s.as("glow", () => {
    s.patch("head", "#f4fff6", host, [-0.62, 0.66], [0.17, 0.075], { roll: 0.55, lift: 0.045 });
    s.patch("head", "#f4fff6", host, [-0.88, 0.4], [0.055, 0.05], { lift: 0.045 });
  });
  both((side, tag) => {
    const joint = `arm${tag}` as const;
    const hand: V3 = side < 0 ? [-0.98, 0.82, 0.24] : [0.98, 0.98, 0.22];
    s.pivot(joint, [side * 0.6, 0.9, 0.06]);
    s.as("gel", () => {
      s.sweep(joint, (t) => mix(jelly, pale, t * 0.6), [[side * 0.56, 0.92, 0.06], [side * 0.82, 0.78, 0.14], hand], (t) => 0.13 - 0.03 * t, { steps: 20, seg: 16 });
      s.blob(joint, "#a5f5b3", hand, [0.135, 0.13, 0.125]);
    });
    s.blob(joint, "#58d874", hand, [0.08, 0.08, 0.075]);
    // Su corte: dos slimes diminutos
    const [x, z] = [side * 1.06, side < 0 ? 0.42 : 0.5];
    s.as("gel", () => s.blob("root", side < 0 ? "#7be8ff" : "#ffa8d6", [x, 0.13, z], [0.17, 0.15, 0.16], { taper: 0.3 }));
    s.blob("root", side < 0 ? "#4cc9ee" : "#ff7fc0", [x, 0.1, z], [0.1, 0.08, 0.09]);
    for (const d of [-1, 1]) s.blob("root", "#1c1230", [x + d * 0.05, 0.15, z + 0.145], [0.018, 0.026, 0.012]);
  });
  // Corona imperial hundida en la gelatina
  const rim = 0.33;
  s.lathe("hat", (t) => (t > 0.72 ? "#e0a11f" : gold), [[rim - 0.03, 1.86], [rim, 1.84], [rim + 0.01, 1.7], [rim + 0.03, 1.66], [rim, 1.6], [rim - 0.03, 1.6]], { steps: 16, seg: 64 });
  s.blob("hat", "#c22543", [0, 1.84, 0], [0.29, 0.22, 0.29]);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    if (i % 2 === 0) s.sweep("hat", gold, [[x * rim, 1.8, z * rim], [x * 0.36, 2.02, z * 0.36], [x * 0.2, 2.16, z * 0.2], [0, 2.12, 0]], () => 0.034, { steps: 18, seg: 10 });
    else s.blob("hat", gold, [x * rim, 1.92, z * rim], [0.05, 0.11, 0.05], { taper: 0.7 });
    s.blob("hat", "#ffffff", [x * (i % 2 ? rim : 0.345), i % 2 ? 2.04 : 1.98, z * (i % 2 ? rim : 0.345)], [0.032, 0.032, 0.032]);
    s.as("glow", () => gem(s, "hat", ["#ff5c6c", "#5cc8ff"][i % 2], [x * (rim + 0.02), 1.755, z * (rim + 0.02)], [0.04, 0.05, 0.04]));
  }
  s.blob("hat", gold, [0, 2.2, 0], [0.065, 0.065, 0.065]);
  for (const r of [0, Math.PI / 2]) s.blob("hat", gold, [0, 2.32, 0], [0.022, 0.08, 0.022], { rot: [0, 0, r], square: 5 });
  // Cetro
  s.sweep("armR", gold, [[1.02, 0.56, 0.26], [1.0, 1.0, 0.25], [0.98, 1.4, 0.24]], () => 0.03, { steps: 12, seg: 12 });
  s.blob("armR", "#e0a11f", [0.98, 1.42, 0.24], [0.065, 0.04, 0.065]);
  s.as("glow", () => gem(s, "armR", "#ff5c6c", [0.975, 1.57, 0.24], [0.1, 0.14, 0.1]));
  return { head: host, body: { p: [0, 0.6, 0], r: [0.78, 0.6, 0.7] }, eyes: [0.36, 0.02], mouth: front(host, -0.26), crown: [0, 1.74, 0], hatWidth: 0.8 };
}

// ── Sombro: fantasma envuelto en su edredón ───────────────

function sombro(s: Sculpt): Figure {
  const [mist, lilac, white, blue] = ["#dcdeff", "#9aa0f2", "#f8f8ff", "#6f77e0"];
  s.pivot("head", [0, 1.3, 0]);
  const host: Host = { p: [0, 1.58, 0.05], r: [0.45, 0.42, 0.42] };
  s.blob("head", mist, host.p, host.r);
  cheeks(s, host, "#ff92d0", 0.76, -0.24);
  // Edredón de retales con pespuntes
  const QUILT = ["#8f97f5", "#ffc2e2", "#c9b6ff", "#fff0c9", "#a8dcff"];
  const patchwork = (t: number, a: number) => {
    const [u, v] = [((a / (Math.PI * 2)) * 10 + 10.5) % 10, t * 7];
    const [fu, fv] = [u % 1, v % 1];
    const cell = QUILT[(Math.floor(u) * 2 + Math.floor(v) * 3) % 5];
    if (Math.min(fu, 1 - fu) < 0.055 || Math.min(fv, 1 - fv) < 0.07) return mix(cell, "#5a5fc4", 0.45);
    return (fu - 0.5) ** 2 + (fv - 0.5) ** 2 < 0.018 ? mix(cell, "#ffffff", 0.7) : new THREE.Color(cell);
  };
  s.lathe("body", patchwork, [[0.3, 1.38], [0.46, 1.34], [0.58, 1.14], [0.64, 0.86], [0.6, 0.56], [0.5, 0.34], [0.34, 0.3], [0.02, 0.36]], { steps: 70, seg: 120, deep: 0.92, fold: (t, a) => 0.035 * Math.cos(a * 10) * smooth(t, 0.1, 0.3) + 0.05 * Math.cos(a * 5 + 1) * smooth(t, 0.55, 0.85), drop: (t, a) => -0.07 * Math.cos(a) * (1 - smooth(t, 0, 0.3)) + 0.05 * Math.cos(a * 5) * smooth(t, 0.6, 0.85) });
  // Embozo blanco
  const fold: V3[] = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return [Math.sin(a) * 0.45, 1.33 - 0.09 * Math.cos(a), Math.cos(a) * 0.43];
  });
  s.sweep("body", white, fold, (t) => 0.082 + 0.014 * Math.sin(t * 40), { steps: 90, seg: 14 });
  // Por debajo asoma la cola de espíritu
  s.pivot("tail", [0, 0.44, 0]);
  s.sweep("tail", (t) => mix(mist, lilac, t), [[0, 0.52, 0], [-0.06, 0.3, -0.02], [0.1, 0.13, -0.04], [0.42, 0.14, -0.04], [0.58, 0.36, -0.02], [0.44, 0.44, 0]], radii(0.34, 0.25, 0.16, 0.1, 0.055, 0.015), { steps: 50, seg: 22 });
  both((side, tag) => {
    // Abraza la almohada
    const joint = `arm${tag}` as const;
    s.pivot(joint, [side * 0.5, 1.08, 0.18]);
    s.sweep(joint, mist, [[side * 0.5, 1.1, 0.2], [side * 0.56, 0.96, 0.5], [side * 0.3, 0.9, 0.74]], (t) => 0.1 - 0.015 * t, { steps: 20, seg: 16 });
    s.blob(joint, white, [side * 0.27, 0.9, 0.75], [0.1, 0.09, 0.08]);
    for (const d of [-0.5, 0.1, 0.7]) s.blob(joint, white, [side * 0.19, 0.9 + d * 0.085, 0.785], [0.042, 0.032, 0.035]);
  });
  s.blob("body", "#ffe59a", [0, 0.9, 0.62], [0.27, 0.25, 0.1]);
  star(s, "body", "#ffe59a", [0, 0.9, 0.58], 0.4, [0, 0, 0.12], 0.62);
  s.blob("body", "#ffb9d8", [-0.1, 0.88, 0.74], [0.03, 0.018, 0.01]);
  s.blob("body", "#ffb9d8", [0.1, 0.89, 0.74], [0.03, 0.018, 0.01]);
  both((side) => s.sweep("body", "#8a5a1c", [[side * 0.075 - 0.025, 0.95, 0.735], [side * 0.075, 0.935, 0.742], [side * 0.075 + 0.025, 0.95, 0.735]], () => 0.008, { steps: 8, seg: 6 }));
  // Gorro de dormir larguísimo con luna en la punta
  strap(s, "hat", white, [0, 1.85, 0.02], 0.4, 0.075, 0.96, [-0.12, 0, 0.05]);
  s.sweep("hat", (t) => ((t * 8) % 1 < 0.5 ? blue : "#8f97f5"), [[0, 1.8, 0.02], [0.03, 2.0, 0], [0.22, 2.16, -0.06], [0.52, 2.12, -0.06], [0.74, 1.9, 0.02], [0.8, 1.64, 0.1]], (t) => 0.36 * (1 - t) ** 0.95 + 0.035, { steps: 76, seg: 30 });
  s.as("glow", () => {
    const moon = new THREE.Shape().absarc(0, 0, 0.15, 0.75, Math.PI * 2 - 0.75, false).quadraticCurveTo(-0.045, 0, Math.cos(0.75) * 0.15, Math.sin(0.75) * 0.15);
    s.solid("hat", "#fff3b8", new THREE.ExtrudeGeometry(moon, { depth: 0.05, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.016, bevelSegments: 2 }), [0.81, 1.5, 0.1], [0, 0, 0.3]);
  });
  // Zetas y notas que le rondan
  s.pivot("orbit", [0, 1.2, 0]);
  s.as("glow", () => {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const [x, y, z] = [Math.sin(a) * 1.02, 0.66 + (i % 3) * 0.2, Math.cos(a) * 1.02];
      const k = 0.055 + (i % 3) * 0.014;
      if (i % 2) {
        s.blob("orbit", "#ff92d0", [x, y, z], [0.045, 0.034, 0.03], { rot: [0, a, 0.3] });
        s.sweep("orbit", "#ff92d0", [[x + Math.cos(a) * 0.04, y, z - Math.sin(a) * 0.04], [x + Math.cos(a) * 0.04, y + 0.15, z - Math.sin(a) * 0.04], [x + Math.cos(a) * 0.1, y + 0.12, z - Math.sin(a) * 0.1]], () => 0.011, { steps: 12, seg: 6 });
      } else {
        const at = (u: number, v: number): V3 => [x + Math.cos(a) * u * k, y + v * k, z - Math.sin(a) * u * k];
        for (const [p, q] of [[at(-1, 1), at(1, 1)], [at(1, 1), at(-1, -1)], [at(-1, -1), at(1, -1)]]) s.sweep("orbit", "#fff3b8", [p, q], () => 0.014, { steps: 4, seg: 6 });
      }
    }
  });
  return { head: host, body: { p: [0, 0.85, 0], r: [0.6, 0.5, 0.56] }, eyes: [0.4, 0.0], mouth: front(host, -0.34), crown: [0, 1.94, 0.02], hatWidth: 0.8 };
}

// ── Mapache: bandido con botín ────────────────────────────

function mapache(s: Sculpt): Figure {
  const [fur, dark, cream, ink] = ["#a5978c", "#4a3f3a", "#f3e6d2", "#2f3240"];
  s.pivot("head", [0, 1.44, 0.24]);
  // Espalda encorvada bajo una camiseta a rayas
  s.sweep("body", (t, n) => {
    if (t > 0.26 && t < 0.88) return new THREE.Color((t * 15) % 1 < 0.5 ? ink : "#f7f2e8");
    return mix(fur, dark, smooth(-n.z, 0.2, 1) * 0.4).lerp(new THREE.Color(cream), smooth(n.z, 0.35, 0.5) * (1 - smooth(t, 0.3, 0.4)));
  }, [[0, 0.4, -0.1], [0, 0.68, -0.14], [0, 1.04, -0.12], [0, 1.34, 0.06], [0, 1.54, 0.24]], radii(0.28, 0.42, 0.4, 0.3, 0.17), { steps: 110, seg: 36 });
  strap(s, "body", "#7a4a28", [0, 0.66, -0.13], 0.42, 0.045);
  s.blob("body", "#ffd166", [0, 0.66, 0.31], [0.07, 0.06, 0.02], { square: 5 });
  const { host, mouth, crown } = dogHead(s, { at: [0, 1.72, 0.38], k: 1.08, main: fur, light: cream, nose: "#2b2226", long: 0.92, wide: 1.12, blush: "#e8a598" });
  both((side, tag) => {
    // Antifaz sobre cejas claras
    s.patch("head", cream, host, [side * 0.56, 0.24], [0.44, 0.3], { roll: side * -0.35, lift: 0.014 });
    s.patch("head", dark, host, [side * 0.56, 0.02], [0.46, 0.27], { roll: side * -0.42, lift: 0.034 });
    for (const [dy, c, len] of [[0.04, dark, 0.24], [-0.05, dark, 0.28], [-0.14, cream, 0.3], [-0.22, cream, 0.22]] as const) tuft(s, "head", c, [side * 0.38, 1.7 + dy, 0.36], [side, -0.3 + dy * 1.6, -0.2], len, 0.085);
    roundEar(s, tag, dark, cream, [side * 0.36, 2.06, 0.26], 0.155, side, 0.4);
    const leg = `leg${tag}` as const;
    s.pivot(leg, [side * 0.22, 0.44, -0.08]);
    s.blob(leg, fur, [side * 0.24, 0.38, -0.06], [0.19, 0.22, 0.22]);
    s.sweep(leg, dark, [[side * 0.24, 0.32, -0.04], [side * 0.25, 0.1, -0.02]], () => 0.11, { steps: 10, seg: 16 });
    paw(s, leg, dark, [side * 0.26, 0, 0], 0.135, 1.2);
  });
  s.patch("head", dark, host, [0, 0.5], [0.065, 0.34], { point: 0.5, lift: 0.03 });
  // Gorra de lana con dobladillo
  s.shell("hat", (t) => ((t * 7) % 1 < 0.5 ? "#39405a" : ink), { p: [0, 1.78, 0.34], r: [0.37, 0.36, 0.35] }, (az) => 0.72 - 0.16 * Math.cos(az), { out: 1.06 });
  s.blob("hat", "#e5383b", [0, 2.19, 0.32], [0.075, 0.07, 0.075]);
  // De puntillas: una mano al frente, la otra aguanta el saco
  arm(s, "L", -1, ink, dark, [[-0.27, 1.24, 0.06], [-0.58, 1.12, 0.2], [-0.52, 1.34, 0.46]], 0.085, 0.095);
  s.sweep("armL", dark, [[-0.52, 1.4, 0.5], [-0.51, 1.54, 0.53]], () => 0.036, { steps: 8, seg: 12 });
  arm(s, "R", 1, ink, dark, [[0.27, 1.24, 0.04], [0.56, 1.16, 0.14], [0.48, 1.42, 0.04]], 0.085, 0.095);
  const sack = "#c79a5f";
  s.sweep("armR", sack, [[0.48, 1.44, 0.02], [0.5, 1.46, -0.18], [0.46, 1.34, -0.36]], (t) => 0.05 + 0.1 * t, { steps: 16, seg: 16 });
  s.lathe("body", (_t, a) => mix(sack, "#8f6636", smooth(Math.cos(a * 9), 0.55, 1) * 0.5), [[0.1, 0.5], [0.22, 0.38], [0.38, 0.14], [0.43, -0.14], [0.3, -0.38], [0.02, -0.44]], { at: [0.44, 1.02, -0.58], rot: [-0.2, 0, -0.18], deep: 0.9, seg: 90, steps: 34, fold: (t, a) => 0.05 * Math.cos(a * 9) * (1 - smooth(t, 0.3, 0.8)) });
  s.blob("body", "#8f6636", [0.78, 0.92, -0.4], [0.03, 0.12, 0.11], { rot: [0, -0.5, 0.1], square: 5 });
  // Botín que rebosa
  s.blob("body", "#e0233f", [0.34, 1.5, -0.46], [0.11, 0.1, 0.11]);
  leaf(s, "body", "#7ed36a", [0.34, 1.6, -0.46], [0.6, 1, 0], [0, 0, 1], 0.14, 0.04);
  s.blob("body", "#7cc4ff", [0.62, 1.6, -0.56], [0.075, 0.2, 0.05], { rot: [0, 0.3, -0.35] });
  for (const d of [-1, 1]) leaf(s, "body", "#4f9fe0", [0.68, 1.76, -0.56], [0.3 + d * 0.8, 1, 0], [0, 0, 1], 0.17, 0.05);
  s.solid("body", "#ffd23f", new THREE.CylinderGeometry(0.1, 0.1, 0.03, 26), [0.48, 1.6, -0.36], [1.35, 0, -0.3]);
  s.as("glow", () => both((side) => star(s, "body", "#fff3a0", [0.48 + side * 0.34, 1.74 - side * 0.14, -0.4], 0.04)));
  // Cola anillada, gorda y con flecos
  const rings = (t: number) => ((t * 5) % 1 < 0.5 ? "#c4b6a9" : "#3a302c");
  const path: V3[] = [[0, 0.56, -0.42], [-0.34, 0.42, -0.72], [-0.78, 0.6, -0.72], [-0.96, 1.06, -0.6], [-0.86, 1.5, -0.52]];
  const thick = (t: number) => 0.1 + 0.12 * Math.sin(Math.min(1, t * 1.06) * Math.PI * 0.82);
  s.pivot("tail", path[0]);
  s.sweep("tail", rings, path, thick, { steps: 60, seg: 22 });
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  for (let i = 1; i < 13; i += 1) {
    const t = i / 13;
    const [p, d] = [curve.getPointAt(t), curve.getTangentAt(t)];
    const u = new THREE.Vector3(0, 0, 1).cross(d).normalize();
    const v = d.clone().cross(u);
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2 + (i % 2) * 0.4;
      const out = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      const r = thick(t) * 0.86;
      tuft(s, "tail", rings(t), [p.x + out.x * r, p.y + out.y * r, p.z + out.z * r], [out.x + d.x * 1.9, out.y + d.y * 1.9, out.z + d.z * 1.9], 0.13, 0.08, { detail: 5 });
    }
  }
  return { head: host, body: { p: [0, 0.9, -0.08], r: [0.42, 0.5, 0.42] }, eyes: [0.5, 0.06], mouth, crown };
}

export const ADULTS: Record<string, Look> = {
  drako: { main: "#3fcdb8", dark: "#1f8f80", light: "#fff0c2", eye: { color: "#ffc94d", pupil: "slit", size: 0.92, tilt: 0.12 }, flap: "beat", flies: true, maw: 1.5, seat: 0.04, sculpt: drako },
  ignis: { main: "#ff7a3d", dark: "#7a2f1d", light: "#fff3dd", eye: { color: "#ffc53a", pupil: "round", size: 0.84, tilt: 0.22 }, mouthSize: 0.95, fours: true, seat: 0.46, sculpt: ignis },
  axol: { main: "#ffa3cd", dark: "#e0609a", light: "#fff0f7", eye: { color: "#3b2447", size: 0.84 }, mouthSize: 1.35, seat: 0.1, sculpt: axol },
  nimbo: { main: "#d3e4fb", dark: "#93b3de", light: "#ffffff", eye: { color: "#4f8fe0", pupil: "round", size: 1 }, mouthSize: 0.95, seat: 0.05, sculpt: nimbo },
  buhos: { main: "#5f82b8", dark: "#36517f", light: "#fff1cf", arms: "wing", beak: { color: "#f2a93b", kind: "hook" }, eye: { color: "#ffb52e", pupil: "round", size: 1.02 }, seat: 0.3, sculpt: buhos },
  slime_rey: { main: "#5fd977", dark: "#2f9e46", light: "#c9f7cf", eye: { color: "#12351c", size: 1.1 }, mouthSize: 1.15, seat: 0.05, sculpt: slimeRey },
  sombro: { main: "#c9ccff", dark: "#8b91ee", light: "#f5f6ff", eye: { color: "#3a3c82", size: 0.95 }, mouthSize: 0.9, seat: 0.05, sculpt: sombro },
  mapache: { main: "#a5978c", dark: "#4a3f3a", light: "#f3e6d2", eye: { color: "#ffc53a", pupil: "round", size: 0.86, tilt: 0.16 }, mouthSize: 1, seat: 0.26, sculpt: mapache },
};
