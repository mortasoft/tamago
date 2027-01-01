import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, Sculpt, V3 } from "../sculpt";
import { blush, both, collarTag, furCoat, mix, pawFoot, pawHand, scarfWrap, smooth, whiskers, type Side } from "./kit";

/** Cachorros: perros, gatos, corgi, husky, panda y tigre con siluetas propias. */

function dogMuzzle(s: Sculpt, host: Host, light: string, nose: string, size = 1): V3 {
  const z = host.p[2] + host.r[2] * 0.88;
  const y = host.p[1] - host.r[1] * 0.24;
  s.blob("head", light, [0, y, z], [0.22 * size, 0.16 * size, 0.19 * size]);
  s.blob("head", nose, [0, y + 0.075 * size, z + 0.16 * size], [0.074 * size, 0.052 * size, 0.048 * size]);
  return [0, y - 0.025 * size, z + 0.18 * size];
}

function catMuzzle(s: Sculpt, host: Host, light: string, nose: string): V3 {
  const z = host.p[2] + host.r[2] * 0.9;
  const y = host.p[1] - host.r[1] * 0.25;
  both((side) => s.blob("head", light, [side * 0.088, y, z], [0.115, 0.09, 0.088]));
  s.blob("head", nose, [0, y + 0.064, z + 0.072], [0.048, 0.036, 0.032]);
  whiskers(s, "head", "#4a4358", [0.16, y - 0.01, z + 0.02], 0.055, 0.24);
  return [0, y - 0.02, z + 0.085];
}

function pupEars(
  s: Sculpt,
  base: V3,
  w: number,
  h: number,
  color: string,
  inner: string,
  mode: "pointy" | "floppy" | "round" = "pointy"
) {
  both((side, tag) => {
    const joint = `ear${tag}` as const;
    const pivot: V3 = [base[0] * side, base[1], base[2]];
    s.pivot(joint, pivot);
    if (mode === "floppy") {
      s.sweep(
        joint,
        color,
        [
          pivot,
          [pivot[0] + side * 0.18, pivot[1] - h * 0.42, pivot[2] + 0.03],
          [pivot[0] + side * 0.22, pivot[1] - h, pivot[2] + 0.06],
        ],
        (t) => w * (0.72 + Math.sin(t * Math.PI * 0.85) * 0.36),
        { steps: 16, seg: 12, flat: 0.52 }
      );
    } else if (mode === "round") {
      s.blob(joint, color, [pivot[0] + side * 0.04, pivot[1] + h * 0.45, pivot[2]], [w, w, w * 0.5]);
      s.blob(joint, inner, [pivot[0] + side * 0.04, pivot[1] + h * 0.42, pivot[2] + w * 0.35], [w * 0.62, w * 0.62, w * 0.25]);
    } else {
      s.blob(joint, color, [pivot[0] + side * 0.06, pivot[1] + h * 0.48, pivot[2]], [w, h * 0.65, w * 0.52], { rot: [-0.08, 0, -side * 0.34], taper: 0.84, square: 2.3 });
      s.blob(joint, inner, [pivot[0] + side * 0.06, pivot[1] + h * 0.42, pivot[2] + w * 0.32], [w * 0.58, h * 0.48, w * 0.26], { rot: [-0.08, 0, -side * 0.34], taper: 0.84, square: 2.3 });
    }
  });
}

function pupArm(s: Sculpt, side: Side, at: V3, to: V3, armColor: string, handColor: string, r = 0.09) {
  const tag = side < 0 ? "L" : "R";
  const joint = `arm${tag}` as const;
  const p0: V3 = [at[0] * side, at[1], at[2]];
  const p1: V3 = [to[0] * side, to[1], to[2]];
  s.pivot(joint, p0);
  s.sweep(joint, armColor, [p0, [(p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, (p0[2] + p1[2]) * 0.5], p1], (t) => r * (1.02 - 0.14 * t), { steps: 12, seg: 10 });
  pawHand(s, joint, armColor, handColor, p1, r * 0.96, side);
}

// ── Cachorrito (baby): orejas caídas y collar con corazón ─

function cachorrito(s: Sculpt): Figure {
  const host: Host = { p: [0, 0.72, 0.02], r: [0.47, 0.44, 0.44] };
  s.pivot("head", [0, 0.34, 0]);
  s.blob("body", "#f2c79f", [0, 0.36, 0], [0.42, 0.28, 0.38]);
  s.blob("head", "#f2c79f", host.p, host.r);
  s.patch("head", "#a5683d", host, [0.48, 0.1], [0.34, 0.36], { lift: 0.012 });
  blush(s, host, "#ff9ebb", 0.76, -0.22);
  pupEars(s, [0.36, 0.96, 0.02], 0.14, 0.42, "#a5683d", "#a5683d", "floppy");
  collarTag(s, "body", "#ff5c6c", "#ffd166", 0.42, 0.35, 0.02);
  const mouth = dogMuzzle(s, host, "#fff8ee", "#3a2a22", 0.92);
  both((side, tag) => {
    pawFoot(s, `leg${tag}`, "#f2c79f", "#fff8ee", [side * 0.2, 0.16, 0.04], 0.105);
  });
  s.pivot("tail", [0, 0.36, -0.36]).pivot("flow", [0.14, 0.52, -0.48]);
  s.sweep("tail", "#f2c79f", [[0, 0.36, -0.34], [0.14, 0.52, -0.48]], (t) => 0.075 - 0.01 * t, { steps: 10, seg: 8 });
  s.sweep("flow", "#a5683d", [[0.14, 0.52, -0.48], [0.24, 0.7, -0.42]], (t) => 0.065 * (1 - t * 0.35), { steps: 10, seg: 8 });
  return {
    head: host,
    body: { p: [0, 0.36, 0], r: [0.44, 0.28, 0.38] },
    eyes: [0.46, 0.06],
    mouth,
    crown: [0, 1.18, 0.02],
  };
}

// ── Shiba Inu (child): máscara urajiro y cola enroscada ───

function shiba(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.08, 0.02], r: [0.47, 0.42, 0.43] };
  s.pivot("head", [0, 0.72, 0]);
  s.sweep(
    "body",
    furCoat("#f09a4a", "#c96f2d", "#fffaf0", 0.46),
    [
      [0, 0.28, -0.02],
      [0, 0.54, 0],
      [0, 0.78, 0.02],
    ],
    (t) => 0.35 + Math.sin(t * Math.PI * 0.85) * 0.08 - t * 0.12,
    { steps: 24, seg: 26 }
  );
  s.blob("head", "#f09a4a", host.p, host.r);
  both((side) => {
    s.patch("head", "#fffaf0", host, [side * 0.52, -0.32], [0.42, 0.34], { lift: 0.01 });
    s.patch("head", "#fffaf0", host, [side * 0.36, 0.48], [0.085, 0.062], { roll: -side * 0.28, lift: 0.02 });
  });
  blush(s, host, "#ff9d8a", 0.76, -0.2);
  pupEars(s, [0.3, 1.38, -0.02], 0.16, 0.36, "#f09a4a", "#fffaf0", "pointy");
  scarfWrap(s, "body", "#2f9e44", "#ffd166", 0.76, 0.33, 1);
  const mouth = dogMuzzle(s, host, "#fffaf0", "#2b2220", 0.96);
  both((side, tag) => {
    pupArm(s, side, [0.31, 0.68, 0.04], [0.5, 0.5, 0.18], "#f09a4a", "#fffaf0", 0.088);
    pawFoot(s, `leg${tag}`, "#f09a4a", "#fffaf0", [side * 0.2, 0.28, 0.02], 0.115);
  });
  s.pivot("tail", [0, 0.42, -0.34]).pivot("flow", [0.16, 0.72, -0.5]);
  s.sweep("tail", "#f09a4a", [[0, 0.42, -0.32], [0.1, 0.6, -0.5], [0.16, 0.72, -0.5]], (t) => 0.11 - 0.01 * t, { steps: 12, seg: 10 });
  s.sweep("flow", "#fffaf0", [[0.16, 0.72, -0.5], [0.28, 0.88, -0.38], [0.22, 0.68, -0.28]], (t) => 0.1 * (1 - t * 0.3), { steps: 14, seg: 10 });
  return {
    head: host,
    body: { p: [0, 0.5, 0], r: [0.42, 0.34, 0.38] },
    eyes: [0.46, 0.06],
    mouth,
    crown: [0, 1.5, 0.02],
  };
}

// ── Michi (child): rayas atigradas y collar con cascabel ──

function michi(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.06, 0.02], r: [0.45, 0.42, 0.42] };
  s.pivot("head", [0, 0.7, 0]);
  s.sweep(
    "body",
    furCoat("#c3cad3", "#6c7683", "#ffffff", 0.5),
    [
      [0, 0.28, -0.02],
      [0, 0.54, 0],
      [0, 0.76, 0.02],
    ],
    (t) => 0.33 + Math.sin(t * Math.PI * 0.85) * 0.07 - t * 0.11,
    { steps: 24, seg: 26 }
  );
  s.blob("head", "#c3cad3", host.p, host.r);
  // Rayas "M" en la frente y en mejillas
  for (const [az, h] of [[0, 0.2], [-0.26, 0.16], [0.26, 0.16]]) {
    s.patch("head", "#6c7683", host, [az, 0.82], [0.052, h], { point: 0.65, roll: Math.PI, lift: 0.015 });
  }
  both((side) => {
    for (const el of [0.1, -0.14]) s.patch("head", "#6c7683", host, [side * 1.15, el], [0.052, 0.18], { roll: side * 1.45, lift: 0.015 });
  });
  blush(s, host, "#ff9ebb", 0.76, -0.22);
  pupEars(s, [0.3, 1.36, -0.02], 0.17, 0.36, "#c3cad3", "#ffb3c9", "pointy");
  collarTag(s, "body", "#4db5f0", "#ffd23f", 0.74, 0.32, 0.02);
  const mouth = catMuzzle(s, host, "#ffffff", "#ff7fa0");
  both((side, tag) => {
    pupArm(s, side, [0.29, 0.68, 0.04], [0.46, 0.48, 0.16], "#c3cad3", "#ffffff", 0.082);
    pawFoot(s, `leg${tag}`, "#c3cad3", "#ffffff", [side * 0.19, 0.28, 0.02], 0.11);
  });
  s.pivot("tail", [0, 0.36, -0.34]).pivot("flow", [0.44, 0.56, -0.46]);
  s.sweep("tail", (t) => (Math.floor(t * 4) % 2 ? "#6c7683" : "#c3cad3"), [[0, 0.36, -0.32], [0.28, 0.34, -0.48], [0.44, 0.56, -0.46]], () => 0.072, { steps: 14, seg: 10 });
  s.sweep("flow", (t) => (t > 0.55 ? "#6c7683" : "#c3cad3"), [[0.44, 0.56, -0.46], [0.54, 0.88, -0.36], [0.68, 1.04, -0.28]], () => 0.072, { steps: 14, seg: 10 });
  return {
    head: host,
    body: { p: [0, 0.5, 0], r: [0.4, 0.34, 0.36] },
    eyes: [0.48, 0.06],
    mouth,
    crown: [0, 1.48, 0.02],
  };
}

// ── Corgi (teen): cuadrúpedo pan de molde y orejas radar ──

function corgi(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.32, 0.38], r: [0.46, 0.42, 0.42] };
  s.pivot("head", [0, 0.94, 0.26]);
  s.sweep(
    "body",
    furCoat("#f5a54e", "#c97b2c", "#ffffff", 0.52),
    [
      [0, 0.56, -0.58],
      [0, 0.62, -0.06],
      [0, 0.78, 0.26],
    ],
    (t) => 0.42 + Math.sin(t * Math.PI * 0.86) * 0.08 - t * 0.06,
    { steps: 28, seg: 28 }
  );
  // Gorguera blanca mullida
  for (let i = 0; i < 7; i += 1) {
    const a = (i - 3) * 0.4;
    s.blob("body", "#ffffff", [Math.sin(a) * 0.38, 0.86, Math.cos(a) * 0.3 + 0.16], [0.13, 0.15, 0.1]);
  }
  s.blob("head", "#f5a54e", host.p, host.r);
  s.patch("head", "#ffffff", host, [0, 0.34], [0.11, 0.56], { lift: 0.015, point: 0.5 });
  both((side) => s.patch("head", "#ffffff", host, [side * 0.48, -0.3], [0.4, 0.32], { lift: 0.012 }));
  blush(s, host, "#ff9ebb", 0.78, -0.22);
  pupEars(s, [0.34, 1.62, 0.28], 0.22, 0.46, "#f5a54e", "#ffccd5", "pointy");
  const mouth = dogMuzzle(s, host, "#ffffff", "#2b2220", 0.96);
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.32, 0.54, 0.26]);
    s.sweep(arm, (t) => mix("#f5a54e", "#ffffff", smooth(t, 0.45, 0.65)), [[side * 0.32, 0.54, 0.26], [side * 0.34, 0.28, 0.28], [side * 0.34, 0.1, 0.28]], (t) => 0.13 - 0.01 * t, { steps: 12, seg: 10 });
    s.blob(arm, "#ffffff", [side * 0.34, 0.08, 0.34], [0.13, 0.08, 0.17], { square: 2.4 });
    pawFoot(s, `leg${tag}`, "#f5a54e", "#ffffff", [side * 0.32, 0.44, -0.46], 0.125, { sock: "#ffffff" });
  });
  s.pivot("tail", [0, 0.58, -0.78]);
  s.blob("tail", "#ffffff", [0, 0.64, -0.84], [0.16, 0.14, 0.14]);
  return {
    head: host,
    body: { p: [0, 0.62, -0.15], r: [0.48, 0.4, 0.62] },
    eyes: [0.46, 0.06],
    mouth,
    crown: [0, 1.74, 0.38],
  };
}

// ── Calicó (teen): parches tricolor, lazo y moneda suerte ──

function calico(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.38, 0.04], r: [0.44, 0.4, 0.42] };
  s.pivot("head", [0, 1.02, 0.02]);
  s.sweep(
    "body",
    furCoat("#fffaf2", "#ece4d6", "#ffffff", 0.52),
    [
      [0, 0.38, -0.02],
      [0, 0.72, 0],
      [0, 1.04, 0.02],
    ],
    (t) => 0.32 + Math.sin(t * Math.PI * 0.85) * 0.08 - t * 0.12,
    { steps: 26, seg: 26 }
  );
  s.patch("body", "#f2994a", { p: [0, 0.7, 0], r: [0.4, 0.36, 0.36] }, [1.05, 0.1], [0.44, 0.42], { lift: 0.025 });
  s.patch("body", "#4b4550", { p: [0, 0.7, 0], r: [0.4, 0.36, 0.36] }, [-1.15, -0.2], [0.42, 0.44], { lift: 0.025 });
  s.blob("head", "#fffaf2", host.p, host.r);
  s.patch("head", "#f2994a", host, [0.58, 0.46], [0.46, 0.42], { lift: 0.012 });
  s.patch("head", "#4b4550", host, [-0.66, 0.56], [0.4, 0.34], { lift: 0.012, roll: 0.35 });
  blush(s, host, "#ff9ebb", 0.76, -0.22);
  pupEars(s, [0.3, 1.66, -0.02], 0.17, 0.38, "#fffaf2", "#ffb3c9", "pointy");
  // Lazo rosa en oreja derecha (`hat`) y collar de moneda de la suerte
  both((side) => s.blob("hat", "#ff5c8a", [0.3 + side * 0.12, 1.72, 0.16], [0.1, 0.072, 0.036], { rot: [0, 0, side * 0.25 - 0.3] }));
  s.blob("hat", "#ffd166", [0.3, 1.72, 0.19], [0.04, 0.04, 0.028]);
  collarTag(s, "body", "#e63946", "#ffd166", 1.0, 0.32, 0.02);
  const mouth = catMuzzle(s, host, "#ffffff", "#ff7fa0");
  both((side, tag) => {
    pupArm(s, side, [0.3, 0.9, 0.04], [0.48, 0.68, 0.18], "#fffaf2", side > 0 ? "#f2994a" : "#ffffff", 0.082);
    pawFoot(s, `leg${tag}`, "#fffaf2", side > 0 ? "#f2994a" : "#4b4550", [side * 0.2, 0.38, 0.02], 0.112);
  });
  s.pivot("tail", [0, 0.44, -0.34]).pivot("flow", [0.42, 0.72, -0.44]);
  s.sweep("tail", (t) => (t > 0.5 ? "#f2994a" : "#fffaf2"), [[0, 0.44, -0.32], [0.28, 0.46, -0.46], [0.42, 0.72, -0.44]], () => 0.072, { steps: 14, seg: 10 });
  s.sweep("flow", "#4b4550", [[0.42, 0.72, -0.44], [0.5, 1.08, -0.34], [0.64, 1.24, -0.24]], () => 0.072, { steps: 14, seg: 10 });
  return {
    head: host,
    body: { p: [0, 0.68, 0], r: [0.4, 0.36, 0.36] },
    eyes: [0.48, 0.06],
    mouth,
    crown: [0, 1.78, 0.04],
  };
}

// ── Husky / Lobo de Nieve (adult): cuadrúpedo ártico noble ──

function husky(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.64, 0.42], r: [0.46, 0.44, 0.46] };
  s.pivot("head", [0, 1.24, 0.28]);
  s.sweep(
    "body",
    furCoat("#7f8da3", "#465065", "#ffffff", 0.48),
    [
      [0, 0.74, -0.62],
      [0, 0.88, -0.06],
      [0, 1.08, 0.3],
    ],
    (t) => 0.4 + Math.sin(t * Math.PI * 0.85) * 0.1 - t * 0.06,
    { steps: 30, seg: 28 }
  );
  // Melena blanca gruesa en pecho y hombros
  for (let i = 0; i < 9; i += 1) {
    const a = (i - 4) * 0.38;
    s.blob("body", "#ffffff", [Math.sin(a) * 0.4, 1.12 - Math.cos(a) * 0.08, Math.cos(a) * 0.34 + 0.18], [0.15, 0.2, 0.12], { taper: -0.5 });
  }
  s.blob("head", "#7f8da3", host.p, host.r);
  s.patch("head", "#ffffff", host, [0, 0.38], [0.11, 0.56], { lift: 0.015, point: 0.5 });
  both((side) => {
    s.patch("head", "#ffffff", host, [side * 0.52, -0.26], [0.42, 0.38], { lift: 0.012 });
    s.patch("head", "#ffffff", host, [side * 0.36, 0.52], [0.09, 0.068], { roll: -side * 0.28, lift: 0.022 });
  });
  pupEars(s, [0.3, 1.96, 0.34], 0.19, 0.46, "#465065", "#e2e8f0", "pointy");
  collarTag(s, "body", "#38bdf8", "#e0f2fe", 1.18, 0.38, 0.22);
  const mouth = dogMuzzle(s, host, "#ffffff", "#262b38", 1.0);
  both((side, tag) => {
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.32, 0.78, 0.28]);
    s.sweep(arm, (t) => mix("#7f8da3", "#ffffff", smooth(t, 0.45, 0.65)), [[side * 0.32, 0.78, 0.28], [side * 0.34, 0.4, 0.3], [side * 0.34, 0.12, 0.32]], (t) => 0.14 - 0.015 * t, { steps: 14, seg: 12 });
    s.blob(arm, "#ffffff", [side * 0.34, 0.09, 0.37], [0.135, 0.09, 0.18], { square: 2.4 });
    pawFoot(s, `leg${tag}`, "#7f8da3", "#ffffff", [side * 0.32, 0.62, -0.52], 0.14, { sock: "#ffffff" });
  });
  // Cola penacho blanca y pizarra
  s.pivot("tail", [0, 0.74, -0.78]).pivot("flow", [0.24, 1.16, -0.9]);
  s.sweep("tail", "#7f8da3", [[0, 0.74, -0.72], [0.18, 0.88, -0.92], [0.24, 1.16, -0.9]], (t) => 0.14 + t * 0.06, { steps: 14, seg: 12 });
  s.sweep("flow", (t) => mix("#7f8da3", "#ffffff", smooth(t, 0.35, 0.85)), [[0.24, 1.16, -0.9], [0.34, 1.54, -0.74], [0.22, 1.82, -0.48]], (t) => 0.2 * (1 - t * 0.55), { steps: 16, seg: 12 });
  return {
    head: host,
    body: { p: [0, 0.84, -0.14], r: [0.48, 0.44, 0.64] },
    eyes: [0.46, 0.08],
    mouth,
    crown: [0, 2.08, 0.42],
  };
}

// ── Panda (adult): manchas negras, bambú y brote en cabeza ─

function panda(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.58, 0.04], r: [0.5, 0.44, 0.44] };
  s.pivot("head", [0, 1.18, 0.02]);
  s.sweep(
    "body",
    (t, n) => (t > 0.66 ? new THREE.Color("#33363f") : n.z > 0.3 ? new THREE.Color("#ffffff") : new THREE.Color("#f1f5f9")),
    [
      [0, 0.38, -0.02],
      [0, 0.78, 0],
      [0, 1.2, 0.02],
    ],
    (t) => 0.46 + Math.sin(t * Math.PI * 0.85) * 0.12 - t * 0.1,
    { steps: 28, seg: 28 }
  );
  s.blob("head", "#ffffff", host.p, host.r);
  both((side) => {
    s.patch("head", "#33363f", host, [side * 0.48, 0.02], [0.3, 0.38], { roll: side * -0.42, lift: 0.015 });
  });
  blush(s, host, "#ff9ebb", 0.78, -0.24);
  pupEars(s, [0.36, 1.88, -0.02], 0.19, 0.24, "#33363f", "#4a4e5a", "round");
  // Brotes de bambú en `hat`
  s.sweep("hat", "#52b788", [[0, 1.98, 0.04], [0.02, 2.14, 0.04]], () => 0.024, { steps: 6, seg: 8 });
  s.blob("hat", "#74c69d", [0.1, 2.18, 0.04], [0.085, 0.036, 0.025], { rot: [0.1, 0, -0.4] });
  const mouth = dogMuzzle(s, host, "#ffffff", "#26282e", 0.96);
  both((side, tag) => {
    pupArm(s, side, [0.42, 1.0, 0.04], [0.64, 0.74, 0.22], "#33363f", "#33363f", 0.115);
    pawFoot(s, `leg${tag}`, "#33363f", "#33363f", [side * 0.24, 0.38, 0.02], 0.14);
  });
  // Vara de bambú en la mano derecha
  for (let i = 0; i < 4; i += 1) {
    s.solid("armR", i % 2 ? "#69c15c" : "#4fa84a", new THREE.CylinderGeometry(0.048, 0.052, 0.24, 12), [0.66, 0.52 + i * 0.24, 0.26]);
  }
  s.blob("armR", "#7ed36a", [0.78, 1.38, 0.26], [0.12, 0.045, 0.028], { rot: [0, 0, -0.45] });
  s.blob("armR", "#5cc265", [0.54, 1.42, 0.26], [0.11, 0.042, 0.028], { rot: [0, 0, 0.55] });
  s.pivot("tail", [0, 0.48, -0.46]);
  s.blob("tail", "#33363f", [0, 0.48, -0.5], [0.14, 0.13, 0.13]);
  return {
    head: host,
    body: { p: [0, 0.78, 0], r: [0.56, 0.46, 0.48] },
    eyes: [0.48, 0.06],
    mouth,
    crown: [0, 2.02, 0.04],
  };
}

// ── Tigre (adult): rayas bengala, melena y cola anillada ──

function tigre(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.62, 0.04], r: [0.48, 0.42, 0.44] };
  s.pivot("head", [0, 1.22, 0.02]);
  s.sweep(
    "body",
    furCoat("#ff962e", "#d96b14", "#fffaf0", 0.5),
    [
      [0, 0.4, -0.02],
      [0, 0.8, 0],
      [0, 1.22, 0.02],
    ],
    (t) => 0.4 + Math.sin(t * Math.PI * 0.85) * 0.1 - t * 0.12,
    { steps: 28, seg: 28 }
  );
  // Gorguera blanca real
  for (let i = 0; i < 8; i += 1) {
    const a = (i - 3.5) * 0.36;
    s.blob("body", "#fffaf0", [Math.sin(a) * 0.38, 1.18, Math.cos(a) * 0.34], [0.12, 0.16, 0.09], { taper: -0.45 });
  }
  s.blob("head", "#ff962e", host.p, host.r);
  // Marca "王" de tigre en la frente y rayas en mejillas/cuerpo
  for (const [az, h] of [[0, 0.22], [-0.24, 0.18], [0.24, 0.18]]) {
    s.patch("head", "#3a2f33", host, [az, 0.84], [0.056, h], { point: 0.65, roll: Math.PI, lift: 0.016 });
  }
  both((side) => {
    for (const el of [0.14, -0.12]) s.patch("head", "#3a2f33", host, [side * 1.15, el], [0.058, 0.22], { roll: side * 1.45, lift: 0.016 });
    for (const el of [0.35, 0.02, -0.3]) s.patch("body", "#3a2f33", { p: [0, 0.8, 0], r: [0.48, 0.44, 0.42] }, [side * 1.2, el], [0.072, 0.32], { roll: side * 1.5, lift: 0.03 });
  });
  blush(s, host, "#ff9d8a", 0.78, -0.22);
  pupEars(s, [0.34, 1.9, -0.02], 0.18, 0.26, "#ff962e", "#3a2f33", "round");
  const mouth = dogMuzzle(s, host, "#fffaf0", "#e0607a", 1.0);
  // Colmillos pequeños de tigre
  both((side) => s.blob("head", "#ffffff", [side * 0.1, mouth[1] - 0.03, mouth[2] - 0.02], [0.026, 0.052, 0.02], { taper: -0.85 }));
  both((side, tag) => {
    pupArm(s, side, [0.38, 1.02, 0.04], [0.58, 0.74, 0.2], "#ff962e", "#fffaf0", 0.102);
    pawFoot(s, `leg${tag}`, "#ff962e", "#fffaf0", [side * 0.23, 0.4, 0.02], 0.13);
  });
  // Cola larga de tigre anillada
  s.pivot("tail", [0, 0.46, -0.38]).pivot("flow", [0.48, 0.7, -0.46]);
  s.sweep("tail", (t) => (Math.floor(t * 5) % 2 ? "#3a2f33" : "#ff962e"), [[0, 0.46, -0.34], [0.3, 0.42, -0.52], [0.48, 0.7, -0.46]], () => 0.092, { steps: 16, seg: 12 });
  s.sweep("flow", (t) => (t > 0.72 || Math.floor(t * 5) % 2 ? "#3a2f33" : "#ff962e"), [[0.48, 0.7, -0.46], [0.58, 1.12, -0.36], [0.76, 1.32, -0.26]], () => 0.095, { steps: 16, seg: 12 });
  return {
    head: host,
    body: { p: [0, 0.8, 0], r: [0.5, 0.46, 0.44] },
    eyes: [0.48, 0.06],
    mouth,
    crown: [0, 2.06, 0.04],
  };
}

export const PUPS: Record<string, Look> = {
  cachorrito: {
    main: "#f2c79f",
    dark: "#a5683d",
    light: "#fff8ee",
    ears: "floppy",
    eye: { size: 1.04 },
    sculpt: cachorrito,
  },
  perrito_shiba: {
    main: "#f09a4a",
    dark: "#c96f2d",
    light: "#fffaf0",
    eye: { size: 0.98 },
    sculpt: shiba,
  },
  gatito_michi: {
    main: "#c3cad3",
    dark: "#6c7683",
    light: "#ffffff",
    eye: { color: "#10b981", pupil: "slit", size: 1.0 },
    sculpt: michi,
  },
  corgi: {
    main: "#f5a54e",
    dark: "#c97b2c",
    light: "#ffffff",
    fours: true,
    seat: 0.24,
    eye: { size: 0.96 },
    sculpt: corgi,
  },
  gatito_calico: {
    main: "#fffaf2",
    dark: "#4b4550",
    light: "#ffffff",
    eye: { color: "#d97706", pupil: "slit", lashes: "#3a2a22", size: 0.96 },
    sculpt: calico,
  },
  lobo_nieve: {
    main: "#7f8da3",
    dark: "#465065",
    light: "#ffffff",
    fours: true,
    seat: 0.34,
    eye: { color: "#38bdf8", pupil: "round", size: 0.94 },
    sculpt: husky,
  },
  panda_oso: {
    main: "#ffffff",
    dark: "#33363f",
    light: "#ffffff",
    eye: { rim: "#ffffff", size: 0.98 },
    sculpt: panda,
  },
  tigre_mini: {
    main: "#ff962e",
    dark: "#3a2f33",
    light: "#fffaf0",
    eye: { color: "#f59e0b", pupil: "slit", size: 0.96, tilt: 0.14 },
    sculpt: tigre,
  },
};
