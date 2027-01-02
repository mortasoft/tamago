import * as THREE from "three";
import { ball, box, cone, cyl, Kit, type Model, pill, starShape } from "./kit";

const FLAT = Math.PI / 2;
const torus = (r: number, t: number, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 12, 34, arc);

function extrude(shape: THREE.Shape, depth: number, bevel = 0.05) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 });
  g.translate(0, 0, -depth / 2);
  return g;
}
function heart(size: number) {
  const s = new THREE.Shape();
  s.moveTo(0, -size);
  s.bezierCurveTo(-size * 1.5, 0, -size * 0.9, size, 0, size * 0.35);
  s.bezierCurveTo(size * 0.9, size, size * 1.5, 0, 0, -size);
  return extrude(s, 0.06, 0.04);
}
function gear() {
  const s = new THREE.Shape();
  const teeth = 8;
  for (let i = 0; i < teeth; i += 1) {
    const a = (i / teeth) * Math.PI * 2;
    for (const [turn, r] of [[-0.24, 0.62], [-0.15, 0.86], [0.15, 0.86], [0.24, 0.62]] as const) {
      const [x, y] = [Math.cos(a + turn) * r, Math.sin(a + turn) * r];
      if (i || turn !== -0.24) s.lineTo(x, y);
      else s.moveTo(x, y);
    }
  }
  s.closePath();
  s.holes.push(new THREE.Path().absarc(0, 0, 0.27, 0, Math.PI * 2, true));
  return extrude(s, 0.22, 0.06);
}
const paw = (k: Kit, x: number, y: number, z: number, s: number, color: string) => {
  k.add(ball(0.2 * s), color, { p: [x, y - 0.08 * s, z], s: [1.15, 0.95, 0.3] });
  [[-0.24, 0.1], [-0.09, 0.25], [0.09, 0.25], [0.24, 0.1]].forEach(([dx, dy]) => k.add(ball(0.085 * s, 14, 10), color, { p: [x + dx * s, y + dy * s, z], s: [1, 1.25, 0.5] }));
};

/** Iconos del menú, centrados en el origen y de unos dos de alto, mirando al frente. */
export const MENU_ICONS: Record<string, Model> = {
  travel: (k) => {
    k.add(ball(0.78, 36, 26), "#2f9be8", { top: "#86dcff" });
    // Continentes: gotas de tierra pegadas a la esfera.
    [[0.25, 0.35, 0.3], [-0.35, 0.5, 0.24], [-0.1, -0.3, 0.27], [0.62, -0.2, 0.2], [-0.72, -0.05, 0.22], [0.1, 0.02, 0.15], [0.42, 0.62, 0.16]].forEach(([a, b, r]) => {
      const d = new THREE.Vector3(Math.sin(a * 1.5) * Math.cos(b * 1.4), Math.sin(b * 1.4), Math.cos(a * 1.5) * Math.cos(b * 1.4));
      k.add(ball(r), "#4fae4f", { p: [d.x * 0.68, d.y * 0.68, d.z * 0.68], s: [1.2, 0.95, 0.85], top: "#a8e36a" });
    });
    k.add(torus(0.98, 0.055), "#ffc93c", { r: [FLAT - 0.35, 0.35, 0], top: "#ffe99a" });
    k.add(cone(0.17, 0.42, 4), "#ff5470", { p: [0.85, 0.42, 0.5], r: [0, 0, -0.9], s: [1, 1, 0.45], top: "#ff9aa8" });
  },
  missions: (k) => {
    k.add(box(1.15, 1.35, 0.1, 0.05), "#ffe9bd", { top: "#fff8e6" });
    [0.72, -0.72].forEach((y) => {
      k.add(cyl(0.16, 0.16, 1.2), "#f3cf8c", { p: [0, y, 0.05], r: [0, 0, FLAT], top: "#ffe9bd" });
      [-0.68, 0.68].forEach((x) => k.add(ball(0.17), "#e0543f", { p: [x, y, 0.05], top: "#ff8f70" }));
    });
    [0.34, 0, -0.34].forEach((y, i) => {
      k.add(ball(0.11), i < 2 ? "#37b36b" : "#d8b47a", { p: [-0.34, y, 0.07], s: [1, 1, 0.5], top: i < 2 ? "#8be39a" : undefined });
      k.add(pill(0.05, 0.42), "#b98a52", { p: [0.14, y, 0.07], r: [0, 0, FLAT] });
    });
  },
  bag: (k) => {
    k.add(box(1.25, 1.3, 0.72, 0.28), "#e8663a", { p: [0, -0.15, 0], top: "#ff9a5c" });
    k.add(box(1.32, 0.62, 0.8, 0.26), "#c94a2c", { p: [0, 0.42, 0.01], top: "#f0744a" });
    k.add(box(0.86, 0.56, 0.24, 0.12), "#ffb25e", { p: [0, -0.42, 0.4], top: "#ffd08a" });
    k.add(box(0.16, 0.34, 0.1, 0.04), "#ffd23f", { p: [0, 0.12, 0.44], top: "#fff0a8" });
    k.add(torus(0.22, 0.07, Math.PI), "#8a3320", { p: [0, 0.72, 0] });
    [-0.72, 0.72].forEach((x) => k.add(box(0.2, 0.62, 0.42, 0.09), "#c94a2c", { p: [x, -0.38, 0], top: "#f0744a" }));
  },
  photo: (k) => {
    k.add(box(1.65, 1.05, 0.55, 0.18), "#5b6be0", { p: [0, -0.1, 0], top: "#9db0ff" });
    k.add(box(1.68, 0.3, 0.57, 0.1), "#fff3df", { p: [0, 0.3, 0], top: "#ffffff" });
    k.add(box(0.55, 0.26, 0.38, 0.09), "#4454c4", { p: [0, 0.52, 0], top: "#7f92f5" });
    k.add(cyl(0.15, 0.15, 0.14), "#ff5470", { p: [-0.55, 0.52, 0], top: "#ff9aa8" });
    k.add(cyl(0.46, 0.46, 0.26, 32), "#ffffff", { p: [0, -0.14, 0.32], r: [FLAT, 0, 0] });
    k.add(cyl(0.36, 0.36, 0.3, 32), "#27305f", { p: [0, -0.14, 0.33], r: [FLAT, 0, 0] });
    k.add(ball(0.28), "#3aa8e8", { p: [0, -0.14, 0.45], s: [1, 1, 0.4], top: "#b5f0ff" }).add(ball(0.07), "#ffffff", { p: [-0.1, -0.03, 0.56] });
    k.add(box(0.26, 0.16, 0.08, 0.04), "#ffd23f", { p: [0.56, 0.3, 0.28], top: "#fff3b8" });
  },
  tricks: (k) => {
    k.add(cyl(0.075, 0.095, 1.45), "#6b3fc4", { p: [-0.24, -0.38, 0], r: [0, 0, -0.66], top: "#9a6bf0" });
    k.add(cyl(0.11, 0.11, 0.2), "#ffd23f", { p: [-0.66, -0.92, 0], r: [0, 0, -0.66] });
    k.add(starShape(0.56, 0.2), "#ffb81f", { p: [0.34, 0.36, 0], r: [0, 0, -0.25], top: "#fff09a" });
    k.add(starShape(0.17, 0.08), "#ff7db0", { p: [-0.52, 0.56, 0.1], top: "#ffc0da" });
    k.add(starShape(0.13, 0.07), "#4cc9f0", { p: [0.72, -0.38, 0.1], top: "#b0efff" });
    k.add(ball(0.08), "#ffffff", { p: [-0.12, 0.9, 0.1] });
  },
  pause: (k) => {
    k.add(box(1.2, 0.95, 0.9, 0.1), "#ffe3bd", { p: [0, -0.4, 0], top: "#fff6e4" });
    k.add(cone(1.15, 0.78, 4), "#e8485f", { p: [0, 0.42, 0], r: [0, Math.PI / 4, 0], top: "#ff95a0" });
    k.add(box(0.2, 0.42, 0.2, 0.04), "#c98a68", { p: [0.42, 0.58, -0.1], top: "#e8ae8a" });
    k.add(pill(0.2, 0.3), "#8a5230", { p: [-0.2, -0.56, 0.44], s: [1, 1, 0.3], top: "#b87646" });
    k.add(ball(0.17), "#5cc8ff", { p: [0.32, -0.3, 0.45], s: [1, 1, 0.3], top: "#d0f3ff" });
    k.add(heart(0.17), "#ffffff", { p: [0, 0.3, 0.62], r: [-0.55, 0, 0] });
    k.add(cyl(1.05, 1.1, 0.12, 36), "#5fb85a", { p: [0, -0.92, 0], top: "#a5e07a" });
  },
  more: (k) =>
    ([[-0.45, 0.45, "#ff6f91", "#ffb0c4"], [0.45, 0.45, "#ffb81f", "#ffe58a"], [-0.45, -0.45, "#37b9e8", "#a5ecff"], [0.45, -0.45, "#4fb85f", "#b0ec8a"]] as const).forEach(([x, y, c, top]) =>
      k.add(box(0.78, 0.78, 0.5, 0.2), c, { p: [x, y, 0], top })
    ),
  evolution: (k) => {
    k.add(ball(0.68, 30, 24), "#ffdca0", { p: [0, -0.18, 0], s: [1, 1.22, 1], top: "#fffaf0" });
    [[-0.3, 0.1, 0.15], [0.28, -0.28, 0.19], [-0.12, -0.55, 0.14], [0.22, 0.28, 0.11]].forEach(([x, y, r]) =>
      k.add(ball(r), "#b583ff", { p: [x, y, Math.sqrt(Math.max(0.05, 0.44 - x * x - ((y + 0.18) / 1.22) ** 2)) - 0.03], s: [1, 1, 0.4], top: "#d9bfff" })
    );
    k.add(starShape(0.34, 0.14), "#ffb81f", { p: [0.62, 0.66, 0.25], r: [0, 0, 0.2], top: "#fff09a" });
    k.add(starShape(0.17, 0.08), "#ff7db0", { p: [-0.7, 0.62, 0.2], top: "#ffc0da" });
  },
  diary: (k) => {
    k.add(box(1.2, 1.5, 0.3, 0.08), "#8a5bd6", { p: [-0.05, 0, 0], top: "#bd94ff" });
    k.add(box(1.08, 1.38, 0.2, 0.03), "#fff8e8", { p: [0.04, 0, 0] });
    k.add(box(0.16, 1.5, 0.34, 0.06), "#6b3fb8", { p: [-0.58, 0, 0], top: "#9a6be0" });
    k.add(box(0.62, 0.36, 0.06, 0.03), "#fff3d6", { p: [0.05, 0.32, 0.16] });
    k.add(heart(0.13), "#ff5c8a", { p: [0.05, 0.33, 0.21] });
    k.add(cyl(0.085, 0.085, 1.05, 8), "#ffb81f", { p: [0.52, -0.3, 0.3], r: [0, 0, -0.5], top: "#ffdf70" });
    k.add(cone(0.085, 0.2, 8), "#ffe6c4", { p: [0.22, -0.85, 0.3], r: [0, 0, Math.PI - 0.5] }).add(cyl(0.09, 0.09, 0.13, 8), "#ff7d9a", { p: [0.8, 0.2, 0.3], r: [0, 0, -0.5] });
  },
  friends: (k) => {
    k.add(box(1.7, 1.15, 0.22, 0.09), "#ffd9a0", { top: "#fff6e4" });
    const flap = new THREE.Shape();
    flap.moveTo(-0.78, 0.5);
    flap.lineTo(0.78, 0.5);
    flap.lineTo(0, -0.18);
    flap.closePath();
    k.add(extrude(flap, 0.05, 0.04), "#ffc277", { p: [0, 0, 0.14], top: "#ffe3b0" });
    k.add(ball(0.27), "#e8344c", { p: [0, -0.1, 0.22], s: [1, 1, 0.4], top: "#ff7a8a" }).add(heart(0.12), "#ffffff", { p: [0, -0.09, 0.36] });
    k.add(heart(0.2), "#ff6f9a", { p: [0.72, 0.76, 0.1], r: [0, 0, -0.25], top: "#ffb0c8" });
  },
  sanctuary: (k) => {
    k.add(cyl(0.58, 0.52, 0.5, 30), "#3b4a9c", { p: [0, -0.3, 0], top: "#5f72d0" });
    k.add(box(1.5, 0.13, 1.5, 0.04), "#4658b8", { p: [0, 0.06, 0], r: [0.28, 0.72, 0], top: "#8fa2ff" });
    k.add(cyl(0.09, 0.09, 0.08), "#ffd23f", { p: [0, 0.17, 0.03], r: [0.28, 0, 0] });
    k.add(cyl(0.03, 0.03, 0.72, 8), "#ffc93c", { p: [0.36, 0.05, 0.42], r: [0.25, 0, FLAT + 0.28] });
    k.add(cyl(0.03, 0.03, 0.5, 8), "#ffc93c", { p: [0.72, -0.26, 0.48] }).add(cone(0.13, 0.32, 12), "#ffb81f", { p: [0.72, -0.56, 0.48], top: "#ffe58a" });
  },
  album: (k) => {
    k.add(box(1.25, 1.1, 0.1, 0.05), "#ffffff", { p: [-0.22, 0.2, -0.16], r: [0, 0, 0.22] });
    k.add(box(1.02, 0.78, 0.06, 0.03), "#ffb0c4", { p: [-0.22, 0.24, -0.1], r: [0, 0, 0.22] });
    k.add(box(1.5, 1.25, 0.12, 0.06), "#ffffff", { p: [0.1, -0.12, 0.08], r: [0, 0, -0.08], top: "#ffffff" });
    k.add(box(1.24, 0.9, 0.06, 0.03), "#4bb8f0", { p: [0.12, -0.03, 0.14], r: [0, 0, -0.08], top: "#c0f0ff" });
    k.add(ball(0.15), "#ffd23f", { p: [0.48, 0.16, 0.18], s: [1, 1, 0.4] });
    k.add(cone(0.36, 0.5, 3), "#3fa65c", { p: [-0.12, -0.2, 0.17], s: [1, 1, 0.16], top: "#a8e070" }).add(cone(0.27, 0.36, 3), "#2f8f55", { p: [0.28, -0.29, 0.19], s: [1, 1, 0.16], top: "#7fd070" });
  },
  bestiary: (k) => {
    k.add(box(1.35, 1.5, 0.42, 0.08), "#2f9a72", { top: "#6fd8a4" });
    k.add(box(1.22, 1.4, 0.3, 0.03), "#fff8e8", { p: [0.1, 0.0, 0] });
    k.add(box(0.2, 1.52, 0.46, 0.08), "#1f7556", { p: [-0.62, 0, 0], top: "#45b385" });
    paw(k, 0.08, 0.04, 0.23, 1.45, "#ffe9a8");
    k.add(box(0.16, 0.56, 0.05, 0.02), "#ff5470", { p: [0.42, -0.86, 0], top: "#ff8f9f" });
  },
  memorial: (k) => {
    k.add(cyl(0.05, 0.06, 1.05, 10), "#3f9650", { p: [0, -0.42, 0], top: "#79cc68" });
    [-1, 1].forEach((s) => k.add(ball(0.26), "#4bab55", { p: [s * 0.26, -0.5, 0.02], s: [1.25, 0.45, 0.35], r: [0, 0, s * 0.5], top: "#a0e080" }));
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + FLAT;
      k.add(ball(0.27), "#b98aff", { p: [Math.cos(a) * 0.42, 0.4 + Math.sin(a) * 0.42, 0], s: [1, 1, 0.5], top: "#ebdcff" });
    }
    k.add(ball(0.27), "#ffc22e", { p: [0, 0.4, 0.1], s: [1, 1, 0.6], top: "#fff0a0" });
    k.add(ball(0.55), "#9a6a48", { p: [0, -1, 0], s: [1.2, 0.3, 0.8], top: "#c99468" });
  },
  settings: (k) => {
    k.add(gear(), "#7a86ad", { top: "#d3dbf2" });
    k.add(torus(0.36, 0.08), "#ffc93c", { p: [0, 0, 0.15], top: "#ffe99a" });
  },
  help: (k) => {
    k.add(ball(0.9, 32, 24), "#2fa8c4", { p: [0, 0.06, 0], s: [1, 0.9, 0.42], top: "#92ecf5" });
    k.add(cone(0.24, 0.5, 14), "#2fa8c4", { p: [-0.42, -0.8, 0], r: [0, 0, Math.PI - 0.4], s: [1, 1, 0.6] });
    k.add(torus(0.24, 0.085, Math.PI * 1.35), "#ffffff", { p: [0, 0.3, 0.38], r: [0, 0, -1.1] });
    k.add(pill(0.085, 0.14), "#ffffff", { p: [0.02, -0.07, 0.4] }).add(ball(0.11), "#ffffff", { p: [0.02, -0.4, 0.36] });
  },
};

export function buildMenuIcon(id: string) {
  const kit = new Kit();
  MENU_ICONS[id](kit);
  return kit.build({ roughness: 0.42 });
}
