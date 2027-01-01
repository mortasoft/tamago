import * as THREE from "three";
import { flat, onWall, paintWalls, ROOM_SIZE, WALL_WIDTH, WINDOW } from "./house";
import { ball, box, cone, cyl, Kit, type LiveModel, moving, pill, starShape, still } from "./kit";

/** Papeles, suelos y muebles de la casa. */

const { x: X, back: BACK, front: FRONT, height: H } = ROOM_SIZE;
const DEPTH = FRONT - BACK;
const MID = (FRONT + BACK) / 2;
const WALLS = ["back", "left", "right"] as const;
/** Capas pegadas a la pared: papel, dibujo y, por delante, el rodapié de la casa. */
const PAPER = 0.01;
const PRINT = 0.018;

const wallpaper = (low: string, high: string, print: (k: Kit) => void) => (): LiveModel => {
  const kit = new Kit();
  paintWalls(kit, low, high, PAPER);
  print(kit);
  const root = new THREE.Group();
  root.add(flat(kit));
  return { root, update: () => {} };
};

const inWindow = (wall: string, u: number, v: number, pad: number) =>
  wall === "back" && Math.abs(u) < WINDOW.w / 2 + pad && Math.abs(v - WINDOW.y) < WINDOW.h / 2 + pad;

/** Reparte un motivo al tresbolillo por las tres paredes, sin tapar la ventana. */
function scatter(step: number, pad: number, draw: (wall: (typeof WALLS)[number], u: number, v: number, i: number) => void) {
  for (const wall of WALLS) {
    const half = WALL_WIDTH[wall] / 2 - 0.25;
    let i = 0;
    for (let row = 0; row * step < H - 0.6; row += 1)
      for (let u = -half + (row % 2) * step * 0.5; u <= half; u += step) {
        const v = 0.45 + row * step;
        if (!inWindow(wall, u, v, pad)) draw(wall, u, v, i);
        i += 1;
      }
  }
}

const floor = (draw: (k: Kit) => void) => (): LiveModel => {
  const kit = new Kit();
  draw(kit);
  const root = new THREE.Group();
  const mesh = kit.build({ roughness: 0.8 });
  mesh.castShadow = false;
  root.add(mesh);
  return { root, update: () => {} };
};

function flatStar(size: number) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = size * (i % 2 ? 0.48 : 1);
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  });
  return new THREE.ShapeGeometry(new THREE.Shape(points));
}

/** Tejado a dos aguas. */
function gable(width: number, height: number, depth: number) {
  const s = new THREE.Shape([[-width / 2, 0], [width / 2, 0], [0, height]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  return g;
}

function heart(size: number) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9);
  s.bezierCurveTo(-1.5, 0.15, -0.95, 1.15, 0, 0.45);
  s.bezierCurveTo(0.95, 1.15, 1.5, 0.15, 0, -0.9);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 20 });
  g.scale(size, size, 1);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Medio anillo tumbado en el suelo. */
function arch(inner: number, outer: number) {
  const g = new THREE.RingGeometry(inner, outer, 40, 1, 0, Math.PI);
  g.rotateX(-Math.PI / 2);
  return g;
}

const leaf = () => {
  const g = ball(1, 14, 8);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    pos.setXYZ(i, x * (1 - Math.max(0, pos.getY(i)) * 0.45), pos.getY(i) - Math.abs(x) * 0.18, pos.getZ(i) * 0.05 + pos.getY(i) ** 2 * 0.12);
  }
  g.computeVertexNormals();
  return g;
};

export const ROOM: Record<string, () => LiveModel> = {
  papel_rayas: wallpaper("#c9efe0", "#e4f8ef", (k) => {
    for (const wall of WALLS) {
      const n = Math.round(WALL_WIDTH[wall] / 0.56);
      const step = WALL_WIDTH[wall] / n;
      for (let i = 0; i < n; i += 1) {
        const u = -WALL_WIDTH[wall] / 2 + step * (i + 0.5);
        if (!inWindow(wall, u, WINDOW.y, 0.14)) {
          k.add(new THREE.PlaneGeometry(step / 2, H), "#93d9bd", { ...onWall(wall, u, H / 2, PRINT), top: "#aee5cd" });
          continue;
        }
        const below = WINDOW.y - WINDOW.h / 2;
        const above = H - WINDOW.y - WINDOW.h / 2;
        k.add(new THREE.PlaneGeometry(step / 2, below), "#93d9bd", onWall(wall, u, below / 2, PRINT));
        k.add(new THREE.PlaneGeometry(step / 2, above), "#aee5cd", onWall(wall, u, H - above / 2, PRINT));
      }
    }
  }),
  papel_flores: wallpaper("#ffc9d4", "#ffe3e6", (k) =>
    scatter(0.62, 0.22, (wall, u, v, i) => {
      const color = ["#ffffff", "#ff7d9c", "#ffd166"][i % 3];
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        k.add(new THREE.CircleGeometry(0.055, 12), color, onWall(wall, u + Math.cos(a) * 0.075, v + Math.sin(a) * 0.075, PRINT));
      }
      k.add(new THREE.CircleGeometry(0.045, 12), "#f5a623", onWall(wall, u, v, PRINT + 0.004));
    })
  ),
  papel_estrellas: wallpaper("#3d3f8f", "#262a66", (k) =>
    scatter(0.6, 0.18, (wall, u, v, i) => {
      k.add(flatStar(i % 3 ? 0.055 : 0.12), i % 4 === 1 ? "#ffffff" : "#ffd84d", onWall(wall, u, v, PRINT, i));
    })
  ),

  suelo_tarima: floor((k) => {
    for (let i = 0; i < 10; i += 1) {
      const w = (X * 2) / 10;
      const cut = 0.3 + ((i * 7) % 10) / 25;
      [[BACK, BACK + DEPTH * cut], [BACK + DEPTH * cut, FRONT]].forEach(([a, b], j) =>
        k.add(box(w - 0.018, 0.02, b - a - 0.018, 0.008), (i + j) % 3 ? "#7a4a30" : "#6a3e28", { p: [-X + w * (i + 0.5), 0.006, (a + b) / 2], top: (i + j) % 3 ? "#96603f" : "#855236" })
      );
    }
  }),
  suelo_baldosas: floor((k) => {
    const nx = 10;
    const nz = 8;
    for (let i = 0; i < nx; i += 1)
      for (let j = 0; j < nz; j += 1)
        k.add(box((X * 2) / nx - 0.02, 0.02, DEPTH / nz - 0.02, 0.008), (i + j) % 2 ? "#7fb6d9" : "#fff4de", {
          p: [-X + ((X * 2) / nx) * (i + 0.5), 0.006, BACK + (DEPTH / nz) * (j + 0.5)],
          top: (i + j) % 2 ? "#a5d2ec" : "#ffffff",
        });
  }),
  suelo_cesped: floor((k) => {
    k.add(box(X * 2, 0.024, DEPTH, 0.01), "#6fc05a", { p: [0, 0.004, MID], top: "#8ed672" });
    for (let i = 0; i < 90; i += 1) {
      const x = Math.sin(i * 12.9898) * (X - 0.15);
      const z = MID + Math.sin(i * 78.233) * (DEPTH / 2 - 0.15);
      k.add(cone(0.03, 0.1 + (i % 4) * 0.02, 4), "#5cab49", { p: [x, 0.05, z], r: [Math.sin(i) * 0.2, i, Math.cos(i) * 0.2], top: "#b6ea8e" });
    }
  }),

  alfombra_redonda: still((k) =>
    ["#e2604f", "#fff1d8", "#f2a541", "#fff1d8", "#4f9da6"].forEach((c, i) => k.add(cyl(1.3 - i * 0.25, 1.3 - i * 0.25, 0.02, 48), c, { p: [0, 0.012 + i * 0.005, 0] }))
  ),
  alfombra_corazon: still((k) => k.add(heart(1.25), "#ff7fa2", { p: [0, 0.015, 0.1], top: "#ffb0c5" }).add(heart(0.88), "#ffc9d8", { p: [0, 0.035, 0.08] })),
  alfombra_arcoiris: still((k) => {
    ["#ff6b6b", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#b197fc"].forEach((c, i) => k.add(arch(1.35 - (i + 1) * 0.17, 1.35 - i * 0.17), c, { p: [0, 0.03, 0.6] }));
    k.add(arch(0.001, 0.33), "#ffffff", { p: [0, 0.03, 0.6] });
  }),

  sofa: still((k) => {
    k.add(box(1.5, 0.34, 0.72, 0.12), "#e8743f", { p: [0, 0.29, 0], top: "#ff9b62" });
    k.add(box(1.5, 0.72, 0.26, 0.12), "#d9632f", { p: [0, 0.58, -0.28], r: [-0.08, 0, 0], top: "#ff9b62" });
    [-0.75, 0.75].forEach((x) => k.add(box(0.24, 0.5, 0.74, 0.11), "#d9632f", { p: [x, 0.38, 0], top: "#ffa874" }));
    [-0.6, 0.6].forEach((x) => [-0.24, 0.26].forEach((z) => k.add(cyl(0.045, 0.03, 0.14, 10), "#6b4326", { p: [x, 0.07, z] })));
    k.add(box(0.4, 0.38, 0.14, 0.07), "#ffe08a", { p: [-0.42, 0.62, -0.04], r: [-0.3, 0.2, 0.15], top: "#fff3c4" });
    k.add(box(0.36, 0.34, 0.14, 0.07), "#6fc7c0", { p: [0.45, 0.6, -0.04], r: [-0.3, -0.2, -0.1], top: "#b3ebe4" });
  }),
  estanteria: still((k) => {
    const wood = { top: "#e2a76c" };
    [-0.56, 0.56].forEach((x) => k.add(box(0.07, 1.75, 0.36, 0.02), "#b97a45", { p: [x, 0.88, 0], ...wood }));
    k.add(box(1.12, 1.7, 0.04, 0.01), "#8f5a30", { p: [0, 0.88, -0.16] });
    [0.08, 0.64, 1.2, 1.74].forEach((y) => k.add(box(1.16, 0.06, 0.38, 0.02), "#b97a45", { p: [0, y, 0], ...wood }));
    const books = ["#e2574c", "#4a8fe0", "#ffd23f", "#6fc07a", "#b583ff", "#ff9db0"];
    [0.11, 0.67, 1.23].forEach((y, row) => {
      for (let i = 0; i < 6; i += 1) {
        const h = 0.3 + ((i * 3 + row) % 4) * 0.035;
        k.add(box(0.085, h, 0.24, 0.012), books[(i + row * 2) % 6], { p: [(row === 1 ? 0.02 : -0.44) + i * 0.092, y + h / 2, 0.02], r: [0, 0, i === 5 ? -0.12 : 0] });
      }
    });
    k.add(ball(0.13), "#4dabf7", { p: [0.36, 0.28, 0.04], top: "#a5e8b0" });
    k.add(cyl(0.09, 0.06, 0.14, 14), "#ffffff", { p: [-0.32, 0.76, 0.04] }).add(ball(0.13, 12, 8), "#5fb35a", { p: [-0.32, 0.92, 0.04], top: "#a6e28a" });
    k.add(starShape(0.13, 0.05), "#ffc93c", { p: [0.38, 1.42, 0.06], top: "#fff0a8" });
  }),
  monstera: moving(
    (k) => k.add(cyl(0.34, 0.24, 0.46, 24), "#e9e2d4", { p: [0, 0.23, 0], top: "#ffffff" }).add(cyl(0.3, 0.3, 0.03, 24), "#5a3a28", { p: [0, 0.455, 0] }),
    (k) => {
      for (let i = 0; i < 9; i += 1) {
        const a = i * 2.4;
        const h = 0.45 + (i % 4) * 0.22;
        const r = 0.24 + (i % 3) * 0.1;
        k.add(cyl(0.014, 0.02, h, 6), "#4b8a45", { p: [Math.cos(a) * r * 0.5, h / 2, Math.sin(a) * r * 0.5], r: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35] });
        k.add(leaf(), i % 2 ? "#2f8f4e" : "#3aa35a", { p: [Math.cos(a) * r * 1.15, h + 0.08, Math.sin(a) * r * 1.15], r: [0.75, Math.PI / 2 - a, 0], s: 0.24, top: "#86d982" });
      }
    },
    [0, 0.45, 0],
    (node, time) => node.rotation.set(Math.cos(time * 0.7) * 0.015, 0, Math.sin(time * 0.8) * 0.02)
  ),
  pecera: () => {
    const live = still((k) => {
      k.add(box(1.15, 0.5, 0.52, 0.05), "#8a5a3a", { p: [0, 0.26, 0], top: "#b97f55" }).add(ball(0.03, 8, 6), "#ffd23f", { p: [-0.12, 0.3, 0.27] }).add(ball(0.03, 8, 6), "#ffd23f", { p: [0.12, 0.3, 0.27] });
      k.add(box(0.94, 0.07, 0.38, 0.02), "#f2d08f", { p: [0, 0.56, 0] });
      [-0.3, 0.18, 0.34].forEach((x, i) => k.add(cone(0.05, 0.3 + i * 0.05, 6), "#3aa35a", { p: [x, 0.74, -0.08], top: "#8ae08a" }));
      k.add(box(1.04, 0.05, 0.48, 0.02), "#3a4166", { p: [0, 1.22, 0] });
    })();
    const glass = new THREE.Mesh(
      box(1.0, 0.66, 0.44, 0.03),
      new THREE.MeshPhysicalMaterial({ color: "#8fe0ff", transparent: true, opacity: 0.32, roughness: 0.05, clearcoat: 1, depthWrite: false })
    );
    glass.position.y = 0.88;
    glass.renderOrder = 2;
    live.root.add(glass);
    const fish = ["#ff8a3d", "#ffd23f"].map((color) => {
      const kit = new Kit();
      kit.add(ball(0.08, 14, 10), color, { s: [1.3, 0.85, 0.55], top: "#fff0c0" }).add(cone(0.06, 0.1, 4), color, { p: [-0.13, 0, 0], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.3] });
      const mesh = kit.build();
      mesh.castShadow = false;
      live.root.add(mesh);
      return mesh;
    });
    return {
      root: live.root,
      update: (time) =>
        fish.forEach((f, i) => {
          const a = time * (0.7 + i * 0.25) + i * 2.6;
          f.position.set(Math.cos(a) * 0.32, 0.86 + i * 0.16 + Math.sin(time * 1.3 + i) * 0.04, Math.sin(a) * 0.1);
          f.rotation.y = Math.sin(a) > 0 ? Math.PI : 0;
        }),
    };
  },
  piano: still((k) => {
    k.add(box(1.4, 0.95, 0.42, 0.05), "#5b2f22", { p: [0, 0.62, -0.1], top: "#8a4c36" }).add(box(1.46, 0.07, 0.5, 0.03), "#8a4c36", { p: [0, 1.12, -0.1] });
    k.add(box(1.4, 0.1, 0.42, 0.04), "#6e3a29", { p: [0, 0.6, 0.24] });
    k.add(box(1.24, 0.04, 0.26, 0.01), "#fffaf0", { p: [0, 0.665, 0.29] });
    for (let i = 0; i < 13; i += 1) if (i % 7 !== 2 && i % 7 !== 6) k.add(box(0.045, 0.04, 0.15, 0.008), "#22253a", { p: [-0.54 + i * 0.09, 0.695, 0.235] });
    [-0.62, 0.62].forEach((x) => k.add(cyl(0.045, 0.035, 0.56, 10), "#5b2f22", { p: [x, 0.28, 0.36] }));
    k.add(box(0.5, 0.34, 0.03, 0.01), "#fff7ea", { p: [0, 0.93, 0.14], r: [-0.2, 0, 0] });
    k.add(cyl(0.08, 0.06, 0.12, 12), "#ffffff", { p: [0.52, 1.21, -0.1] }).add(ball(0.1, 10, 8), "#ff7d9c", { p: [0.52, 1.34, -0.1], top: "#ffd0dc" });
  }),
  tocadiscos: () => {
    const live = moving(
      (k) => {
        k.add(box(0.95, 0.52, 0.55, 0.06), "#c98d52", { p: [0, 0.3, 0], top: "#ecb67c" }).add(box(0.8, 0.12, 0.5, 0.04), "#e2574c", { p: [0, 0.62, 0], top: "#ff8a7a" });
        for (let i = 0; i < 6; i += 1) k.add(box(0.05, 0.34, 0.02, 0.005), ["#4a8fe0", "#ffd23f", "#6fc07a"][i % 3], { p: [-0.28 + i * 0.11, 0.28, 0.28] });
        k.add(cyl(0.02, 0.02, 0.3, 8), "#e8ecf6", { p: [0.28, 0.75, -0.04], r: [Math.PI / 2 - 0.2, 0, 0.5] });
        k.add(new THREE.CylinderGeometry(0.34, 0.05, 0.42, 20, 1, true), "#f5b83d", { p: [0.3, 1.12, -0.12], r: [0.75, 0, -0.25], top: "#ffe08a" });
        k.add(cyl(0.035, 0.05, 0.32, 10), "#f5b83d", { p: [0.34, 0.8, -0.2] });
      },
      (k) => k.add(cyl(0.21, 0.21, 0.02, 30), "#1f2438").add(cyl(0.075, 0.075, 0.025, 20), "#ff5c8a", { p: [0, 0.002, 0] }).add(ball(0.018, 8, 6), "#ffffff", { p: [0.045, 0.015, 0] }),
      [-0.12, 0.695, 0.02],
      (node, time) => (node.rotation.y = -time * 2.6)
    )();
    // La bocina se ve también por dentro.
    live.root.traverse((o) => o instanceof THREE.Mesh && ((o.material as THREE.Material).side = THREE.DoubleSide));
    return live;
  },
  mesa_te: still((k) => {
    k.add(cyl(0.58, 0.58, 0.06, 34), "#c98d52", { p: [0, 0.5, 0], top: "#f0bd86" }).add(cyl(0.06, 0.09, 0.48, 14), "#a86a3c", { p: [0, 0.25, 0] }).add(cyl(0.28, 0.32, 0.05, 24), "#a86a3c", { p: [0, 0.03, 0] });
    k.add(ball(0.17), "#ffffff", { p: [-0.08, 0.68, 0], s: [1.1, 0.9, 1.1], top: "#d8ecff" }).add(ball(0.035, 10, 8), "#ff7d9c", { p: [-0.08, 0.85, 0] }).add(cyl(0.02, 0.035, 0.18, 8), "#ffffff", { p: [0.14, 0.7, 0], r: [0, 0, -0.9] });
    k.add(new THREE.TorusGeometry(0.08, 0.018, 8, 18), "#ffffff", { p: [-0.29, 0.69, 0] });
    [[0.32, 0.2], [-0.05, 0.36]].forEach(([x, z]) => k.add(cyl(0.1, 0.1, 0.012, 18), "#ffffff", { p: [x, 0.54, z] }).add(cyl(0.06, 0.04, 0.07, 14), "#ffb3c1", { p: [x, 0.58, z], top: "#ffffff" }));
    k.add(cyl(0.12, 0.12, 0.012, 18), "#ffffff", { p: [0.2, 0.54, -0.25] }).add(cyl(0.05, 0.055, 0.05, 12), "#e8b06a", { p: [0.17, 0.57, -0.25] }).add(cyl(0.05, 0.055, 0.05, 12), "#a5603a", { p: [0.25, 0.57, -0.22] });
  }),
  baul: still((k) => {
    k.add(box(1.0, 0.5, 0.6, 0.06), "#4a8fe0", { p: [0, 0.27, 0], top: "#86bcf7" }).add(box(1.04, 0.08, 0.64, 0.03), "#ffd23f", { p: [0, 0.5, 0] });
    k.add(box(1.0, 0.1, 0.6, 0.05), "#3a78c4", { p: [0, 0.82, -0.36], r: [-1.1, 0, 0], top: "#86bcf7" });
    k.add(starShape(0.13, 0.03), "#ffd23f", { p: [0, 0.27, 0.31] });
    k.add(ball(0.19), "#ff6b6b", { p: [-0.27, 0.62, 0.05], top: "#ffc0b8" }).add(box(0.24, 0.24, 0.24, 0.04), "#69c97a", { p: [0.3, 0.62, 0.08], r: [0.3, 0.5, 0.2], top: "#b6efbe" });
    k.add(ball(0.15), "#c98d5a", { p: [0.02, 0.7, -0.03], top: "#e8b684" });
    [-0.11, 0.15].forEach((x) => k.add(ball(0.055, 12, 8), "#c98d5a", { p: [x, 0.83, -0.03] }));
    k.add(ball(0.055, 12, 8), "#fff1dc", { p: [0.02, 0.67, 0.1] });
    [-0.035, 0.075].forEach((x) => k.add(ball(0.016, 8, 6), "#22253a", { p: [x, 0.74, 0.11] }));
  }),
  lampara_lava: () => {
    const live = still((k) => {
      k.add(cyl(0.34, 0.34, 0.05, 28), "#b97a45", { p: [0, 0.5, 0], top: "#e2a76c" });
      [0, 1, 2].forEach((i) => k.add(cyl(0.03, 0.025, 0.5, 8), "#8f5a30", { p: [Math.cos(i * 2.1) * 0.24, 0.25, Math.sin(i * 2.1) * 0.24] }));
      k.add(cyl(0.1, 0.17, 0.2, 24), "#c3cbe0", { p: [0, 0.62, 0], top: "#ffffff" }).add(cyl(0.05, 0.085, 0.13, 20), "#c3cbe0", { p: [0, 1.3, 0], top: "#ffffff" });
    })();
    const glass = new THREE.Mesh(
      cyl(0.085, 0.14, 0.54, 24),
      new THREE.MeshPhysicalMaterial({ color: "#b46bff", emissive: "#7a2fe0", emissiveIntensity: 0.4, transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false })
    );
    glass.position.y = 0.97;
    glass.renderOrder = 2;
    const wax = new THREE.MeshStandardMaterial({ color: "#ff5c8a", emissive: "#ff3d75", emissiveIntensity: 0.4, roughness: 0.4 });
    const blobs = [0, 1, 2, 3].map((i) => {
      const b = new THREE.Mesh(ball(0.05 + (i % 2) * 0.02, 14, 10), wax);
      live.root.add(b);
      return b;
    });
    live.root.add(glass);
    return {
      root: live.root,
      update: (time, night) => {
        blobs.forEach((b, i) => {
          const t = 0.5 + 0.5 * Math.sin(time * (0.35 + i * 0.09) + i * 1.9);
          b.position.set(Math.sin(i * 2 + time * 0.3) * 0.025, 0.78 + t * 0.38, 0);
          b.scale.set(1, 1 + Math.cos(time * 0.8 + i) * 0.25, 1);
        });
        wax.emissiveIntensity = 0.4 + night * 1.3;
        glass.material.emissiveIntensity = 0.3 + night * 0.9;
      },
    };
  },

  lampara_seta: () => {
    const live = still((k) => {
      k.add(cyl(0.34, 0.38, 0.08, 28), "#7a5334", { p: [0, 0.04, 0], top: "#a87a4e" }).add(cyl(0.1, 0.16, 0.8, 20), "#f5ead6", { p: [0, 0.45, 0], top: "#ffffff" });
      k.add(cyl(0.05, 0.07, 0.24, 12), "#f5ead6", { p: [0.24, 0.18, 0.12] });
    })();
    const glow = new THREE.MeshStandardMaterial({ color: "#63bdf5", emissive: "#3f9fff", emissiveIntensity: 0.25, roughness: 0.45 });
    const cap = (r: number, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), glow);
      mesh.position.set(x, y, z);
      const under = new THREE.Mesh(new THREE.CircleGeometry(r, 30), glow);
      under.rotation.x = Math.PI / 2;
      under.position.copy(mesh.position);
      live.root.add(mesh, under);
    };
    cap(0.48, 0, 0.82, 0);
    cap(0.15, 0.24, 0.29, 0.12);
    const dots = new Kit();
    [[0, 1.16, 0.33], [-0.27, 1.04, 0.32], [0.29, 1.03, 0.31], [0.05, 1.29, 0.08], [-0.38, 1.03, -0.05], [0.38, 1.05, -0.03]].forEach(([x, y, z]) => dots.add(ball(0.055, 12, 8), "#f4ffff", { p: [x, y, z] }));
    live.root.add(dots.build());
    return { root: live.root, update: (time, night) => void (glow.emissiveIntensity = 0.25 + night * (1 + Math.sin(time * 1.3) * 0.2)) };
  },
  bola_nieve: () => {
    const live = still((k) => {
      k.add(cyl(0.4, 0.46, 0.5, 30), "#a86a3c", { p: [0, 0.25, 0], top: "#dca06a" }).add(cyl(0.34, 0.38, 0.14, 30), "#d9434f", { p: [0, 0.57, 0], top: "#ff8a7a" });
      k.add(new THREE.SphereGeometry(0.34, 26, 10, 0, Math.PI * 2, 0, Math.PI / 2), "#dff1ff", { p: [0, 0.64, 0], s: [1, 0.3, 1], top: "#ffffff" });
      k.add(box(0.2, 0.16, 0.18, 0.02), "#e9a06a", { p: [-0.08, 0.82, 0] }).add(cone(0.19, 0.16, 4), "#ffffff", { p: [-0.08, 0.97, 0], r: [0, Math.PI / 4, 0] });
      k.add(cone(0.1, 0.18, 10), "#2f8f63", { p: [0.16, 0.84, 0.03], top: "#8fd9b0" }).add(cone(0.075, 0.15, 10), "#2f8f63", { p: [0.16, 0.95, 0.03], top: "#ffffff" });
    })();
    const snowGeo = ball(0.014, 6, 4);
    const snowMat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.35 });
    const flakes = Array.from({ length: 16 }, () => {
      const f = new THREE.Mesh(snowGeo, snowMat);
      live.root.add(f);
      return f;
    });
    const glass = new THREE.Mesh(ball(0.42, 32, 22), new THREE.MeshPhysicalMaterial({ color: "#dff4ff", transparent: true, opacity: 0.22, roughness: 0.03, depthWrite: false }));
    glass.position.y = 0.95;
    glass.renderOrder = 2;
    live.root.add(glass);
    return {
      root: live.root,
      update: (time) =>
        flakes.forEach((f, i) => {
          const fall = (time * (0.09 + (i % 4) * 0.02) + i * 0.137) % 1;
          const y = 0.3 - fall * 0.52;
          const reach = Math.sqrt(Math.max(0, 0.37 ** 2 - y * y)) * (0.25 + ((i * 7) % 10) / 14);
          const a = i * 2.4 + Math.sin(time * 0.5 + i) * 0.3;
          f.position.set(Math.cos(a) * reach, 0.95 + y, Math.sin(a) * reach);
        }),
    };
  },
  telescopio: still((k) => {
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      k.add(cyl(0.03, 0.035, 0.95, 10), "#8f5a30", { p: [Math.cos(a) * 0.2, 0.43, Math.sin(a) * 0.2], r: [Math.sin(a) * -0.42, 0, Math.cos(a) * 0.42], top: "#c98d52" });
    }
    k.add(ball(0.1), "#e8b83d", { p: [0, 0.9, 0], top: "#ffe9a0" });
    const tilt: [number, number, number] = [0, 0, -0.95];
    const along = (d: number): [number, number, number] => [Math.sin(0.95) * d, 1.02 + Math.cos(0.95) * d, 0];
    k.add(cyl(0.13, 0.13, 0.62, 24), "#3f55b8", { p: along(0.1), r: tilt, top: "#7f95f0" }).add(cyl(0.165, 0.165, 0.34, 24), "#3f55b8", { p: along(0.5), r: tilt, top: "#7f95f0" }).add(cyl(0.085, 0.085, 0.3, 20), "#2b3a86", { p: along(-0.32), r: tilt });
    [[0.68, 0.18], [0.33, 0.175], [-0.2, 0.14], [-0.48, 0.1]].forEach(([d, r]) => k.add(cyl(r, r, 0.05, 24), "#e8b83d", { p: along(d), r: tilt, top: "#ffe9a0" }));
    k.add(cyl(0.14, 0.14, 0.06, 24), "#bfe8ff", { p: along(0.69), r: tilt });
  }),

  cuadro_flores: still((k) => {
    k.add(box(0.9, 0.9, 0.07, 0.03), "#ffffff", { top: "#f6efe2" }).add(box(0.74, 0.74, 0.02, 0.005), "#dff0d8", { p: [0, 0, 0.035], top: "#fbfff4" });
    [[-0.17, 0.06, "#e85f93"], [0.15, 0.15, "#7a8cf0"], [0.03, -0.08, "#ffb13d"]].forEach(([x, y, color]) => {
      const [cx, cy] = [x as number, y as number];
      k.add(new THREE.PlaneGeometry(0.018, 0.24 + cy), "#5f9a4c", { p: [cx * 0.75, (cy - 0.28) / 2, 0.048], r: [0, 0, -cx * 0.7] });
      for (let i = 0; i < 6; i += 1) k.add(new THREE.CircleGeometry(0.052, 16), color as string, { p: [cx + Math.cos(i * 1.047) * 0.072, cy + Math.sin(i * 1.047) * 0.072, 0.052] });
      k.add(new THREE.CircleGeometry(0.04, 16), "#fff3b0", { p: [cx, cy, 0.056] });
    });
  }),
  movil_conchas: moving(
    (k) => k.add(ball(0.05), "#8f5a30", { p: [0, 0.42, 0.14] }).add(cyl(0.02, 0.02, 0.2, 8), "#8f5a30", { p: [0, 0.42, 0.05], r: [Math.PI / 2, 0, 0] }),
    (k) => {
      k.add(cyl(0.026, 0.026, 1.0, 10), "#b9824f", { r: [0, 0, Math.PI / 2], p: [0, -0.1, 0], top: "#e2b07a" }).add(cyl(0.008, 0.008, 0.12, 6), "#f5ead6", { p: [0, -0.04, 0] });
      [-0.42, -0.21, 0, 0.21, 0.42].forEach((x, i) => {
        const drop = 0.28 + (i % 2) * 0.16;
        k.add(cyl(0.006, 0.006, drop, 6), "#f5ead6", { p: [x, -0.1 - drop / 2, 0] });
        for (let j = 0; j < 5; j += 1) {
          const a = (j - 2) * 0.36;
          k.add(ball(0.035, 12, 8), ["#ff977c", "#ffd166", "#8fd0f0"][i % 3], { p: [x + Math.sin(a) * 0.05, -0.17 - drop + Math.cos(a) * 0.05, 0], s: [0.7, 2, 0.5], r: [0, 0, -a], top: "#fff4ea" });
        }
      });
    },
    [0, 0.4, 0.14],
    (node, time) => void node.rotation.set(Math.sin(time * 1.1) * 0.05, 0, Math.sin(time * 0.9) * 0.09)
  ),
  cuadro_isla: still((k) => {
    k.add(box(0.98, 0.74, 0.07, 0.03), "#c98d52", { top: "#f0bd86" }).add(box(0.84, 0.6, 0.02, 0.005), "#7cc7f2", { p: [0, 0, 0.035], top: "#d6f0ff" });
    k.add(new THREE.CircleGeometry(0.08, 20), "#ffd84d", { p: [0.24, 0.16, 0.05] });
    k.add(new THREE.CircleGeometry(0.26, 24, Math.PI, Math.PI), "#8a5a3a", { p: [-0.04, -0.03, 0.05], s: [1, 0.75, 1] }).add(new THREE.CircleGeometry(0.28, 24, 0, Math.PI), "#6fc05a", { p: [-0.04, -0.035, 0.052], s: [1, 0.35, 1] });
    k.add(new THREE.PlaneGeometry(0.03, 0.14), "#6b4326", { p: [-0.12, 0.1, 0.054] }).add(new THREE.CircleGeometry(0.09, 18), "#3f9a4c", { p: [-0.12, 0.2, 0.056] });
  }),
  reloj_pendulo: moving(
    (k) => {
      k.add(gable(0.7, 0.32, 0.22), "#e2574c", { p: [0, 0.29, 0.06], top: "#ff8a7a" }).add(box(0.52, 0.56, 0.2, 0.04), "#a86a3c", { p: [0, 0.02, 0.05], top: "#dca06a" });
      k.add(new THREE.CircleGeometry(0.19, 30), "#fffaf0", { p: [0, 0.05, 0.156] });
      for (let i = 0; i < 12; i += 1) k.add(new THREE.CircleGeometry(0.012, 8), "#4a5382", { p: [Math.sin((i / 6) * Math.PI) * 0.155, 0.05 + Math.cos((i / 6) * Math.PI) * 0.155, 0.158] });
      k.add(new THREE.PlaneGeometry(0.022, 0.12), "#22253a", { p: [0.035, 0.09, 0.16], r: [0, 0, -0.85] }).add(new THREE.PlaneGeometry(0.018, 0.14), "#22253a", { p: [0, 0.115, 0.161] });
    },
    (k) => k.add(cyl(0.012, 0.012, 0.4, 6), "#e8b83d", { p: [0, -0.2, 0] }).add(cyl(0.075, 0.075, 0.03, 20), "#ffd23f", { p: [0, -0.42, 0], r: [Math.PI / 2, 0, 0] }),
    [0, -0.24, 0.06],
    (node, time) => (node.rotation.z = Math.sin(time * Math.PI) * 0.28)
  ),
  espejo: () => {
    const live = still((k) => {
      k.add(new THREE.TorusGeometry(0.42, 0.06, 14, 44), "#e8b83d", { p: [0, 0, 0.04], top: "#ffe9a0" });
      for (let i = 0; i < 12; i += 1) k.add(ball(0.045, 10, 8), "#ffd95e", { p: [Math.cos((i / 6) * Math.PI) * 0.5, Math.sin((i / 6) * Math.PI) * 0.5, 0.03] });
    })();
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.41, 40), new THREE.MeshStandardMaterial({ color: "#cfe9ff", metalness: 0.35, roughness: 0.12 }));
    glass.position.z = 0.035;
    live.root.add(glass);
    return live;
  },
  luces: () => {
    const kit = new Kit();
    const at = (i: number) => {
      const u = i / 8 - 0.5;
      return [u * 1.5, 0.2 - (0.25 - u * u) * 1.1, 0.05] as const;
    };
    for (let i = 0; i < 8; i += 1) {
      const [x1, y1] = at(i);
      const [x2, y2] = at(i + 1);
      kit.add(cyl(0.01, 0.01, Math.hypot(x2 - x1, y2 - y1), 6), "#4a5382", { p: [(x1 + x2) / 2, (y1 + y2) / 2, 0.05], r: [0, 0, Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2] });
    }
    const root = new THREE.Group();
    root.add(kit.build());
    const bulbs = ["#ff6b6b", "#ffd43b", "#69db7c", "#4dabf7"].map((color, c) => {
      const lamp = new Kit();
      for (let i = c; i < 9; i += 4) lamp.add(pill(0.045, 0.05), "#ffffff", { p: [at(i)[0], at(i)[1] - 0.08, 0.05] });
      const mesh = lamp.build({ color, emissive: new THREE.Color(color), emissiveIntensity: 0.3 });
      mesh.castShadow = false;
      root.add(mesh);
      return mesh.material as THREE.MeshStandardMaterial;
    });
    return { root, update: (time, night) => bulbs.forEach((m, i) => (m.emissiveIntensity = 0.25 + night * (1.1 + Math.sin(time * 2 + i * 1.6) * 0.6))) };
  },
};
