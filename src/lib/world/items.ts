import * as THREE from "three";
import type { EventId } from "@/lib/game/calendar";
import { ball, box, cone, cyl, Kit, type LiveModel, type Model, moving, pill, starShape, still } from "./kit";
import { ROOM } from "./room-items";

export type { LiveModel } from "./kit";

/** Modelos de los objetos de la mochila, los muebles y los adornos de fiesta. */

const torus = (r: number, t: number, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 12, 34, arc);
const dome = (r: number) => new THREE.SphereGeometry(r, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2);
const FLAT = Math.PI / 2;

const bowl = () => new THREE.LatheGeometry([[0.001, 0], [0.3, 0], [0.62, 0.3], [0.74, 0.62], [0.68, 0.62], [0.55, 0.34], [0.001, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)), 34);

/** Comidas y utensilios: apoyados en el suelo, de unos 1,5 de alto. */
const SMALL: Record<string, Model> = {
  flor_prensada: (k) => {
    k.add(box(1.25, 1.5, 0.06, 0.04), "#f3e6c8", { p: [0, 0.78, 0], r: [-0.12, 0, 0.06], top: "#fffaf0" });
    k.add(cyl(0.025, 0.025, 0.75, 8), "#5f9a4c", { p: [0.02, 0.5, 0.11], r: [-0.12, 0, 0.1] }).add(ball(0.14), "#6fb45a", { p: [0.18, 0.5, 0.11], s: [1.2, 0.5, 0.15], r: [0, 0, 0.6] });
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      k.add(ball(0.17), "#e85f93", { p: [Math.cos(a) * 0.23 - 0.02, 1.02 + Math.sin(a) * 0.23, 0.06], s: [1, 1, 0.16], top: "#ffb3cf" });
    }
    k.add(ball(0.13), "#f5b83d", { p: [-0.02, 1.02, 0.1], s: [1, 1, 0.35], top: "#ffe08a" });
  },
  concha: (k) => {
    for (let i = 0; i < 7; i += 1) {
      const a = (i - 3) * 0.27;
      k.add(ball(0.24), i % 2 ? "#ffb59a" : "#ff977c", { p: [Math.sin(a) * 0.55, 0.28 + Math.cos(a) * 0.55, -Math.abs(i - 3) * 0.03], s: [0.62, 2.3, 0.55], r: [0, 0, -a], top: "#ffe9dc" });
    }
    k.add(box(0.62, 0.2, 0.26, 0.09), "#f08468", { p: [0, 0.14, 0], top: "#ffb59a" });
  },
  seta_luz: (k) => {
    k.add(cyl(0.16, 0.24, 0.75, 20), "#f5ead6", { p: [0, 0.37, 0], top: "#ffffff" }).add(dome(0.66), "#3f7fe0", { p: [0, 0.66, 0], s: [1, 0.95, 1], top: "#8ff0ff" }).add(cyl(0.64, 0.5, 0.08, 30), "#cfeeff", { p: [0, 0.64, 0] });
    [[0, 1.12, 0.42, 0.11], [-0.36, 0.92, 0.38, 0.08], [0.38, 0.95, 0.34, 0.09], [0.1, 1.27, 0.05, 0.08]].forEach(([x, y, z, r]) => k.add(ball(r, 14, 10), "#eaffff", { p: [x, y, z] }));
    k.add(cyl(0.06, 0.09, 0.28, 12), "#f5ead6", { p: [0.48, 0.14, 0.2] }).add(dome(0.22), "#3f7fe0", { p: [0.48, 0.26, 0.2], top: "#8ff0ff" });
  },
  cristal_hielo: (k) => {
    [[0, 0.75, 0, 0.27, 1.25, 0], [-0.33, 0.48, 0.08, 0.19, 0.8, 0.38], [0.34, 0.52, 0.05, 0.2, 0.86, -0.36], [0.1, 0.36, 0.3, 0.15, 0.55, -0.15]].forEach(([x, y, z, r, h, tilt]) =>
      k.add(cyl(r * 0.9, r, h, 6), "#5fb4ec", { p: [x, y - 0.12, z], r: [0, 0.3, tilt], top: "#dff6ff" }).add(new THREE.ConeGeometry(r * 0.9, r * 1.3, 6), "#dff6ff", { p: [x - Math.sin(tilt) * (h / 2 + r * 0.62), y - 0.12 + Math.cos(tilt) * (h / 2 + r * 0.62), z], r: [0, 0.3, tilt], top: "#ffffff" })
    );
  },
  polvo_lunar: (k) => {
    k.add(new THREE.LatheGeometry([[0.001, 0], [0.5, 0.02], [0.58, 0.2], [0.58, 0.72], [0.4, 0.95], [0.3, 1.0], [0.3, 1.1]].map(([x, y]) => new THREE.Vector2(x, y)), 34), "#8f86e8", { top: "#dcd6ff" });
    k.add(cyl(0.27, 0.3, 0.24, 24), "#b9824f", { p: [0, 1.2, 0], top: "#e2b07a" });
    k.add(starShape(0.24, 0.06), "#ffe27a", { p: [0, 0.48, 0.56] });
    [[-0.34, 0.72, 0.42], [0.36, 0.3, 0.44], [0.3, 0.75, 0.42]].forEach(([x, y, z]) => k.add(ball(0.05, 10, 8), "#fff6c9", { p: [x, y, z] }));
  },
  manzana: (k) => {
    k.add(ball(0.55), "#c9203a", { p: [0, 0.52, 0], s: [1.08, 0.96, 1.08], top: "#ff6a5e" });
    k.add(cyl(0.035, 0.05, 0.32, 8), "#6b4326", { p: [0.02, 1.12, 0], r: [0, 0, -0.2] });
    k.add(ball(0.2), "#56b04a", { p: [0.24, 1.16, 0], s: [1.2, 0.28, 0.6], r: [0, 0, 0.45], top: "#8fdc72" });
  },
  sushi: (k) => {
    [-0.5, 0.5].forEach((x, i) => {
      k.add(box(0.72, 0.42, 1.0, 0.18), "#f7f4ea", { p: [x, 0.27, 0], top: "#ffffff" });
      k.add(box(0.76, 0.2, 1.08, 0.09), i ? "#ff8a5c" : "#ff6f6f", { p: [x, 0.56, 0], top: "#ffc0a0" });
      k.add(box(0.8, 0.5, 0.2, 0.05), "#1f3b35", { p: [x, 0.4, 0] });
    });
    k.add(box(2.0, 0.1, 1.4, 0.05), "#b9824f", { p: [0, 0, 0] });
  },
  ramen: (k) => {
    k.add(bowl(), "#d63b45", { p: [0, 0, 0], s: 1.15, top: "#ff6f6a" });
    k.add(cyl(0.76, 0.72, 0.08, 34), "#e8a24a", { p: [0, 0.62, 0] });
    for (let i = 0; i < 7; i += 1) k.add(torus(0.24 + (i % 3) * 0.13, 0.045), "#ffe6a3", { p: [Math.sin(i) * 0.16, 0.69 + (i % 3) * 0.02, Math.cos(i * 2) * 0.16], r: [FLAT, 0, i] });
    k.add(ball(0.24), "#ffffff", { p: [0.32, 0.72, 0.22], s: [1, 0.55, 1.2] }).add(ball(0.13), "#ffb12e", { p: [0.32, 0.81, 0.24], s: [1, 0.6, 1] });
    k.add(box(0.5, 0.5, 0.04, 0.02), "#234a3c", { p: [-0.4, 0.92, -0.2], r: [-0.2, 0.4, 0] });
    [0, 0.12].forEach((d) => k.add(cyl(0.03, 0.02, 1.7, 8), "#8a5a3a", { p: [0.35 + d, 1.05, -0.3], r: [0.5, 0, -0.6] }));
  },
  pizza: (k) => {
    const slice = new THREE.CylinderGeometry(1.35, 1.35, 0.16, 20, 1, false, -0.42, 0.84);
    k.add(slice, "#f4b942", { p: [0, 0.5, -0.65], r: [0.45, 0, 0], top: "#ffd769" });
    k.add(new THREE.TorusGeometry(1.33, 0.13, 10, 20, 0.84), "#c97f3a", { p: [0, 0.5, -0.65], r: [FLAT + 0.45, 0, FLAT - 0.42], top: "#e8a960" });
    [[0, 0.5], [-0.25, 0.95], [0.26, 0.92], [0.02, 0.98]].forEach(([x, d]) => k.add(cyl(0.13, 0.13, 0.06, 18), "#d13c36", { p: [x, 0.59 - Math.sin(0.45) * d, -0.65 + Math.cos(0.45) * d + 0.04], r: [0.45, 0, 0] }));
  },
  helado: (k) => {
    k.add(cone(0.36, 0.95), "#d99a52", { p: [0, 0.48, 0], r: [Math.PI, 0, 0], top: "#f2c27e" });
    k.add(ball(0.42), "#ff9cc2", { p: [0, 1.08, 0], top: "#ffd0e2" }).add(ball(0.33), "#fff1c9", { p: [0.04, 1.5, 0], top: "#ffffff" });
    k.add(ball(0.1), "#d9283f", { p: [0.05, 1.86, 0] });
  },
  tarta: (k) => {
    k.add(cyl(0.78, 0.8, 0.46, 34), "#f4d5a2", { p: [0, 0.27, 0] }).add(cyl(0.82, 0.8, 0.24, 34), "#ff8fb5", { p: [0, 0.6, 0], top: "#ffc3d8" });
    for (let i = 0; i < 9; i += 1) k.add(ball(0.13), "#ffffff", { p: [Math.cos(i * 0.7) * 0.68, 0.76, Math.sin(i * 0.7) * 0.68] });
    k.add(ball(0.22), "#e02f45", { p: [0, 0.92, 0], s: [1, 1.2, 1], top: "#ff6d6d" }).add(cone(0.15, 0.1, 6), "#4ea84a", { p: [0, 1.18, 0] });
    k.add(cyl(0.98, 0.9, 0.06, 34), "#e8edf8", { p: [0, 0, 0] });
  },
  pescado: (k) => {
    k.add(cyl(1.05, 0.95, 0.08, 36), "#f3f6ff", { p: [0, 0.02, 0], s: [1.15, 1, 0.8] });
    k.add(ball(0.45), "#d98b3f", { p: [-0.1, 0.36, 0], s: [1.5, 0.6, 0.75], top: "#ffc878" });
    k.add(cone(0.36, 0.5, 14), "#c4742f", { p: [0.78, 0.38, 0], r: [0, 0, FLAT], s: [1, 1, 0.4], top: "#f0ac5e" });
    k.add(ball(0.055), "#221632", { p: [-0.56, 0.45, 0.24] });
    [-0.2, 0.05, 0.3].forEach((x) => k.add(box(0.05, 0.05, 0.5, 0.02), "#8a4a1f", { p: [x, 0.62, 0], r: [0, 0.3, 0] }));
    k.add(ball(0.24), "#ffe14f", { p: [0.1, 0.16, 0.66], s: [1, 0.5, 0.8] });
  },
  queso: (k) => {
    const wedge = new THREE.Shape();
    wedge.moveTo(-0.75, 0).lineTo(0.75, 0).lineTo(0.75, 0.85).lineTo(-0.75, 0);
    const g = new THREE.ExtrudeGeometry(wedge, { depth: 0.8, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 });
    k.add(g, "#f5b32e", { p: [0, 0.08, -0.4], top: "#ffe07a" });
    [[0.35, 0.3, 0.13], [0.05, 0.2, 0.09], [0.55, 0.6, 0.09]].forEach(([x, y, r]) => k.add(ball(r), "#d98e17", { p: [x, y, 0.45], s: [1, 1, 0.3] }));
  },
  vitaminas: (k) => {
    k.add(cyl(0.42, 0.42, 0.95, 30), "#ff9f3f", { p: [0, 0.5, 0], top: "#ffc87a" }).add(cyl(0.46, 0.46, 0.26, 30), "#ffffff", { p: [0, 1.1, 0] });
    k.add(cyl(0.435, 0.435, 0.5, 30), "#ffffff", { p: [0, 0.48, 0] });
    k.add(box(0.1, 0.32, 0.06, 0.02), "#e5344e", { p: [0, 0.48, 0.44] }).add(box(0.32, 0.1, 0.06, 0.02), "#e5344e", { p: [0, 0.48, 0.44] });
    k.add(pill(0.12, 0.2), "#49b6f2", { p: [0.65, 0.12, 0.3], r: [0, 0.5, FLAT] });
  },
  peluche: (k) => {
    k.add(ball(0.42), "#b9784a", { p: [0, 0.42, 0], top: "#d99c6c" }).add(ball(0.4), "#c4844f", { p: [0, 1.05, 0.02], top: "#e8b080" });
    [-1, 1].forEach((s) => {
      k.add(ball(0.15), "#b9784a", { p: [s * 0.3, 1.38, 0] }).add(ball(0.16), "#c4844f", { p: [s * 0.42, 0.55, 0.15], s: [1, 1.4, 1], r: [0, 0, s * 0.6] });
      k.add(ball(0.18), "#c4844f", { p: [s * 0.26, 0.12, 0.3] }).add(ball(0.045), "#1c1230", { p: [s * 0.14, 1.12, 0.38] });
    });
    k.add(ball(0.17), "#f6dcbc", { p: [0, 0.97, 0.33], s: [1.1, 0.8, 0.7] }).add(ball(0.05), "#1c1230", { p: [0, 1.02, 0.46] });
    k.add(ball(0.11), "#e5344e", { p: [-0.13, 0.75, 0.36], s: [1.3, 0.9, 0.5] }).add(ball(0.11), "#e5344e", { p: [0.13, 0.75, 0.36], s: [1.3, 0.9, 0.5] });
  },
  bebida: (k) => {
    k.add(cyl(0.38, 0.36, 1.1, 30), "#2f6fe0", { p: [0, 0.58, 0], top: "#5fd0ff" }).add(cyl(0.33, 0.38, 0.1, 30), "#dfe5f0", { p: [0, 1.17, 0] }).add(cyl(0.36, 0.32, 0.1, 30), "#dfe5f0", { p: [0, 0.02, 0] });
    const bolt = new THREE.Shape();
    bolt.moveTo(0.06, 0.34).lineTo(-0.18, -0.04).lineTo(-0.02, -0.04).lineTo(-0.08, -0.34).lineTo(0.18, 0.08).lineTo(0.02, 0.08).lineTo(0.06, 0.34);
    k.add(new THREE.ExtrudeGeometry(bolt, { depth: 0.05, bevelEnabled: false }), "#ffd93b", { p: [0, 0.58, 0.36] });
  },
  moneda: (k) => {
    k.add(cyl(0.7, 0.7, 0.16, 40), "#e59d17", { p: [0, 0.72, 0], r: [FLAT, 0, 0], top: "#ffd34a" });
    k.add(torus(0.62, 0.07), "#ffe07a", { p: [0, 0.72, 0.08] }).add(starShape(0.34, 0.08), "#fff0a8", { p: [0, 0.72, 0.1] });
  },
  regalo: (k) => {
    k.add(box(1.2, 0.85, 1.2, 0.1), "#5b8def", { p: [0, 0.44, 0], top: "#8fb6ff" }).add(box(1.32, 0.24, 1.32, 0.08), "#4a78d6", { p: [0, 0.94, 0] });
    k.add(box(0.24, 1.1, 1.36, 0.04), "#ffd34a", { p: [0, 0.55, 0] }).add(box(1.36, 1.1, 0.24, 0.04), "#ffd34a", { p: [0, 0.55, 0] });
    [-1, 1].forEach((s) => k.add(torus(0.2, 0.075), "#ffe07a", { p: [s * 0.22, 1.24, 0], r: [0, 0.4 * s, 0], s: [1.2, 0.85, 1] }));
  },
  estrella: (k) => void k.add(starShape(0.6, 0.18), "#ffc21f", { p: [0, 0.62, 0], top: "#ffe97a" }),
  piedra: (k) => void k.add(new THREE.DodecahedronGeometry(0.55, 1), "#6f7488", { p: [0, 0.5, 0], s: [1.1, 0.9, 1], top: "#a7adc2" }),
  cristal: (k) => {
    k.add(cone(0.3, 1.3, 6), "#7a4dff", { p: [0, 0.6, 0], top: "#d9c6ff" });
    k.add(cone(0.2, 0.85, 6), "#ff6fd0", { p: [0.28, 0.38, 0.05], r: [0, 0, -0.35], top: "#ffd6f2" }).add(cone(0.18, 0.7, 6), "#4cc9f0", { p: [-0.27, 0.32, 0.05], r: [0, 0, 0.4], top: "#d6f6ff" });
  },
  pino: (k) => {
    k.add(cyl(0.1, 0.13, 0.4), "#7a5540", { p: [0, 0.2, 0] });
    [[0.6, 0.75, 0.62], [0.46, 0.62, 1.02], [0.3, 0.5, 1.4]].forEach(([r, h, y]) => k.add(cone(r, h, 18), "#1f6f63", { p: [0, y, 0], top: "#bfe8dc" }));
  },
  seta_buena: (k) => mushroom(k, "#d92f4c", "#ff7a86"),
  seta_mala: (k) => mushroom(k, "#6a35c9", "#b48cff"),
  pez: (k) => {
    k.add(ball(0.42), "#2f8fe8", { p: [0, 0.45, 0], s: [1.45, 0.95, 0.6], top: "#8fdcff" });
    k.add(cone(0.34, 0.45, 12), "#ffb53d", { p: [0.75, 0.45, 0], r: [0, 0, FLAT], s: [1, 1, 0.35] }).add(cone(0.2, 0.34, 10), "#ffb53d", { p: [0, 0.88, 0], s: [1.4, 1, 0.35] });
    [-1, 1].forEach((s) => k.add(ball(0.1), "#ffffff", { p: [-0.36, 0.54, s * 0.2] }).add(ball(0.055), "#1c1230", { p: [-0.42, 0.54, s * 0.27] }));
  },
  corcho: (k) => {
    k.add(ball(0.34), "#ffffff", { p: [0, 0.2, 0] }).add(dome(0.36), "#e8344c", { p: [0, 0.2, 0], top: "#ff7a80" }).add(cyl(0.04, 0.04, 0.45, 8), "#e8344c", { p: [0, 0.72, 0] });
  },
  trineo: (k) => {
    k.add(box(0.95, 0.12, 1.5, 0.05), "#d6463f", { p: [0, 0.32, 0], top: "#ff7a68" });
    [-0.38, 0.38].forEach((x) => {
      k.add(box(0.09, 0.09, 1.7, 0.04), "#f1c14f", { p: [x, 0.06, 0] }).add(torus(0.22, 0.045, Math.PI), "#f1c14f", { p: [x, 0.27, 0.82], r: [0, FLAT, 0], s: [1, 1, 1] });
      [-0.45, 0.45].forEach((z) => k.add(cyl(0.04, 0.04, 0.26, 8), "#8a5a3a", { p: [x, 0.2, z] }));
    });
  },
  caca: (k) => {
    k.add(ball(0.46), "#6f4528", { p: [0, 0.24, 0], s: [1.18, 0.52, 1.18], top: "#8a5936" });
    k.add(ball(0.36), "#764b2c", { p: [0, 0.52, 0], s: [1.12, 0.56, 1.12], top: "#95623d" });
    k.add(ball(0.25), "#7e5030", { p: [0, 0.78, 0], s: [1.05, 0.58, 1.05], top: "#9f6b45" });
    k.add(cone(0.16, 0.34, 14), "#8a5936", { p: [0.02, 1.04, 0], r: [0, 0, -0.22], top: "#a67149" });
  },
  papel: (k) => {
    k.add(box(0.86, 1.06, 0.1, 0.04), "#f7f1de", { p: [0, 0.62, 0], top: "#fffcf2" });
    [0.86, 0.64, 0.42].forEach((y, i) => k.add(box(i === 2 ? 0.38 : 0.56, 0.055, 0.04, 0.01), "#c8b896", { p: [i === 2 ? -0.09 : 0, y, 0.06] }));
    [0.09, 1.15].forEach((y) => k.add(cyl(0.11, 0.11, 0.96, 18), "#ebe0c2", { p: [0, y, 0.04], r: [0, 0, FLAT], top: "#fffaf0" }));
  },
  tijera: (k) => {
    [-1, 1].forEach((s) => {
      k.add(box(0.16, 0.92, 0.06, 0.02), "#cdd6e6", { p: [s * 0.13, 0.86, s * 0.025], r: [0, 0, s * -0.28], top: "#eef3fc" });
      k.add(torus(0.22, 0.065), "#e5485b", { p: [s * 0.28, 0.26, 0], top: "#ff7a8a" });
    });
    k.add(cyl(0.065, 0.065, 0.14, 14), "#464d63", { p: [0, 0.62, 0], r: [FLAT, 0, 0] });
  },
  flecha: (k) => {
    k.add(box(0.68, 0.26, 0.2, 0.06), "#ffd147", { p: [-0.24, 0.62, 0], top: "#fff2a8" });
    k.add(cone(0.36, 0.54, 16), "#ffc21f", { p: [0.34, 0.62, 0], r: [0, 0, -FLAT], top: "#fff2a8" });
  },
  pelota: (k) => {
    k.add(ball(0.45, 28, 20), "#ffffff", { p: [0, 0.45, 0] });
    (["#ff5c8a", "#ffd23f", "#4cc9f0"] as const).forEach((color, i) => {
      k.add(torus(0.445, 0.055), color, { p: [0, 0.45, 0], r: [0, (i * Math.PI) / 3, 0] });
    });
    k.add(ball(0.1, 14, 10), "#ff5c8a", { p: [0, 0.88, 0] });
    k.add(ball(0.1, 14, 10), "#ff5c8a", { p: [0, 0.02, 0] });
  },
  cofre: (k) => {
    // Base de madera con bandas doradas y tapa abombada.
    k.add(box(0.86, 0.42, 0.56, 0.05), "#8c4a24", { p: [0, 0.21, 0], top: "#b06635" });
    k.add(box(0.88, 0.22, 0.58, 0.06), "#a65a2c", { p: [0, 0.49, 0], top: "#c77842" });
    [-0.28, 0.28].forEach((x) => {
      k.add(box(0.08, 0.62, 0.6, 0.02), "#f5bd38", { p: [x, 0.31, 0], top: "#ffe47a" });
    });
    k.add(box(0.18, 0.2, 0.08, 0.02), "#f5bd38", { p: [0, 0.38, 0.3], top: "#ffe47a" });
    k.add(ball(0.045, 10, 8), "#2c1f14", { p: [0, 0.37, 0.34] });
  },
};

function mushroom(k: Kit, low: string, high: string) {
  k.add(cyl(0.17, 0.24, 0.55), "#fff1dc", { p: [0, 0.26, 0] }).add(dome(0.55), low, { p: [0, 0.5, 0], s: [1, 0.9, 1], top: high });
  for (let i = 0; i < 6; i += 1) {
    const t = 0.35 + (i % 2) * 0.5;
    k.add(ball(0.09), "#ffffff", { p: [Math.cos(i * 1.05) * Math.sin(t) * 0.54, 0.5 + Math.cos(t) * 0.49, Math.sin(i * 1.05) * Math.sin(t) * 0.54], s: [1, 0.5, 1] });
  }
}

/** Sombreros para una cabeza de ancho 1, apoyados en la coronilla. */
const HATS: Record<string, Model> = {
  lazo: (k) => {
    [-1, 1].forEach((s) => k.add(cone(0.15, 0.27, 18), "#e02f4b", { p: [0.2 + s * 0.14, 0.05, 0.2], r: [0, 0, s * FLAT], s: [1, 1, 0.5], top: "#ff7486" }).add(cone(0.07, 0.2, 12), "#c4223f", { p: [0.2 + s * 0.07, -0.09, 0.22], r: [0, 0, s * 0.45], s: [1, 1, 0.4] }));
    k.add(ball(0.065), "#b51d38", { p: [0.2, 0.05, 0.24] });
  },
  sombrero_paja: (k) => {
    k.add(cyl(0.62, 0.66, 0.045, 44), "#dba94e", { p: [0, -0.06, 0], top: "#f7d98a" }).add(dome(0.33), "#e3b45c", { p: [0, -0.05, 0], s: [1, 0.95, 1], top: "#ffe7a6" }).add(torus(0.325, 0.045), "#e0453f", { p: [0, 0, 0], r: [FLAT, 0, 0] });
  },
  gorra: (k) => {
    k.add(dome(0.43), "#2f6fe0", { p: [0, -0.14, 0], s: [1, 0.85, 1], top: "#74a8ff" }).add(ball(0.33), "#ffd23f", { p: [0, -0.11, 0.42], s: [1, 0.13, 0.85], r: [0.12, 0, 0] }).add(ball(0.05), "#ffd23f", { p: [0, 0.23, 0] });
  },
  corona_flores: (k) => {
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * 0.36, Math.cos(a) * 0.36];
      k.add(ball(0.08), "#58b85a", { p: [Math.sin(a + 0.35) * 0.36, -0.08, Math.cos(a + 0.35) * 0.36], s: [1.2, 0.5, 1] });
      for (let p = 0; p < 5; p += 1) k.add(ball(0.05, 10, 8), ["#ff8fb8", "#ffffff", "#ffd23f"][i % 3], { p: [x + Math.cos(p * 1.257) * 0.06 * Math.cos(a), -0.05 + Math.sin(p * 1.257) * 0.06, z - Math.cos(p * 1.257) * 0.06 * Math.sin(a)] });
      k.add(ball(0.04, 10, 8), i % 3 === 2 ? "#ff9f43" : "#ffc93c", { p: [x * 1.08, -0.05, z * 1.08] });
    }
  },
  chistera: (k) => {
    k.add(cyl(0.48, 0.48, 0.045, 40), "#23233f", { p: [0, -0.05, 0] }).add(cyl(0.33, 0.29, 0.5, 36), "#2c2c50", { p: [0, 0.2, 0], top: "#4b4b80" }).add(cyl(0.305, 0.3, 0.11, 36), "#d63a55", { p: [0, 0.03, 0] });
  },
  corona: (k) => {
    k.add(new THREE.CylinderGeometry(0.33, 0.29, 0.2, 32, 1, true), "#f0ab1d", { p: [0, 0.03, 0], top: "#ffe07a" }).add(cyl(0.29, 0.28, 0.1, 32), "#c4314b", { p: [0, 0, 0] });
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      k.add(cone(0.085, 0.2, 10), "#ffc93c", { p: [Math.sin(a) * 0.31, 0.2, Math.cos(a) * 0.31] }).add(ball(0.04), i % 2 ? "#4cc9f0" : "#ff5c7a", { p: [Math.sin(a) * 0.32, 0.32, Math.cos(a) * 0.32] });
    }
  },
  gorro_navidad: (k) => {
    k.add(cone(0.36, 0.55, 30), "#cf2338", { p: [0.03, 0.22, 0], r: [0, 0, -0.16], top: "#f2505a" }).add(torus(0.35, 0.085), "#ffffff", { p: [0, -0.04, 0], r: [FLAT, 0, 0] }).add(ball(0.11), "#ffffff", { p: [0.14, 0.5, 0] });
  },
  calabaza: (k) => {
    for (let i = 0; i < 8; i += 1) k.add(ball(0.24), "#e8701a", { p: [Math.sin(i * 0.785) * 0.19, 0.06, Math.cos(i * 0.785) * 0.19], s: [0.85, 0.85, 0.85], top: "#ffa447" });
    k.add(cyl(0.035, 0.06, 0.2, 10), "#4f8a3c", { p: [0.02, 0.32, 0], r: [0, 0, -0.25] });
    [-1, 1].forEach((s) => k.add(cone(0.055, 0.09, 3), "#3a1a08", { p: [s * 0.12, 0.1, 0.4], r: [0.2, 0, 0], s: [1, 1, 0.4] }));
    k.add(torus(0.1, 0.022, Math.PI), "#3a1a08", { p: [0, 0.03, 0.41], r: [0, 0, Math.PI] });
  },
  birrete: (k) => {
    k.add(cyl(0.34, 0.36, 0.2, 30), "#26305e", { p: [0, -0.04, 0] }).add(box(0.92, 0.05, 0.92, 0.02), "#2f3b75", { p: [0, 0.1, 0], r: [0, Math.PI / 4, 0], top: "#5566b0" });
    k.add(cyl(0.012, 0.012, 0.34, 8), "#ffc93c", { p: [0.44, -0.02, 0.2] }).add(ball(0.05), "#ffc93c", { p: [0.44, -0.2, 0.2], s: [1, 1.5, 1] }).add(ball(0.04), "#ffc93c", { p: [0, 0.14, 0] });
  },
};

const DECOR: Record<string, () => LiveModel> = {
  farola: moving(
    (k) => k.add(cyl(0.16, 0.22, 0.12), "#3a4166", { p: [0, 0.06, 0] }).add(cyl(0.045, 0.06, 1.35, 12), "#4a5382", { p: [0, 0.75, 0] }).add(cone(0.24, 0.16, 6), "#3a4166", { p: [0, 1.82, 0] }),
    (k) => k.add(ball(0.2), "#fff0c0"),
    [0, 1.58, 0],
    (node, _t, night) => ((node.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.15 + night * 1.6),
    { emissive: new THREE.Color("#ffb84a") }
  ),
  banco: still((k) => {
    [0, 0.17].forEach((z) => k.add(box(1.15, 0.07, 0.14, 0.03), "#c4824a", { p: [0, 0.4, z], top: "#e8ae72" }));
    [0.6, 0.78].forEach((y) => k.add(box(1.15, 0.12, 0.06, 0.03), "#c4824a", { p: [0, y, -0.12], r: [-0.12, 0, 0], top: "#e8ae72" }));
    [-0.45, 0.45].forEach((x) => k.add(box(0.07, 0.4, 0.34, 0.03), "#4a5382", { p: [x, 0.2, 0.06] }).add(box(0.06, 0.5, 0.05, 0.02), "#4a5382", { p: [x, 0.62, -0.09], r: [-0.12, 0, 0] }));
  }),
  fuente: () => {
    const live = still((k) => {
      k.add(new THREE.LatheGeometry([[0.001, 0], [0.62, 0], [0.7, 0.1], [0.7, 0.3], [0.58, 0.3], [0.56, 0.16], [0.001, 0.16]].map(([x, y]) => new THREE.Vector2(x, y)), 36), "#c3cbe0", { top: "#f3f6ff" });
      k.add(cyl(0.57, 0.57, 0.04, 34), "#48bfee", { p: [0, 0.23, 0], top: "#8fe3ff" }).add(cyl(0.08, 0.12, 0.6), "#d5dcee", { p: [0, 0.45, 0] }).add(cyl(0.3, 0.12, 0.12, 28), "#d5dcee", { p: [0, 0.78, 0], top: "#ffffff" });
    })();
    const drops = new THREE.InstancedMesh(ball(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: "#a8ecff", roughness: 0.1 }), 36);
    drops.frustumCulled = false;
    live.root.add(drops);
    const m = new THREE.Matrix4();
    return {
      root: live.root,
      update: (time) => {
        for (let i = 0; i < 36; i += 1) {
          const t = (time * 0.9 + i / 36) % 1;
          const a = i * 2.4;
          m.makeScale(1, 1.3, 1).setPosition(Math.cos(a) * t * 0.46, 0.86 + t * 0.95 - t * t * 1.62, Math.sin(a) * t * 0.46);
          drops.setMatrixAt(i, m);
        }
        drops.instanceMatrix.needsUpdate = true;
      },
    };
  },
  columpio: moving(
    (k) => {
      [-0.6, 0.6].forEach((x) => [-1, 1].forEach((s) => k.add(cyl(0.04, 0.05, 1.5, 10), "#e2574c", { p: [x, 0.7, s * 0.24], r: [-s * 0.32, 0, 0], top: "#ff8f7a" })));
      k.add(cyl(0.045, 0.045, 1.34, 12), "#ffd23f", { p: [0, 1.42, 0], r: [0, 0, FLAT] });
    },
    (k) => {
      [-0.24, 0.24].forEach((x) => k.add(cyl(0.014, 0.014, 0.95, 6), "#f4e6cf", { p: [x, -0.48, 0] }));
      k.add(box(0.6, 0.06, 0.26, 0.025), "#4a8fe0", { p: [0, -0.96, 0] });
    },
    [0, 1.42, 0],
    (node, time) => (node.rotation.x = Math.sin(time * 1.7) * 0.32)
  ),
  tienda: still((k) => {
    k.add(new THREE.CylinderGeometry(0.001, 0.82, 1.15, 4), "#f08a3c", { p: [0, 0.57, 0], r: [0, Math.PI / 4, 0], top: "#ffc27a" });
    k.add(new THREE.CylinderGeometry(0.001, 0.3, 0.75, 3), "#6b3414", { p: [0, 0.36, 0.42], r: [-0.5, 0, 0], s: [1, 1, 0.2] });
    k.add(cyl(0.02, 0.02, 0.4, 8), "#fff7ea", { p: [0, 1.28, 0] }).add(box(0.24, 0.14, 0.02, 0.008), "#e0344e", { p: [0.13, 1.4, 0] });
  }),
  molinillo: moving(
    (k) => k.add(cyl(0.03, 0.035, 1.05, 10), "#fff7ea", { p: [0, 0.52, 0] }),
    (k) => {
      ["#ff5c7a", "#ffd23f", "#4cc9f0", "#7ed36a"].forEach((c, i) => {
        const a = (i / 4) * Math.PI * 2;
        k.add(cone(0.17, 0.42, 3), c, { p: [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0], r: [0, 0, a + FLAT + 0.35], s: [1, 1, 0.22] });
      });
      k.add(ball(0.06), "#ffffff", { p: [0, 0, 0.05] });
    },
    [0, 1.05, 0.08],
    (node, time) => (node.rotation.z = time * 2.2)
  ),
  globos: moving(
    (k) => k.add(box(0.3, 0.22, 0.3, 0.05), "#8a6bff", { p: [0, 0.11, 0] }),
    (k) =>
      (["#ff5c7a", "#ffd23f", "#4cc9f0", "#7ed36a"] as const).forEach((c, i) => {
        const [x, y, z] = [[-0.22, 1.2, 0], [0.2, 1.32, 0.06], [0, 1.62, -0.08], [0.02, 1.05, 0.2]][i];
        k.add(ball(0.22), c, { p: [x, y, z], s: [1, 1.18, 1], top: "#ffffff" }).add(cyl(0.007, 0.007, y - 0.2, 5), "#f4e6cf", { p: [x / 2, y / 2, z / 2], r: [z * 0.6, 0, -x * 0.75] });
      }),
    [0, 0.18, 0],
    (node, time) => node.rotation.set(Math.cos(time * 0.9) * 0.04, 0, Math.sin(time * 1.1) * 0.07)
  ),
  jardinera: still((k) => {
    k.add(box(1.05, 0.32, 0.42, 0.05), "#b56f42", { p: [0, 0.17, 0], top: "#dd9a68" }).add(box(0.95, 0.05, 0.32, 0.02), "#5a3a28", { p: [0, 0.33, 0] });
    for (let i = 0; i < 7; i += 1) {
      const x = -0.4 + i * 0.133;
      const h = 0.18 + (i % 3) * 0.08;
      const z = (i % 2) * 0.12 - 0.06;
      k.add(cyl(0.015, 0.018, h, 6), "#4b9a4f", { p: [x, 0.34 + h / 2, z] });
      for (let p = 0; p < 5; p += 1) k.add(ball(0.045, 8, 6), ["#ff6f91", "#ffd23f", "#b583ff"][i % 3], { p: [x + Math.cos(p * 1.257) * 0.055, 0.36 + h + Math.sin(p * 1.257) * 0.055, z + 0.02] });
      k.add(ball(0.035, 8, 6), "#fff3c4", { p: [x, 0.36 + h, z + 0.05] });
    }
  }),
};

export const isModel = (id: string) => id in SMALL || id in HATS || id in DECOR || id in ROOM;

/** Objeto suelto: comida, herramienta o pieza de un minijuego. */
export function buildSmall(id: string) {
  const kit = new Kit();
  (SMALL[id] ?? SMALL.regalo)(kit);
  return kit.build({ roughness: 0.42 });
}

/** La pelota, con el centro en su sitio para que pueda rodar. */
export function buildBall(radius: number) {
  const mesh = buildSmall("pelota");
  mesh.geometry.translate(0, -0.45, 0);
  mesh.scale.setScalar(radius / 0.45);
  return mesh;
}

export function buildHat(id: string) {
  if (!HATS[id]) return null;
  const kit = new Kit();
  HATS[id](kit);
  return kit.build({ roughness: 0.6, side: THREE.DoubleSide });
}

export function buildDecor(id: string): LiveModel | null {
  return (DECOR[id] ?? ROOM[id])?.() ?? null;
}

/** Para los retratos de la mochila y la tienda. */
export function buildItem(id: string): THREE.Object3D {
  if (id in HATS) return buildHat(id)!;
  if (id in DECOR || id in ROOM) {
    const live = buildDecor(id)!;
    live.update(0.5, 0.4);
    return live.root;
  }
  return buildSmall(id);
}

// ── Fiestas ───────────────────────────────────────────────

const PARTY: Record<EventId, () => LiveModel> = {
  anio_nuevo: moving(
    (k) => {
      const colors = ["#ffd23f", "#ff5c8a", "#4cc9f0", "#b583ff"];
      [-2.35, 2.35].forEach((x) => k.add(cyl(0.035, 0.045, 1.9, 10), "#fff7ea", { p: [x, 0.95, -1.15] }));
      for (let i = 0; i < 15; i += 1) {
        const x = -2.2 + i * 0.314;
        k.add(cone(0.1, 0.22, 3), colors[i % 4], { p: [x, 1.35 + (x / 2.35) ** 2 * 0.45, -1.15], r: [Math.PI, 0, 0], s: [1, 1, 0.3] });
      }
    },
    (k) => k.add(starShape(0.26, 0.09), "#ffc93c", { top: "#fff0a8" }),
    [0, 2.35, -1.6],
    (node, time) => {
      node.rotation.y = time * 1.2;
      node.position.y = 2.35 + Math.sin(time * 1.6) * 0.06;
    },
    { emissive: new THREE.Color("#ffb020"), emissiveIntensity: 0.5 }
  ),
  corazones: moving(
    (k) => {
      for (let i = 0; i < 9; i += 1) {
        const a = Math.PI + (i / 8) * Math.PI;
        heart(k, Math.cos(a) * 2.45, 0.16, Math.sin(a) * 2.3, 0.15, i % 2 ? "#ff5c8a" : "#ff9dbd");
      }
    },
    (k) => heart(k, 0, 0, 0, 0.32, "#ff3d6e"),
    [0, 2.2, -1.5],
    (node, time) => node.scale.setScalar(1 + Math.max(0, Math.sin(time * 4)) ** 6 * 0.15)
  ),
  huevos: still((k) => {
    const colors = [["#ff8fb8", "#fff0f6"], ["#7fd8d0", "#eafffb"], ["#ffd23f", "#fff8dc"], ["#b583ff", "#f3eaff"]];
    for (let i = 0; i < 12; i += 1) {
      const a = 0.4 + i * 0.52;
      const [c, top] = colors[i % 4];
      const [x, z] = [Math.cos(a) * 2.45, Math.sin(a) * 2.35];
      k.add(ball(0.15), c, { p: [x, 0.17, z], s: [1, 1.3, 1], r: [0, 0, Math.sin(i) * 0.3], top }).add(torus(0.146, 0.018), "#ffffff", { p: [x, 0.18, z], r: [FLAT, 0, 0] });
    }
  }),
  verano: still((k) => {
    for (let i = 0; i < 7; i += 1) {
      const a = 0.25 + i * 0.44 + Math.PI;
      const [x, z] = [Math.cos(a) * 2.45, Math.sin(a) * 2.3];
      k.add(cyl(0.035, 0.05, 0.8, 8), "#9a6a42", { p: [x, 0.4, z] }).add(cone(0.1, 0.3, 12), "#ff8a2e", { p: [x, 0.95, z], top: "#ffe45e" });
    }
    k.add(ball(0.26), "#ffffff", { p: [-0.9, 0.26, 2.15], top: "#ff6b6b" }).add(torus(0.255, 0.035), "#4dabf7", { p: [-0.9, 0.26, 2.15], r: [0.5, 0.3, 0] });
  }),
  halloween: moving(
    (k) =>
      [[-2.2, 0.95, 0.3], [2.35, 0.45, 0.24], [0.75, -1.75, 0.34], [-0.75, 2.2, 0.2]].forEach(([x, z, r]) => {
        for (let i = 0; i < 8; i += 1) k.add(ball(r * 0.62), "#df6514", { p: [x + Math.sin(i * 0.785) * r * 0.5, r * 0.62, z + Math.cos(i * 0.785) * r * 0.5], top: "#ffa447" });
        k.add(cyl(r * 0.1, r * 0.16, r * 0.5, 8), "#4f8a3c", { p: [x, r * 1.35, z], r: [0, 0, -0.25] });
      }),
    (k) =>
      [[-2.2, 0.95, 0.3], [2.35, 0.45, 0.24], [0.75, -1.75, 0.34], [-0.75, 2.2, 0.2]].forEach(([x, z, r]) => {
        [-1, 1].forEach((s) => k.add(cone(r * 0.17, r * 0.26, 3), "#ffd23f", { p: [x + s * r * 0.34, r * 0.78, z + r * 1.04], s: [1, 1, 0.5] }));
        k.add(torus(r * 0.36, r * 0.08, Math.PI), "#ffd23f", { p: [x, r * 0.56, z + r * 1.05], r: [0, 0, Math.PI] });
      }),
    [0, 0, 0],
    (node, time, night) => ((node.material as THREE.MeshStandardMaterial).emissiveIntensity = (0.5 + night * 1.2) * (0.85 + Math.sin(time * 7) * 0.15)),
    { emissive: new THREE.Color("#ff9a1f") }
  ),
  navidad: moving(
    (k) => {
      k.add(cyl(0.12, 0.15, 0.4), "#7a5540", { p: [0, 0.2, -1.5] });
      [[0.78, 0.9, 0.72], [0.6, 0.8, 1.22], [0.42, 0.7, 1.7]].forEach(([r, h, y]) => k.add(cone(r, h, 26), "#1f7a55", { p: [0, y, -1.5], top: "#58b888" }));
      [["#e0344e", -0.7, 0.3], ["#4c8df0", 0.72, 0.26], ["#ffd23f", 0.45, 0.2]].forEach(([c, x, s], i) => {
        const [size, px] = [s as number, x as number];
        k.add(box(size * 1.4, size * 1.2, size * 1.4, 0.03), c as string, { p: [px, size * 0.6, -0.95 - i * 0.05] }).add(box(size * 0.3, size * 1.24, size * 1.44, 0.01), "#ffffff", { p: [px, size * 0.6, -0.95 - i * 0.05] });
      });
    },
    (k) => {
      for (let i = 0; i < 22; i += 1) {
        const t = i / 22;
        const r = 0.72 * (1 - t) + 0.08;
        k.add(ball(0.05, 10, 8), ["#ff5c5c", "#ffd23f", "#5cc8ff", "#ffffff"][i % 4], { p: [Math.cos(i * 2.1) * r, 0.52 + t * 1.45, Math.sin(i * 2.1) * r - 1.5] });
      }
      k.add(starShape(0.18, 0.06), "#ffd23f", { p: [0, 2.2, -1.5] });
    },
    [0, 0, 0],
    (node, time) => ((node.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.35 + Math.max(0, Math.sin(time * 2.4)) * 0.6),
    { emissive: new THREE.Color("#ffcf7a") }
  ),
};

function heart(k: Kit, x: number, y: number, z: number, r: number, color: string) {
  [-1, 1].forEach((s) => k.add(ball(r), color, { p: [x + s * r * 0.48, y + r * 0.35, z], s: [0.72, 1.12, 0.55], r: [0, 0, s * 0.62], top: "#ffd0de" }));
}

export const buildParty = (id: EventId): LiveModel => PARTY[id]();
