import * as THREE from "three";
import type { Frame, Look } from "./anatomy";
import { both, featherWings, gem, horn, mix, star } from "./mythic/kit";
import { onSurface, type JointName, type Sculpt, type V3 } from "./sculpt";

/** Línea Fantasía: mismas proporciones de siempre, accesorios y detalles propios de cada criatura. */

type Extra = NonNullable<Look["extra"]>;
const all = (...list: Extra[]): Extra => (s, f) => list.forEach((fn) => fn(s, f));
const top = (f: Frame) => f.head.p[1] + f.head.r[1];
const hand = (f: Frame): V3 => [f.shoulder[0] + Math.sin(0.62) * f.armLength + 0.04, f.shoulder[1] - Math.cos(0.62) * f.armLength + 0.02, f.shoulder[2] + 0.1];

const orbitStars = (s: Sculpt, y: number, radius: number, n: number, color: string, size = 0.08) => {
  s.pivot("orbit", [0, y, 0]);
  s.as("glow", () => {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      star(s, "orbit", color, [Math.sin(a) * radius, y + Math.sin(a * 2) * 0.12, Math.cos(a) * radius], i % 2 ? size * 0.75 : size, [0, a, 0]);
    }
  });
};

const bolt = (s: Sculpt, joint: JointName, color: string, p: V3, k: number, rot: V3 = [0, 0, 0]) => {
  const shape = new THREE.Shape();
  shape.moveTo(0.06, 0.34).lineTo(-0.1, 0.02).lineTo(0.0, 0.02).lineTo(-0.06, -0.34).lineTo(0.12, -0.02).lineTo(0.02, -0.02).closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
  g.scale(k, k, k);
  s.solid(joint, color, g, p, rot);
};

export const FANTASY: Record<string, Look> = {
  // ── Bebé ────────────────────────────────────────────────
  pipo: {
    main: "#ffdb75", dark: "#f2b84b", light: "#fff3cf", pink: "#ff9b85",
    extra: (s, f) => {
      // Brote con tres hojas y gota de rocío
      s.pivot("earR", [0, top(f) - 0.02, 0]);
      s.tube("earR", "#5fae4e", [[0, top(f) - 0.04, 0], [0.03, top(f) + 0.12, 0], [0.0, top(f) + 0.24, 0.02]], 0.032, 0.022);
      for (const [x, y, rz, c] of [[0.13, 0.3, -1.05, "#7ed36a"], [-0.1, 0.32, 0.95, "#94e27c"], [0.02, 0.4, 0.05, "#5fc45a"]] as const) {
        s.blob("earR", c, [x, top(f) + y, 0], [0.09, 0.19, 0.03], { rot: [0.2, 0, rz], taper: 0.55 });
      }
      s.as("veil", () => s.blob("earR", "#bff3ff", [0.13, top(f) + 0.18, 0.04], [0.04, 0.055, 0.04], { taper: 0.5 }));
      // Cáscara rota como faldón
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        s.blob("body", i % 2 ? "#fff3dd" : "#ffe3b4", [Math.sin(a) * 0.5, 0.34 + (i % 2) * 0.07, Math.cos(a) * 0.46], [0.1, 0.13 + (i % 2) * 0.06, 0.05], { rot: [Math.cos(a) * 0.3, a, 0], taper: 0.8 });
      }
      both((side) => star(s, "head", "#fff3a6", [side * (f.head.r[0] + 0.04), f.head.p[1] + 0.2, 0.05], 0.05, [0, 0, side * 0.3]));
    },
  },

  // ── Niño ────────────────────────────────────────────────
  lumi: {
    main: "#ffe45e", dark: "#f5b921", light: "#fffbe0", pink: "#ff8cb8", hand: "#fff3a6",
    extra: (s, f) => {
      both((side, tag) => {
        s.pivot(`ear${tag}`, [side * 0.24, top(f) - 0.08, 0]);
        s.tube(`ear${tag}`, "#f5b921", [[side * 0.22, top(f) - 0.08, 0], [side * 0.3, top(f) + 0.14, 0], [side * 0.42, top(f) + 0.26, 0.02]], 0.03, 0.022);
        s.as("glow", () => star(s, `ear${tag}`, "#ffc21f", [side * 0.46, top(f) + 0.36, 0], 0.12, [0, 0, side * -0.3]));
      });
      s.as("glow", () => star(s, "body", "#ffc21f", [0, f.body.p[1] - 0.02, f.body.r[2] * 1.02], 0.12));
      // Cola de cometa con estela de polvo de estrellas
      const y = f.body.p[1] - 0.05;
      s.pivot("tail", [0, y, -0.3]);
      s.tube("tail", (t) => mix("#ffe45e", "#ff8cb8", t).getStyle(), [[0, y, -0.28], [0.18, y + 0.1, -0.5], [0.44, y + 0.32, -0.56], [0.62, y + 0.6, -0.5]], 0.09, 0.03);
      s.as("glow", () => star(s, "tail", "#fff3a6", [0.64, y + 0.66, -0.5], 0.1));
      orbitStars(s, f.body.p[1] + 0.35, 0.66, 5, "#fff3a6", 0.06);
    },
  },
  moko: {
    main: "#8fe0c6", dark: "#4fb399", light: "#ffffff", pink: "#ff9bb5", ears: "nub", earSize: 1.35, tail: "puff", chub: 1.22, hand: "#5fc4aa",
    extra: (s, f) => {
      for (const [x, y, z, r] of [[0, 0.98, 0.1, 0.24], [-0.42, 0.84, 0.08, 0.2], [0.42, 0.84, 0.08, 0.2], [0, 0.95, -0.35, 0.24], [-0.7, 0.5, -0.15, 0.18], [0.7, 0.5, -0.15, 0.18]])
        s.blob("head", "#ffffff", [f.head.r[0] * x, f.head.p[1] + f.head.r[1] * y, f.head.p[2] + z], [r, r * 0.86, r]);
      // Arcoíris sobre la cabeza
      const base = top(f) - 0.06;
      [["#ff6b6b", 0.44], ["#ffd166", 0.38], ["#74c0fc", 0.32]].forEach(([c, r]) => {
        s.solid("hat", c as string, new THREE.TorusGeometry(r as number, 0.034, 8, 32, Math.PI), [0, base, -0.08]);
      });
      // Gotita de lluvia y nubecitas en los pies
      s.blob("hat", "#bfe9ff", [0.52, base + 0.1, -0.05], [0.05, 0.075, 0.04], { taper: 0.7 });
      for (const sx of [-1, 1]) s.blob("body", "#ffffff", [sx * 0.42, 0.62, 0.3], [0.09, 0.08, 0.08]);
    },
  },
  grum: {
    main: "#a987f0", dark: "#6b4fb8", light: "#e6dcff", pink: "#ff7aa2", hand: "#7e62c7", ears: "pointy", earSize: 0.8, tail: "cat", tailTip: "#6b4fb8",
    extra: (s, f) => {
      both((side) => {
        horn(s, "head", "#ffe9b8", "#f2b84b", [[side * 0.22, top(f) - 0.06, 0.04], [side * 0.36, top(f) + 0.1, 0.02], [side * 0.34, top(f) + 0.28, -0.04]], 0.075, 3);
        s.patch("head", "#4b3392", f.head, [side * 0.42, 0.42], [0.22, 0.055], { roll: side * 0.42 });
        s.blob("head", "#ffffff", [side * 0.1, f.head.p[1] - 0.2, f.head.p[2] + f.head.r[2] * 0.94], [0.03, 0.05, 0.022], { taper: 0.85 });
        // Pulsera de pinchos
        if (f.armLength > 0) s.blob(side < 0 ? "armL" : "armR", "#ffd166", [side * (f.shoulder[0] + 0.15), f.shoulder[1] - 0.18, f.shoulder[2] + 0.02], [0.04, 0.08, 0.04], { taper: 0.85 });
      });
      // Cola con punta de flecha de diablillo
      s.blob("tail", "#ff5c8a", [0.72, f.body.p[1] + 0.64, -0.32], [0.14, 0.17, 0.05], { taper: 0.85, rot: [0, 0, -0.3] });
      gem(s, "body", "#ff7aa2", [0, f.head.p[1] - f.head.r[1] * 0.9, f.body.r[2] * 0.8], [0.06, 0.09, 0.05]);
    },
  },

  // ── Adolescente ─────────────────────────────────────────
  chispa: {
    main: "#ffb03b", dark: "#f27a1a", light: "#fff3d6", pink: "#ff5c6c", ears: "pointy", earSize: 1.15, earColor: "#ffb03b", hand: "#f27a1a", muzzle: "cat", nose: "#d9432f",
    extra: (s, f) => {
      // Pelo eléctrico en pinchos y gafas de aviador en la frente
      for (let i = 0; i < 5; i += 1) {
        const a = (i - 2) * 0.42;
        horn(s, "head", "#ffd93b", "#fff3a6", [[a * 0.22, top(f) - 0.04, 0.08], [a * 0.34, top(f) + 0.14, 0.06], [a * 0.5, top(f) + 0.3 - Math.abs(a) * 0.05, 0.04]], 0.07);
      }
      s.solid("head", "#8c5a2b", new THREE.TorusGeometry(f.head.r[0] * 0.92, 0.04, 8, 32), [0, f.head.p[1] + f.head.r[1] * 0.42, f.head.p[2]], [Math.PI / 2, 0, 0]);
      both((side) => {
        s.solid("head", "#ffe07a", new THREE.TorusGeometry(0.11, 0.028, 8, 20), [side * 0.17, f.head.p[1] + f.head.r[1] * 0.55, f.head.p[2] + f.head.r[2] * 0.75], [0.35, 0, 0]);
        s.as("veil", () => s.solid("head", "#7fd6ff", new THREE.CircleGeometry(0.1, 16), [side * 0.17, f.head.p[1] + f.head.r[1] * 0.55, f.head.p[2] + f.head.r[2] * 0.77], [0.35, 0, 0]));
      });
      s.solid("body", "#ff4d5e", new THREE.TorusGeometry(f.body.r[0] * 0.66, 0.085, 14, 36), [0, f.head.p[1] - f.head.r[1] * 0.88, 0.01], [Math.PI / 2, 0, 0]);
      // Cola de rayo grande y rayo en el pecho
      const y = f.body.p[1] - 0.12;
      s.pivot("tail", [0, y, -0.28]);
      s.as("glow", () => {
        bolt(s, "tail", "#ffd93b", [0.3, y + 0.2, -0.38], 1.05, [0, 0, -0.6]);
        bolt(s, "tail", "#fff3a6", [0.6, y + 0.62, -0.38], 1.2, [0, 0, 0.2]);
        bolt(s, "body", "#ffd93b", [0, f.body.p[1] + 0.02, f.body.r[2] * 0.98], 0.6);
      });
    },
  },
  nubea: {
    main: "#a9ddf7", dark: "#6fb4dc", light: "#ffffff", pink: "#ffb3c6", feet: "none", hand: "#ffffff", arms: "paw", ears: "none",
    extra: (s, f) => {
      // Falda de nubes, corona de nubecitas con rayo y lluvia de cristal
      const y = f.body.p[1] - f.body.r[1] * 0.55;
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        s.blob("body", i % 2 ? "#eaf6ff" : "#ffffff", [Math.sin(a) * f.body.r[0] * 0.78, y - 0.02 + (i % 2) * 0.05, Math.cos(a) * f.body.r[2] * 0.8], [0.2, 0.17, 0.19]);
      }
      s.pivot("tail", [0, y, -0.1]);
      s.tube("tail", "#d9f1ff", [[0, y + 0.08, -0.04], [0.04, y - 0.16, -0.1], [0.2, y - 0.26, -0.06], [0.34, y - 0.2, 0]], 0.2, 0.03);
      for (const [x, yy, z, r] of [[0, 0.98, 0.1, 0.24], [-0.42, 0.84, 0.08, 0.2], [0.42, 0.84, 0.08, 0.2], [0, 0.95, -0.35, 0.24]])
        s.blob("head", "#ffffff", [f.head.r[0] * x, f.head.p[1] + f.head.r[1] * yy, f.head.p[2] + z], [r, r * 0.86, r]);
      s.blob("hat", "#8da2c7", [-0.26, top(f) + 0.1, 0.02], [0.2, 0.13, 0.18]);
      s.blob("hat", "#a7b8d6", [-0.12, top(f) + 0.16, 0.0], [0.18, 0.12, 0.17]);
      s.as("glow", () => bolt(s, "hat", "#ffe07a", [-0.2, top(f) + 0.08, 0.2], 0.55, [0, 0, 0.2]));
      for (const [x, yy] of [[-0.3, 0], [-0.16, 0.1], [-0.02, 0.02]]) s.as("veil", () => s.blob("hat", "#7fd0ff", [x, top(f) - 0.12 - yy, 0.18], [0.03, 0.06, 0.03], { taper: 0.7 }));
      s.blob("hat", "#ffd9e6", [0.34, top(f) + 0.12, 0.2], [0.07, 0.07, 0.05]);
    },
  },
  bubu: {
    main: "#ff9fcb", dark: "#e0609f", light: "#fff0f7", pink: "#ff5fa2", ears: "round", earSize: 0.95, chub: 1.38, tail: "stub", muzzle: "cat", nose: "#d9508f", hand: "#ffc4e0",
    extra: (s, f) => {
      // Corona de glaseado chorreante con cereza y grageas
      s.shell("hat", (t, az) => (t < 0.3 ? "#ffffff" : mix("#ffffff", "#ffd1e6", t)), f.head, (az) => 0.62 - Math.abs(Math.sin(az * 3.5)) * 0.32, { out: 1.09 });
      s.blob("hat", "#e63946", [0, top(f) + 0.09, 0.02], [0.095, 0.095, 0.095]);
      s.tube("hat", "#5a7d32", [[0, top(f) + 0.17, 0.02], [0.05, top(f) + 0.3, 0.02], [0.12, top(f) + 0.34, 0.02]], 0.014, 0.01);
      const sprinkle = ["#ffd23f", "#74c0fc", "#8ce99a", "#ff6b6b"];
      for (let i = 0; i < 12; i += 1) {
        const a = i * 0.9;
        s.blob("hat", sprinkle[i % 4], [Math.sin(a) * 0.3, top(f) - 0.06 + Math.cos(i) * 0.04, Math.cos(a) * 0.28], [0.014, 0.04, 0.014], { rot: [0, 0, a] });
      }
      // Piruleta en la mano
      const [x, y] = [0.33 * 1.38 + 0.27, 0.52];
      s.solid("armR", "#ffffff", new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), [x + 0.02, y + 0.12, 0.2]);
      s.solid("armR", "#ff5c8a", new THREE.CylinderGeometry(0.16, 0.16, 0.07, 28), [x + 0.02, y + 0.45, 0.2], [Math.PI / 2, 0, 0]);
      s.solid("armR", "#ffffff", new THREE.TorusGeometry(0.09, 0.02, 8, 28), [x + 0.02, y + 0.45, 0.24]);
      // Cola de caramelo envuelto
      const ty = f.body.p[1] - 0.05;
      s.pivot("tail", [0, ty, -0.4]);
      s.blob("tail", "#ffd23f", [0, ty, -0.5], [0.11, 0.1, 0.1]);
      both((side) => s.blob("tail", "#ff5c8a", [side * 0.16, ty, -0.5], [0.09, 0.09, 0.03], { rot: [0, 0, side * 0.5], taper: -0.5 }));
    },
  },
  umbra: {
    main: "#5b63b8", dark: "#343b82", light: "#c6ceff", pink: "#8ef6e4", feet: "none", hand: "#8ef6e4", ears: "cat", eye: { rim: "#f1f3ff" },
    extra: (s, f) => {
      const y0 = f.body.p[1] - f.body.r[1] * 0.55;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        s.blob("body", i % 2 ? "#343b82" : "#4a529f", [Math.sin(a) * f.body.r[0] * 0.66, y0 - 0.1, Math.cos(a) * f.body.r[2] * 0.66], [0.15, 0.24, 0.14], { taper: -0.45 });
      }
      s.pivot("tail", [0, y0, 0]);
      s.tube("tail", "#4a529f", [[0, y0 + 0.08, -0.04], [0.04, y0 - 0.16, -0.1], [0.18, y0 - 0.26, -0.06], [0.32, y0 - 0.2, 0]], 0.2, 0.03);
      // Sombrero de aprendiz con luna y capa estrellada
      const y = top(f) - 0.07;
      s.solid("hat", "#2b2f66", new THREE.CylinderGeometry(0.52, 0.56, 0.05, 36), [0.03, y, 0], [0.04, 0, -0.1]);
      s.blob("hat", "#2b2f66", [0.06, y + 0.32, 0], [0.32, 0.38, 0.32], { taper: 0.88, bend: [0.26, -0.06], rot: [0, 0, -0.1] });
      s.solid("hat", "#8ef6e4", new THREE.TorusGeometry(0.3, 0.036, 10, 32), [0.04, y + 0.07, 0], [Math.PI / 2, 0.1, 0]);
      s.as("glow", () => {
        star(s, "hat", "#ffe07a", [0.05, y + 0.22, 0.27], 0.08, [-0.35, 0, 0]);
        star(s, "hat", "#ffe07a", [0.2, y + 0.5, 0.1], 0.05, [-0.2, 0, 0]);
      });
      s.blob("body", "#2b2f66", [0, f.body.p[1] + 0.05, -f.body.r[2] * 0.9], [f.body.r[0] * 1.05, f.body.r[1] * 0.95, 0.07], { taper: -0.25 });
      s.as("glow", () => {
        for (const [x, yy] of [[-0.18, 0.1], [0.14, 0.2], [0.02, -0.08], [0.24, -0.04]]) star(s, "body", "#ffe07a", [x, f.body.p[1] + yy, -f.body.r[2] * 0.98 - 0.05], 0.04, [0, Math.PI, 0]);
      });
      orbitStars(s, f.body.p[1] + 0.3, 0.74, 4, "#8ef6e4", 0.06);
    },
  },

  // ── Adulto ──────────────────────────────────────────────
  drako: {
    main: "#3fcdb8", dark: "#1f8f80", light: "#fff0c2", pink: "#ff9f8a", hand: "#2fae9b", chub: 1.02, muzzle: "dog", nose: "#1f8f80",
    extra: (s, f) => {
      featherWings(s, [0.2, f.body.p[1] + 0.28, -f.body.r[2] * 0.7], 1.1, { covert: "#ffd166", mid: "#f2a93b", tip: "#fff3c4" });
      // Cuernos ramificados dorados y cresta de estrellas
      both((side) => {
        horn(s, "head", "#ffd98a", "#ffffff", [[side * 0.24, top(f) - 0.08, -0.02], [side * 0.36, top(f) + 0.14, -0.1], [side * 0.34, top(f) + 0.4, -0.2]], 0.085, 4);
        horn(s, "head", "#ffd98a", "#ffffff", [[side * 0.35, top(f) + 0.1, -0.09], [side * 0.5, top(f) + 0.22, -0.06]], 0.05);
      });
      for (let i = 0; i < 5; i += 1) {
        const e = 1.15 + i * 0.42;
        s.blob("head", "#ffc23d", [0, f.head.p[1] + Math.sin(e) * f.head.r[1] * 1.04, f.head.p[2] + Math.cos(e) * f.head.r[2] * 1.04], [0.045, 0.13, 0.09], { rot: [Math.PI / 2 - e, 0, 0], taper: 0.7 });
      }
      for (const e of [0.35, 0.05, -0.25, -0.55]) s.patch("body", "#f2cf86", f.body, [0, e], [0.42, 0.028], { lift: 0.05 });
      s.as("glow", () => {
        gem(s, "body", "#7ee6ff", [0, f.body.p[1] + 0.22, f.body.r[2] * 1.0], [0.09, 0.14, 0.06]);
        for (const [x, y] of [[-0.2, 0.05], [0.2, 0.0], [-0.12, -0.2], [0.14, -0.22]]) star(s, "body", "#fff3a6", [x, f.body.p[1] + y, f.body.r[2] * 1.0], 0.04);
      });
      // Cola con cometa
      const y = 0.42;
      s.pivot("tail", [0, y, -0.32]);
      s.tube("tail", (t) => mix("#3fcdb8", "#1f8f80", t).getStyle(), [[0, y, -0.25], [0.3, y - 0.14, -0.55], [0.72, y - 0.12, -0.42], [1.0, y + 0.16, -0.2]], 0.21, 0.06);
      s.as("glow", () => star(s, "tail", "#ffe07a", [1.06, y + 0.3, -0.16], 0.13));
    },
  },
  ignis: {
    main: "#ff7a3d", dark: "#7a2f1d", light: "#fff3dd", pink: "#ffb199", hand: "#7a2f1d", ears: "pointy", earSize: 1.1, muzzle: "dog", nose: "#3a1a14",
    extra: (s, f) => {
      both((side) => s.patch("head", "#fff3dd", f.head, [side * 0.5, -0.36], [0.42, 0.33], { lift: 0.008 }));
      for (let i = 0; i < 7; i += 1) {
        const a = (i - 3) * 0.42;
        s.blob("body", "#fff3dd", [Math.sin(a) * f.body.r[0] * 0.78, f.body.p[1] + f.body.r[1] * 0.72, Math.cos(a) * f.body.r[2] * 0.82], [0.13, 0.17, 0.09], { rot: [0.2, a, 0], taper: -0.55 });
      }
      // Halo solar con rayos detrás de la cabeza
      const hy = f.head.p[1] + 0.05;
      s.as("glow", () => {
        s.solid("body", "#ffd166", new THREE.TorusGeometry(0.62, 0.035, 8, 48), [0, hy, -0.4]);
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * Math.PI * 2;
          s.blob("body", i % 2 ? "#ffb52e" : "#ffe45e", [Math.sin(a) * 0.78, hy + Math.cos(a) * 0.78, -0.42], [0.04, 0.1, 0.02], { rot: [0, 0, -a], taper: 0.85 });
        }
      });
      // Dos colas de llama
      const y = f.body.p[1] - 0.2;
      s.pivot("tail", [0, y, -0.36]);
      for (const [k, dx] of [[1, 0], [0.7, -0.3]] as const) {
        s.blob("tail", "#ff7a3d", [0.38 * k + dx, y + 0.16, -0.5], [0.2 * k, 0.4 * k, 0.2 * k], { rot: [0, 0, -0.95 * Math.sign(1 - dx)] });
        s.blob("tail", "#ff7a3d", [0.76 * k + dx, y + 0.66 * k, -0.46], [0.29 * k, 0.52 * k, 0.25 * k], { rot: [0, 0, -0.1], taper: 0.5 });
        s.as("glow", () => {
          s.blob("tail", "#ffb52e", [0.72 * k + dx, y + 0.98 * k, -0.44], [0.21 * k, 0.46 * k, 0.22 * k], { rot: [0, 0, 0.12], taper: 0.85 });
          s.blob("tail", "#ffe45e", [0.86 * k + dx, y + 0.82 * k, -0.28], [0.12 * k, 0.34 * k, 0.11 * k], { taper: 0.85 });
        });
      }
      both((side, tag) => s.blob(`ear${tag}`, "#ffb52e", [side * 0.4, top(f) + 0.22, -0.02], [0.05, 0.12, 0.04], { taper: 0.85 }));
    },
  },
  axol: {
    main: "#ffa3cd", dark: "#e0609a", light: "#fff0f7", pink: "#ff6fae", hand: "#ff8abf", ears: "none", eye: { spread: 0.66, size: 0.86 }, headSize: 1.08, chub: 0.86,
    extra: (s, f) => {
      both((side, tag) => {
        s.pivot(`ear${tag}`, [side * f.head.r[0] * 0.85, f.head.p[1] + 0.1, -0.05]);
        for (const [a, len] of [[0.95, 0.42], [0.35, 0.46], [-0.25, 0.38]]) {
          const base: V3 = [side * f.head.r[0] * 0.82, f.head.p[1] + 0.12 + a * 0.18, -0.06];
          const end: V3 = [base[0] + side * Math.cos(a) * len, base[1] + Math.sin(a) * len, -0.1];
          s.tube(`ear${tag}`, "#e0609a", [base, [(base[0] + end[0]) / 2, (base[1] + end[1]) / 2 + 0.03, -0.08], end], 0.05, 0.03);
          for (let i = 1; i < 6; i += 1) {
            const t = i / 5.4;
            for (const n of [-1, 1])
              s.blob(`ear${tag}`, i % 2 ? "#ff6fae" : "#ff9ed2", [base[0] + (end[0] - base[0]) * t - Math.sin(a) * n * 0.055 * side, base[1] + (end[1] - base[1]) * t + Math.cos(a) * n * 0.055 + 0.015, -0.085], [0.028, 0.062, 0.024], { rot: [0, 0, side * (a - 0.5 * n)] });
          }
        }
      });
      // Aleta dorsal de cristal con cristales luminosos
      s.as("glow", () => {
        for (let i = 0; i < 6; i += 1) {
          const e = 1.2 - i * 0.34;
          const h = 0.34 - Math.abs(i - 2) * 0.04;
          gem(s, "head", i % 2 ? "#72efdd" : "#b8fff4", [0, f.head.p[1] + Math.sin(e) * f.head.r[1] * 1.02 + 0.05, f.head.p[2] + Math.cos(e) * f.head.r[2] * 1.02 - 0.05], [0.05, h * 0.55, 0.04], [Math.PI / 2 - e, 0, 0]);
        }
      });
      // Burbujas flotantes
      s.pivot("orbit", [0, f.body.p[1] + 0.3, 0]);
      s.as("veil", () => {
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          s.blob("orbit", "#d9fbff", [Math.sin(a) * 0.72, f.body.p[1] + 0.3 + Math.sin(a * 3) * 0.16, Math.cos(a) * 0.72], [0.07 + (i % 3) * 0.02, 0.07 + (i % 3) * 0.02, 0.07 + (i % 3) * 0.02]);
        }
      });
      const y = 0.46;
      s.pivot("tail", [0, y, -0.28]);
      s.tube("tail", "#ffa3cd", [[0, y, -0.2], [0.3, y - 0.12, -0.45], [0.7, y + 0.02, -0.35], [0.95, y + 0.3, -0.2]], 0.17, 0.04);
      s.as("veil", () => s.blob("tail", "#72efdd", [0.72, y + 0.12, -0.33], [0.44, 0.19, 0.03], { rot: [0, 0.2, 0.62] }));
    },
  },
  nimbo: {
    main: "#d3e4fb", dark: "#93b3de", light: "#ffffff", pink: "#ff9ebb", ears: "cat", earSize: 1.05, muzzle: "cat", nose: "#ff86ab", hand: "#ffffff",
    extra: (s, f) => {
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        s.blob("body", "#ffffff", [Math.sin(a) * f.body.r[0] * 0.92, f.body.p[1] - f.body.r[1] * 0.6 + (i % 2) * 0.05, Math.cos(a) * f.body.r[2] * 0.95], [0.21, 0.19, 0.2]);
      }
      // Halo dorado y alitas de nube
      s.as("glow", () => s.solid("hat", "#ffe07a", new THREE.TorusGeometry(0.26, 0.026, 8, 32), [0, top(f) + 0.22, 0], [Math.PI / 2 - 0.15, 0, 0]));
      both((side, tag) => {
        const y = f.body.p[1] + f.body.r[1] * 0.35;
        s.pivot(`wing${tag}`, [side * 0.16, y, -f.body.r[2] * 0.8]);
        for (const [x, yy, r] of [[0.28, 0.12, 0.17], [0.5, 0.2, 0.15], [0.42, -0.05, 0.13], [0.62, 0.05, 0.1]])
          s.blob(`wing${tag}`, "#ffffff", [side * x, y + yy, -f.body.r[2] * 0.85], [r, r * 0.8, r * 0.3]);
      });
      // Cola de nube con cascabel dorado y collar
      const y = f.body.p[1] - 0.15;
      s.pivot("tail", [0, y, -0.35]);
      for (const [x, h, r] of [[0.28, 0.02, 0.17], [0.52, 0.16, 0.21], [0.7, 0.42, 0.24], [0.72, 0.74, 0.27], [0.6, 1.02, 0.21]]) s.blob("tail", "#ffffff", [x, y + h, -0.46], [r, r, r * 0.9]);
      s.as("glow", () => bolt(s, "tail", "#ffe07a", [0.66, y + 0.76, -0.2], 0.5, [0, 0, 0.3]));
      s.solid("body", "#ff9ebb", new THREE.TorusGeometry(f.body.r[0] * 0.6, 0.05, 12, 32), [0, f.head.p[1] - f.head.r[1] * 0.9, 0.01], [Math.PI / 2, 0, 0]);
      s.blob("body", "#ffd23f", [0, f.head.p[1] - f.head.r[1] * 1.02, f.body.r[2] * 0.82], [0.08, 0.08, 0.07]);
    },
  },
  buhos: {
    main: "#5f82b8", dark: "#36517f", light: "#fff1cf", pink: "#f7a98f", arms: "wing", feet: "bird", foot: "#f2a93b", ears: "none", beak: { color: "#f2a93b", kind: "hook" }, tail: "bird", chub: 1.12, eye: { size: 1.28, spread: 0.43 }, blush: false,
    extra: (s, f) => {
      both((side, tag) => {
        s.patch("head", "#fff1cf", f.head, [side * 0.44, 0.04], [0.42, 0.46], { lift: 0.02 });
        s.pivot(`ear${tag}`, [side * 0.36, top(f) - 0.14, 0]);
        s.blob(`ear${tag}`, "#36517f", [side * 0.43, top(f) + 0.04, 0.02], [0.12, 0.3, 0.08], { rot: [0, 0, -side * 0.6], taper: 0.85 });
        s.patch("head", "#36517f", f.head, [side * 0.42, 0.62], [0.36, 0.09], { roll: side * -0.32, lift: 0.05 });
        // Gafas redondas de sabio
        const e = onSurface(f.head, side * 0.43, 0.04);
        s.solid("head", "#ffd166", new THREE.TorusGeometry(0.21, 0.024, 8, 28), [e.position.x, e.position.y, e.position.z + 0.04]);
      });
      s.solid("head", "#ffd166", new THREE.BoxGeometry(0.1, 0.022, 0.022), [0, f.head.p[1] + 0.04 * f.head.r[1], f.head.p[2] + f.head.r[2] * 0.98]);
      for (let r = 0; r < 3; r += 1) for (let i = 0; i <= r + 1; i += 1) s.patch("body", "#c9a45c", f.body, [(i - (r + 1) / 2) * 0.34, 0.2 - r * 0.32], [0.085, 0.07], { lift: 0.055, point: 0.6, roll: Math.PI });
      // Birrete con borla y medallón
      const y = top(f) + 0.02;
      s.solid("hat", "#1f2a44", new THREE.CylinderGeometry(0.26, 0.3, 0.12, 24), [0, y, 0]);
      s.solid("hat", "#1f2a44", new THREE.BoxGeometry(0.66, 0.035, 0.66), [0, y + 0.08, 0], [0, 0.4, 0]);
      s.tube("hat", "#ffd166", [[0, y + 0.1, 0], [0.3, y + 0.1, 0.1], [0.36, y - 0.08, 0.12]], 0.016, 0.014);
      s.blob("hat", "#ffd166", [0.36, y - 0.14, 0.12], [0.04, 0.07, 0.04], { taper: -0.5 });
      s.as("glow", () => gem(s, "body", "#ffd166", [0, f.head.p[1] - f.head.r[1] * 1.0, f.body.r[2] * 0.9], [0.06, 0.08, 0.04]));
    },
  },
  slime_rey: {
    main: "#5fd977", dark: "#2f9e46", light: "#c9f7cf", pink: "#ff8fa3", feet: "none", ears: "none", belly: false, hand: "#5fd977", eye: { spread: 0.42 },
    extra: (s, f) => {
      s.blob("body", "#5fd977", [0, 0.64, 0], [0.86, 0.66, 0.72], { taper: 0.42, square: 2.3 });
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        s.blob("body", i % 2 ? "#5fd977" : "#7fe692", [Math.sin(a) * 0.72, 0.13, Math.cos(a) * 0.6], [0.24, 0.13, 0.22]);
      }
      s.patch("head", "#eafff0", f.head, [-0.5, 0.72], [0.16, 0.09], { roll: 0.5 });
      // Corona real de oro con gemas y capa roja con armiño
      const y = top(f) + 0.02;
      s.solid("hat", "#ffd23f", new THREE.CylinderGeometry(0.27, 0.23, 0.16, 32), [0, y + 0.03, f.head.p[2]]);
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        s.blob("hat", "#ffd23f", [Math.sin(a) * 0.24, y + 0.18, f.head.p[2] + Math.cos(a) * 0.24], [0.065, 0.14, 0.05], { rot: [0, a, 0], taper: 0.8 });
        s.blob("hat", i % 2 ? "#ff5c6c" : "#7ee0ff", [Math.sin(a) * 0.24, y + 0.31, f.head.p[2] + Math.cos(a) * 0.24], [0.04, 0.04, 0.04]);
      }
      s.blob("body", "#c1121f", [0, f.body.p[1] + 0.05, -f.body.r[2] * 0.95], [f.body.r[0] * 1.15, f.body.r[1] * 1.0, 0.08], { taper: -0.25 });
      for (let i = 0; i < 7; i += 1) s.blob("body", "#ffffff", [(i - 3) * 0.14, f.body.p[1] + f.body.r[1] * 0.92, -f.body.r[2] * 0.8], [0.065, 0.07, 0.06]);
      // Cetro y burbujas-joya dentro de la gelatina
      const h = hand(f);
      s.solid("armR", "#ffd23f", new THREE.CylinderGeometry(0.022, 0.026, 0.6, 8), [h[0] + 0.04, h[1] + 0.26, h[2]], [0, 0, -0.15]);
      s.as("glow", () => gem(s, "armR", "#ff5c6c", [h[0] + 0.11, h[1] + 0.6, h[2]], [0.09, 0.13, 0.08]));
      s.as("veil", () => {
        for (const [x, yy, z, r] of [[0.2, 0.7, 0.3, 0.09], [-0.24, 0.55, 0.28, 0.07], [0.05, 0.42, 0.4, 0.06]]) s.blob("body", "#e6fff0", [x, yy, z], [r, r, r]);
      });
    },
  },
  sombro: {
    main: "#c9ccff", dark: "#8b91ee", light: "#f5f6ff", pink: "#ff92d0", feet: "none", ears: "none", hand: "#f5f6ff",
    extra: (s, f) => {
      const y0 = f.body.p[1] - f.body.r[1] * 0.55;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        s.blob("body", i % 2 ? "#c9ccff" : "#b7bbff", [Math.sin(a) * f.body.r[0] * 0.66, y0 - 0.1, Math.cos(a) * f.body.r[2] * 0.66], [0.15, 0.24, 0.14], { taper: -0.45 });
      }
      s.pivot("tail", [0, y0, 0]);
      s.tube("tail", "#b7bbff", [[0, y0 + 0.08, -0.04], [0.04, y0 - 0.16, -0.1], [0.18, y0 - 0.26, -0.06], [0.32, y0 - 0.2, 0]], 0.2, 0.03);
      // Gorro de dormir con pompón, antifaz subido y burbujas de sueños
      const y = top(f) - 0.1;
      s.blob("hat", "#7c83e8", [0.02, y + 0.1, -0.03], [0.44, 0.24, 0.42], { taper: 0.25 });
      s.tube("hat", "#7c83e8", [[0.04, y + 0.2, -0.04], [0.3, y + 0.42, -0.06], [0.62, y + 0.28, 0], [0.74, y - 0.02, 0.06]], 0.24, 0.06);
      s.as("glow", () => s.blob("hat", "#fff3c4", [0.76, y - 0.1, 0.08], [0.11, 0.11, 0.11]));
      s.solid("hat", "#ffffff", new THREE.TorusGeometry(0.43, 0.07, 12, 36), [0.01, y - 0.01, -0.01], [Math.PI / 2, 0.05, 0]);
      s.as("glow", () => star(s, "hat", "#ffe07a", [-0.2, y + 0.18, 0.3], 0.06, [-0.3, 0, 0]));
      s.patch("head", "#5b63c7", f.head, [0, 0.52], [0.78, 0.12], { lift: 0.025 });
      orbitStars(s, f.body.p[1] + 0.35, 0.78, 4, "#ffd9f2", 0.07);
      s.as("veil", () => {
        for (const [x, yy, r] of [[0.66, 0.2, 0.1], [0.82, 0.34, 0.07]]) s.blob("hat", "#e8ebff", [x, top(f) + yy, 0.1], [r, r, r]);
      });
    },
  },
  mapache: {
    main: "#a5978c", dark: "#4a3f3a", light: "#f3e6d2", pink: "#e8a598", hand: "#4a3f3a", ears: "round", earSize: 0.85, muzzle: "dog", nose: "#2b2226", eye: { rim: "#fffaf0" }, chub: 1.08,
    extra: (s, f) => {
      both((side) => {
        s.patch("head", "#f3e6d2", f.head, [side * 0.52, 0.2], [0.42, 0.34], { roll: side * -0.4, lift: 0.006 });
        s.patch("head", "#4a3f3a", f.head, [side * 0.56, -0.02], [0.44, 0.27], { roll: side * -0.35, lift: 0.011 });
      });
      s.patch("head", "#4a3f3a", f.head, [0, 0.5], [0.07, 0.34], { point: 0.5 });
      // Gorro de ladrón negro y saco del botín
      s.blob("hat", "#2b2226", [0, top(f) + 0.04, -0.02], [0.4, 0.2, 0.38], { taper: 0.3 });
      s.solid("hat", "#ffffff", new THREE.TorusGeometry(0.36, 0.03, 8, 32), [0, top(f) - 0.04, -0.02], [Math.PI / 2, 0, 0]);
      s.blob("body", "#8a6a44", [0.04, f.body.p[1] + 0.1, -f.body.r[2] * 0.95], [0.3, 0.34, 0.2], { taper: 0.3 });
      s.blob("body", "#6e5233", [0.04, f.body.p[1] + 0.44, -f.body.r[2] * 0.9], [0.1, 0.07, 0.1]);
      s.as("glow", () => {
        s.blob("body", "#ffd23f", [0.1, f.body.p[1] + 0.2, -f.body.r[2] * 1.12], [0.07, 0.07, 0.025]);
        s.blob("body", "#ffd23f", [-0.04, f.body.p[1] + 0.02, -f.body.r[2] * 1.14], [0.06, 0.06, 0.025]);
      });
      // Llave dorada en la mano y cola anillada
      const h = hand(f);
      s.solid("armR", "#ffd23f", new THREE.TorusGeometry(0.06, 0.018, 8, 16), [h[0] + 0.05, h[1] + 0.2, h[2]]);
      s.solid("armR", "#ffd23f", new THREE.CylinderGeometry(0.015, 0.015, 0.26, 6), [h[0] + 0.05, h[1] + 0.02, h[2]]);
      s.blob("armR", "#ffd23f", [h[0] + 0.09, h[1] - 0.1, h[2]], [0.04, 0.025, 0.02]);
      const y = f.body.p[1] - 0.2;
      s.pivot("tail", [0, y, -0.36]);
      s.tube("tail", (t) => (Math.floor(t * 8) % 2 ? "#4a3f3a" : "#a5978c"), [[0, y, -0.3], [0.4, y - 0.02, -0.55], [0.78, y + 0.3, -0.45], [0.84, y + 0.8, -0.35]], 0.17, 0.2);
    },
  },
};
