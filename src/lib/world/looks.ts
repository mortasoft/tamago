import * as THREE from "three";
import type { Frame, Look } from "./anatomy";
import { FANTASY } from "./fantasy";
import { BIRDS } from "./fauna/birds";
import { PUPS } from "./fauna/pups";
import { RABBITS } from "./fauna/rabbits";
import { RODENTS } from "./fauna/rodents";
import { DRAGONS } from "./mythic/dragons";
import { FAIRIES } from "./mythic/fairies";
import { FIGHTERS } from "./mythic/fighters";
import { GHOSTS } from "./mythic/ghosts";
import type { JointName, Sculpt, V3 } from "./sculpt";

/** Cómo es cada especie. Las medidas comunes de cada etapa están en `anatomy.ts`. */

type Extra = NonNullable<Look["extra"]>;
const all = (...list: Extra[]): Extra => (s, f) => list.forEach((fn) => fn(s, f));
const both = (fn: (side: -1 | 1, tag: "L" | "R") => void) => {
  fn(-1, "L");
  fn(1, "R");
};
const top = (f: Frame) => f.head.p[1] + f.head.r[1];

// ── Piezas reutilizables ──────────────────────────────────

/** Mechón sobre la frente. */
const tuft = (color: string, n = 3, size = 1): Extra => (s, f) => {
  for (let i = 0; i < n; i += 1) {
    const a = (i - (n - 1) / 2) * 0.55;
    s.blob("head", color, [Math.sin(a) * 0.14 * size, top(f) + 0.05 * size, f.head.p[2] + 0.06], [0.06 * size, 0.15 * size, 0.055 * size], { rot: [0.25, 0, -a], taper: 0.75 });
  }
};

/** Gorguera o pecho de pelo. */
const ruff = (color: string, size = 1): Extra => (s, f) => {
  const y = f.body.p[1] + f.body.r[1] * 0.72;
  for (let i = 0; i < 7; i += 1) {
    const a = (i - 3) * 0.42;
    s.blob("body", color, [Math.sin(a) * f.body.r[0] * 0.78, y - Math.cos(a) * 0.08, Math.cos(a) * f.body.r[2] * 0.82], [0.13 * size, 0.17 * size, 0.09 * size], { rot: [0.2, a, 0], taper: -0.55 });
  }
};

/** Rayas en frente, mejillas, lomo y brazos. */
const stripes = (color: string, full = true): Extra => (s, f) => {
  for (const [a, h] of [[0, 0.24], [-0.24, 0.18], [0.24, 0.18]]) s.patch("head", color, f.head, [a, 0.86], [0.055, h], { point: 0.7, roll: Math.PI });
  if (!full) return;
  both((side) => {
    for (const e of [0.12, -0.14]) s.patch("head", color, f.head, [side * 1.22, e], [0.055, 0.2], { roll: side * 1.45, point: 0.75 });
    for (const e of [0.42, 0.05, -0.32]) s.patch("body", color, f.body, [side * 1.25, e], [0.075, 0.34], { roll: side * 1.5, point: 0.75, lift: 0.03 });
  });
};

/** Cejas claras de perro. */
const brows = (color: string): Extra => (s, f) => both((side) => s.patch("head", color, f.head, [side * 0.36, 0.5], [0.09, 0.065], { roll: side * -0.3 }));

/** Media cara clara con pico hacia la frente (shiba, husky, corgi). */
const mask = (color: string, blaze = 0.09): Extra => (s, f) => {
  both((side) => s.patch("head", color, f.head, [side * 0.5, -0.36], [0.42, 0.33], { lift: 0.008 }));
  if (blaze) s.patch("head", color, f.head, [0, 0.34], [blaze, 0.62], { lift: 0.009, point: 0.5 });
};

const leaf = (s: Sculpt, joint: JointName, color: string, p: V3, size: number, rot: V3) =>
  s.blob(joint, color, p, [0.09 * size, 0.17 * size, 0.03 * size], { rot, taper: 0.55 });

/** Alas de murciélago o de ángel a la espalda. */
const backWings = (color: string, bone: string, size = 1): Extra => (s, f) =>
  both((side, tag) => {
    const joint = `wing${tag}` as const;
    const y = f.body.p[1] + f.body.r[1] * 0.45;
    const z = -f.body.r[2] * 0.85;
    s.pivot(joint, [side * 0.16, y, z]);
    for (let i = 0; i < 4; i += 1) {
      const a = 1.05 - i * 0.42;
      const len = (0.46 - i * 0.055) * size;
      s.blob(joint, i ? color : bone, [side * (0.3 + Math.cos(a) * len), y + Math.sin(a) * len, z - 0.04 - i * 0.015], [len, i ? 0.13 * size : 0.055 * size, 0.035], { rot: [0, 0, side * a] });
    }
  });

const crown = (color: string, gem: string): Extra => (s, f) => {
  const y = top(f) + 0.02;
  s.solid("hat", color, new THREE.CylinderGeometry(0.27, 0.23, 0.16, 32), [0, y + 0.03, f.head.p[2]]);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const p: V3 = [Math.sin(a) * 0.24, y + 0.16, f.head.p[2] + Math.cos(a) * 0.24];
    s.blob("hat", color, p, [0.065, 0.13, 0.05], { rot: [0, a, 0], taper: 0.8 });
    s.blob("hat", i % 2 ? gem : "#ffffff", [p[0], y + 0.29, p[2]], [0.035, 0.035, 0.035]);
    s.blob("hat", gem, [Math.sin(a) * 0.255, y + 0.04, f.head.p[2] + Math.cos(a) * 0.255], [0.032, 0.04, 0.02], { rot: [0, a, 0] });
  }
};

const star = (s: Sculpt, joint: JointName, color: string, p: V3, size: number, rot: V3 = [0, 0, 0]) => {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = size * (i % 2 ? 0.5 : 1);
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: size * 0.25, bevelEnabled: true, bevelSize: size * 0.16, bevelThickness: size * 0.14, bevelSegments: 4 });
  s.solid(joint, color, g, p, rot);
};

const scarf = (color: string): Extra => (s, f) => {
  const y = f.head.p[1] - f.head.r[1] * 0.88;
  s.solid("body", color, new THREE.TorusGeometry(f.body.r[0] * 0.66, 0.085, 14, 36), [0, y, 0.01], [Math.PI / 2, 0, 0]);
  s.blob("body", color, [0.2, y - 0.17, f.body.r[2] * 0.86], [0.08, 0.2, 0.04], { rot: [-0.12, 0.2, 0.15], square: 3 });
};

const comb = (color: string, size = 1): Extra => (s, f) => {
  for (let i = 0; i < 4; i += 1) {
    const z = 0.24 - i * 0.16;
    s.blob("hat", color, [0, top(f) + (0.03 + [0.03, 0.09, 0.07, 0][i]) * size, f.head.p[2] + z * size], [0.06 * size, [0.12, 0.17, 0.15, 0.11][i] * size, 0.1 * size]);
  }
  both((side) => s.blob("hat", color, [side * 0.055 * size, f.head.p[1] - f.head.r[1] * 0.62, f.head.p[2] + f.head.r[2] * 0.86], [0.055 * size, 0.12 * size, 0.045 * size], { taper: 0.4 }));
};

const spikesOnBack = (color: string): Extra => (s, f) => {
  for (let i = 0; i < 5; i += 1) {
    const e = 1.15 + i * 0.42;
    s.blob("head", color, [0, f.head.p[1] + Math.sin(e) * f.head.r[1] * 1.04, f.head.p[2] + Math.cos(e) * f.head.r[2] * 1.04], [0.045, 0.12, 0.09], { rot: [Math.PI / 2 - e, 0, 0], taper: 0.7 });
  }
};

/** Púas en cúpula por detrás de la cabeza y la espalda. */
const quills: Extra = (s, f) => {
  for (const [joint, host, from] of [["head", f.head, 0.25], ["body", f.body, -0.9]] as const)
    for (let i = 0; i < (joint === "head" ? 74 : 54); i += 1) {
      const u = (i + 0.5) / (joint === "head" ? 74 : 54);
      const el = from + (1.45 - from) * u;
      const az = Math.PI + (((i * 0.618) % 1) * 2 - 1) * (joint === "head" ? 2.05 : 1.75);
      // La cara queda despejada.
      if (joint === "head" && Math.cos(az) > -0.1 && el < 0.72) continue;
      const d = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
      s.blob(joint, i % 3 ? "#7d6350" : "#c9ad92", [host.p[0] + d.x * host.r[0] * 1.08, host.p[1] + d.y * host.r[1] * 1.08, host.p[2] + d.z * host.r[2] * 1.08], [0.07, 0.17, 0.07], { rot: [e.x, e.y, e.z], taper: 0.9, detail: 7 });
    }
};

/** Falda ondulada de espíritu: sustituye a las piernas. */
const wisp = (color: string, dark: string): Extra => (s, f) => {
  const y = f.body.p[1] - f.body.r[1] * 0.55;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    s.blob("body", i % 2 ? dark : color, [Math.sin(a) * f.body.r[0] * 0.66, y - 0.1, Math.cos(a) * f.body.r[2] * 0.66], [0.15, 0.24, 0.14], { taper: -0.45 });
  }
  s.pivot("tail", [0, y, 0]);
  s.tube("tail", color, [[0, y + 0.08, -0.04], [0.04, y - 0.16, -0.1], [0.18, y - 0.26, -0.06], [0.32, y - 0.2, 0]], 0.2, 0.03);
};

const cloudPuffs = (color: string): Extra => (s, f) => {
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    s.blob("body", color, [Math.sin(a) * f.body.r[0] * 0.92, f.body.p[1] - f.body.r[1] * 0.6 + (i % 2) * 0.05, Math.cos(a) * f.body.r[2] * 0.95], [0.21, 0.19, 0.2]);
  }
};

const facialDiscs = (color: string): Extra => (s, f) => both((side) => s.patch("head", color, f.head, [side * 0.44, 0.04], [0.42, 0.46], { lift: 0.02 }));

const hairPuffs = (color: string): Extra => (s, f) => {
  for (const [x, y, z, r] of [[0, 0.98, 0.1, 0.24], [-0.42, 0.84, 0.08, 0.2], [0.42, 0.84, 0.08, 0.2], [0, 0.95, -0.35, 0.24], [-0.7, 0.5, -0.15, 0.18], [0.7, 0.5, -0.15, 0.18]])
    s.blob("head", color, [f.head.r[0] * x, f.head.p[1] + f.head.r[1] * y, f.head.p[2] + z], [r, r * 0.86, r]);
};

// ── Especies ──────────────────────────────────────────────

export const LOOKS: Record<string, Look> = {
  // Clásicas
  pipo: {
    main: "#ffdb75", dark: "#f2b84b", light: "#fff3cf", pink: "#ff9b85",
    extra: (s, f) => {
      s.pivot("earR", [0, top(f) - 0.02, 0]);
      s.tube("earR", "#6fbf5a", [[0, top(f) - 0.04, 0], [0.01, top(f) + 0.08, 0], [0.03, top(f) + 0.18, 0]], 0.03, 0.025);
      leaf(s, "earR", "#7ed36a", [0.13, top(f) + 0.24, 0], 0.85, [0.2, 0, -1.05]);
      leaf(s, "earR", "#94e27c", [-0.07, top(f) + 0.26, 0], 0.85, [0.2, 0, 0.95]);
    },
  },
  lumi: {
    main: "#ffe45e", dark: "#f5b921", light: "#fffbe0", pink: "#ff8cb8", hand: "#fff3a6",
    extra: (s, f) => {
      both((side, tag) => {
        s.pivot(`ear${tag}`, [side * 0.24, top(f) - 0.08, 0]);
        s.tube(`ear${tag}`, "#f5b921", [[side * 0.22, top(f) - 0.08, 0], [side * 0.3, top(f) + 0.12, 0], [side * 0.42, top(f) + 0.24, 0.02]], 0.028, 0.022);
        star(s, `ear${tag}`, "#ffc21f", [side * 0.46, top(f) + 0.33, 0], 0.11, [0, 0, side * -0.3]);
      });
      star(s, "body", "#ffc21f", [0, f.body.p[1] - 0.02, f.body.r[2] * 1.02], 0.11);
    },
  },
  moko: {
    main: "#8fe0c6", dark: "#4fb399", light: "#ffffff", pink: "#ff9bb5", ears: "nub", earSize: 1.35, tail: "puff", chub: 1.22, hand: "#5fc4aa",
    extra: all(hairPuffs("#ffffff")),
  },
  grum: {
    main: "#a987f0", dark: "#6b4fb8", light: "#e6dcff", pink: "#ff7aa2", hand: "#7e62c7", ears: "pointy", earSize: 0.8, tail: "cat", tailTip: "#6b4fb8",
    extra: (s, f) => {
      both((side) => {
        s.blob("head", "#ffe9b8", [side * 0.2, top(f) + 0.05, 0.08], [0.065, 0.16, 0.065], { rot: [0.1, 0, -side * 0.35], taper: 0.85 });
        // Ceño fruncido y colmillos
        s.patch("head", "#4b3392", f.head, [side * 0.42, 0.42], [0.2, 0.05], { roll: side * 0.42 });
        s.blob("head", "#ffffff", [side * 0.09, f.head.p[1] - 0.2, f.head.p[2] + f.head.r[2] * 0.94], [0.028, 0.045, 0.02], { taper: 0.8 });
      });
      s.blob("tail", "#6b4fb8", [0.68, f.body.p[1] + 0.56, -0.32], [0.12, 0.14, 0.05], { taper: 0.85 });
    },
  },
  chispa: {
    main: "#ffb03b", dark: "#f27a1a", light: "#fff3d6", pink: "#ff5c6c", ears: "pointy", earSize: 1.15, earColor: "#ffb03b", hand: "#f27a1a", muzzle: "cat", nose: "#d9432f",
    extra: all(tuft("#f27a1a", 3, 1.1), scarf("#ff4d5e"), (s, f) => {
      const y = f.body.p[1] - 0.12;
      s.pivot("tail", [0, y, -0.28]);
      // Cola de rayo
      const z = -0.36;
      s.blob("tail", "#ffd93b", [0.24, y + 0.08, z], [0.075, 0.26, 0.05], { rot: [0, 0, -1.1], square: 5 });
      s.blob("tail", "#ffd93b", [0.44, y + 0.32, z], [0.08, 0.22, 0.05], { rot: [0, 0, 0.35], square: 5 });
      s.blob("tail", "#ffd93b", [0.62, y + 0.58, z], [0.13, 0.27, 0.05], { rot: [0, 0, -0.75], square: 4, taper: 0.55 });
    }),
  },
  nubea: {
    main: "#a9ddf7", dark: "#6fb4dc", light: "#ffffff", pink: "#ffb3c6", feet: "none", hand: "#ffffff", arms: "paw", ears: "none",
    extra: all(hairPuffs("#ffffff"), cloudPuffs("#ffffff"), wisp("#d9f1ff", "#ffffff"), (s, f) => s.blob("hat", "#ffd9e6", [0.34, top(f) + 0.12, 0.2], [0.07, 0.07, 0.05])),
  },
  bubu: {
    main: "#ff9fcb", dark: "#e0609f", light: "#fff0f7", pink: "#ff5fa2", ears: "round", earSize: 0.95, chub: 1.38, tail: "stub", muzzle: "cat", nose: "#d9508f", hand: "#ffc4e0",
    extra: (s, f) => {
      // Lazo de caramelo y piruleta
      both((side) => s.blob("hat", "#ffd23f", [side * 0.15 + 0.3, top(f) - 0.04, 0.2], [0.13, 0.1, 0.05], { rot: [0, 0, side * 0.3 - 0.35] }));
      s.blob("hat", "#ff7a59", [0.3, top(f) - 0.04, 0.24], [0.05, 0.05, 0.045]);
      const [x, y] = [0.33 * 1.38 + 0.27, 0.52];
      s.solid("armR", "#ffffff", new THREE.CylinderGeometry(0.02, 0.02, 0.46, 8), [x + 0.02, y + 0.12, 0.2]);
      s.solid("armR", "#ff5c8a", new THREE.CylinderGeometry(0.15, 0.15, 0.07, 28), [x + 0.02, y + 0.42, 0.2], [Math.PI / 2, 0, 0]);
      s.solid("armR", "#ffffff", new THREE.TorusGeometry(0.085, 0.018, 8, 28), [x + 0.02, y + 0.42, 0.24]);
    },
  },
  umbra: {
    main: "#5b63b8", dark: "#343b82", light: "#c6ceff", pink: "#8ef6e4", feet: "none", hand: "#8ef6e4", ears: "cat", eye: { rim: "#f1f3ff" },
    extra: all(wisp("#4a529f", "#343b82"), (s, f) => {
      // Sombrero de aprendiz
      const y = top(f) - 0.07;
      s.solid("hat", "#2b2f66", new THREE.CylinderGeometry(0.5, 0.54, 0.05, 36), [0.03, y, 0], [0.04, 0, -0.1]);
      s.blob("hat", "#2b2f66", [0.06, y + 0.3, 0], [0.31, 0.36, 0.31], { taper: 0.88, bend: [0.24, -0.06], rot: [0, 0, -0.1] });
      s.solid("hat", "#8ef6e4", new THREE.TorusGeometry(0.29, 0.035, 10, 32), [0.04, y + 0.07, 0], [Math.PI / 2, 0.1, 0]);
      star(s, "hat", "#ffe07a", [0.05, y + 0.22, 0.26], 0.075, [-0.35, 0, 0]);
    }),
  },
  drako: {
    main: "#3fcdb8", dark: "#1f8f80", light: "#fff0c2", pink: "#ff9f8a", hand: "#2fae9b", chub: 1.02,
    muzzle: "dog", nose: "#1f8f80",
    extra: all(backWings("#ffd166", "#e8a92c", 1.25), spikesOnBack("#ffc23d"), (s, f) => {
      both((side) => s.blob("head", "#ffd98a", [side * 0.3, top(f) + 0.12, -0.04], [0.08, 0.27, 0.08], { rot: [-0.35, 0, -side * 0.32], taper: 0.85, bend: [0, -0.06] }));
      for (const e of [0.35, 0.05, -0.25, -0.55]) s.patch("body", "#f2cf86", f.body, [0, e], [0.42, 0.028], { lift: 0.05 });
      const y = 0.42;
      s.pivot("tail", [0, y, -0.32]);
      s.tube("tail", "#3fcdb8", [[0, y, -0.25], [0.3, y - 0.14, -0.55], [0.72, y - 0.12, -0.42], [1.0, y + 0.16, -0.2]], 0.21, 0.06);
      s.blob("tail", "#ffc23d", [1.05, y + 0.3, -0.16], [0.13, 0.17, 0.05], { rot: [0, 0, -0.4], taper: 0.8 });
    }),
  },
  ignis: {
    main: "#ff7a3d", dark: "#7a2f1d", light: "#fff3dd", pink: "#ffb199", hand: "#7a2f1d", ears: "pointy", earSize: 1.1, muzzle: "dog", nose: "#3a1a14",
    extra: all(mask("#fff3dd", 0), ruff("#fff3dd", 1.05), (s, f) => {
      const y = f.body.p[1] - 0.2;
      s.pivot("tail", [0, y, -0.36]);
      // Cola de llama
      s.blob("tail", "#ff7a3d", [0.38, y + 0.16, -0.5], [0.2, 0.4, 0.2], { rot: [0, 0, -0.95] });
      s.blob("tail", "#ff7a3d", [0.76, y + 0.66, -0.46], [0.29, 0.52, 0.25], { rot: [0, 0, -0.1], taper: 0.5 });
      s.blob("tail", "#ffb52e", [0.72, y + 0.98, -0.44], [0.21, 0.46, 0.22], { rot: [0, 0, 0.12], taper: 0.85, bend: [-0.12, 0] });
      s.blob("tail", "#ffe45e", [0.86, y + 0.82, -0.28], [0.12, 0.34, 0.11], { taper: 0.85 });
    }),
  },
  axol: {
    main: "#ffa3cd", dark: "#e0609a", light: "#fff0f7", pink: "#ff6fae", hand: "#ff8abf", ears: "none", eye: { spread: 0.66, size: 0.86 }, headSize: 1.08, chub: 0.86,
    extra: (s, f) => {
      // Branquias plumosas
      both((side, tag) => {
        s.pivot(`ear${tag}`, [side * f.head.r[0] * 0.85, f.head.p[1] + 0.1, -0.05]);
        for (const [a, len] of [[0.95, 0.4], [0.35, 0.44], [-0.25, 0.36]]) {
          const base: V3 = [side * f.head.r[0] * 0.82, f.head.p[1] + 0.12 + a * 0.18, -0.06];
          const end: V3 = [base[0] + side * Math.cos(a) * len, base[1] + Math.sin(a) * len, -0.1];
          s.tube(`ear${tag}`, "#e0609a", [base, [(base[0] + end[0]) / 2, (base[1] + end[1]) / 2 + 0.03, -0.08], end], 0.05, 0.03);
          for (let i = 1; i < 6; i += 1) {
            const t = i / 5.4;
            for (const n of [-1, 1])
              s.blob(`ear${tag}`, "#ff6fae", [base[0] + (end[0] - base[0]) * t - Math.sin(a) * n * 0.055 * side, base[1] + (end[1] - base[1]) * t + Math.cos(a) * n * 0.055 + 0.015, -0.085], [0.028, 0.062, 0.024], { rot: [0, 0, side * (a - 0.5 * n)] });
          }
        }
      });
      for (const [a, e] of [[-0.25, 0.75], [0.1, 0.9], [0.4, 0.7]]) s.patch("head", "#72efdd", f.head, [a, e], [0.06, 0.05]);
      const y = 0.46;
      s.pivot("tail", [0, y, -0.28]);
      s.tube("tail", "#ffa3cd", [[0, y, -0.2], [0.3, y - 0.12, -0.45], [0.7, y + 0.02, -0.35], [0.95, y + 0.3, -0.2]], 0.17, 0.04);
      s.blob("tail", "#72efdd", [0.72, y + 0.12, -0.33], [0.4, 0.17, 0.03], { rot: [0, 0.2, 0.62] });
    },
  },
  nimbo: {
    main: "#d3e4fb", dark: "#93b3de", light: "#ffffff", pink: "#ff9ebb", ears: "cat", earSize: 1.05, muzzle: "cat", nose: "#ff86ab", hand: "#ffffff",
    extra: all(ruff("#ffffff", 1.25), cloudPuffs("#ffffff"), stripes("#93b3de", false), (s, f) => {
      const y = f.body.p[1] - 0.15;
      s.pivot("tail", [0, y, -0.35]);
      for (const [x, h, r] of [[0.28, 0.02, 0.17], [0.52, 0.16, 0.21], [0.7, 0.42, 0.24], [0.72, 0.74, 0.27], [0.6, 1.02, 0.21]]) s.blob("tail", "#ffffff", [x, y + h, -0.46], [r, r, r * 0.9]);
    }),
  },
  buhos: {
    main: "#5f82b8", dark: "#36517f", light: "#fff1cf", pink: "#f7a98f", arms: "wing", feet: "bird", foot: "#f2a93b", ears: "none", beak: { color: "#f2a93b", kind: "hook" }, tail: "bird", chub: 1.12, eye: { size: 1.28, spread: 0.43 }, blush: false,
    extra: all(facialDiscs("#fff1cf"), (s, f) => {
      both((side, tag) => {
        s.pivot(`ear${tag}`, [side * 0.36, top(f) - 0.14, 0]);
        s.blob(`ear${tag}`, "#36517f", [side * 0.43, top(f) + 0.02, 0.02], [0.12, 0.26, 0.08], { rot: [0, 0, -side * 0.6], taper: 0.85 });
        s.patch("head", "#36517f", f.head, [side * 0.42, 0.62], [0.36, 0.09], { roll: side * -0.32, lift: 0.05 });
      });
      for (let r = 0; r < 3; r += 1)
        for (let i = 0; i <= r + 1; i += 1) s.patch("body", "#c9a45c", f.body, [(i - (r + 1) / 2) * 0.34, 0.2 - r * 0.32], [0.085, 0.07], { lift: 0.055, point: 0.6, roll: Math.PI });
    }),
  },
  slime_rey: {
    main: "#5fd977", dark: "#2f9e46", light: "#c9f7cf", pink: "#ff8fa3", feet: "none", ears: "none", belly: false, hand: "#5fd977", eye: { spread: 0.42 },
    extra: all(crown("#ffd23f", "#ff5c6c"), (s, f) => {
      // Es gelatina: un faldón en vez de piernas, y gotas alrededor.
      s.blob("body", "#5fd977", [0, 0.64, 0], [0.86, 0.66, 0.72], { taper: 0.42, square: 2.3 });
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        s.blob("body", i % 2 ? "#5fd977" : "#7fe692", [Math.sin(a) * 0.72, 0.13, Math.cos(a) * 0.6], [0.24, 0.13, 0.22]);
      }
      s.patch("head", "#eafff0", f.head, [-0.5, 0.72], [0.16, 0.09], { roll: 0.5 });
      s.patch("body", "#d9ffe2", { p: [0, 0.64, 0], r: [0.7, 0.62, 0.6] }, [-0.5, -0.05], [0.09, 0.14], { lift: 0.07 });
    }),
  },
  sombro: {
    main: "#c9ccff", dark: "#8b91ee", light: "#f5f6ff", pink: "#ff92d0", feet: "none", ears: "none", hand: "#f5f6ff",
    extra: all(wisp("#b7bbff", "#c9ccff"), (s, f) => {
      // Gorro de dormir
      const y = top(f) - 0.1;
      s.blob("hat", "#7c83e8", [0.02, y + 0.1, -0.03], [0.44, 0.24, 0.42], { taper: 0.25 });
      s.tube("hat", "#7c83e8", [[0.04, y + 0.2, -0.04], [0.3, y + 0.42, -0.06], [0.62, y + 0.28, 0], [0.74, y - 0.02, 0.06]], 0.24, 0.06);
      s.blob("hat", "#fff3c4", [0.76, y - 0.1, 0.08], [0.11, 0.11, 0.11]);
      s.solid("hat", "#ffffff", new THREE.TorusGeometry(0.43, 0.07, 12, 36), [0.01, y - 0.01, -0.01], [Math.PI / 2, 0.05, 0]);
    }),
  },
  mapache: {
    main: "#a5978c", dark: "#4a3f3a", light: "#f3e6d2", pink: "#e8a598", hand: "#4a3f3a", ears: "round", earSize: 0.85, muzzle: "dog", nose: "#2b2226", eye: { rim: "#fffaf0" }, chub: 1.08,
    extra: (s, f) => {
      both((side) => {
        s.patch("head", "#f3e6d2", f.head, [side * 0.52, 0.2], [0.42, 0.34], { roll: side * -0.4, lift: 0.006 });
        s.patch("head", "#4a3f3a", f.head, [side * 0.56, -0.02], [0.44, 0.27], { roll: side * -0.35, lift: 0.011 });
      });
      s.patch("head", "#4a3f3a", f.head, [0, 0.5], [0.07, 0.34], { point: 0.5 });
      const y = f.body.p[1] - 0.2;
      s.pivot("tail", [0, y, -0.36]);
      s.tube("tail", (t) => (Math.floor(t * 8) % 2 ? "#4a3f3a" : "#a5978c"), [[0, y, -0.3], [0.4, y - 0.02, -0.55], [0.78, y + 0.3, -0.45], [0.84, y + 0.8, -0.35]], 0.17, 0.2);
    },
  },

  ...BIRDS,

  ...RABBITS,

  ...RODENTS,

  ...PUPS,

  ...DRAGONS,

  ...FAIRIES,

  ...FIGHTERS,

  ...GHOSTS,

  // La línea Fantasía reemplaza a las versiones básicas de arriba.
  ...FANTASY,
};

export const getLook = (speciesId: string): Look => LOOKS[speciesId] ?? LOOKS.pipo;
