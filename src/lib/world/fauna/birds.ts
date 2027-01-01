import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, Sculpt, V3 } from "../sculpt";
import {
  birdFoot,
  birdWingArm,
  blush,
  both,
  featherWings,
  furCoat,
  latheFur,
  mix,
  plumeFeather,
  ramp,
  scarfWrap,
  smooth,
} from "./kit";

/** Aves: siluetas plumadas, picos animados, crestas, abanicos y alas en capas. */

// ── Pollito (baby): cascarón roto + plumón dorado ─────────

function pollito(s: Sculpt): Figure {
  const host: Host = { p: [0, 0.72, 0.02], r: [0.46, 0.44, 0.43] };
  const shell = (t: number, a: number) =>
    new THREE.Color(Math.sin(a * 4) * Math.sin(t * 7) > 0.68 ? "#ffcf70" : "#fff9ec");
  s.pivot("head", [0, 0.34, 0]);
  s.lathe(
    "body",
    latheFur("#ffe066", "#f0a500", "#fff7c9", 0.56),
    [
      [0.36, 0.56],
      [0.44, 0.42],
      [0.42, 0.24],
      [0.24, 0.14],
      [0.02, 0.12],
    ],
    { steps: 24, seg: 36 }
  );
  // Cascarón roto de pantaloncito
  s.lathe(
    "body",
    shell,
    [
      [0.43, 0.36],
      [0.46, 0.26],
      [0.38, 0.16],
      [0.14, 0.12],
    ],
    {
      drop: (t, a) => (Math.abs(((a / (Math.PI * 2)) * 8) % 1 - 0.5) * 2 - 0.5) * 0.11 * (1 - smooth(t, 0, 0.25)),
      seg: 64,
    }
  );
  s.blob("head", "#ffe066", host.p, host.r, { taper: -0.06 });
  blush(s, host, "#ff9d8a", 0.76, -0.2);
  // Copetito de tres plumas
  for (let i = -1; i <= 1; i += 1) {
    s.sweep(
      "hat",
      (t) => mix("#ffe066", "#ff9f43", t),
      [
        [i * 0.04, 1.12, 0.04],
        [i * 0.11, 1.24, 0.02],
        [i * 0.15, 1.32, -0.04],
      ],
      (t) => 0.048 * (1 - t * 0.65),
      { steps: 14, seg: 10 }
    );
  }
  both((side, tag) => {
    birdFoot(s, `leg${tag}`, "#ff922b", "#f5b82e", [side * 0.18, 0.18, 0.02], 0.095, "bird");
    s.pivot(`arm${tag}`, [side * 0.38, 0.54, 0.02]);
    s.blob(`arm${tag}`, "#f9c73e", [side * 0.48, 0.48, 0.02], [0.09, 0.15, 0.14], {
      rot: [0.1, 0, side * 0.55],
      taper: -0.35,
    });
  });
  s.pivot("tail", [0, 0.4, -0.38]);
  s.blob("tail", "#ffd43b", [0, 0.46, -0.45], [0.11, 0.14, 0.08], { rot: [-0.65, 0, 0], taper: 0.65 });
  return {
    head: host,
    body: { p: [0, 0.36, 0], r: [0.46, 0.28, 0.42] },
    eyes: [0.48, 0.05],
    mouth: [0, 0.62, 0.42],
    beak: [0, 0.66, 0.44],
    crown: [0, 1.18, 0.02],
  };
}

// ── Patito (child): gorrita y pañuelo marinero ────────────

function pato(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.04, 0.04], r: [0.46, 0.42, 0.44] };
  s.pivot("head", [0, 0.68, 0.02]);
  s.sweep(
    "body",
    furCoat("#ffd93b", "#f0a500", "#fff5c2", 0.54),
    [
      [0, 0.26, -0.06],
      [0, 0.46, 0],
      [0, 0.68, 0.02],
      [0, 0.84, 0.03],
    ],
    (t) => 0.36 + Math.sin(t * Math.PI * 0.86) * 0.11 - t * 0.14,
    { steps: 28, seg: 28 }
  );
  s.blob("head", "#ffd93b", host.p, host.r, { taper: 0.04 });
  blush(s, host, "#ff9d8a", 0.78, -0.18);
  scarfWrap(s, "body", "#3b82f6", "#ffffff", 0.74, 0.32, 1);
  // Gorrita marinera ladeada en `hat`
  s.solid("hat", "#ffffff", new THREE.CylinderGeometry(0.32, 0.29, 0.11, 28), [0.06, 1.46, 0.02], [0.08, 0, -0.16]);
  s.solid("hat", "#2563eb", new THREE.TorusGeometry(0.285, 0.032, 10, 32), [0.06, 1.42, 0.02], [Math.PI / 2 + 0.08, 0, -0.16]);
  s.blob("hat", "#2563eb", [0.06, 1.54, 0.02], [0.055, 0.045, 0.055]);
  birdWingArm(s, [0.36, 0.64, -0.02], 0.92, { covert: "#ffd93b", mid: "#f5b82e", tip: "#fff3b8" }, 0.42);
  both((side, tag) => {
    birdFoot(s, `leg${tag}`, "#ff7a2f", "#f2b01e", [side * 0.19, 0.26, 0.02], 0.115, "web");
  });
  s.pivot("tail", [0, 0.42, -0.34]);
  for (const a of [-0.36, 0, 0.36]) {
    plumeFeather(s, "tail", "#ffd93b", "#f2b01e", [a * 0.1, 0.42, -0.34], a < 0 ? -1 : 1, [-0.55, 0, 1.57 - a], 0.3, 0.08);
  }
  return {
    head: host,
    body: { p: [0, 0.5, 0], r: [0.46, 0.34, 0.4] },
    eyes: [0.5, 0.08],
    mouth: [0, 0.92, 0.45],
    beak: [0, 0.96, 0.46],
    crown: [0, 1.48, 0.04],
  };
}

// ── Polluelo (child): cresta rebelde y plumas moteadas ────

function polluelo(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.06, 0.02], r: [0.45, 0.44, 0.42] };
  s.pivot("head", [0, 0.7, 0.02]);
  s.sweep(
    "body",
    furCoat("#f0ab66", "#c45f1c", "#fff0dc", 0.55),
    [
      [0, 0.28, -0.04],
      [0, 0.52, 0],
      [0, 0.76, 0.02],
    ],
    (t) => 0.34 + Math.sin(t * Math.PI) * 0.08 - t * 0.1,
    { steps: 24, seg: 26 }
  );
  // Manchas de plumaje en pecho
  for (const [x, y] of [[-0.12, 0.58], [0.12, 0.56], [0, 0.46], [-0.14, 0.42], [0.14, 0.42]]) {
    s.blob("body", "#c45f1c", [x, y, 0.36], [0.055, 0.042, 0.025], { rot: [0, 0, x * 2], detail: 7 });
  }
  s.blob("head", "#f0ab66", host.p, host.r, { taper: 0.06 });
  blush(s, host, "#ff8787", 0.74, -0.2);
  both((side) => {
    s.patch("head", "#a84c14", host, [side * 0.48, 0.38], [0.22, 0.06], { roll: side * 0.28, lift: 0.04 });
    s.patch("head", "#c96a22", host, [side * 0.92, 0.24], [0.16, 0.12], { lift: 0.015 });
  });
  // Cresta despeinada de 5 plumas en `hat`
  for (let i = 0; i < 5; i += 1) {
    const a = (i - 2) * 0.36;
    plumeFeather(
      s,
      "hat",
      i % 2 ? "#f0ab66" : "#c96a22",
      "#8c3b0e",
      [Math.sin(a) * 0.08, 1.44, 0.02 - Math.abs(a) * 0.06],
      a < 0 ? -1 : 1,
      [0.2, 0, 1.4 - a * 0.9],
      0.34 - Math.abs(i - 2) * 0.04,
      0.075
    );
  }
  birdWingArm(s, [0.34, 0.68, 0], 0.96, { covert: "#f0ab66", mid: "#d97724", tip: "#8c3b0e" }, 0.52);
  both((side, tag) => {
    birdFoot(s, `leg${tag}`, "#f2801e", "#c96a22", [side * 0.18, 0.28, 0], 0.11, "bird");
  });
  s.pivot("tail", [0, 0.42, -0.34]);
  for (let i = -1; i <= 1; i += 1) {
    plumeFeather(s, "tail", "#c96a22", "#8c3b0e", [i * 0.06, 0.42, -0.34], i < 0 ? -1 : 1, [-0.5, 0, 1.55 - i * 0.32], 0.34, 0.075);
  }
  return {
    head: host,
    body: { p: [0, 0.5, 0], r: [0.42, 0.34, 0.38] },
    eyes: [0.48, 0.06],
    mouth: [0, 0.95, 0.42],
    beak: [0, 0.99, 0.43],
    crown: [0, 1.52, 0.02],
  };
}

// ── Halcón (teen): vuelo ágil, alas de plumas, pico curvo ─

function halcon(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.38, 0.06], r: [0.4, 0.38, 0.42] };
  s.pivot("head", [0, 1.0, 0.04]);
  s.sweep(
    "body",
    furCoat("#8f6b48", "#4d3019", "#f7ead6", 0.48),
    [
      [0, 0.46, -0.1],
      [0, 0.72, -0.02],
      [0, 0.98, 0.04],
      [0, 1.18, 0.06],
    ],
    (t) => 0.28 + Math.sin(t * Math.PI * 0.85) * 0.12 - t * 0.09,
    { steps: 32, seg: 28 }
  );
  // Rayas oscuras en el pecho
  for (let r = 0; r < 3; r += 1) {
    for (let i = -1; i <= 1; i += 1) {
      s.patch("body", "#6b4423", { p: [0, 0.76, -0.02], r: [0.38, 0.4, 0.34] }, [i * 0.32, 0.26 - r * 0.28], [0.045, 0.11], { lift: 0.045, point: 0.7, roll: Math.PI });
    }
  }
  s.blob("head", "#8f6b48", host.p, host.r, { taper: 0.08 });
  both((side) => {
    s.patch("head", "#f7ead6", host, [side * 0.48, -0.22], [0.44, 0.4], { lift: 0.008 });
    // Cejas de cazador y rayas malares
    s.patch("head", "#4a2e18", host, [side * 0.46, 0.38], [0.3, 0.07], { roll: side * 0.32, lift: 0.045 });
    s.patch("head", "#4a2e18", host, [side * 0.68, -0.34], [0.065, 0.24], { point: 0.65, roll: Math.PI, lift: 0.02 });
  });
  // Cresta aerodinámica hacia atrás
  for (let i = 0; i < 3; i += 1) {
    plumeFeather(s, "hat", "#54351f", "#2f1b0d", [0, 1.72 - i * 0.05, -0.06 - i * 0.08], 1, [-0.15, -Math.PI / 2, 0.35 - i * 0.12], 0.36 - i * 0.04, 0.075);
  }
  // Alas reales articuladas (`wingL/R` + `tipL/R`) para volar
  featherWings(s, [0.22, 0.94, -0.2], 0.92, { covert: "#8f6b48", mid: "#6e4c2e", tip: "#3d2412" });
  // Brazos-ala recogidos para cumplir invariante de etapa y animar gestos
  birdWingArm(s, [0.32, 0.88, 0.06], 0.85, { covert: "#8f6b48", mid: "#6e4c2e", tip: "#3d2412" }, 0.38);
  both((side, tag) => {
    birdFoot(s, `leg${tag}`, "#ffc23d", "#8f6b48", [side * 0.18, 0.42, -0.02], 0.115, "talon");
  });
  // Cola bifurcada anillada
  s.pivot("tail", [0, 0.5, -0.26]).pivot("flow", [0, 0.44, -0.58]);
  for (const a of [-0.34, 0, 0.34]) {
    plumeFeather(s, "tail", "#755233", "#3d2412", [a * 0.1, 0.5, -0.28], a < 0 ? -1 : 1, [-0.65, -Math.PI / 2 + a * 0.6, 0], 0.42, 0.085);
  }
  for (const a of [-0.42, 0.42]) {
    plumeFeather(s, "flow", "#54351f", "#f7ead6", [a * 0.18, 0.44, -0.58], a < 0 ? -1 : 1, [-0.55, -Math.PI / 2 + a * 0.7, 0], 0.34, 0.08);
  }
  return {
    head: host,
    body: { p: [0, 0.76, -0.02], r: [0.38, 0.42, 0.36] },
    eyes: [0.5, 0.08],
    mouth: [0, 1.24, 0.44],
    beak: [0, 1.3, 0.46],
    crown: [0, 1.78, 0.04],
  };
}

// ── Gallina (teen): silueta pera, cresta y cola de corral ─

function gallina(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.34, 0.06], r: [0.42, 0.4, 0.42] };
  s.pivot("head", [0, 0.98, 0.04]);
  s.lathe(
    "body",
    latheFur("#fffaf0", "#e3d2ae", "#ffffff", 0.5),
    [
      [0.24, 1.04],
      [0.42, 0.84],
      [0.54, 0.56],
      [0.46, 0.34],
      [0.22, 0.28],
      [0.04, 0.28],
    ],
    { steps: 28, seg: 40 }
  );
  // Gola de plumas en el cuello
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    s.blob("body", i % 2 ? "#f2e5c9" : "#fffaf0", [Math.sin(a) * 0.3, 0.96, Math.cos(a) * 0.3], [0.11, 0.14, 0.055], { rot: [0.4 * Math.cos(a), a, 0], taper: -0.45 });
  }
  // Lacito rojo en el pecho
  both((side) => s.blob("body", "#f0445c", [side * 0.09, 0.84, 0.42], [0.095, 0.07, 0.036], { rot: [0, 0, side * 0.35] }));
  s.blob("body", "#ffd166", [0, 0.84, 0.45], [0.042, 0.042, 0.03]);

  s.blob("head", "#fffaf0", host.p, host.r);
  blush(s, host, "#ff9ebb", 0.72, -0.2);
  // Cresta rubí + barbillas
  for (let i = 0; i < 4; i += 1) {
    s.blob("hat", "#f0445c", [0, 1.78 + [0.0, 0.07, 0.05, -0.01][i], 0.22 - i * 0.12], [0.055, [0.1, 0.15, 0.13, 0.09][i], 0.085]);
  }
  both((side) => s.blob("head", "#f0445c", [side * 0.06, 1.12, 0.42], [0.046, 0.1, 0.042], { taper: 0.45 }));
  birdWingArm(s, [0.46, 0.78, 0.02], 0.98, { covert: "#fffaf0", mid: "#eadbb9", tip: "#c9b38c" }, 0.36);
  both((side, tag) => {
    birdFoot(s, `leg${tag}`, "#ff9f43", "#fff3da", [side * 0.22, 0.32, 0.04], 0.12, "bird");
  });
  s.pivot("tail", [0, 0.62, -0.44]);
  for (let i = -2; i <= 2; i += 1) {
    plumeFeather(s, "tail", Math.abs(i) === 2 ? "#e3d2ae" : "#fffaf0", "#c9b38c", [i * 0.08, 0.68, -0.44], i < 0 ? -1 : 1, [-0.35, -Math.PI / 2 + i * 0.28, 0.2], 0.48 - Math.abs(i) * 0.04, 0.1);
  }
  return {
    head: host,
    body: { p: [0, 0.62, 0], r: [0.54, 0.42, 0.48] },
    eyes: [0.48, 0.06],
    mouth: [0, 1.24, 0.46],
    beak: [0, 1.28, 0.48],
    crown: [0, 1.76, 0.06],
  };
}

// ── Gallo Rey (adult): corona-cresta y grandes plumas hoz ─

function galloRey(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.62, 0.08], r: [0.44, 0.42, 0.44] };
  s.pivot("head", [0, 1.2, 0.06]);
  s.sweep(
    "body",
    furCoat("#f28a2e", "#a83c12", "#ffd98a", 0.52),
    [
      [0, 0.44, -0.08],
      [0, 0.72, 0],
      [0, 1.04, 0.06],
      [0, 1.28, 0.08],
    ],
    (t) => 0.38 + Math.sin(t * Math.PI * 0.85) * 0.14 - t * 0.16,
    { steps: 32, seg: 32 }
  );
  // Capa real de plumas doradas en el cuello
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    s.blob("body", i % 2 ? "#ffbe3b" : "#f28a2e", [Math.sin(a) * 0.34, 1.12, Math.cos(a) * 0.34 + 0.04], [0.11, 0.24, 0.05], { rot: [0.45 * Math.cos(a), a, 0], taper: -0.65 });
  }
  s.blob("head", "#f28a2e", host.p, host.r);
  // Gran cresta corona carmesí + doble barbilla
  for (let i = 0; i < 5; i += 1) {
    const h = [0.12, 0.22, 0.28, 0.22, 0.14][i];
    s.blob("hat", "#ee2f4a", [0, 2.08 + h * 0.42, 0.26 - i * 0.13], [0.065, h, 0.095], { taper: 0.35 });
  }
  both((side) => s.blob("head", "#ee2f4a", [side * 0.075, 1.38, 0.44], [0.058, 0.13, 0.05], { taper: 0.35 }));
  birdWingArm(s, [0.44, 0.96, 0.04], 1.16, { covert: "#f28a2e", mid: "#c4501a", tip: "#146b62" }, 0.45);
  both((side, tag) => {
    birdFoot(s, `leg${tag}`, "#ffc23d", "#a83c12", [side * 0.22, 0.42, 0.02], 0.13, "bird");
    s.blob(`leg${tag}`, "#fff3b0", [side * 0.22, 0.2, -0.06], [0.032, 0.07, 0.032], { rot: [-0.85, 0, 0], taper: 0.85 });
  });
  // Plumas hoz iridiscentes en arco
  s.pivot("tail", [0, 0.72, -0.34]).pivot("flow", [0, 1.24, -0.78]);
  ["#146b62", "#1f9c8a", "#e0452f", "#1f9c8a", "#146b62"].forEach((c, i) => {
    const x = (i - 2) * 0.18;
    s.sweep("tail", c, [[x * 0.3, 0.72, -0.34], [x * 0.8, 1.12, -0.66], [x * 1.15, 1.48, -0.78]], (t) => 0.11 - 0.02 * t, { steps: 18, seg: 12, flat: 0.45 });
    s.sweep("flow", mix(c, "#ffd166", 0.35), [[x * 1.15, 1.48, -0.78], [x * 1.65, 1.62 - Math.abs(x) * 0.3, -0.68], [x * 2.1, 1.18 - Math.abs(x) * 0.4, -0.52]], (t) => 0.09 * (1 - t * 0.65), { steps: 18, seg: 10, flat: 0.42 });
  });
  return {
    head: host,
    body: { p: [0, 0.8, 0], r: [0.5, 0.48, 0.46] },
    eyes: [0.5, 0.06],
    mouth: [0, 1.5, 0.5],
    beak: [0, 1.56, 0.52],
    crown: [0, 2.08, 0.06],
  };
}

// ── Pavo Real (adult): cuello cisne + gran abanico ocelado ─

function pavoReal(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.72, 0.14], r: [0.36, 0.34, 0.38] };
  s.pivot("head", [0, 1.38, 0.1]);
  s.sweep(
    "body",
    (t, n) => (t > 0.62 ? mix("#1fa8c4", "#13667f", smooth(-n.z, 0, 1)) : mix("#13667f", "#2ec4b6", smooth(n.z, -0.2, 0.8))),
    [
      [0, 0.48, -0.14],
      [0, 0.72, -0.02],
      [0, 1.04, 0.06],
      [0, 1.32, 0.02],
      [0, 1.56, 0.12],
    ],
    (t) => (t < 0.46 ? 0.28 + Math.sin((t / 0.46) * Math.PI * 0.82) * 0.14 : 0.32 - smooth(t, 0.46, 0.85) * 0.16),
    { steps: 40, seg: 28 }
  );
  s.blob("head", "#1fa8c4", host.p, host.r);
  // Antifaz blanco en torno a los ojos
  both((side) => s.patch("head", "#ffffff", host, [side * 0.54, 0.04], [0.24, 0.28], { lift: 0.014 }));
  // Penacho real de 5 varillas doradas en `hat`
  for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) {
    const tip: V3 = [Math.sin(a) * 0.42, 2.38 - Math.abs(a) * 0.14, 0.12];
    s.sweep("hat", "#13667f", [[Math.sin(a) * 0.06, 2.02, 0.12], [Math.sin(a) * 0.24, 2.22, 0.12], tip], () => 0.018, { steps: 12, seg: 8 });
    s.blob("hat", "#ffd166", tip, [0.052, 0.062, 0.036]);
    s.blob("hat", "#1e40af", [tip[0], tip[1], tip[2] + 0.02], [0.028, 0.032, 0.018]);
  }
  birdWingArm(s, [0.36, 0.94, 0], 1.12, { covert: "#1fa8c4", mid: "#2aa678", tip: "#d9a441" }, 0.38);
  both((side, tag) => {
    birdFoot(s, `leg${tag}`, "#d9a441", "#13667f", [side * 0.2, 0.46, -0.04], 0.115, "bird");
  });
  // Abanico de dos hileras con ocelos + brillo de velo
  const [cy, z] = [0.84, -0.44];
  s.pivot("tail", [0, cy, z]).pivot("flow", [0, cy + 0.2, z - 0.04]);
  for (const [n, R, off, joint] of [
    [13, 1.32, 0, "tail"],
    [10, 0.96, 0.5, "flow"],
  ] as const) {
    for (let i = 0; i < n; i += 1) {
      const a = ((i + off) / (n - 1 + off * 2) - 0.5) * 3.2;
      const lay = joint === "tail" ? -0.05 : 0.01;
      const dx = Math.sin(a);
      const dy = Math.cos(a);
      s.blob(joint, joint === "tail" ? "#1f9c74" : "#37c48c", [dx * R * 0.56, cy + dy * R * 0.56, z + lay], [0.145, R * 0.5, 0.028], { rot: [0, 0, -a], taper: -0.68, detail: 9 });
      for (const [c, r, up] of [
        ["#ffd166", 0.11, 0.02],
        ["#2f6fe0", 0.075, 0.035],
        ["#13224f", 0.04, 0.05],
      ] as const) {
        s.blob(joint, c, [dx * R * 0.88, cy + dy * R * 0.88, z + lay + up], [r, r * 1.15, 0.018], { rot: [0, 0, -a], detail: 8 });
      }
    }
  }
  s.as("veil", () => {
    s.solid("tail", "#72efdd", new THREE.RingGeometry(0.95, 1.36, 40, 1, -0.1, Math.PI + 0.2), [0, cy, z - 0.09]);
  });
  return {
    head: host,
    body: { p: [0, 0.82, -0.02], r: [0.42, 0.48, 0.38] },
    eyes: [0.54, 0.06],
    mouth: [0, 1.62, 0.46],
    beak: [0, 1.68, 0.48],
    crown: [0, 2.08, 0.14],
    hatWidth: 0.62,
  };
}

// ── Pingüino (adult): esmoquin emperador, gorro y bufanda ─

function pinguino(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.54, 0.02], r: [0.48, 0.44, 0.46] };
  s.pivot("head", [0, 1.16, 0.02]);
  s.lathe(
    "body",
    (t, a) => {
      const front = Math.cos(a) > 0.35;
      if (front) return new THREE.Color(t < 0.08 ? "#ffd166" : "#ffffff");
      return mix("#3b4560", "#1f2638", smooth(t, 0.1, 0.9));
    },
    [
      [0.34, 1.24],
      [0.52, 0.92],
      [0.58, 0.56],
      [0.48, 0.28],
      [0.14, 0.18],
    ],
    { steps: 32, seg: 48 }
  );
  s.blob("head", "#3b4560", host.p, host.r);
  both((side) => {
    s.patch("head", "#ffffff", host, [side * 0.42, -0.08], [0.42, 0.48], { lift: 0.012 });
    s.patch("head", "#ffd166", host, [side * 0.98, -0.18], [0.22, 0.34], { lift: 0.016 });
  });
  blush(s, host, "#ff9ebb", 0.72, -0.26);
  scarfWrap(s, "body", "#ff5c6c", "#ffffff", 1.18, 0.38, -1);
  // Gorrito de lana con pompón
  s.lathe(
    "hat",
    (t, a) => (Math.floor(a * 6) % 2 ? mix("#ff5c6c", "#d6384c", t) : "#ff5c6c"),
    [
      [0.02, 2.24],
      [0.2, 2.18],
      [0.38, 2.02],
      [0.43, 1.84],
    ],
    { at: [0, 0, -0.02], rot: [-0.08, 0, 0], steps: 18, seg: 36 }
  );
  s.solid("hat", "#ffffff", new THREE.TorusGeometry(0.41, 0.075, 12, 36), [0, 1.84, -0.01], [Math.PI / 2 - 0.08, 0, 0]);
  s.blob("hat", "#ffffff", [0, 2.28, -0.06], [0.11, 0.11, 0.11]);
  // Aletas articuladas (`arms: "flipper"`)
  both((side, tag) => {
    s.pivot(`arm${tag}`, [side * 0.46, 1.06, 0.02]);
    s.blob(`arm${tag}`, "#2c3550", [side * 0.64, 0.78, 0.02], [0.1, 0.38, 0.2], {
      rot: [0.06, 0, side * 0.42],
      taper: -0.42,
    });
    birdFoot(s, `leg${tag}`, "#ff9f43", "#2c3550", [side * 0.24, 0.24, 0.06], 0.13, "web");
  });
  s.pivot("tail", [0, 0.34, -0.46]);
  s.blob("tail", "#252c42", [0, 0.32, -0.52], [0.18, 0.16, 0.16], { rot: [0.45, 0, 0], taper: 0.6 });
  return {
    head: host,
    body: { p: [0, 0.72, 0], r: [0.58, 0.48, 0.5] },
    eyes: [0.48, 0.08],
    mouth: [0, 1.44, 0.45],
    beak: [0, 1.48, 0.48],
    crown: [0, 1.98, 0.02],
  };
}

export const BIRDS: Record<string, Look> = {
  pollito: {
    main: "#ffe066",
    dark: "#f0a500",
    light: "#fff7c9",
    beak: { color: "#ff922b", kind: "cone" },
    eye: { size: 1.08 },
    sculpt: pollito,
  },
  pato: {
    main: "#ffd93b",
    dark: "#f0a500",
    light: "#fff5c2",
    arms: "wing",
    feet: "web",
    beak: { color: "#ff7a2f", kind: "bill" },
    eye: { size: 1.0 },
    sculpt: pato,
  },
  polluelo: {
    main: "#f0ab66",
    dark: "#c45f1c",
    light: "#fff0dc",
    arms: "wing",
    beak: { color: "#f2801e", kind: "cone" },
    eye: { color: "#8c3b0e", pupil: "round", size: 1.02, tilt: 0.14 },
    sculpt: polluelo,
  },
  halcon: {
    main: "#8f6b48",
    dark: "#4d3019",
    light: "#f7ead6",
    arms: "wing",
    beak: { color: "#ffc23d", kind: "hook" },
    eye: { color: "#f59e0b", pupil: "round", size: 0.92, tilt: 0.18 },
    flap: "beat",
    flies: true,
    sculpt: halcon,
  },
  gallina: {
    main: "#fffaf0",
    dark: "#e3d2ae",
    light: "#ffffff",
    arms: "wing",
    beak: { color: "#ff9f43", kind: "cone" },
    eye: { color: "#4a3728", lashes: "#4a3728", size: 0.94 },
    sculpt: gallina,
  },
  gallo_rey: {
    main: "#f28a2e",
    dark: "#a83c12",
    light: "#ffd98a",
    arms: "wing",
    beak: { color: "#ffc23d", kind: "cone" },
    eye: { color: "#7f1d1d", pupil: "round", size: 0.94, tilt: 0.12 },
    sculpt: galloRey,
  },
  pavo_real: {
    main: "#1fa8c4",
    dark: "#13667f",
    light: "#4dd6c8",
    arms: "wing",
    beak: { color: "#ffd166", kind: "cone" },
    eye: { color: "#1e3a8a", lashes: "#13224f", size: 0.88 },
    sculpt: pavoReal,
  },
  pinguino: {
    main: "#3b4560",
    dark: "#252c42",
    light: "#ffffff",
    arms: "flipper",
    feet: "web",
    beak: { color: "#ff9f43", kind: "cone" },
    eye: { size: 0.94 },
    sculpt: pinguino,
  },
};
