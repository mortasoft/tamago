import * as THREE from "three";
import { box, cyl, Kit, type Placement, type V3 } from "./kit";

/** La casa por dentro: una habitación abierta por delante, con una ventana de verdad al cielo. */

export const ROOM_SIZE = { x: 2.8, back: -2.3, front: 2.3, height: 3.1 };
export const WINDOW = { w: 1.5, h: 1.25, y: 1.95 };
const { x: X, back: BACK, front: FRONT, height: H } = ROOM_SIZE;
const DEPTH = FRONT - BACK;
const MID = (FRONT + BACK) / 2;

export type Wall = "back" | "left" | "right";
export const WALL_WIDTH: Record<Wall, number> = { back: X * 2, left: DEPTH, right: DEPTH };

/** Coloca algo plano sobre una pared: `u` a lo ancho desde el centro, `v` en altura, `d` separado de ella. */
export function onWall(wall: Wall, u: number, v: number, d = 0, roll = 0): Placement {
  const p: V3 = wall === "back" ? [u, v, BACK + d] : wall === "left" ? [-X + d, v, MID - u] : [X - d, v, MID + u];
  return { p, r: [0, wall === "back" ? 0 : wall === "left" ? Math.PI / 2 : -Math.PI / 2, roll] };
}

/** Pared entera. La del fondo lleva el hueco de la ventana. */
export function wallShape(wall: Wall) {
  const w = WALL_WIDTH[wall] / 2;
  const shape = new THREE.Shape([[-w, 0], [w, 0], [w, H], [-w, H]].map(([x, y]) => new THREE.Vector2(x, y)));
  if (wall === "back") {
    const { w: ww, h, y } = WINDOW;
    shape.holes.push(new THREE.Path([[-ww / 2, y - h / 2], [-ww / 2, y + h / 2], [ww / 2, y + h / 2], [ww / 2, y - h / 2]].map(([a, b]) => new THREE.Vector2(a, b))));
  }
  return new THREE.ShapeGeometry(shape);
}

/** Las paredes solo tienen cara interior: al girar la cámara, la que estorba deja de verse. */
export function paintWalls(kit: Kit, low: string, high: string, d: number) {
  for (const wall of ["back", "left", "right"] as const) kit.add(wallShape(wall), low, { ...onWall(wall, 0, 0, d), top: high });
}

export function flat(kit: Kit) {
  const mesh = kit.build({ roughness: 0.95 });
  mesh.castShadow = false;
  return mesh;
}

export const casa = (group: THREE.Group, kit: Kit) => {
  // Cimientos: la casa flota como una isla más.
  kit.add(box(X * 2 + 0.24, 0.34, DEPTH + 0.24, 0.12), "#a86a3c", { p: [0, -0.2, MID], top: "#e2ab72" });
  const rock = [[0.001, -2.4], [0.5, -2.2], [1.1, -1.7], [1.7, -1.35], [2.2, -0.85], [2.45, -0.3], [0.001, -0.3]];
  kit.add(new THREE.LatheGeometry(rock.map(([x, y]) => new THREE.Vector2(x, y)), 56), "#6d4a86", { p: [0, 0, MID], s: [1.08, 1, 0.9], top: "#a987c4" });

  // Suelo de tablas
  for (let i = 0; i < 8; i += 1) {
    const w = (X * 2) / 8;
    kit.add(box(w - 0.02, 0.05, DEPTH, 0.015), i % 2 ? "#dba56c" : "#d29a60", { p: [-X + w * (i + 0.5), -0.024, MID], top: i % 2 ? "#eebd86" : "#e6b27a" });
  }

  const walls = new Kit();
  paintWalls(walls, "#ffe2c2", "#fff3df", 0);
  for (const wall of ["back", "left", "right"] as const)
    walls.add(new THREE.PlaneGeometry(WALL_WIDTH[wall], 0.2), "#ffffff", onWall(wall, 0, 0.1, 0.03));
  group.add(flat(walls));

  // Ventana: marco, repisa y cortinas
  const { w, h, y } = WINDOW;
  const wood = { top: "#ffffff" };
  [-1, 1].forEach((s) => {
    kit.add(box(0.1, h + 0.2, 0.14, 0.03), "#f4e4cf", { p: [s * (w / 2 + 0.03), y, BACK + 0.03], ...wood });
    kit.add(box(w + 0.16, 0.1, 0.14, 0.03), "#f4e4cf", { p: [0, y + s * (h / 2 + 0.03), BACK + 0.03], ...wood });
  });
  kit.add(box(0.05, h, 0.06, 0.02), "#f4e4cf", { p: [0, y, BACK + 0.02], ...wood });
  kit.add(box(w, 0.05, 0.06, 0.02), "#f4e4cf", { p: [0, y + 0.05, BACK + 0.02], ...wood });
  kit.add(box(w + 0.4, 0.07, 0.26, 0.03), "#f4e4cf", { p: [0, y - h / 2 - 0.08, BACK + 0.1], ...wood });
  kit.add(cyl(0.03, 0.03, w + 0.9, 10), "#c98d52", { p: [0, y + h / 2 + 0.2, BACK + 0.16], r: [0, 0, Math.PI / 2] });

  const curtains = [-1, 1].map((s) => {
    const cloth = new Kit();
    for (let i = 0; i < 4; i += 1) cloth.add(cyl(0.055, 0.075, h + 0.45, 10), i % 2 ? "#ff9db0" : "#ffb3c1", { p: [s * i * 0.09, -(h + 0.45) / 2, 0], top: "#ffd6dd" });
    const mesh = cloth.build({ roughness: 0.95 });
    mesh.position.set(s * (w / 2 + 0.06), y + h / 2 + 0.2, BACK + 0.16);
    group.add(mesh);
    return mesh;
  });
  return (time: number) => curtains.forEach((c, i) => (c.rotation.z = Math.sin(time * 0.9 + i) * 0.012));
};

export const CASA_SKY = {
  day: { top: "#3f97ee", mid: "#8fd0ff", low: "#fdeccd" },
  golden: { top: "#5a55c9", mid: "#ff9a7a", low: "#ffe09a" },
  night: { top: "#0e1140", mid: "#2f2f7c", low: "#6b56a4" },
};
