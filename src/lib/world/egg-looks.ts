import * as THREE from "three";
import { tuft } from "./fauna/beast";
import { both, flame, horn, leaf, mix, petal, ramp, smooth, star } from "./mythic/kit";
import type { JointName, Sculpt, V3 } from "./sculpt";

/** Cómo es el huevo de cada linaje: cáscara pintada y adornos en relieve. Los adornos usan el centro del huevo como origen. */

/** Media altura del huevo. */
export const EGG_HALF = 0.86;
const EGG_WIDTH = 0.63;

/** Radio del huevo a la altura `y` (-1 abajo, 1 arriba): panza baja y ancha, punta más fina. */
export const eggRadius = (y: number) => EGG_WIDTH * Math.sqrt(Math.max(0, 1 - y * y)) * (1 - 0.2 * y - 0.05 * y * y);

export type Paint = (dir: THREE.Vector3, out: THREE.Color) => void;
interface EggLook {
  /** Color de la cáscara mirando hacia `d`. */
  paint: (d: THREE.Vector3) => THREE.Color;
  /** Relieve: en `head` lo de la mitad de arriba, en `body` lo de abajo. */
  adorn: (s: Sculpt) => void;
}

/** La cáscara se parte a esta altura. */
const CRACK = 0.13;
const half = (y: number): JointName => (y > CRACK ? "head" : "body");

/** Punto de la cáscara y hacia dónde mira, a un acimut y una altura. */
function spot(az: number, y: number, out = 0): { p: V3; n: V3 } {
  const r = eggRadius(y);
  const slope = (eggRadius(Math.min(1, y + 1e-3)) - eggRadius(Math.max(-1, y - 1e-3))) / (2e-3 * EGG_HALF);
  const n = new THREE.Vector3(Math.sin(az), -slope, Math.cos(az)).normalize();
  return { p: [Math.sin(az) * r + n.x * out, y * EGG_HALF + n.y * out, Math.cos(az) * r + n.z * out], n: [n.x, n.y, n.z] };
}
/** Giro que pone el frente de una pieza plana mirando hacia `n`. */
const facing = (n: V3, roll = 0): V3 => {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
  const e = new THREE.Euler().setFromQuaternion(q);
  return [e.x, e.y, e.z];
};
const dot = (s: Sculpt, color: string, az: number, y: number, r: number, squash = 1, roll = 0) => {
  const { p, n } = spot(az, y);
  s.blob(half(y), color, p, [r, r * squash, 0.022], { rot: facing(n, roll) });
};
/** Cinta ceñida a la cáscara entre dos alturas. */
function band(s: Sculpt, color: string | ((a: number) => string), from: number, to: number, out = 0.022) {
  const at = (y: number, o: number): [number, number] => [eggRadius(y) + o, y * EGG_HALF];
  s.lathe(half((from + to) / 2), typeof color === "string" ? color : (_t, a) => color(a), [at(to, -0.01), at(to - 0.012, out), at((from + to) / 2, out + 0.008), at(from + 0.012, out), at(from, -0.01)], { steps: 12, seg: 72 });
}
const azimuth = (d: THREE.Vector3) => Math.atan2(d.x, d.z);
/** Motas repartidas sin repetirse a la vista. */
const freckles = (n: number, size: number, seed = 0.5) =>
  Array.from({ length: n }, (_, i) => {
    const y = 1 - ((i + 0.5) / n) * 2;
    const a = i * 2.399 + seed;
    return { v: new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)), r: size * (0.6 + ((i * 7) % 5) * 0.16), i };
  });
const speckled = (base: (d: THREE.Vector3) => THREE.Color, colors: string[], n: number, size: number) => {
  const dots = freckles(n, size);
  return (d: THREE.Vector3) => {
    const c = base(d);
    for (const f of dots) {
      const inside = f.r - d.distanceTo(f.v);
      if (inside > -0.012) c.lerp(new THREE.Color(colors[f.i % colors.length]), smooth(inside, -0.012, 0.014));
    }
    return c;
  };
};
const fade = (...stops: string[]) => (d: THREE.Vector3) => ramp((d.y + 1) / 2, ...stops);

function blossom(s: Sculpt, az: number, y: number, r: number, color: string, heart: string, petals = 6) {
  const { p, n } = spot(az, y, 0.012);
  const [u, v] = [new THREE.Vector3(0, 1, 0).cross(new THREE.Vector3(...n)).normalize(), new THREE.Vector3()];
  v.set(...n).cross(u);
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2;
    const d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)).addScaledVector(new THREE.Vector3(...n), 0.25);
    leaf(s, half(y), color, p, [d.x, d.y, d.z], n, r, r * 0.3, { thick: 0.014, point: 2 });
  }
  s.blob(half(y), heart, [p[0] + n[0] * 0.02, p[1] + n[1] * 0.02, p[2] + n[2] * 0.02], [r * 0.3, r * 0.3, r * 0.3]);
}

// ── Fantasía: aurora con luna, estrellas y banda dorada ───

const mystic: EggLook = {
  paint: (d) => {
    const a = azimuth(d);
    const wave = d.y * 1.7 + Math.sin(a * 2 + d.y * 3) * 0.24;
    return ramp((wave + 1.9) / 3.8, "#ffb3d4", "#ffd9e8", "#fff8ee", "#cfe9ff", "#b9b0ff", "#8f86f0");
  },
  adorn: (s) => {
    band(s, "#ffcf5c", -0.26, -0.18);
    band(s, "#ffcf5c", -0.5, -0.45);
    for (let i = 0; i < 9; i += 1) {
      const { p, n } = spot((i / 9) * Math.PI * 2, -0.355);
      s.as("glow", () => star(s, "body", i % 2 ? "#fff3b0" : "#ffd24d", p, i % 2 ? 0.045 : 0.065, facing(n)));
    }
    const face = spot(0, 0.36, 0.005);
    s.as("glow", () => {
      const moon = new THREE.Shape().absarc(0, 0, 0.17, 0.8, Math.PI * 2 - 0.8, false).quadraticCurveTo(-0.045, 0, Math.cos(0.8) * 0.17, Math.sin(0.8) * 0.17);
      s.solid("head", "#fff0a8", new THREE.ExtrudeGeometry(moon, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), face.p, facing(face.n, 0.4));
      for (const [az, y, r] of [[0.52, 0.56, 0.05], [-0.6, 0.5, 0.06], [0.75, 0.24, 0.06], [1.5, 0.45, 0.07], [2.4, 0.3, 0.06], [3.3, 0.55, 0.07], [4.2, 0.35, 0.055], [-0.95, 0.26, 0.035]]) {
        const { p, n } = spot(az, y);
        star(s, "head", "#fffbe0", p, r, facing(n, az));
      }
    });
    s.pivot("head", [0, 0, 0]);
    s.as("glow", () => star(s, "head", "#ffe07a", [0, 0.93, 0], 0.11));
    s.blob("head", "#ffcf5c", [0, 0.845, 0], [0.11, 0.035, 0.11]);
  },
};

// ── Aves: huevo de campo en su plumón ─────────────────────

const farm: EggLook = {
  paint: speckled(fade("#ffe2ad", "#fff3d2", "#fffbec"), ["#e9a94c", "#f58f6a", "#c98a45"], 74, 0.062),
  adorn: (s) => {
    // Plumón alrededor de la base
    const colors = ["#fff8e6", "#ffd98a", "#ffb35c"];
    for (let row = 0; row < 3; row += 1)
      for (let i = 0; i < 13; i += 1) {
        const a = ((i + (row % 2) * 0.5) / 13) * Math.PI * 2;
        const y = -0.9 + row * 0.16;
        const { p } = spot(a, y);
        leaf(s, "body", colors[(i + row) % 3], p, [Math.sin(a) * (0.75 - row * 0.3), 1, Math.cos(a) * (0.75 - row * 0.3)], [Math.sin(a), 0.1, Math.cos(a)], 0.4, 0.1, { thick: 0.03, bend: 0.06, point: 1.7 });
      }
    // Dos plumas prendidas con un cordel
    band(s, (a) => (Math.sin(a * 24) > 0 ? "#b9783a" : "#dba35f"), 0.3, 0.35);
    for (const [lean, color, tip] of [[-0.5, "#ff9f43", "#fff3c4"], [0.35, "#f2735c", "#ffd98a"]] as const) {
      const { p, n } = spot(0.35, 0.32, 0.03);
      leaf(s, "head", color, p, [lean, 1, -0.2], n, 0.5, 0.085, { thick: 0.018, bend: -0.03 });
      leaf(s, "head", tip, [p[0], p[1], p[2] + 0.018], [lean, 1, -0.2], n, 0.44, 0.012, { thick: 0.012, bend: -0.02 });
    }
    s.blob("head", "#e5533d", spot(0.35, 0.32, 0.045).p, [0.05, 0.05, 0.035]);
    tuft(s, "head", "#ffd24d", [0, 0.83, 0], [0.2, 1, 0], 0.18, 0.045);
    tuft(s, "head", "#ffb35c", [0, 0.83, 0], [-0.7, 1, 0.2], 0.15, 0.04);
  },
};

// ── Conejos: huevo de Pascua con orejas y margaritas ──────

const meadow: EggLook = {
  paint: (d) => {
    const zig = Math.abs((((azimuth(d) / (Math.PI * 2)) * 12 + 12) % 1) - 0.5) * 0.16;
    const y = d.y + zig;
    const bands: Array<[number, string]> = [[-0.72, "#a8e6c3"], [-0.6, "#ffffff"], [-0.36, "#ffc2da"], [-0.27, "#ffffff"], [0.34, "#fff1f6"], [0.43, "#ffffff"], [0.62, "#bfeed2"], [0.7, "#ffffff"]];
    return new THREE.Color(bands.find(([limit]) => y < limit)?.[1] ?? "#ffb3d1");
  },
  adorn: (s) => {
    // Guirnalda de margaritas
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      const y = -0.06 + Math.sin(a * 3) * 0.05;
      blossom(s, a, y, 0.13, i % 2 ? "#ffffff" : "#ffe0ec", "#ffd23f", 7);
      const mid = spot(a + 0.35, -0.08, 0.01);
      leaf(s, "body", "#7ed39a", mid.p, [Math.cos(a + 0.35), 0.5, -Math.sin(a + 0.35)], mid.n, 0.16, 0.04, { thick: 0.016 });
    }
    // Orejas que asoman por arriba
    both((side) => {
      const ear = (color: string, r: number, dz: number, k: number) => s.sweep("head", color, [[side * 0.14, 0.66, dz], [side * 0.22, 0.98, dz], [side * (side > 0 ? 0.42 : 0.26), 1.0 + 0.24 * k, dz + (side > 0 ? 0.05 : 0)]], (t) => r * Math.sin(0.5 + t * 2.3), { steps: 26, seg: 18, flat: 0.42 });
      ear("#fff6fa", 0.115, -0.02, 1);
      ear("#ffa9c8", 0.066, 0.03, 0.82);
    });
    // Rabito
    for (let i = 0; i < 9; i += 1) s.blob("body", "#ffffff", [Math.cos(i * 2.4) * 0.07, -0.42 + Math.sin(i * 2.4) * 0.07, -0.65 - (i % 3) * 0.02], [0.065, 0.065, 0.06]);
  },
};

// ── Roedores: una bellota ─────────────────────────────────

const burrow: EggLook = {
  paint: (d) => {
    const grain = 0.5 + 0.5 * Math.sin(azimuth(d) * 22 + Math.sin(d.y * 7) * 1.5);
    return d.y > 0.2 ? new THREE.Color("#8a5a34") : ramp((d.y + 1) / 1.2, "#b87436", "#dda05c", "#f2cf94").lerp(new THREE.Color("#a8662c"), grain * 0.16);
  },
  adorn: (s) => {
    // Cúpula de escamas solapadas
    for (let row = 0; row < 8; row += 1) {
      const y = 0.24 + row * 0.092;
      const n = Math.max(5, Math.round(22 * Math.sqrt(1 - y * y)));
      for (let i = 0; i < n; i += 1) {
        const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
        const { p, n: out } = spot(a, y, 0.02);
        s.blob("head", mix("#8f5c33", "#c98f56", ((i * 5 + row * 3) % 7) / 7).getStyle(), p, [0.1, 0.085, 0.045], { rot: facing(out), taper: -0.35, detail: 9 });
      }
    }
    s.sweep("head", (t) => mix("#7a4a28", "#a8743f", t), [[0, 0.8, 0], [0.01, 0.95, 0], [0.09, 1.08, 0]], (t) => 0.06 - 0.012 * t, { steps: 16, seg: 12 });
    leaf(s, "head", "#8fbf4d", [0.05, 0.99, 0], [1, 0.45, 0.3], [0, 1, 0.9], 0.36, 0.1, { bend: -0.08 });
    leaf(s, "head", "#d6e89a", [0.06, 0.998, 0.02], [1, 0.45, 0.3], [0, 1, 0.9], 0.28, 0.012, { bend: -0.06, thick: 0.014 });
    leaf(s, "head", "#e0a040", [0, 0.99, 0], [-1, 0.35, 0.3], [0, 1, 0.9], 0.28, 0.08, { bend: -0.06 });
    // Marca de mordisquito y dos ojillos que espían
    for (const [az, y, r] of [[0.62, -0.02, 0.085], [0.78, 0.03, 0.07], [0.52, 0.03, 0.06]]) dot(s, "#fff0d2", az, y, r);
    dot(s, "#7a4a28", -0.1, -0.24, 0.235, 0.95);
    const hole = spot(-0.1, -0.24, 0.008);
    s.blob("body", "#2e1b10", hole.p, [0.195, 0.185, 0.024], { rot: facing(hole.n) });
    for (const d of [-1, 1]) {
      const eye = spot(-0.1 + d * 0.13, -0.2, 0.026);
      s.blob("body", "#ffffff", eye.p, [0.058, 0.07, 0.02], { rot: facing(eye.n) });
      s.blob("body", "#1c1230", spot(-0.1 + d * 0.115, -0.205, 0.044).p, [0.03, 0.042, 0.012], { rot: facing(eye.n) });
      s.blob("body", "#ffffff", spot(-0.1 + d * 0.115 - 0.018, -0.185, 0.056).p, [0.011, 0.013, 0.006], { rot: facing(eye.n) });
    }
    const nose = spot(-0.1, -0.315, 0.03);
    s.blob("body", "#ff9bb5", nose.p, [0.032, 0.024, 0.022], { rot: facing(nose.n) });
  },
};

// ── Cachorros: collar con chapa y huellas ─────────────────

const home: EggLook = {
  paint: (d) => {
    const c = ramp((d.y + 1) / 2, "#a9d2f7", "#dcedff", "#f6fbff");
    for (const [v, r, color] of [[new THREE.Vector3(-0.66, 0.5, 0.56), 0.5, "#c98f5c"], [new THREE.Vector3(0.75, -0.62, 0.2), 0.52, "#8a5f42"], [new THREE.Vector3(0.1, 0.25, -0.96), 0.56, "#c98f5c"]] as const) {
      const wobble = Math.sin(d.x * 9 + d.y * 7) * 0.035;
      c.lerp(new THREE.Color(color), smooth(r + wobble - d.distanceTo(v), -0.015, 0.02));
    }
    return c;
  },
  adorn: (s) => {
    band(s, "#e5383b", -0.08, 0.04, 0.035);
    for (let i = 0; i < 12; i += 1) {
      const { p, n } = spot((i / 12) * Math.PI * 2 + 0.26, -0.02, 0.04);
      s.blob("body", "#ffd166", p, [0.026, 0.026, 0.02], { rot: facing(n) });
    }
    // Chapa con forma de hueso
    const tag = spot(0, -0.22, 0.05);
    s.solid("body", "#ffc93c", new THREE.TorusGeometry(0.05, 0.013, 8, 24), [0, -0.07, tag.p[2] + 0.02]);
    s.blob("body", "#ffd966", [0, tag.p[1], tag.p[2]], [0.11, 0.05, 0.03], { square: 4 });
    for (const x of [-1, 1]) for (const y of [-1, 1]) s.blob("body", "#ffd966", [x * 0.115, tag.p[1] + y * 0.04, tag.p[2]], [0.052, 0.052, 0.032]);
    // Huellas que trepan por la cáscara
    for (const [az, y, k, roll] of [[0.5, 0.42, 1, -0.3], [0.15, 0.68, 0.7, 0.2], [-0.55, -0.42, 1.05, 0.35], [0.35, -0.62, 0.85, -0.2], [1.5, 0.3, 1, 0.2], [2.5, -0.4, 1, -0.3], [3.4, 0.5, 0.9, 0.2], [4.4, -0.45, 1, 0.1]]) {
      const color = y > 0 ? "#5aa9e6" : "#ff9f6b";
      dot(s, color, az, y, 0.068 * k, 0.85, roll);
      for (let i = 0; i < 4; i += 1) {
        const a = roll + (i - 1.5) * 0.55;
        dot(s, color, az + (Math.sin(a) * 0.115 * k) / eggRadius(y), y + (Math.cos(a) * 0.115 * k) / EGG_HALF, 0.03 * k, 1.25, -a);
      }
    }
    // Orejitas caídas
    both((side) => {
      s.sweep("head", "#8a5f42", [[side * 0.14, 0.78, 0.02], [side * 0.42, 0.78, 0.06], [side * 0.62, 0.5, 0.1], [side * 0.64, 0.24, 0.12]], (t) => 0.06 + 0.085 * smooth(t, 0.1, 0.75), { steps: 34, seg: 18, flat: 0.55 });
    });
  },
};

// ── Dragones: escamas, púas y brasas ──────────────────────

const ember: EggLook = {
  paint: (d) => ramp((d.y + 1) / 2, "#5a1420", "#b3282f", "#e85d3f", "#ffb35c"),
  adorn: (s) => {
    for (let row = 0; row < 13; row += 1) {
      const y = -0.86 + row * 0.135;
      if (Math.abs(y - CRACK) < 0.055) continue;
      const n = Math.max(5, Math.round(17 * Math.sqrt(1 - y * y)));
      for (let i = 0; i < n; i += 1) {
        const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
        const { p, n: out } = spot(a, y, 0.006);
        const gold = (i * 7 + row * 5) % 11 === 0;
        s.blob(half(y), gold ? "#ffc94d" : ramp((y + 1) / 2 + ((i * 3) % 4) * 0.03, "#7a1a26", "#c9303a", "#f0704a", "#ffc06b").getStyle(), p, [0.125, 0.13, 0.04], { rot: facing(out), taper: 0.5, square: 2.3, detail: 8 });
      }
    }
    // Grieta incandescente
    s.as("glow", () => {
      const crack: Array<[number, number]> = [[-0.62, -0.34], [-0.38, -0.22], [-0.26, -0.36], [0.0, -0.16], [0.16, -0.3], [0.4, -0.12], [0.56, -0.2]];
      s.sweep("body", "#ffd84d", crack.map(([a, y]) => spot(a, y, 0.045).p), (t) => 0.026 * Math.sin(0.2 + t * 2.75), { steps: 60, seg: 8 });
      for (const [i, a, y] of [[2, -0.3, -0.54], [3, 0.05, -0.02], [4, 0.24, -0.48]]) s.sweep("body", "#ff9a3c", [spot(crack[i][0], crack[i][1], 0.045).p, spot(a, y, 0.04).p], (t) => 0.018 * (1 - t * 0.8), { steps: 10, seg: 8 });
    });
    // Cuernos, cresta y una llama en la punta
    both((side) => horn(s, "head", "#ffe3a8", "#fff8e0", [[side * 0.24, 0.6, 0.02], [side * 0.46, 0.76, 0.0], [side * 0.47, 1.02, -0.04]], 0.075, 5));
    for (const [y, k] of [[0.72, 0.8], [0.48, 1], [0.24, 1], [-0.06, 1], [-0.34, 0.85]]) {
      const { p, n } = spot(Math.PI, y, 0.02);
      tuft(s, half(y), "#ffc94d", p, [n[0], n[1] + 0.5, n[2]], 0.24 * k, 0.065 * k, { flat: 0.6 });
    }
    flame(s, "head", [0, 0.8, 0], 0.52, ["#ff5a1c", "#ffae2e", "#fff3a6"]);
  },
};

// ── Hadas: capullo a medio abrir ──────────────────────────

const bloom: EggLook = {
  paint: (d) => mix("#fff0fa", "#ffd0ec", smooth(d.y, -0.2, 0.9)).lerp(new THREE.Color("#c9f7e6"), 0.55 * smooth(Math.sin(azimuth(d) * 3 + d.y * 6), 0.2, 1)),
  adorn: (s) => {
    // Pétalos que lo abrazan y sépalos verdes
    for (const [n, y, len, wide, c, out, off] of [[6, -0.72, 0.86, 0.25, "#ff9fd6", 0.035, 0.5], [6, -0.8, 0.66, 0.24, "#ffc4e6", 0.07, 0], [8, -0.88, 0.34, 0.1, "#7ed39a", 0.09, 0.25]] as const)
      for (let i = 0; i < n; i += 1) {
        const a = ((i + off) / n) * Math.PI * 2;
        const shape = petal([[0, 0], [len * 0.35, wide], [len * 0.82, wide * 0.72], [len, 0], [len * 0.82, -wide * 0.72], [len * 0.35, -wide]]);
        // Cada punto del pétalo se apoya sobre la curva del huevo
        const edge = shape.getSpacedPoints(40).slice(0, 40);
        const pos: number[] = [];
        const index: number[] = [];
        for (let j = 0; j <= 6; j += 1)
          for (let k = 0; k < 40; k += 1) {
            const q = j / 6;
            const u = len * 0.45 + (edge[k].x - len * 0.45) * q;
            const v = edge[k].y * q;
            const h = Math.min(0.9, y + (u / EGG_HALF) * 0.92);
            const curl = out + 0.13 * smooth(u / len, 0.66, 1) ** 2 + 0.02 * (1 - q);
            pos.push(...spot(a + v / Math.max(0.3, eggRadius(h)), h, curl).p);
            if (j < 6) index.push(j * 40 + k, (j + 1) * 40 + k, j * 40 + ((k + 1) % 40), j * 40 + ((k + 1) % 40), (j + 1) * 40 + k, (j + 1) * 40 + ((k + 1) % 40));
          }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(index);
        g.computeVertexNormals();
        s.solid("body", c, g, [0, 0, 0]);
      }
    // Alitas de velo, rocío y una mariposa de luz
    s.as("veil", () => both((side) => {
      const wing = petal([[0, 0], [0.16, 0.26], [0.42, 0.34], [0.46, 0.12], [0.22, -0.04]]);
      const low = petal([[0, 0], [0.24, 0.0], [0.34, -0.16], [0.2, -0.26], [0.05, -0.12]]);
      s.sheet("head", (q) => mix("#ffffff", "#ff9fe0", q), wing, { at: [0.3, 0.42, -0.36], side, from: [0.06, 0.06], bend: (u) => -u * 0.3 });
      s.sheet("head", (q) => mix("#ffffff", "#9ff0d8", q), low, { at: [0.3, 0.4, -0.36], side, from: [0.06, -0.03], bend: (u) => -u * 0.3 });
    }));
    s.as("glow", () => {
      for (const [az, y, r] of [[0.3, 0.52, 0.036], [-0.4, 0.66, 0.03], [-0.15, 0.36, 0.044], [0.75, 0.42, 0.03], [1.6, 0.5, 0.04], [2.8, 0.4, 0.04], [4.2, 0.6, 0.035], [-0.8, 0.34, 0.034]]) {
        const { p, n } = spot(az, y);
        star(s, "head", "#fffbd0", p, r, facing(n), 0.32);
      }
    });
    s.sweep("head", "#6fbf7a", [[0, 0.84, 0], [-0.02, 0.96, 0], [0.08, 1.06, 0]], () => 0.022, { steps: 12, seg: 8 });
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      leaf(s, "head", i % 2 ? "#ff85d0" : "#ffb3e2", [0.08, 1.05, 0], [Math.sin(a), 0.75, Math.cos(a)], [0, 1, 0.2], 0.16, 0.055, { thick: 0.02 });
    }
    s.as("glow", () => s.blob("head", "#fff3a0", [0.085, 1.1, 0.01], [0.035, 0.035, 0.035]));
  },
};

// ── Pelea: cinta, vendas y cinturón ───────────────────────

const dojo: EggLook = {
  paint: (d) => {
    const a = azimuth(d);
    const c = ramp((d.y + 1) / 2, "#f5d9b0", "#fff3e0", "#fffaf0");
    if (d.y < -0.04) c.set("#ffffff").lerp(new THREE.Color("#dfe6f2"), smooth(-d.z, 0, 1) * 0.6);
    if (d.y < -0.04 && d.y > -0.5 && Math.abs(a) < (d.y + 0.52) * 1.3) c.set("#fbe3c0");
    return c;
  },
  adorn: (s) => {
    // Cinta de la frente con sol naciente y nudo al viento
    band(s, "#e63946", 0.3, 0.46, 0.03);
    const sun = spot(0, 0.38, 0.042);
    s.blob("head", "#ffffff", sun.p, [0.085, 0.085, 0.016], { rot: facing(sun.n) });
    s.blob("head", "#e63946", spot(0, 0.38, 0.056).p, [0.045, 0.045, 0.014], { rot: facing(sun.n) });
    const knot = spot(2.5, 0.38, 0.05);
    s.blob("head", "#c22533", knot.p, [0.075, 0.065, 0.06]);
    for (const d of [0, 1]) s.sweep("head", (t) => mix("#e63946", "#a81d2a", t), [knot.p, [knot.p[0] + 0.18, knot.p[1] + 0.03 - d * 0.08, knot.p[2] - 0.12], [knot.p[0] + 0.34 - d * 0.05, knot.p[1] - 0.1 - d * 0.12, knot.p[2] - 0.1], [knot.p[0] + 0.5 - d * 0.08, knot.p[1] - 0.06 - d * 0.2, knot.p[2] - 0.16]], (t) => 0.03 + 0.03 * t, { steps: 26, seg: 12, flat: 0.5 });
    // Cejas fruncidas: ya viene decidido
    both((side) => {
      const { p, n } = spot(side * 0.3, 0.2, 0.01);
      s.blob("head", "#4a2a20", p, [0.1, 0.028, 0.02], { rot: facing(n, side * 0.32) });
    });
    // Solapas del traje cruzadas por delante
    both((side) => s.sweep("body", "#31415f", Array.from({ length: 7 }, (_, i): V3 => spot(side * (i / 6) * 0.63, -0.52 + (i / 6) * 0.48, 0.008 + (side > 0 ? 0.008 : 0)).p), () => 0.036, { steps: 30, seg: 10, flat: 0.7 }));
    // Cinturón negro con nudo y puntas doradas
    band(s, "#2b2b38", -0.62, -0.5, 0.034);
    const buckle = spot(0, -0.56, 0.06);
    s.blob("body", "#3b3b4d", buckle.p, [0.085, 0.07, 0.05], { square: 3 });
    both((side) => {
      s.sweep("body", (t) => (t > 0.76 && t < 0.88 ? "#ffd166" : "#2b2b38"), [buckle.p, [side * 0.12, buckle.p[1] - 0.06, buckle.p[2] + 0.02], [side * 0.17, buckle.p[1] - 0.2, buckle.p[2] - 0.03]], () => 0.042, { steps: 30, seg: 12, flat: 0.5 });
    });
    // Tirita en cruz
    for (const roll of [0.7, -0.7]) {
      const { p, n } = spot(-0.62, 0.64, 0.004);
      s.blob("head", "#ffc79a", p, [0.1, 0.032, 0.02], { rot: facing(n, roll), square: 4 });
    }
  },
};

// ── Fantasma: cristal de bruma con una llama dentro ───────

const spectral: EggLook = {
  paint: (d) => {
    const a = azimuth(d);
    const swirl = Math.sin(a * 2 - d.y * 5) * 0.5 + 0.5;
    return ramp((d.y + 1) / 2, "#7b61ff", "#a99cff", "#dcd6ff", "#f6f4ff").lerp(new THREE.Color("#8ef6e4"), 0.34 * swirl ** 3);
  },
  adorn: (s) => {
    // Halo de gelatina alrededor de la cáscara
    const aura = (joint: JointName, from: number, to: number) => s.as("gel", () => s.lathe(joint, (t) => mix("#efeaff", "#8f7bff", joint === "body" ? 0.4 + t * 0.6 : t * 0.4), Array.from({ length: 9 }, (_, i): [number, number] => {
      const y = from + ((to - from) * i) / 8;
      return [eggRadius(y) * 1.1 + 0.02, y * EGG_HALF * 1.06];
    }), { steps: 26, seg: 60 }));
    aura("head", 0.995, CRACK);
    aura("body", CRACK, -0.995);
    // Carita que aparece en la bruma
    s.as("glow", () => {
      both((side) => {
        const { p, n } = spot(side * 0.3, 0.3, 0.07);
        s.blob("head", "#5b3fe0", p, [0.062, 0.092, 0.02], { rot: facing(n) });
        const g = spot(side * 0.3 - 0.03, 0.345, 0.092);
        s.blob("head", "#ffffff", g.p, [0.02, 0.026, 0.012], { rot: facing(n) });
      });
      const m = spot(0, 0.175, 0.07);
      s.blob("head", "#5b3fe0", m.p, [0.036, 0.046, 0.018], { rot: facing(m.n) });
    });
    // Fuegos fatuos y penacho de humo
    for (const [x, y, z, k] of [[-0.74, 0.28, 0.2, 0.3], [0.78, -0.12, 0.22, 0.36], [0.5, 0.62, -0.36, 0.26]]) flame(s, y > 0 ? "head" : "body", [x, y, z], k, ["#7b61ff", "#a8f0ff", "#ffffff"]);
    s.as("gel", () => s.sweep("head", (t) => mix("#dcd6ff", "#8f7bff", t), [[0, 0.84, 0], [0.05, 1.0, 0], [0.18, 1.1, 0], [0.24, 1.02, 0]], (t) => 0.1 * (1 - t) + 0.012, { steps: 26, seg: 14 }));
    // Bajos de sábana
    for (let i = 0; i < 11; i += 1) {
      const a = (i / 11) * Math.PI * 2;
      const { p } = spot(a, -0.72, 0.06);
      s.as("gel", () => tuft(s, "body", i % 2 ? "#b9adff" : "#8f7bff", p, [Math.sin(a) * 0.9, i % 2 ? -0.5 : -0.2, Math.cos(a) * 0.9], 0.24, 0.1, { flat: 0.7 }));
    }
  },
};

const EGGS: Record<string, EggLook> = {
  egg: mystic,
  egg_clasica: mystic,
  egg_aves: farm,
  egg_conejos: meadow,
  egg_roedores: burrow,
  egg_cachorros: home,
  egg_dragones: ember,
  egg_hadas: bloom,
  egg_pelea: dojo,
  egg_fantasma: spectral,
};

export const eggLook = (speciesId: string): EggLook => EGGS[speciesId] ?? mystic;
