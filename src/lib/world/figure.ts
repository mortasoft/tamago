import * as THREE from "three";
import type { PixelMatrix } from "@/lib/game/sprites";

/** Tamaño en el mundo de un píxel del sprite original. */
export const UNIT = 0.15;
const DEPTH = 0.82;

export interface FaceAnchor {
  position: THREE.Vector3;
  normal: THREE.Vector3;
}

export interface Figure {
  geometry: THREE.BufferGeometry;
  height: number;
  eyes: FaceAnchor[];
  mouth: FaceAnchor | null;
  beak: { anchor: FaceAnchor; color: string } | null;
  bodyColor: string;
}

interface Options {
  /** Muestras por píxel: más alto, más suave. */
  detail?: number;
  beakKey?: string;
}

/** Quita el contorno y los ojos: cada hueco toma el color vecino más cercano. */
function paintMap(matrix: PixelMatrix, skip: (x: number, y: number, ch: string) => boolean) {
  const grid = matrix.map((row) =>
    Array.from({ length: 16 }, (_, x) => row[x] ?? ".")
  );
  const out = grid.map((row, y) => row.map((ch, x) => (ch === "." || skip(x, y, ch) ? "" : ch)));
  for (let pass = 0; pass < 20; pass += 1) {
    const prev = out.map((r) => [...r]);
    let changed = false;
    for (let y = 0; y < out.length; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        if (prev[y][x]) continue;
        const near = [
          prev[y + 1]?.[x], prev[y - 1]?.[x], prev[y][x - 1], prev[y][x + 1],
          prev[y + 1]?.[x - 1], prev[y + 1]?.[x + 1], prev[y - 1]?.[x - 1], prev[y - 1]?.[x + 1],
        ].filter(Boolean) as string[];
        if (near.length) {
          out[y][x] = near.includes("B") ? "B" : near[0];
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return out;
}

/**
 * Infla un sprite de 16×16 hasta convertirlo en una figura 3D suave.
 * El grosor sale de resolver ∇²u = -4 dentro de la silueta: un disco da una
 * esfera y una tira fina (orejas, patas) da un cilindro.
 */
export function buildFigure(
  matrix: PixelMatrix,
  palette: Record<string, string>,
  { detail = 3, beakKey }: Options = {}
): Figure {
  const S = detail;
  const G = 18 * S + 1;
  const solid = (x: number, y: number) => {
    const ch = matrix[y]?.[x];
    return ch && ch !== "." ? 1 : 0;
  };
  let bottom = 0;
  let top = 15;
  matrix.forEach((row, y) => {
    if (/[^.]/.test(row)) {
      bottom = Math.max(bottom, y + 1);
      top = Math.min(top, y);
    }
  });

  // Silueta suavizada
  let mask = new Float32Array(G * G);
  for (let j = 0; j < G; j += 1) {
    for (let i = 0; i < G; i += 1) {
      const fx = i / S - 1.5;
      const fy = j / S - 1.5;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      mask[j * G + i] =
        (solid(x0, y0) * (1 - tx) + solid(x0 + 1, y0) * tx) * (1 - ty) +
        (solid(x0, y0 + 1) * (1 - tx) + solid(x0 + 1, y0 + 1) * tx) * ty;
    }
  }
  for (let pass = 0; pass < S - 1; pass += 1) {
    const next = mask.slice();
    for (let j = 1; j < G - 1; j += 1)
      for (let i = 1; i < G - 1; i += 1) {
        const k = j * G + i;
        next[k] =
          (mask[k] * 4 + (mask[k - 1] + mask[k + 1] + mask[k - G] + mask[k + G]) * 2 +
            mask[k - G - 1] + mask[k - G + 1] + mask[k + G - 1] + mask[k + G + 1]) / 16;
      }
    mask = next;
  }

  // Grosor
  const ISO = 0.5;
  const u = new Float32Array(G * G);
  const h2 = 4 / (S * S);
  for (let it = 0; it < 110; it += 1) {
    for (let j = 1; j < G - 1; j += 1)
      for (let i = 1; i < G - 1; i += 1) {
        const k = j * G + i;
        if (mask[k] <= ISO) continue;
        const target = (Math.max(0, u[k - 1]) + Math.max(0, u[k + 1]) + Math.max(0, u[k - G]) + Math.max(0, u[k + G]) + h2) / 4;
        u[k] += (target - u[k]) * 1.75;
      }
  }
  let maxU = 0;
  for (let k = 0; k < u.length; k += 1) {
    if (mask[k] <= ISO) u[k] = (mask[k] - ISO) * 3;
    maxU = Math.max(maxU, u[k]);
  }

  const sampleU = (px: number, py: number) => {
    const fx = THREE.MathUtils.clamp((px + 1) * S, 0, G - 1.001);
    const fy = THREE.MathUtils.clamp((py + 1) * S, 0, G - 1.001);
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const tx = fx - i;
    const ty = fy - j;
    const k = j * G + i;
    return (u[k] * (1 - tx) + u[k + 1] * tx) * (1 - ty) + (u[k + G] * (1 - tx) + u[k + G + 1] * tx) * ty;
  };
  const toWorld = (px: number, py: number, pz: number) =>
    new THREE.Vector3((px - 8) * UNIT, (bottom - py) * UNIT, pz * UNIT * DEPTH);
  const anchor = (px: number, py: number): FaceAnchor => {
    const e = 0.5;
    const z = Math.sqrt(Math.max(0.05, sampleU(px, py)));
    const normal = new THREE.Vector3(
      (sampleU(px - e, py) - sampleU(px + e, py)) / (2 * e),
      (sampleU(px, py + e) - sampleU(px, py - e)) / (2 * e),
      (2 * z) / DEPTH
    ).normalize();
    return { position: toWorld(px, py, z), normal };
  };

  // Rostro
  const eyePixels: Array<[number, number]> = [];
  matrix.forEach((row, y) => [...row].forEach((ch, x) => ch === "E" && eyePixels.push([x + 0.5, y + 0.5])));
  const eyes: FaceAnchor[] = [];
  let mouth: FaceAnchor | null = null;
  let beak: Figure["beak"] = null;
  let beakArea: ((x: number, y: number) => boolean) | null = null;
  if (eyePixels.length) {
    const cx = eyePixels.reduce((s, e) => s + e[0], 0) / eyePixels.length;
    const cy = eyePixels.reduce((s, e) => s + e[1], 0) / eyePixels.length;
    const spread = Math.max(...eyePixels.map((e) => Math.abs(e[0] - cx)));
    if (spread < 1) {
      eyes.push(anchor(cx, cy));
    } else {
      const half = THREE.MathUtils.clamp(spread, 1.7, 3.3);
      eyes.push(anchor(cx - half, cy), anchor(cx + half, cy));
    }
    mouth = anchor(cx, cy + 1.75);
    if (beakKey && palette[beakKey]) {
      beakArea = (x, y) => Math.abs(x + 0.5 - cx) < 3 && y + 0.5 > cy - 1 && y + 0.5 < cy + 4;
      beak = { anchor: anchor(cx, cy + 1.3), color: palette[beakKey] };
    }
  }

  const paint = paintMap(matrix, (x, y, ch) =>
    ch === "O" || ch === "E" || Boolean(beakArea && ch === beakKey && beakArea(x, y))
  );
  const linear = Object.fromEntries(
    Object.entries(palette).map(([k, v]) => [k, new THREE.Color(v)])
  );
  const fallback = linear.B ?? linear.W ?? new THREE.Color("#ffffff");
  const colorAt = (px: number, py: number, back: boolean, out: THREE.Color) => {
    const fx = px - 0.5;
    const fy = py - 0.5;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = THREE.MathUtils.smoothstep(fx - x0, 0.3, 0.7);
    const ty = THREE.MathUtils.smoothstep(fy - y0, 0.3, 0.7);
    out.setRGB(0, 0, 0);
    for (let c = 0; c < 4; c += 1) {
      const x = THREE.MathUtils.clamp(x0 + (c & 1), 0, 15);
      const y = THREE.MathUtils.clamp(y0 + (c >> 1), 0, 15);
      const w = (c & 1 ? tx : 1 - tx) * (c >> 1 ? ty : 1 - ty);
      let key = paint[y]?.[x] || "B";
      // Mofletes y barriga solo por delante.
      if (back && linear.B && sampleU(x + 0.5, y + 0.5) > 6) key = "B";
      const col = linear[key] ?? fallback;
      out.r += col.r * w;
      out.g += col.g * w;
      out.b += col.b * w;
    }
  };

  // Surface nets sobre f = u(x, y) - z²
  const halfZ = Math.ceil((Math.sqrt(maxU) + 0.6) * S);
  const D = halfZ * 2 + 1;
  const field = (i: number, j: number, k: number) => {
    const z = (k - halfZ) / S;
    return u[j * G + i] - z * z;
  };
  const index = new Int32Array(G * G * D).fill(-1);
  const at = (i: number, j: number, k: number) => (k * G + j) * G + i;
  const pos: number[] = [];
  const col: number[] = [];
  const tri: number[] = [];
  const tint = new THREE.Color();
  const v = new Float32Array(8);
  for (let k = 0; k < D - 1; k += 1)
    for (let j = 0; j < G - 1; j += 1)
      for (let i = 0; i < G - 1; i += 1) {
        let bits = 0;
        for (let c = 0; c < 8; c += 1) {
          v[c] = field(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2));
          if (v[c] > 0) bits |= 1 << c;
        }
        if (bits === 0 || bits === 255) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (let a = 0; a < 8; a += 1)
          for (let axis = 0; axis < 3; axis += 1) {
            const b = a | (1 << axis);
            if (b === a || v[a] > 0 === v[b] > 0) continue;
            const t = v[a] / (v[a] - v[b]);
            sx += (a & 1) + (axis === 0 ? t : 0);
            sy += ((a >> 1) & 1) + (axis === 1 ? t : 0);
            sz += (a >> 2) + (axis === 2 ? t : 0);
            n += 1;
          }
        const px = (i + sx / n) / S - 1;
        const py = (j + sy / n) / S - 1;
        const pz = (k + sz / n - halfZ) / S;
        index[at(i, j, k)] = pos.length / 3;
        const w = toWorld(px, py, pz);
        pos.push(w.x, w.y, w.z);
        colorAt(px, py, pz < 0, tint);
        col.push(tint.r, tint.g, tint.b);
      }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) tri.push(a, c, b, a, d, c);
    else tri.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < D - 1; k += 1)
    for (let j = 1; j < G - 1; j += 1)
      for (let i = 1; i < G - 1; i += 1) {
        const inside = field(i, j, k) > 0;
        if (inside !== field(i + 1, j, k) > 0)
          quad(index[at(i, j - 1, k - 1)], index[at(i, j, k - 1)], index[at(i, j, k)], index[at(i, j - 1, k)], inside);
        if (inside !== field(i, j + 1, k) > 0)
          quad(index[at(i - 1, j, k - 1)], index[at(i - 1, j, k)], index[at(i, j, k)], index[at(i, j, k - 1)], inside);
        if (inside !== field(i, j, k + 1) > 0)
          quad(index[at(i - 1, j - 1, k)], index[at(i, j - 1, k)], index[at(i, j, k)], index[at(i - 1, j, k)], inside);
      }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geometry.setIndex(tri);
  geometry.computeVertexNormals();
  return {
    geometry,
    height: (bottom - top) * UNIT,
    eyes,
    mouth,
    beak,
    bodyColor: palette.B ?? palette.W ?? "#ffffff",
  };
}
