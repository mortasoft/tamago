import * as THREE from "three";
import type { Frame, Look } from "./anatomy";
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

/** Púas o crestas en la espalda del dragón. */
const dragonHorns = (color: string, size = 1): Extra => (s, f) =>
  both((side) =>
    s.blob("head", color, [side * 0.28, top(f) + 0.08 * size, -0.04], [0.07 * size, 0.22 * size, 0.07 * size], {
      rot: [-0.32, 0, -side * 0.34],
      taper: 0.85,
      bend: [0, -0.05],
    })
  );

const dragonTail = (color: string, tip: string, size = 1): Extra => (s, f) => {
  const baby = f.stage === "baby";
  const y = baby ? 0.38 : f.body.p[1] - 0.18;
  const z = baby ? -0.34 : -0.3;
  s.pivot("tail", [0, y, z]);
  s.tube(
    "tail",
    color,
    [
      [0, y, z + 0.05],
      [0.24 * size, y - 0.1 * size, z - 0.26 * size],
      [0.58 * size, y - 0.06 * size, z - 0.18 * size],
      [0.82 * size, y + 0.16 * size, z],
    ],
    0.16 * size,
    0.055 * size
  );
  s.blob("tail", tip, [0.88 * size, y + 0.25 * size, z + 0.02], [0.11 * size, 0.15 * size, 0.045], {
    rot: [0, 0, -0.4],
    taper: 0.8,
  });
};

/** Alas de mariposa/hada conectadas a wingL y wingR para aletear. */
const fairyWings = (upper: string, lower: string, size = 1): Extra => (s, f) =>
  both((side, tag) => {
    const joint = `wing${tag}` as const;
    const y = f.stage === "baby" ? 0.56 : f.body.p[1] + f.body.r[1] * 0.35;
    const z = f.stage === "baby" ? -f.head.r[2] * 0.8 : -f.body.r[2] * 0.85;
    s.pivot(joint, [side * 0.14, y, z]);
    s.blob(joint, upper, [side * 0.38 * size, y + 0.18 * size, z - 0.04], [0.34 * size, 0.22 * size, 0.032], {
      rot: [0, 0, side * 0.38],
      taper: -0.2,
    });
    s.blob(joint, lower, [side * 0.28 * size, y - 0.1 * size, z - 0.05], [0.24 * size, 0.16 * size, 0.028], {
      rot: [0, 0, -side * 0.35],
      taper: -0.25,
    });
  });

/** Cinta marcial en la frente con nudo detrás. */
const headband = (color: string): Extra => (s, f) => {
  const y = f.head.p[1] + f.head.r[1] * 0.44;
  s.solid("head", color, new THREE.TorusGeometry(f.head.r[0] * 0.92, 0.055, 10, 32), [0, y, f.head.p[2]], [Math.PI / 2, 0, 0]);
  both((side) =>
    s.blob("head", color, [side * 0.09, y - 0.08, f.head.p[2] - f.head.r[2] * 0.98], [0.055, 0.16, 0.028], {
      rot: [0.35, 0, side * 0.35],
      square: 3,
    })
  );
};

/** Cinturón de dojo o campeón. */
const belt = (color: string, buckle?: string): Extra => (s, f) => {
  const y = f.body.p[1] - f.body.r[1] * 0.28;
  s.solid("body", color, new THREE.TorusGeometry(f.body.r[0] * 0.94, 0.06, 10, 32), [0, y, f.body.p[2]], [Math.PI / 2, 0, 0]);
  if (buckle) s.blob("body", buckle, [0, y, f.body.r[2] * 0.98], [0.11, 0.08, 0.035], { square: 3 });
};

/** Guantes de boxeo en las manos (solo en etapas con brazos). */
const boxingGloves = (color: string): Extra => (s, f) => {
  if (!f.armLength) return;
  both((side, tag) => {
    const [sx, sy, sz] = f.shoulder;
    const open = 0.62;
    const c: V3 = [
      side * (sx + Math.sin(open) * f.armLength),
      sy - Math.cos(open) * f.armLength,
      sz + 0.06,
    ];
    s.blob(`arm${tag}` as const, color, c, [f.armRadius * 1.65, f.armRadius * 1.55, f.armRadius * 1.55]);
  });
};

/** Antifaz de luchador en la cara. */
const luchadorMask = (color: string, accent: string): Extra => (s, f) => {
  both((side) => s.patch("head", color, f.head, [side * 0.45, 0.06], [0.32, 0.22], { lift: 0.015 }));
  s.patch("head", accent, f.head, [0, 0.6], [0.09, 0.36], { lift: 0.016, point: 0.5 });
};

/** Faldón espectral compacto para que apoye siempre sobre el suelo en todas las etapas. */
const ghostSheet = (color: string, dark: string): Extra => (s, f) => {
  const baby = f.stage === "baby";
  const base = baby ? 0.16 : f.body.p[1] - f.body.r[1] * 0.48;
  const host = baby ? f.head : f.body;
  const drop = baby ? 0.06 : 0.12;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    s.blob(
      baby ? "head" : "body",
      i % 2 ? dark : color,
      [Math.sin(a) * host.r[0] * 0.64, base, Math.cos(a) * host.r[2] * 0.64],
      [0.14, drop + 0.04, 0.13],
      { taper: -0.45 }
    );
  }
  s.pivot("tail", [0, base, -host.r[2] * 0.5]);
  s.blob("tail", color, [0.16, base + 0.05, -host.r[2] * 0.78], [0.12, 0.09, 0.14], { taper: 0.6 });
};

/** Llamita de vela o fuego fatuo sobre la cabeza. */
const flameTop = (outer: string, inner: string): Extra => (s, f) => {
  const y = top(f) + 0.1;
  s.blob("hat", outer, [0, y + 0.12, 0], [0.13, 0.24, 0.13], { taper: 0.85 });
  s.blob("hat", inner, [0, y + 0.08, 0.03], [0.075, 0.13, 0.075], { taper: 0.8 });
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

  // Aves
  pollito: { main: "#ffe066", dark: "#f5b82e", light: "#fff6c9", pink: "#ff9d8a", feet: "bird", foot: "#ff922b", beak: { color: "#ff922b", kind: "cone" }, extra: all(tuft("#ffd23f", 3, 0.8), (s, f) => both((side, tag) => { s.pivot(`arm${tag}`, [side * 0.58, 0.62, 0]); s.blob(`arm${tag}`, "#f9ca3f", [side * 0.65, 0.53, 0], [0.07, 0.16, 0.15], { rot: [0, 0, side * 0.5] }); })) },
  pato: { main: "#ffd93b", dark: "#f2b01e", light: "#fff3b8", pink: "#ff9d8a", arms: "wing", hand: "#f2b01e", feet: "web", foot: "#ff7a2f", beak: { color: "#ff7a2f", kind: "bill" }, tail: "bird", chub: 1.12, extra: all(tuft("#f2b01e", 2, 0.9), scarf("#4db5f0")) },
  polluelo: { main: "#f0ab66", dark: "#c96a22", light: "#fff0dc", pink: "#ff8787", arms: "wing", feet: "bird", foot: "#f2801e", beak: { color: "#f2801e", kind: "cone" }, tail: "bird", extra: all(tuft("#c96a22", 5, 1.25), (s, f) => { for (const [a, e] of [[-0.9, 0.5], [0.95, 0.35], [-0.2, 0.75]]) s.patch("head", "#c96a22", f.head, [a, e], [0.11, 0.08], { roll: 0.5 }); }) },
  halcon: {
    main: "#8f6b48", dark: "#54351f", light: "#f7ead6", pink: "#e8a07a", arms: "wing", feet: "bird", foot: "#ffc23d", beak: { color: "#ffc23d", kind: "hook" }, tail: "bird", blush: false, chub: 1.05,
    extra: all(tuft("#54351f", 4, 1.15), (s, f) => {
      both((side) => {
        s.patch("head", "#f7ead6", f.head, [side * 0.5, -0.2], [0.46, 0.42], { lift: 0.007 });
        s.patch("head", "#54351f", f.head, [side * 0.42, 0.4], [0.32, 0.07], { roll: side * 0.35, lift: 0.045 });
        s.patch("head", "#54351f", f.head, [side * 0.66, -0.32], [0.06, 0.26], { point: 0.6, roll: Math.PI });
      });
      for (let r = 0; r < 3; r += 1) for (let i = 0; i <= r + 1; i += 1) s.patch("body", "#a9825c", f.body, [(i - (r + 1) / 2) * 0.36, 0.25 - r * 0.34], [0.05, 0.09], { lift: 0.055, point: 0.7, roll: Math.PI });
    }),
  },
  gallina: { main: "#fffaf0", dark: "#e3d2ae", light: "#fff3da", pink: "#ff9ebb", arms: "wing", hand: "#eadbb9", feet: "bird", foot: "#ff9f43", beak: { color: "#ff9f43", kind: "cone" }, chub: 1.42, extra: all(comb("#f0445c", 0.85), (s, f) => { s.pivot("tail", [0, 0.72, -0.3]); for (const a of [-0.6, -0.2, 0.2, 0.6]) s.blob("tail", a * a > 0.1 ? "#e3d2ae" : "#fffaf0", [Math.sin(a) * 0.34, 0.95, -0.42], [0.12, 0.34, 0.07], { rot: [-0.55, 0, -a], taper: -0.2 }); }) },
  gallo_rey: {
    main: "#f28a2e", dark: "#a83c12", light: "#ffd98a", pink: "#ff8f8f", arms: "wing", hand: "#c4501a", feet: "bird", foot: "#ffc23d", beak: { color: "#ffc23d", kind: "cone" }, blush: false,
    extra: all(comb("#ee2f4a", 1.45), ruff("#ffc23d", 1.35), (s, f) => {
      const y = f.body.p[1];
      s.pivot("tail", [0, y, -0.38]);
      ["#146b62", "#1f9c8a", "#e0452f", "#1f9c8a", "#146b62"].forEach((c, i) => {
        const x = (i - 2) * 0.24;
        s.tube("tail", c, [[x * 0.2, y, -0.34], [x * 0.9, y + 0.55, -0.62], [x * 1.9, y + 1.0, -0.6], [x * 2.9, y + 0.85 - Math.abs(x) * 0.5, -0.5]], 0.12, 0.05);
      });
    }),
  },
  pavo_real: {
    main: "#1fa8c4", dark: "#13667f", light: "#4dd6c8", pink: "#7ee0d2", arms: "wing", hand: "#13667f", feet: "bird", foot: "#d9a441", beak: { color: "#ffd166", kind: "cone" }, chub: 0.88, headSize: 0.92, blush: false, eye: { rim: "#ffffff" },
    extra: (s, f) => {
      for (const a of [-0.35, 0, 0.35]) {
        const e: V3 = [Math.sin(a) * 0.36, top(f) + 0.26, -0.02];
        s.tube("hat", "#13667f", [[Math.sin(a) * 0.08, top(f) - 0.04, 0], [Math.sin(a) * 0.22, top(f) + 0.12, 0], e], 0.018, 0.014);
        s.blob("hat", "#ffd166", e, [0.05, 0.06, 0.04]);
      }
      // Abanico con ocelos
      const [cy, z] = [0.72, -0.44];
      s.pivot("tail", [0, cy, z]);
      for (const [n, R, off] of [[11, 1.18, 0], [10, 0.88, 0.5]] as const)
        for (let i = 0; i < n; i += 1) {
          const a = ((i + off) / (n - 1 + off * 2) - 0.5) * 3.35;
          const lay = R > 1 ? -0.06 : 0;
          const dir: V3 = [Math.sin(a), Math.cos(a), 0];
          s.blob("tail", R > 1 ? "#2aa678" : "#37c48c", [dir[0] * R * 0.58, cy + dir[1] * R * 0.58, z + lay], [0.15, R * 0.52, 0.03], { rot: [0, 0, -a], taper: -0.7 });
          for (const [c, r, up] of [["#ffd166", 0.115, 0.02], ["#2f6fe0", 0.08, 0.035], ["#13224f", 0.045, 0.05]] as const)
            s.blob("tail", c, [dir[0] * R * 0.9, cy + dir[1] * R * 0.9, z + lay + up], [r, r * 1.15, 0.02], { rot: [0, 0, -a] });
        }
    },
  },
  pinguino: {
    main: "#3b4560", dark: "#252c42", light: "#ffffff", pink: "#ff9ebb", arms: "flipper", hand: "#2c3550", feet: "web", foot: "#ff9f43", beak: { color: "#ff9f43", kind: "cone" }, tail: "stub", chub: 1.18,
    extra: all(scarf("#ff5c6c"), (s, f) => {
      both((side) => s.patch("head", "#ffffff", f.head, [side * 0.38, -0.1], [0.42, 0.52], { lift: 0.008 }));
      s.patch("body", "#ffffff", f.body, [0, -0.1], [0.86, 0.98], { lift: 0.045 });
    }),
  },

  // Conejos
  gazapo: { main: "#ffe9ef", dark: "#f3b5c9", light: "#ffffff", ears: "rabbit", earSize: 0.85, tail: "puff", feet: "rabbit" },
  conejo_miel: { main: "#f3bd84", dark: "#cc8a4e", light: "#fff4e6", ears: "rabbit", tail: "puff", feet: "rabbit", muzzle: "rabbit", nose: "#ff7fa0", hand: "#fff4e6", extra: tuft("#fff4e6", 3, 0.8) },
  conejo_lop: { main: "#cbb8ff", dark: "#9775fa", light: "#fbf8ff", ears: "lop", earColor: "#a98cf5", tail: "puff", feet: "rabbit", muzzle: "rabbit", nose: "#ff7fa0", hand: "#fbf8ff", extra: all(tuft("#fbf8ff", 3, 1), (s, f) => both((side) => s.blob("body", "#ff8cb8", [side * 0.1, f.body.p[1] + f.body.r[1] * 0.78, f.body.r[2] * 0.86], [0.1, 0.075, 0.045], { rot: [0, 0, side * 0.35] }))) },
  liebre: { main: "#d99f6c", dark: "#7d4f2e", light: "#fff1de", ears: "rabbit", earSize: 1.28, tail: "puff", tailTip: "#7d4f2e", feet: "rabbit", muzzle: "rabbit", nose: "#e0567a", hand: "#7d4f2e", chub: 0.88, extra: all((s, f) => { s.solid("head", "#ff4d4d", new THREE.TorusGeometry(f.head.r[0] * 0.93, 0.055, 12, 44), [0, f.head.p[1] + 0.2, f.head.p[2]], [Math.PI / 2 - 0.12, 0, 0]); both((side, tag) => s.blob(`ear${tag}`, "#7d4f2e", [side * (0.36 * f.head.r[0] + 0.19), top(f) + 1.0, -0.12], [0.1, 0.16, 0.075], { rot: [-0.08, 0, -side * 0.16], taper: 0.3 })); }) },
  conejo_nieve: { main: "#f4f9ff", dark: "#bcd3f2", light: "#ffffff", pink: "#ffb3d1", ears: "rabbit", earSize: 0.95, tail: "puff", feet: "rabbit", muzzle: "rabbit", nose: "#ff8fb8", hand: "#cfe2fa", chub: 1.12, extra: all(ruff("#ffffff", 1.15), scarf("#5fb3f2"), (s, f) => { for (const [a, e] of [[0, 0.68], [-0.32, 0.82], [0.32, 0.82]]) s.patch("head", "#bfe0ff", f.head, [a, e], [0.055, 0.055]); }) },
  conejo_luna: {
    main: "#ddd2ff", dark: "#9c80f0", light: "#ffffff", ears: "rabbit", earSize: 1.12, earColor: "#cbbcff", tail: "puff", tailTip: "#fff0a8", feet: "rabbit", muzzle: "rabbit", nose: "#ff8fb8", hand: "#ffffff", eye: { color: "#3a2a7a" },
    extra: all(ruff("#ffffff", 1.15), (s, f) => {
      // Luna en la frente y aureola de estrellas a la espalda
      const moon = new THREE.Shape();
      moon.absarc(0, 0, 0.12, -1.2, 1.2 + Math.PI * 0.55, false);
      moon.absarc(0.055, 0.02, 0.09, 1.2 + Math.PI * 0.45, -1.0, true);
      s.solid("head", "#ffd23f", new THREE.ExtrudeGeometry(moon, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), [0, f.head.p[1] + 0.36, f.head.p[2] + f.head.r[2] * 0.78], [-0.75, 0, 2.4]);
      s.solid("body", "#ffe07a", new THREE.TorusGeometry(0.86, 0.028, 10, 72), [0, 1.42, -0.5]);
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 6 - 0.5) * 4;
        star(s, "body", "#ffd23f", [Math.sin(a) * 0.86, 1.42 + Math.cos(a) * 0.86, -0.52], i % 2 ? 0.08 : 0.115, [0, 0, -a]);
      }
    }),
  },
  conejo_zanahoria: {
    main: "#ffd09a", dark: "#d98f4a", light: "#fff6ea", ears: "rabbit", earSize: 1.02, tail: "puff", feet: "rabbit", muzzle: "rabbit", nose: "#f0607f", chub: 1.1, belly: false,
    extra: (s, f) => {
      // Gorro de chef, delantal y zanahoria
      for (const [x, y, z, r] of [[0, 0.3, 0, 0.22], [-0.17, 0.25, 0.04, 0.17], [0.17, 0.25, 0.04, 0.17], [0, 0.25, 0.15, 0.17], [0, 0.25, -0.14, 0.17]]) s.blob("hat", "#ffffff", [x, top(f) + y, z + 0.12], [r, r * 0.8, r]);
      s.solid("hat", "#ffffff", new THREE.CylinderGeometry(0.21, 0.21, 0.24, 28), [0, top(f) + 0.06, 0.12]);
      s.patch("body", "#ffffff", f.body, [0, -0.2], [0.78, 0.86], { lift: 0.05 });
      s.patch("body", "#ff8c42", f.body, [0, -0.35], [0.26, 0.17], { lift: 0.085 });
      const [x, y] = [0.42 * 1.1 + 0.36, 0.66];
      s.blob("armR", "#ff7f24", [x + 0.02, y + 0.02, 0.24], [0.12, 0.36, 0.12], { rot: [0, 0, 2.75], taper: 0.82 });
      for (const a of [-0.5, 0, 0.5]) leaf(s, "armR", "#51b84f", [x + 0.12 + a * 0.14, y + 0.44, 0.24], 0.85, [0, 0, -a - 0.3]);
    },
  },
  conejo_bosque: {
    main: "#b48860", dark: "#70492b", light: "#f3e5d0", ears: "rabbit", earSize: 1.2, tail: "puff", feet: "rabbit", muzzle: "rabbit", nose: "#c9586e", hand: "#70492b", chub: 0.94,
    extra: all(scarf("#4fae5a"), (s, f) => {
      // Corona de hojas y mochila
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        leaf(s, "head", i % 2 ? "#5cc265" : "#3f9a4a", [Math.sin(a) * f.head.r[0] * 0.8, f.head.p[1] + 0.33, f.head.p[2] + Math.cos(a) * f.head.r[2] * 0.8], 0.85, [Math.cos(a) * 0.5, a, 0.9]);
      }
      s.blob("body", "#8a5a34", [0, 0.88, -0.5], [0.32, 0.33, 0.19], { square: 3.2 });
      s.blob("body", "#a9713f", [0, 1.06, -0.55], [0.33, 0.14, 0.18], { square: 3 });
      for (const [a, e] of [[-0.95, 0.2], [0.95, 0.2], [-1.1, -0.1], [1.1, -0.1]]) s.patch("head", "#8f6440", f.head, [a, e], [0.07, 0.05]);
    }),
  },

  // Roedores
  ratoncito: { main: "#d3dce1", dark: "#90a4ae", light: "#ffffff", ears: "round", earSize: 1.25, tail: "mouse" },
  hamster: { main: "#f5bd78", dark: "#cf8a3f", light: "#fffaf0", ears: "nub", earSize: 1.3, tail: "stub", muzzle: "mouse", nose: "#ff7f96", hand: "#ffd9c2", chub: 1.42, headSize: 1.06, extra: (s, f) => both((side) => { s.blob("head", "#fffaf0", [side * 0.4, f.head.p[1] - 0.19, f.head.p[2] + 0.2], [0.27, 0.24, 0.28]); s.patch("head", "#ff9ebb", { p: [side * 0.4, f.head.p[1] - 0.19, f.head.p[2] + 0.2], r: [0.27, 0.24, 0.28] }, [side * 0.35, 0.1], [0.36, 0.26]); s.patch("head", "#cf8a3f", f.head, [side * 0.16, 1.0], [0.05, 0.26]); }) },
  raton_pillo: { main: "#93a0ae", dark: "#55626f", light: "#eef1f4", ears: "round", earSize: 1.42, tail: "mouse", muzzle: "mouse", nose: "#ff6f9c", hand: "#ffc2d2", chub: 0.95, extra: all(scarf("#e0453f"), (s, f) => { tuft("#55626f", 3, 0.9)(s, f); s.patch("head", "#55626f", f.head, [0.47, 0.05], [0.33, 0.4], { lift: 0.009 }); s.patch("head", "#eef1f4", f.head, [0.47, 0.04], [0.23, 0.3], { lift: 0.016 }); }) },
  ardilla: { main: "#dd6f4c", dark: "#96401f", light: "#fff2df", ears: "pointy", earSize: 0.92, tail: "bushy", tailTip: "#f6b45a", muzzle: "mouse", nose: "#5a2618", hand: "#96401f", extra: (s, f) => { both((side) => s.blob(`ear${side < 0 ? "L" : "R"}`, "#96401f", [side * 0.47, top(f) + 0.4, -0.03], [0.045, 0.13, 0.04], { rot: [0, 0, -side * 0.4], taper: 0.8 })); s.blob("armL", "#a8713c", [-0.56, 0.55, 0.2], [0.12, 0.14, 0.12], { taper: -0.5 }); s.blob("armL", "#6e4524", [-0.56, 0.65, 0.2], [0.135, 0.07, 0.135]); s.blob("armL", "#6e4524", [-0.56, 0.74, 0.2], [0.02, 0.05, 0.02]); } },
  erizo: { main: "#ecd3b8", dark: "#6e5645", light: "#fff4e6", ears: "nub", earSize: 1.2, muzzle: "mouse", nose: "#3b2a26", hand: "#cfa988", chub: 1.12, extra: quills },
  capibara: {
    main: "#b97f52", dark: "#75492a", light: "#9c6740", pink: "#8f5a38", ears: "nub", earSize: 0.8, blush: false, muzzle: "capybara", nose: "#4a2c1d", hand: "#75492a", chub: 1.36, headSize: 1.04, belly: false, tail: "stub", eye: { size: 0.78, spread: 0.72 },
    extra: (s, f) => {
      // Párpados de paz absoluta
      both((side) => s.patch("head", "#a87047", f.head, [side * 0.72, 0.24], [0.2, 0.1], { roll: side * -0.2, lift: 0.1 }));
      s.patch("body", "#d19c6e", f.body, [0, -0.15], [0.68, 0.8], { lift: 0.03 });
      s.blob("hat", "#ff9326", [0, top(f) + 0.13, 0.04], [0.2, 0.185, 0.2]);
      s.blob("hat", "#5a7d32", [0, top(f) + 0.31, 0.04], [0.035, 0.03, 0.035]);
      leaf(s, "hat", "#5cc265", [0.12, top(f) + 0.33, 0.04], 0.85, [0.3, 0, -1.2]);
    },
  },
  raton_queso: {
    main: "#b3bfcb", dark: "#6d7a88", light: "#fbfcfd", ears: "round", earSize: 1.38, tail: "mouse", muzzle: "mouse", nose: "#ff6f9c", hand: "#ffc2d2", chub: 1.16,
    extra: (s, f) => {
      // Cuña de queso y servilleta
      const wedge = new THREE.Shape();
      wedge.moveTo(-0.24, -0.13).lineTo(0.24, -0.13).lineTo(0.24, 0.15).lineTo(-0.24, -0.13);
      const [x, y] = [0.42 * 1.16 + 0.36, 0.68];
      s.solid("armR", "#ffd23f", new THREE.ExtrudeGeometry(wedge, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), [x, y + 0.1, 0.18]);
      for (const [dx, dy, r] of [[0.1, 0.06, 0.045], [0.02, 0.0, 0.03], [0.17, 0.0, 0.028]]) s.blob("armR", "#e09f1f", [x + dx, y + dy + 0.03, 0.415], [r, r, 0.015]);
      s.blob("body", "#ff5c6c", [0, f.body.p[1] + 0.2, f.body.r[2] * 0.92], [0.25, 0.22, 0.05], { rot: [-0.35, 0, 0], taper: -0.8 });
      both((side) => s.blob("hat", "#ff5c6c", [side * 0.13, top(f) + 0.02, 0.2], [0.02, 0.02, 0.02]));
      s.blob("hat", "#ffffff", [0, top(f) + 0.12, 0.02], [0.27, 0.13, 0.27]);
      s.solid("hat", "#ffffff", new THREE.CylinderGeometry(0.19, 0.19, 0.12, 24), [0, top(f) + 0.02, 0.02]);
    },
  },
  chinchilla: { main: "#cfd6e2", dark: "#8d98ad", light: "#ffffff", pink: "#ff99c8", ears: "round", earSize: 1.5, earColor: "#aab4c6", muzzle: "mouse", nose: "#ff7fae", hand: "#ffd6e6", chub: 1.24, extra: all(ruff("#ffffff", 1.35), (s, f) => { const y = f.body.p[1] - 0.25; s.pivot("tail", [0, y, -0.38]); for (const [x, h, r] of [[0.3, 0.02, 0.17], [0.56, 0.18, 0.23], [0.72, 0.48, 0.25], [0.7, 0.8, 0.19]]) s.blob("tail", r > 0.22 ? "#aab4c6" : "#cfd6e2", [x, y + h, -0.46], [r, r * 1.05, r * 0.85]); both((side) => { for (const e of [-0.3, 0]) s.blob("head", "#e6ebf3", [side * f.head.r[0] * 0.95, f.head.p[1] + e * 0.6, 0], [0.15, 0.16, 0.16]); }); }) },

  // Cachorros
  cachorrito: { main: "#f2c79f", dark: "#a5683d", light: "#fff8ee", ears: "floppy", earColor: "#a5683d", tail: "dog", extra: (s, f) => s.patch("head", "#a5683d", f.head, [0.47, 0.06], [0.33, 0.38], { lift: 0.007 }) },
  perrito_shiba: { main: "#f09a4a", dark: "#c96f2d", light: "#fffaf0", ears: "cat", earSize: 0.92, tail: "curl", tailTip: "#fffaf0", muzzle: "dog", hand: "#fffaf0", extra: all(mask("#fffaf0", 0), brows("#fffaf0"), scarf("#e0453f")) },
  gatito_michi: { main: "#c3cad3", dark: "#6c7683", light: "#ffffff", ears: "cat", tail: "cat", tailTip: "#6c7683", muzzle: "cat", nose: "#ff7fa0", hand: "#ffffff", extra: all(stripes("#6c7683"), (s, f) => { s.solid("body", "#4db5f0", new THREE.TorusGeometry(f.body.r[0] * 0.6, 0.05, 12, 32), [0, f.head.p[1] - f.head.r[1] * 0.9, 0.01], [Math.PI / 2, 0, 0]); s.blob("body", "#ffd23f", [0, f.head.p[1] - f.head.r[1] * 1.02, f.body.r[2] * 0.82], [0.08, 0.08, 0.07]); }) },
  corgi: { main: "#f5a54e", dark: "#c97b2c", light: "#ffffff", ears: "pointy", earSize: 1.12, tail: "stub", muzzle: "dog", hand: "#ffffff", chub: 1.24, extra: all(mask("#ffffff", 0.15), ruff("#ffffff", 1.1)) },
  gatito_calico: { main: "#fffaf2", dark: "#4b4550", light: "#ffffff", ears: "cat", earSize: 1.05, tail: "cat", tailTip: "#4b4550", muzzle: "cat", nose: "#ff7fa0", extra: (s, f) => { s.patch("head", "#f2994a", f.head, [0.62, 0.52], [0.5, 0.46], { lift: 0.007 }); s.patch("head", "#4b4550", f.head, [-0.7, 0.62], [0.42, 0.36], { lift: 0.007, roll: 0.4 }); s.patch("body", "#f2994a", f.body, [1.1, 0.1], [0.45, 0.4]); s.patch("body", "#4b4550", f.body, [-1.2, -0.3], [0.4, 0.45]); s.blob("legR", "#f2994a", [0.18, 0.2, 0.0], [0.135, 0.13, 0.135]); s.blob("hat", "#ff5c8a", [0.34, top(f) - 0.02, 0.24], [0.045, 0.045, 0.045]); for (const a of [0.55, 2.6]) s.blob("hat", "#ff5c8a", [0.34 + Math.cos(a) * 0.1, top(f) - 0.02 + Math.sin(a) * 0.06, 0.23], [0.1, 0.075, 0.04], { rot: [0, 0, a > 1 ? -0.3 : 0.3] }); } },
  lobo_nieve: { main: "#7f8da3", dark: "#465065", light: "#ffffff", ears: "pointy", earSize: 1.02, tail: "none", muzzle: "dog", nose: "#262b38", hand: "#ffffff", eye: { color: "#1f6fc4" }, extra: all(mask("#ffffff", 0.07), brows("#ffffff"), ruff("#ffffff", 1.35), (s, f) => { const y = f.body.p[1] - 0.15; s.pivot("tail", [0, y, -0.36]); s.blob("tail", "#7f8da3", [0.34, y + 0.16, -0.48], [0.18, 0.34, 0.17], { rot: [0, 0, -0.95] }); s.blob("tail", "#7f8da3", [0.66, y + 0.6, -0.44], [0.24, 0.42, 0.21], { rot: [0, 0, -0.05], taper: 0.2 }); s.blob("tail", "#ffffff", [0.62, y + 0.96, -0.42], [0.2, 0.28, 0.19], { rot: [0, 0, 0.35], taper: 0.6 }); }) },
  panda_oso: {
    main: "#ffffff", dark: "#33363f", light: "#ffffff", ears: "round", earSize: 0.95, earColor: "#33363f", muzzle: "dog", hand: "#33363f", chub: 1.28, belly: false, tail: "stub", eye: { rim: "#ffffff" },
    extra: (s, f) => {
      both((side, tag) => {
        s.patch("head", "#33363f", f.head, [side * 0.52, -0.03], [0.32, 0.42], { roll: side * -0.5, lift: 0.011 });
        const [sx, sy, sz] = f.shoulder;
        s.blob(`arm${tag}`, "#33363f", [side * (sx + 0.13), sy - 0.18, sz + 0.02], [0.14, 0.33, 0.14], { rot: [0, 0, side * 0.62], square: 2.8 });
        s.blob(`leg${tag}`, "#33363f", [side * f.hip[0], 0.28, 0], [0.17, 0.27, 0.17], { square: 3 });
      });
      s.patch("body", "#33363f", f.body, [0, 0.95], [0.95, 0.4], { lift: 0.02 });
      const [x, y] = [0.42 * 1.28 + 0.36, 0.66];
      for (let i = 0; i < 4; i += 1) s.solid("armR", i % 2 ? "#69c15c" : "#4fa84a", new THREE.CylinderGeometry(0.05, 0.055, 0.21, 14), [x + 0.02, y - 0.26 + i * 0.21, 0.24]);
      leaf(s, "armR", "#7ed36a", [x + 0.14, y + 0.52, 0.24], 0.95, [0, 0, -0.9]);
      leaf(s, "armR", "#5cc265", [x - 0.08, y + 0.56, 0.24], 0.9, [0, 0, 0.6]);
    },
  },
  tigre_mini: { main: "#ff962e", dark: "#3a2f33", light: "#fffaf0", ears: "round", earSize: 0.88, tail: "none", muzzle: "dog", nose: "#e0607a", hand: "#fffaf0", chub: 1.08, extra: all(stripes("#3a2f33"), ruff("#fffaf0", 1), (s, f) => { const y = f.body.p[1] - 0.2; s.pivot("tail", [0, y, -0.36]); s.tube("tail", (t) => (t > 0.86 || Math.floor(t * 11) % 2 ? "#3a2f33" : "#ff962e"), [[0, y, -0.3], [0.36, y - 0.04, -0.55], [0.76, y + 0.24, -0.45], [0.76, y + 0.7, -0.35], [0.98, y + 0.96, -0.3]], 0.1, 0.115); }) },

  // Dragones
  dragoncito: {
    main: "#ff7b54", dark: "#d94e2a", light: "#fff3d6", pink: "#ff9ebb", hand: "#ff922b",
    extra: all(dragonHorns("#ffd166", 0.72), dragonTail("#ff7b54", "#ffd166", 0.68)),
  },
  draco_brasa: {
    main: "#f25c54", dark: "#b83227", light: "#fff3d6", pink: "#ff9f8a", hand: "#ff922b",
    extra: all(dragonHorns("#ffd166", 0.88), dragonTail("#f25c54", "#ff922b", 0.82), backWings("#ff922b", "#d94e2a", 0.65), spikesOnBack("#ffd166")),
  },
  draco_escama: {
    main: "#5c8099", dark: "#385266", light: "#e2e8f0", pink: "#94a3b8", hand: "#385266", chub: 1.12,
    extra: all(dragonHorns("#cbd5e1", 0.82), dragonTail("#5c8099", "#cbd5e1", 0.78), spikesOnBack("#cbd5e1")),
  },
  wyvern: {
    main: "#4ea8de", dark: "#2a6f97", light: "#e0f7ff", pink: "#72efdd", hand: "#2a6f97", muzzle: "dog", nose: "#1f4f6e",
    extra: all(dragonHorns("#ffd166", 1.0), dragonTail("#4ea8de", "#ffd166", 0.98), backWings("#ffd166", "#2a6f97", 1.15), spikesOnBack("#72efdd")),
  },
  draco_jade: {
    main: "#48b58a", dark: "#267355", light: "#e8fff5", pink: "#80ed99", hand: "#267355", muzzle: "dog", nose: "#1d5b42", chub: 1.08,
    extra: all(dragonHorns("#f4e285", 0.95), dragonTail("#48b58a", "#f4e285", 0.95), backWings("#f4e285", "#267355", 0.92), spikesOnBack("#f4e285")),
  },
  dragon_rubi: {
    main: "#d93848", dark: "#8f1d2c", light: "#ffe5b4", pink: "#ff7b54", hand: "#8f1d2c", muzzle: "dog", nose: "#69141f",
    extra: all(dragonHorns("#ffca3a", 1.2), dragonTail("#d93848", "#ffca3a", 1.15), backWings("#ffca3a", "#8f1d2c", 1.32), spikesOnBack("#ffca3a")),
  },
  dragon_celeste: {
    main: "#56cfe1", dark: "#2b93b0", light: "#f0fdff", pink: "#90e0ef", hand: "#2b93b0", muzzle: "dog", nose: "#1e6e85",
    extra: all(dragonHorns("#fff3b0", 1.18), dragonTail("#56cfe1", "#fff3b0", 1.15), backWings("#fff3b0", "#2b93b0", 1.3), spikesOnBack("#90e0ef")),
  },
  dragon_obsidiana: {
    main: "#3d3b5c", dark: "#232138", light: "#c8c6e0", pink: "#6c63ff", hand: "#232138", muzzle: "dog", nose: "#191729", chub: 1.1,
    extra: all(dragonHorns("#ff8c42", 1.16), dragonTail("#3d3b5c", "#ff8c42", 1.12), backWings("#ff8c42", "#232138", 1.28), spikesOnBack("#ff8c42")),
  },

  // Hadas
  hadita: {
    main: "#ff9ed2", dark: "#e060a8", light: "#fff5fb", pink: "#ff6fae", hand: "#fff3b0",
    extra: all(fairyWings("#fff5fb", "#ffd6eb", 0.72), (s, f) => star(s, "hat", "#fff3b0", [0, top(f) + 0.14, 0.04], 0.09)),
  },
  petalo: {
    main: "#ffb3d9", dark: "#e066a3", light: "#fff7fb", pink: "#ff75b5", hand: "#fff7fb",
    extra: all(fairyWings("#fff7fb", "#8ce99a", 0.88), (s, f) => { leaf(s, "hat", "#8ce99a", [0.12, top(f) + 0.14, 0.04], 0.85, [0.2, 0, -0.7]); leaf(s, "hat", "#ffd43b", [-0.1, top(f) + 0.14, 0.04], 0.8, [0.2, 0, 0.7]); }),
  },
  duendecillo: {
    main: "#80ed99", dark: "#38b000", light: "#f0fff4", pink: "#ff9ebb", hand: "#c7f9cc", ears: "pointy", earSize: 1.1,
    extra: all(fairyWings("#c7f9cc", "#ffd166", 0.82), tuft("#38b000", 3, 0.9)),
  },
  silfide: {
    main: "#a0e7e5", dark: "#45b7c5", light: "#f0ffff", pink: "#ffd6e8", hand: "#f0ffff",
    extra: all(fairyWings("#f0ffff", "#ffd6e8", 1.1), (s, f) => star(s, "hat", "#fff3b0", [0.22, top(f) + 0.12, 0.1], 0.095)),
  },
  hada_rocio: {
    main: "#c77dff", dark: "#7b2cbf", light: "#f9f0ff", pink: "#e0aaff", hand: "#f9f0ff",
    extra: all(fairyWings("#e0aaff", "#72efdd", 1.08), (s, f) => s.blob("hat", "#72efdd", [0, top(f) + 0.14, 0.04], [0.11, 0.16, 0.11], { taper: 0.75 })),
  },
  reina_hada: {
    main: "#ff70c8", dark: "#c22585", light: "#fff0f8", pink: "#ff99d6", hand: "#fff0f8",
    extra: all(fairyWings("#fff0f8", "#72efdd", 1.32), crown("#ffd43b", "#ff70c8")),
  },
  hada_aurora: {
    main: "#72efdd", dark: "#38a3a5", light: "#e8fffb", pink: "#ff9ebb", hand: "#e8fffb",
    extra: all(fairyWings("#ff9ebb", "#ffd166", 1.28), ruff("#e8fffb", 1.05)),
  },
  hada_musgo: {
    main: "#52b788", dark: "#2d6a4f", light: "#d8f3dc", pink: "#ff9ebb", hand: "#d8f3dc",
    extra: all(fairyWings("#d8f3dc", "#ffd166", 1.22), (s, f) => { leaf(s, "hat", "#2d6a4f", [0.16, top(f) + 0.15, 0], 1.1, [0.15, 0, -0.8]); leaf(s, "hat", "#52b788", [-0.14, top(f) + 0.18, 0], 1.0, [0.15, 0, 0.7]); }),
  },

  // Pelea
  punos: {
    main: "#f4a261", dark: "#c96f2d", light: "#fff3e0", pink: "#ff9ebb", hand: "#e63946",
    extra: all(headband("#e63946"), tuft("#c96f2d", 2, 0.7)),
  },
  karatekin: {
    main: "#f4a261", dark: "#c96f2d", light: "#f8f9fa", pink: "#ff9ebb", hand: "#f8f9fa",
    extra: all(headband("#e63946"), belt("#2b2d42")),
  },
  boxin: {
    main: "#457b9d", dark: "#1d3557", light: "#f1faee", pink: "#ff9ebb", hand: "#e63946", chub: 1.08,
    extra: all(boxingGloves("#e63946"), belt("#ffd166")),
  },
  ninjato: {
    main: "#3a405a", dark: "#1f2438", light: "#f1faee", pink: "#8d99ae", hand: "#1f2438", ears: "pointy", earSize: 0.9,
    extra: all(headband("#e63946"), scarf("#e63946")),
  },
  sumoko: {
    main: "#e9c46a", dark: "#c9973e", light: "#fff8e6", pink: "#ff9ebb", hand: "#e9c46a", chub: 1.32,
    extra: all(belt("#264653", "#e76f51"), (s, f) => s.blob("hat", "#264653", [0, top(f) + 0.1, -0.02], [0.15, 0.12, 0.15], { taper: 0.4 })),
  },
  maestro_zen: {
    main: "#f4a261", dark: "#c96f2d", light: "#f1faee", pink: "#ff9ebb", hand: "#f1faee",
    extra: all(headband("#d62828"), belt("#d62828", "#ffd166"), brows("#f1faee")),
  },
  campeon_ring: {
    main: "#e63946", dark: "#9b1c26", light: "#fff8e6", pink: "#ff9ebb", hand: "#ffd166", chub: 1.15,
    extra: all(boxingGloves("#ffd166"), belt("#2b2d42", "#ffd166"), crown("#ffd166", "#e63946")),
  },
  luchador_tigre: {
    main: "#ff9f1c", dark: "#2b2d42", light: "#fff8e6", pink: "#ff9ebb", hand: "#e63946", ears: "cat", earSize: 0.95,
    extra: all(luchadorMask("#2b2d42", "#e63946"), belt("#e63946", "#ffd166")),
  },

  // Fantasma
  fantasmin: {
    main: "#e8e6ff", dark: "#b8b0f0", light: "#ffffff", pink: "#ff9ebb", feet: "none", hand: "#ffffff",
    extra: ghostSheet("#e8e6ff", "#b8b0f0"),
  },
  linternin: {
    main: "#a29bfe", dark: "#6c5ce7", light: "#e8fffb", pink: "#ff9ebb", feet: "none", hand: "#72efdd",
    extra: all(ghostSheet("#a29bfe", "#6c5ce7"), flameTop("#72efdd", "#ffffff")),
  },
  espectrin: {
    main: "#6c5ce7", dark: "#4834d4", light: "#f0eeff", pink: "#ff9ebb", feet: "none", ears: "pointy", earSize: 0.9, hand: "#a29bfe",
    extra: all(ghostSheet("#6c5ce7", "#4834d4"), (s, f) => both((side) => s.blob("head", "#ffffff", [side * 0.08, f.head.p[1] - 0.19, f.head.p[2] + f.head.r[2] * 0.93], [0.028, 0.045, 0.02], { taper: 0.8 }))),
  },
  polter: {
    main: "#7f5af0", dark: "#4f2cc7", light: "#f5f3ff", pink: "#2cb67d", feet: "none", ears: "round", earSize: 0.8, hand: "#2cb67d",
    extra: all(ghostSheet("#7f5af0", "#4f2cc7"), (s, f) => both((side) => s.blob("hat", "#2cb67d", [side * 0.56, top(f) + 0.02, 0], [0.11, 0.11, 0.11]))),
  },
  velita: {
    main: "#fff1d0", dark: "#e6cfa0", light: "#ffffff", pink: "#c77dff", feet: "none", hand: "#fff1d0",
    extra: all(ghostSheet("#fff1d0", "#e6cfa0"), flameTop("#c77dff", "#ffd166")),
  },
  rey_espectro: {
    main: "#5e60ce", dark: "#3a3ca0", light: "#eef2ff", pink: "#72efdd", feet: "none", hand: "#72efdd",
    extra: all(ghostSheet("#5e60ce", "#3a3ca0"), crown("#ffd166", "#72efdd")),
  },
  dama_niebla: {
    main: "#c8d5f7", dark: "#8ea4d6", light: "#ffffff", pink: "#ffd6e8", feet: "none", hand: "#ffffff",
    extra: all(ghostSheet("#c8d5f7", "#8ea4d6"), (s, f) => s.blob("hat", "#90e0ef", [0, top(f) + 0.08, -0.04], [0.34, 0.12, 0.28], { taper: 0.35 })),
  },
  calabazo: {
    main: "#ff922b", dark: "#c95f00", light: "#fff4e6", pink: "#6c5ce7", feet: "none", hand: "#6c5ce7", chub: 1.18,
    extra: all(ghostSheet("#ff922b", "#c95f00"), (s, f) => { s.solid("hat", "#52b788", new THREE.CylinderGeometry(0.055, 0.075, 0.24, 10), [0, top(f) + 0.12, 0], [0, 0, 0.18]); leaf(s, "hat", "#52b788", [0.16, top(f) + 0.18, 0], 0.9, [0.2, 0, -0.85]); }),
  },
};

export const getLook = (speciesId: string): Look => LOOKS[speciesId] ?? LOOKS.pipo;
