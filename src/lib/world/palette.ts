import * as THREE from "three";
import type { PaletteId } from "@/lib/game/personality";

type Shift = (hsl: { h: number; s: number; l: number }) => void;

/** Cada color raro conserva las luces y sombras del dibujo original. */
const SHIFTS: Partial<Record<PaletteId, Shift>> = {
  dorado: (c) => {
    c.h = 0.085 + c.l * 0.055;
    c.s = Math.max(0.78, c.s);
    c.l = Math.min(0.9, c.l * 0.92 + 0.02);
  },
  hielo: (c) => {
    c.h = 0.56 - (c.l - 0.5) * 0.05;
    c.s = Math.max(0.55, c.s * 0.8);
    c.l = Math.min(0.96, 0.24 + c.l * 0.74);
  },
  sombra: (c) => {
    c.h = 0.71 + (c.l - 0.5) * 0.08;
    c.s = Math.max(0.36, c.s * 0.6);
    c.l = c.l * 0.62 + 0.06;
  },
  rosa: (c) => {
    c.h = 0.92 + (c.l - 0.5) * 0.06;
    c.s = Math.max(0.7, c.s);
    c.l = Math.min(0.95, 0.16 + c.l * 0.8);
  },
};

const HSL = { h: 0, s: 0, l: 0 };

export function tint(color: THREE.Color, palette: PaletteId): THREE.Color {
  const shift = SHIFTS[palette];
  if (!shift) return color;
  color.getHSL(HSL, THREE.SRGBColorSpace);
  shift(HSL);
  return color.setHSL(((HSL.h % 1) + 1) % 1, HSL.s, HSL.l, THREE.SRGBColorSpace);
}

/** Recolorea una figura pintada por vértices, sin tocar lo que lleve en la cabeza. */
export function tintTree(root: THREE.Object3D, palette: PaletteId, skip?: THREE.Object3D) {
  if (palette === "normal") return;
  const c = new THREE.Color();
  const walk = (node: THREE.Object3D) => {
    if (node === skip) return;
    if (node instanceof THREE.Mesh) {
      const color = node.geometry.getAttribute("color");
      if (color)
        for (let i = 0; i < color.count; i += 1) {
          tint(c.fromBufferAttribute(color, i), palette);
          color.setXYZ(i, c.r, c.g, c.b);
        }
    }
    node.children.forEach(walk);
  };
  walk(root);
}
