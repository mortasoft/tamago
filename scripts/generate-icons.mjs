import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function hexToRgba(hex) {
  const clean = hex.replace("#", "");
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
    255,
  ];
}

const EGG_GRID = [
  "................",
  "......OOOO......",
  "....OOWWWWOO....",
  "...OWWPPWWWWOO..",
  "..OWWWPPWWYYWWO.",
  "..OWWWWWWWYYWWO.",
  ".OWWWBWWWWWWWWWO",
  ".OWWBBBWWWPWWWWO",
  ".OWWWBWWWWWWWWWO",
  ".OWWWWWWWWWWSSWO",
  "..OWWYYWWWWSSWO.",
  "..OWWYYWWWSSWWO.",
  "...OOWWWSSSSOO..",
  "....OOSSSSOO....",
  "......OOOO......",
  "................",
];

const PALETTE = {
  O: hexToRgba("#1f2438"),
  W: hexToRgba("#fff8ee"),
  S: hexToRgba("#efe0cc"),
  P: hexToRgba("#ff7fa8"),
  B: hexToRgba("#7bdff2"),
  Y: hexToRgba("#ffd166"),
};

function generatePng(size) {
  const rowSize = 1 + size * 4;
  const raw = Buffer.alloc(rowSize * size);

  const bgTop = hexToRgba("#ffb6d2");
  const bgBottom = hexToRgba("#ff72a9");

  for (let y = 0; y < size; y += 1) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0; // filter none
    const t = y / Math.max(1, size - 1);
    const bgR = Math.round(bgTop[0] * (1 - t) + bgBottom[0] * t);
    const bgG = Math.round(bgTop[1] * (1 - t) + bgBottom[1] * t);
    const bgB = Math.round(bgTop[2] * (1 - t) + bgBottom[2] * t);

    for (let x = 0; x < size; x += 1) {
      const px = rowStart + 1 + x * 4;
      // Draw rounded egg sprite centered with padding
      const pad = Math.floor(size * 0.14);
      const inner = size - pad * 2;
      let color = [bgR, bgG, bgB, 255];

      if (x >= pad && x < pad + inner && y >= pad && y < pad + inner) {
        const gx = Math.min(15, Math.floor(((x - pad) / inner) * 16));
        const gy = Math.min(15, Math.floor(((y - pad) / inner) * 16));
        const ch = EGG_GRID[gy][gx];
        if (ch !== "." && PALETTE[ch]) {
          color = PALETTE[ch];
        }
      }

      raw[px] = color[0];
      raw[px + 1] = color[1];
      raw[px + 2] = color[2];
      raw[px + 3] = color[3];
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlib.deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

const outDir = path.resolve(process.cwd(), "public/icons");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "icon-192.png"), generatePng(192));
fs.writeFileSync(path.join(outDir, "icon-512.png"), generatePng(512));
fs.writeFileSync(path.join(outDir, "apple-touch-icon.png"), generatePng(180));
console.log("[icons] Iconos PNG generados en public/icons/");
