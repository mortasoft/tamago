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
  /** Pintura de la figura: mitad izquierda de frente, mitad derecha de espaldas. */
  skin: THREE.DataTexture;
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

/** Los reflejos blancos sueltos en la frente eran brillo pintado; aquí el brillo es luz real. */
function findShine(matrix: PixelMatrix, eyeRow: number) {
  const found = new Set<number>();
  const seen = new Set<number>();
  matrix.forEach((row, y0) =>
    [...row].forEach((ch, x0) => {
      if (ch !== "W" || seen.has(y0 * 16 + x0)) return;
      const part: Array<[number, number]> = [];
      const queue: Array<[number, number]> = [[x0, y0]];
      seen.add(y0 * 16 + x0);
      while (queue.length) {
        const [x, y] = queue.pop()!;
        part.push([x, y]);
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]])
          if (matrix[ny]?.[nx] === "W" && !seen.has(ny * 16 + nx)) {
            seen.add(ny * 16 + nx);
            queue.push([nx, ny]);
          }
      }
      const rows = part.map((c) => c[1]);
      const single = Math.max(...rows) === Math.min(...rows);
      if ((single && Math.max(...rows) < eyeRow) || (part.length === 1 && rows[0] <= eyeRow + 1))
        part.forEach(([x, y]) => found.add(y * 16 + x));
    })
  );
  return found;
}

const TEXELS = 9;

/** Convierte los bloques de color en manchas de contorno redondeado; "D" es sombra difuminada. */
function paintSkin(front: string[][], rear: string[][], palette: Record<string, string>) {
  const size = 18 * TEXELS;
  const data = new Uint8Array(size * 2 * size * 4);
  const rgb = Object.fromEntries(
    Object.entries(palette).map(([k, v]) => [k, [1, 3, 5].map((i) => Number.parseInt(v.slice(i, i + 2), 16))])
  );
  const blur = (cells: Float32Array, sigma: number) => {
    // Gaussiana separable de 18×18 celdas a size×size texels.
    const kernel = (t: number) => Math.exp((-t * t) / (2 * sigma * sigma));
    const rows = new Float32Array(18 * size);
    const out = new Float32Array(size * size);
    const weights = Array.from({ length: size }, (_, i) => {
      const c = (i + 0.5) / TEXELS - 0.5;
      const w = Array.from({ length: 18 }, (_, k) => kernel(k - c));
      const sum = w.reduce((a, b) => a + b, 0);
      return w.map((v) => v / sum);
    });
    for (let y = 0; y < 18; y += 1)
      for (let i = 0; i < size; i += 1) {
        let v = 0;
        for (let k = 0; k < 18; k += 1) v += cells[y * 18 + k] * weights[i][k];
        rows[y * size + i] = v;
      }
    for (let j = 0; j < size; j += 1)
      for (let i = 0; i < size; i += 1) {
        let v = 0;
        for (let k = 0; k < 18; k += 1) v += rows[k * size + i] * weights[j][k];
        out[j * size + i] = v;
      }
    return out;
  };
  [front, rear].forEach((paint, side) => {
    const base = paint.map((r) => r.map((ch) => (ch === "D" && rgb.B ? "B" : ch || "B")));
    const cell = (grid: string[][], x: number, y: number) =>
      grid[THREE.MathUtils.clamp(y - 1, 0, grid.length - 1)][THREE.MathUtils.clamp(x - 1, 0, 15)];
    const keys = [...new Set(base.flat())].filter((k) => rgb[k]);
    const mask = (grid: string[][], key: string) => {
      const m = new Float32Array(18 * 18);
      for (let y = 0; y < 18; y += 1) for (let x = 0; x < 18; x += 1) m[y * 18 + x] = cell(grid, x, y) === key ? 1 : 0;
      return m;
    };
    const layers = keys.map((k) => ({ color: rgb[k], w: blur(mask(base, k), 0.55) }));
    const shade = rgb.D && rgb.B ? blur(mask(paint, "D"), 0.8) : null;
    for (let p = 0; p < size * size; p += 1) {
      let total = 0;
      const c = [0, 0, 0];
      for (const l of layers) {
        const w = l.w[p] ** 9 + 1e-12;
        total += w;
        for (let k = 0; k < 3; k += 1) c[k] += l.color[k] * w;
      }
      const d = shade ? shade[p] * 0.8 : 0;
      const o = (Math.floor(p / size) * size * 2 + side * size + (p % size)) * 4;
      for (let k = 0; k < 3; k += 1) data[o + k] = (c[k] / total) * (1 - d) + (d ? rgb.D[k] * d : 0);
      data[o + 3] = 255;
    }
  });
  const texture = new THREE.DataTexture(data, size * 2, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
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
  for (let pass = 0; pass < S; pass += 1) {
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
  const ISO = 0.46;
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
  for (let k = 0; k < u.length; k += 1) if (mask[k] <= ISO) u[k] = (mask[k] - ISO) * 4;
  for (let pass = 0; pass < 3; pass += 1) {
    const prev = u.slice();
    for (let j = 1; j < G - 1; j += 1)
      for (let i = 1; i < G - 1; i += 1) {
        const k = j * G + i;
        u[k] = (prev[k] * 2 + prev[k - 1] + prev[k + 1] + prev[k - G] + prev[k + G]) / 6;
      }
  }
  for (let k = 0; k < u.length; k += 1) {
    maxU = Math.max(maxU, u[k]);
  }
  // Perfil más lleno: de lado se ve redonda, no como una lenteja.
  for (let k = 0; k < u.length; k += 1) if (u[k] > 0) u[k] = maxU * (u[k] / maxU) ** 0.78;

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

  // Eje de simetría de la silueta: muchos sprites tienen la cara un píxel desviada.
  const widest = matrix.reduce(
    (best, row) => {
      const from = row.search(/[^.]/);
      const to = row.length - [...row].reverse().join("").search(/[^.]/);
      return from >= 0 && to - from > best.width ? { width: to - from, axis: (from + to) / 2 } : best;
    },
    { width: 0, axis: 8 }
  );
  const { axis } = widest;

  // Rostro
  const eyePixels: Array<[number, number]> = [];
  matrix.forEach((row, y) => [...row].forEach((ch, x) => ch === "E" && eyePixels.push([x + 0.5, y + 0.5])));
  const eyes: FaceAnchor[] = [];
  let mouth: FaceAnchor | null = null;
  let beak: Figure["beak"] = null;
  let beakArea: ((x: number, y: number) => boolean) | null = null;
  if (eyePixels.length) {
    const cx = axis;
    const cy = eyePixels.reduce((s, e) => s + e[1], 0) / eyePixels.length;
    const xs = eyePixels.map((e) => e[0]);
    const spread = (Math.max(...xs) - Math.min(...xs)) / 2;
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

  const eyeRow = eyePixels.length ? Math.min(...eyePixels.map((e) => e[1])) - 0.5 : -1;
  const shine = findShine(matrix, eyeRow);
  const isBeak = (x: number, y: number, ch: string) => Boolean(beakArea && ch === beakKey && beakArea(x, y));
  const skip = (x: number, y: number, ch: string) =>
    ch === "O" || ch === "E" || shine.has(y * 16 + x) || isBeak(x, y, ch);
  const front = paintMap(matrix, skip);
  if (eyePixels.length)
    front.forEach((row) => {
      for (let x = 0; x < 16; x += 1) {
        const other = Math.round(axis * 2 - 1 - x);
        if (other >= 0 && other < 16 && row[x] === "B" && "WPCA".includes(row[other] || "-")) row[x] = row[other];
      }
    });
  const skin = paintSkin(
    front,
    paintMap(matrix, (x, y, ch) => skip(x, y, ch) || (ch !== "B" && Boolean(palette.B) && sampleU(x + 0.5, y + 0.5) > 6)),
    palette
  );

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
  const uv: number[] = [];
  const back: number[] = [];
  const tri: number[] = [];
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
        uv.push((px + 1) / 18, (py + 1) / 18);
        back.push(THREE.MathUtils.smoothstep(-pz, -0.4, 0.8));
      }
  const vert = (i: number, j: number, k: number) => (i < 0 || j < 0 || k < 0 ? -1 : index[at(i, j, k)]);
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) tri.push(a, c, b, a, d, c);
    else tri.push(a, b, c, a, c, d);
  };
  for (let k = 0; k < D - 1; k += 1)
    for (let j = 0; j < G - 1; j += 1)
      for (let i = 0; i < G - 1; i += 1) {
        const inside = field(i, j, k) > 0;
        if (inside !== field(i + 1, j, k) > 0)
          quad(vert(i, j - 1, k - 1), vert(i, j, k - 1), vert(i, j, k), vert(i, j - 1, k), inside);
        if (inside !== field(i, j + 1, k) > 0)
          quad(vert(i - 1, j, k - 1), vert(i - 1, j, k), vert(i, j, k), vert(i, j, k - 1), inside);
        if (inside !== field(i, j, k + 1) > 0)
          quad(vert(i - 1, j - 1, k), vert(i, j - 1, k), vert(i, j, k), vert(i - 1, j, k), inside);
      }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("aBack", new THREE.Float32BufferAttribute(back, 1));
  geometry.setIndex(tri);
  geometry.computeVertexNormals();
  return {
    geometry,
    height: (bottom - top) * UNIT,
    eyes,
    mouth,
    beak,
    bodyColor: palette.B ?? palette.W ?? "#ffffff",
    skin,
  };
}
