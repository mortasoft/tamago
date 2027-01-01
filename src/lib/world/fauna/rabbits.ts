import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, Sculpt, V3 } from "../sculpt";
import { blush, both, furCoat, mix, pawFoot, pawHand, ramp, scarfWrap, smooth, star, type Side } from "./kit";

/** Conejos y liebres: orejas largas expresivas, patas de salto y accesorios de pradera. */

function rabbitEars(
  s: Sculpt,
  base: V3,
  len: number,
  width: number,
  color: string,
  inner: string,
  tip?: string,
  mode: "up" | "lop" = "up"
) {
  both((side, tag) => {
    const joint = `ear${tag}` as const;
    const pivot: V3 = [base[0] * side, base[1], base[2]];
    s.pivot(joint, pivot);
    if (mode === "lop") {
      s.sweep(
        joint,
        (t) => (tip ? mix(color, tip, smooth(t, 0.55, 1)) : color),
        [
          pivot,
          [pivot[0] + side * 0.24, pivot[1] - 0.08, pivot[2] + 0.02],
          [pivot[0] + side * 0.3, pivot[1] - len * 0.62, pivot[2] + 0.06],
          [pivot[0] + side * 0.22, pivot[1] - len, pivot[2] + 0.08],
        ],
        (t) => width * (0.68 + Math.sin(t * Math.PI * 0.85) * 0.48),
        { steps: 20, seg: 14, flat: 0.52 }
      );
      s.sweep(
        joint,
        inner,
        [
          [pivot[0] + side * 0.14, pivot[1] - 0.1, pivot[2] + 0.07],
          [pivot[0] + side * 0.25, pivot[1] - len * 0.56, pivot[2] + 0.11],
          [pivot[0] + side * 0.2, pivot[1] - len * 0.88, pivot[2] + 0.12],
        ],
        (t) => width * 0.56 * Math.sin(t * Math.PI * 0.9 + 0.2),
        { steps: 14, seg: 10, flat: 0.4 }
      );
    } else {
      s.sweep(
        joint,
        (t) => (tip ? mix(color, tip, smooth(t, 0.68, 1)) : color),
        [
          pivot,
          [pivot[0] + side * 0.08, pivot[1] + len * 0.45, pivot[2] - 0.04],
          [pivot[0] + side * 0.14, pivot[1] + len, pivot[2] - 0.1],
        ],
        (t) => width * (0.72 + Math.sin(t * Math.PI * 0.92) * 0.45 - t * 0.28),
        { steps: 20, seg: 14, flat: 0.52 }
      );
      s.sweep(
        joint,
        inner,
        [
          [pivot[0] + side * 0.03, pivot[1] + 0.08, pivot[2] + 0.03],
          [pivot[0] + side * 0.08, pivot[1] + len * 0.46, pivot[2] + 0.01],
          [pivot[0] + side * 0.12, pivot[1] + len * 0.82, pivot[2] - 0.04],
        ],
        (t) => width * 0.58 * Math.sin(t * Math.PI * 0.95 + 0.15),
        { steps: 14, seg: 10, flat: 0.4 }
      );
    }
  });
}

function rabbitMuzzle(s: Sculpt, host: Host, light: string, nose: string, tooth = true): V3 {
  const z = host.p[2] + host.r[2] * 0.9;
  const y = host.p[1] - host.r[1] * 0.26;
  both((side) => s.blob("head", light, [side * 0.085, y, z], [0.115, 0.095, 0.088]));
  s.blob("head", nose, [0, y + 0.068, z + 0.072], [0.05, 0.036, 0.034]);
  if (tooth) {
    s.blob("head", "#ffffff", [0, y - 0.095, z + 0.038], [0.052, 0.055, 0.024], { square: 4 });
  }
  return [0, y - 0.015, z + 0.085];
}

function puffTail(s: Sculpt, color: string, at: V3, r: number) {
  s.pivot("tail", [0, at[1], at[2] + r * 0.45]);
  s.blob("tail", color, at, [r, r * 0.96, r * 0.92]);
  for (const [dx, dy, dz] of [[0.06, 0.05, -0.04], [-0.06, 0.04, -0.03], [0, -0.04, -0.07]]) {
    s.blob("tail", color, [at[0] + dx, at[1] + dy, at[2] + dz], [r * 0.65, r * 0.62, r * 0.6]);
  }
}

function rabbitArm(s: Sculpt, side: Side, at: V3, to: V3, armColor: string, handColor: string, r = 0.085) {
  const tag = side < 0 ? "L" : "R";
  const joint = `arm${tag}` as const;
  const p0: V3 = [at[0] * side, at[1], at[2]];
  const p1: V3 = [to[0] * side, to[1], to[2]];
  s.pivot(joint, p0);
  s.sweep(joint, armColor, [p0, [(p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.52, (p0[2] + p1[2]) * 0.5], p1], (t) => r * (1.02 - 0.16 * t), { steps: 12, seg: 10 });
  pawHand(s, joint, armColor, handColor, p1, r * 0.98, side);
}

// ── Gazapo (baby): bolita de algodón sin brazos ───────────

function gazapo(s: Sculpt): Figure {
  const host: Host = { p: [0, 0.72, 0.02], r: [0.48, 0.44, 0.44] };
  s.pivot("head", [0, 0.34, 0]);
  s.blob("body", "#ffe9ef", [0, 0.38, 0], [0.42, 0.28, 0.4]);
  s.blob("head", "#ffe9ef", host.p, host.r, { taper: -0.06 });
  both((side) => s.blob("head", "#fff6f9", [side * 0.4, 0.58, 0.14], [0.16, 0.14, 0.15]));
  blush(s, host, "#ff9ebb", 0.76, -0.2);
  rabbitEars(s, [0.22, 1.08, -0.04], 0.56, 0.13, "#ffe9ef", "#ffb3c9");
  const mouth = rabbitMuzzle(s, host, "#ffffff", "#ff8cb8", true);
  both((side, tag) => {
    pawFoot(s, `leg${tag}`, "#ffe9ef", "#ffffff", [side * 0.2, 0.16, 0.04], 0.105, { long: 1.35 });
  });
  puffTail(s, "#ffffff", [0, 0.36, -0.44], 0.18);
  return {
    head: host,
    body: { p: [0, 0.38, 0], r: [0.44, 0.28, 0.4] },
    eyes: [0.46, 0.05],
    mouth,
    crown: [0, 1.16, 0.02],
  };
}

// ── Conejo Miel (child): cuello crema y flor de trébol ────

function conejoMiel(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.06, 0.02], r: [0.47, 0.42, 0.43] };
  s.pivot("head", [0, 0.7, 0]);
  s.sweep(
    "body",
    furCoat("#f3bd84", "#cc8a4e", "#fff4e6", 0.52),
    [
      [0, 0.26, -0.04],
      [0, 0.52, 0],
      [0, 0.78, 0.02],
    ],
    (t) => 0.35 + Math.sin(t * Math.PI * 0.9) * 0.08 - t * 0.12,
    { steps: 24, seg: 26 }
  );
  // Gorguera de miel crema
  for (let i = 0; i < 6; i += 1) {
    const a = (i - 2.5) * 0.4;
    s.blob("body", "#fff4e6", [Math.sin(a) * 0.28, 0.74, Math.cos(a) * 0.28], [0.11, 0.12, 0.075], { rot: [0.25, a, 0], taper: -0.4 });
  }
  s.blob("head", "#f3bd84", host.p, host.r);
  blush(s, host, "#ff9ebb", 0.76, -0.2);
  rabbitEars(s, [0.2, 1.4, -0.04], 0.72, 0.145, "#f3bd84", "#ffc2d1", "#fff4e6");
  const mouth = rabbitMuzzle(s, host, "#fff4e6", "#ff7fa0", true);
  both((side, tag) => {
    rabbitArm(s, side, [0.3, 0.68, 0.04], [0.48, 0.52, 0.18], "#f3bd84", "#fff4e6", 0.082);
    pawFoot(s, `leg${tag}`, "#f3bd84", "#fff4e6", [side * 0.2, 0.26, 0.02], 0.115, { long: 1.4 });
  });
  // Flor dorada de miel en la patita derecha
  s.sweep("armR", "#52b788", [[0.48, 0.52, 0.2], [0.54, 0.74, 0.22], [0.58, 0.88, 0.22]], () => 0.018, { steps: 10, seg: 8 });
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    s.blob("armR", i % 2 ? "#ffd166" : "#fff3b0", [0.58 + Math.cos(a) * 0.075, 0.9 + Math.sin(a) * 0.075, 0.24], [0.055, 0.038, 0.024], { rot: [0, 0, a] });
  }
  s.blob("armR", "#f28a2e", [0.58, 0.9, 0.26], [0.045, 0.045, 0.035]);
  puffTail(s, "#fff4e6", [0, 0.36, -0.4], 0.19);
  return {
    head: host,
    body: { p: [0, 0.5, 0], r: [0.42, 0.34, 0.38] },
    eyes: [0.48, 0.06],
    mouth,
    crown: [0, 1.48, 0.02],
  };
}

// ── Orejudo (child): Holland Lop lavanda con orejas caídas ─

function conejoLop(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.04, 0.02], r: [0.47, 0.42, 0.43] };
  s.pivot("head", [0, 0.68, 0]);
  s.sweep(
    "body",
    furCoat("#cbb8ff", "#9775fa", "#fbf8ff", 0.54),
    [
      [0, 0.26, -0.04],
      [0, 0.52, 0],
      [0, 0.76, 0.02],
    ],
    (t) => 0.36 + Math.sin(t * Math.PI * 0.85) * 0.08 - t * 0.12,
    { steps: 24, seg: 26 }
  );
  s.blob("head", "#cbb8ff", host.p, host.r);
  // Flequillo sedoso
  s.shell("head", "#fbf8ff", host, (az) => (Math.abs(az) < 0.85 ? 0.62 - Math.abs(Math.sin(az * 4)) * 0.16 : 0.88), { out: 1.06 });
  blush(s, host, "#ff9ebb", 0.74, -0.2);
  rabbitEars(s, [0.36, 1.24, 0.02], 0.72, 0.16, "#a98cf5", "#ffccd5", undefined, "lop");
  // Lazo rosa en pecho y flor en oreja
  both((side) => s.blob("body", "#ff8cb8", [side * 0.095, 0.72, 0.36], [0.095, 0.07, 0.036], { rot: [0, 0, side * 0.32] }));
  s.blob("body", "#ffd166", [0, 0.72, 0.39], [0.04, 0.04, 0.03]);
  s.blob("hat", "#ff8cb8", [0.32, 1.38, 0.2], [0.085, 0.065, 0.04]);
  s.blob("hat", "#fff3b0", [0.32, 1.38, 0.24], [0.035, 0.035, 0.025]);
  const mouth = rabbitMuzzle(s, host, "#fbf8ff", "#ff7fa0", true);
  both((side, tag) => {
    rabbitArm(s, side, [0.3, 0.66, 0.04], [0.46, 0.48, 0.16], "#cbb8ff", "#fbf8ff", 0.084);
    pawFoot(s, `leg${tag}`, "#cbb8ff", "#fbf8ff", [side * 0.2, 0.26, 0.02], 0.115, { long: 1.4 });
  });
  puffTail(s, "#fbf8ff", [0, 0.34, -0.4], 0.2);
  return {
    head: host,
    body: { p: [0, 0.5, 0], r: [0.42, 0.34, 0.38] },
    eyes: [0.46, 0.04],
    mouth,
    crown: [0, 1.46, 0.02],
  };
}

// ── Liebre (teen): estilizada, bandana roja y orejas altas ─

function liebre(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.4, 0.06], r: [0.43, 0.4, 0.42] };
  s.pivot("head", [0, 1.04, 0.04]);
  s.sweep(
    "body",
    furCoat("#d99f6c", "#7d4f2e", "#fff1de", 0.5),
    [
      [0, 0.42, -0.06],
      [0, 0.72, 0],
      [0, 1.04, 0.04],
    ],
    (t) => 0.29 + Math.sin(t * Math.PI * 0.85) * 0.09 - t * 0.1,
    { steps: 28, seg: 26 }
  );
  s.blob("head", "#d99f6c", host.p, host.r, { taper: 0.08 });
  s.patch("head", "#fff1de", host, [0, 0.38], [0.09, 0.45], { lift: 0.014, point: 0.55 });
  blush(s, host, "#ff9d8a", 0.76, -0.22);
  rabbitEars(s, [0.19, 1.72, -0.04], 0.98, 0.145, "#d99f6c", "#ffbfd1", "#4a2c1d");
  // Bandana roja de corredora con cintas al viento
  s.solid("hat", "#ff4d4d", new THREE.TorusGeometry(0.42, 0.048, 10, 32), [0, 1.56, 0.04], [Math.PI / 2 - 0.1, 0, 0]);
  both((side) => {
    s.sweep("hat", "#ff4d4d", [[side * 0.06, 1.52, -0.36], [side * 0.18, 1.44, -0.58], [side * 0.26, 1.28, -0.7]], (t) => 0.055 * (1 - t * 0.35), { steps: 12, seg: 8, flat: 0.35 });
  });
  const mouth = rabbitMuzzle(s, host, "#fff1de", "#e0567a", true);
  both((side, tag) => {
    rabbitArm(s, side, [0.28, 0.92, 0.04], [0.46, 0.7, 0.18], "#d99f6c", "#7d4f2e", 0.082);
    pawFoot(s, `leg${tag}`, "#d99f6c", "#7d4f2e", [side * 0.19, 0.4, -0.02], 0.115, { long: 1.55 });
  });
  puffTail(s, "#7d4f2e", [0, 0.48, -0.38], 0.18);
  return {
    head: host,
    body: { p: [0, 0.72, 0], r: [0.38, 0.4, 0.36] },
    eyes: [0.48, 0.06],
    mouth,
    crown: [0, 1.8, 0.04],
  };
}

// ── Copo / Conejo de Nieve (teen): bufanda y cristal polar ─

function conejoNieve(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.36, 0.02], r: [0.47, 0.4, 0.43] };
  s.pivot("head", [0, 1.0, 0]);
  s.sweep(
    "body",
    furCoat("#f4f9ff", "#bcd3f2", "#ffffff", 0.45),
    [
      [0, 0.36, -0.04],
      [0, 0.68, 0],
      [0, 1.0, 0.02],
    ],
    (t) => 0.38 + Math.sin(t * Math.PI * 0.85) * 0.1 - t * 0.12,
    { steps: 26, seg: 28 }
  );
  s.blob("head", "#f4f9ff", host.p, host.r);
  blush(s, host, "#ffb3d1", 0.76, -0.22);
  rabbitEars(s, [0.22, 1.68, -0.04], 0.76, 0.155, "#f4f9ff", "#ffd1e6", "#90e0ef");
  scarfWrap(s, "body", "#5fb3f2", "#ffffff", 0.98, 0.34, 1);
  // Copo cristalino de hielo sobre la frente
  s.as("glow", () => star(s, "hat", "#a5f3fc", [0, 1.76, 0.18], 0.085, [0.15, 0, 0]));
  s.as("veil", () => {
    s.solid("body", "#bae6fd", new THREE.TorusGeometry(0.46, 0.03, 8, 32), [0, 0.48, 0], [Math.PI / 2, 0, 0]);
  });
  const mouth = rabbitMuzzle(s, host, "#ffffff", "#ff8fb8", true);
  both((side, tag) => {
    rabbitArm(s, side, [0.34, 0.88, 0.04], [0.54, 0.66, 0.18], "#f4f9ff", "#cfe2fa", 0.092);
    pawFoot(s, `leg${tag}`, "#f4f9ff", "#cfe2fa", [side * 0.21, 0.36, 0.02], 0.125, { long: 1.4 });
  });
  puffTail(s, "#ffffff", [0, 0.46, -0.44], 0.25);
  return {
    head: host,
    body: { p: [0, 0.68, 0], r: [0.46, 0.4, 0.42] },
    eyes: [0.46, 0.04],
    mouth,
    crown: [0, 1.76, 0.02],
  };
}

// ── Conejo Lunar (adult): aureola de estrellas y media luna ─

function conejoLuna(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.64, 0.04], r: [0.45, 0.42, 0.42] };
  s.pivot("head", [0, 1.24, 0.02]);
  s.sweep(
    "body",
    furCoat("#ddd2ff", "#9c80f0", "#ffffff", 0.5),
    [
      [0, 0.44, -0.04],
      [0, 0.82, 0],
      [0, 1.22, 0.02],
    ],
    (t) => 0.34 + Math.sin(t * Math.PI * 0.85) * 0.12 - t * 0.14,
    { steps: 30, seg: 28 }
  );
  // Esclavina lunar blanca
  s.lathe(
    "body",
    (t) => mix("#ffffff", "#e5dbff", t),
    [
      [0.24, 1.22],
      [0.44, 1.06],
      [0.52, 0.88],
    ],
    { fold: (t, a) => 0.08 * t * Math.cos(a * 8), steps: 14, seg: 48 }
  );
  s.blob("head", "#ddd2ff", host.p, host.r);
  blush(s, host, "#ffb3d1", 0.74, -0.2);
  rabbitEars(s, [0.21, 1.98, -0.04], 0.94, 0.15, "#cbbcff", "#fff0f8", "#fff0a8");
  // Media luna dorada en la frente
  const moon = new THREE.Shape();
  moon.absarc(0, 0, 0.13, -1.2, 1.2 + Math.PI * 0.55, false);
  moon.absarc(0.06, 0.02, 0.095, 1.2 + Math.PI * 0.45, -1.0, true);
  s.solid("hat", "#ffd23f", new THREE.ExtrudeGeometry(moon, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), [0, 1.92, 0.36], [-0.45, 0, 2.4]);
  // Aureola y estrellas orbitando
  s.pivot("orbit", [0, 1.18, 0]);
  s.solid("body", "#ffe07a", new THREE.TorusGeometry(0.88, 0.026, 10, 64), [0, 1.46, -0.52]);
  s.as("glow", () => {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      star(s, "orbit", "#ffd23f", [Math.sin(a) * 0.96, 1.2 + Math.sin(a * 2) * 0.24, Math.cos(a) * 0.96], i % 2 ? 0.08 : 0.11, [0, a, 0]);
    }
  });
  s.as("veil", () => {
    s.solid("orbit", "#e5dbff", new THREE.TorusGeometry(0.96, 0.018, 8, 48), [0, 1.26, 0], [Math.PI / 2 - 0.16, 0, 0]);
  });
  const mouth = rabbitMuzzle(s, host, "#ffffff", "#ff8fb8", true);
  both((side, tag) => {
    rabbitArm(s, side, [0.34, 1.06, 0.04], [0.54, 0.78, 0.2], "#ddd2ff", "#ffffff", 0.095);
    pawFoot(s, `leg${tag}`, "#ddd2ff", "#ffffff", [side * 0.22, 0.42, 0.02], 0.13, { long: 1.42 });
  });
  puffTail(s, "#fff0a8", [0, 0.56, -0.44], 0.24);
  return {
    head: host,
    body: { p: [0, 0.82, 0], r: [0.46, 0.46, 0.42] },
    eyes: [0.48, 0.06],
    mouth,
    crown: [0, 2.06, 0.04],
  };
}

// ── Conejo Chef (adult): toque plisado y gran zanahoria ───

function conejoZanahoria(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.62, 0.04], r: [0.48, 0.42, 0.44] };
  s.pivot("head", [0, 1.22, 0.02]);
  s.sweep(
    "body",
    furCoat("#ffd09a", "#d98f4a", "#fff6ea", 0.56),
    [
      [0, 0.42, -0.04],
      [0, 0.82, 0],
      [0, 1.22, 0.02],
    ],
    (t) => 0.42 + Math.sin(t * Math.PI * 0.85) * 0.1 - t * 0.14,
    { steps: 28, seg: 30 }
  );
  // Delantal blanco con bolsillo naranja
  s.patch("body", "#ffffff", { p: [0, 0.8, 0.02], r: [0.48, 0.46, 0.45] }, [0, -0.1], [0.76, 0.85], { lift: 0.04 });
  s.patch("body", "#ff8c42", { p: [0, 0.8, 0.02], r: [0.48, 0.46, 0.45] }, [0, -0.3], [0.28, 0.2], { lift: 0.065 });
  scarfWrap(s, "body", "#ff8c42", "#ffffff", 1.18, 0.34, -1);
  s.blob("head", "#ffd09a", host.p, host.r);
  blush(s, host, "#ff9d8a", 0.76, -0.22);
  rabbitEars(s, [0.26, 1.92, -0.06], 0.82, 0.15, "#ffd09a", "#ffc2d1");
  // Toque de chef alto en `hat`
  s.solid("hat", "#ffffff", new THREE.CylinderGeometry(0.24, 0.24, 0.26, 28), [0, 2.12, 0.06]);
  for (const [dx, dy, dz, r] of [
    [0, 2.34, 0.06, 0.2],
    [-0.16, 2.28, 0.08, 0.15],
    [0.16, 2.28, 0.08, 0.15],
    [0, 2.28, 0.2, 0.15],
    [0, 2.28, -0.08, 0.15],
  ]) {
    s.blob("hat", "#ffffff", [dx, dy, dz], [r, r * 0.78, r]);
  }
  const mouth = rabbitMuzzle(s, host, "#fff6ea", "#f0607f", true);
  both((side, tag) => {
    rabbitArm(s, side, [0.38, 1.04, 0.04], [0.62, 0.76, 0.22], "#ffd09a", "#fff6ea", 0.095);
    pawFoot(s, `leg${tag}`, "#ffd09a", "#fff6ea", [side * 0.23, 0.4, 0.02], 0.135, { long: 1.4 });
  });
  // Gran zanahoria en mano derecha
  s.sweep(
    "armR",
    (t) => ((t * 5) % 1 < 0.14 ? "#d95d1e" : "#ff7f24"),
    [
      [0.64, 0.46, 0.26],
      [0.66, 0.72, 0.28],
      [0.68, 1.08, 0.28],
    ],
    (t) => 0.03 + t * 0.12,
    { steps: 20, seg: 16 }
  );
  for (const a of [-0.45, 0, 0.45]) {
    s.blob("armR", "#51b84f", [0.68 + a * 0.2, 1.24, 0.28], [0.06, 0.18, 0.03], { rot: [0.1, 0, -a], taper: 0.55 });
  }
  puffTail(s, "#fff6ea", [0, 0.54, -0.46], 0.22);
  return {
    head: host,
    body: { p: [0, 0.8, 0], r: [0.5, 0.46, 0.45] },
    eyes: [0.46, 0.06],
    mouth,
    crown: [0, 2.04, 0.04],
  };
}

// ── Conejo Bosque (adult): corona de hojas y mochila ──────

function conejoBosque(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.6, 0.04], r: [0.44, 0.4, 0.42] };
  s.pivot("head", [0, 1.2, 0.02]);
  s.sweep(
    "body",
    furCoat("#b48860", "#70492b", "#f3e5d0", 0.52),
    [
      [0, 0.42, -0.04],
      [0, 0.8, 0],
      [0, 1.2, 0.02],
    ],
    (t) => 0.34 + Math.sin(t * Math.PI * 0.85) * 0.1 - t * 0.12,
    { steps: 28, seg: 26 }
  );
  // Capa corta verde de explorador
  s.lathe(
    "body",
    (t, a) => (Math.cos(a * 6) > 0.4 ? "#3f9a4a" : mix("#52b788", "#2d6a4f", t)),
    [
      [0.24, 1.22],
      [0.44, 1.04],
      [0.52, 0.88],
    ],
    { fold: (t, a) => 0.07 * t * Math.cos(a * 6), steps: 14, seg: 36 }
  );
  // Mochila de cuero con saco enrollado
  s.blob("body", "#8a5a34", [0, 0.88, -0.44], [0.32, 0.32, 0.19], { square: 3.2 });
  s.blob("body", "#a9713f", [0, 1.05, -0.49], [0.33, 0.14, 0.18], { square: 3 });
  s.blob("body", "#ffd166", [0, 0.94, -0.64], [0.06, 0.065, 0.025], { square: 4 });
  s.solid("body", "#40916c", new THREE.CylinderGeometry(0.11, 0.11, 0.54, 18), [0, 1.22, -0.46], [0, 0, Math.PI / 2]);
  s.blob("head", "#b48860", host.p, host.r);
  blush(s, host, "#e89882", 0.74, -0.22);
  rabbitEars(s, [0.22, 1.92, -0.04], 0.9, 0.15, "#b48860", "#e6b8a2", "#70492b");
  // Corona de hojas en `hat`
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    s.blob("hat", i % 2 ? "#5cc265" : "#3f9a4a", [Math.sin(a) * 0.4, 1.92, Math.cos(a) * 0.36 + 0.04], [0.08, 0.16, 0.03], { rot: [Math.cos(a) * 0.55, a, 0.8], taper: 0.55 });
  }
  const mouth = rabbitMuzzle(s, host, "#f3e5d0", "#c9586e", true);
  both((side, tag) => {
    rabbitArm(s, side, [0.34, 1.04, 0.04], [0.52, 0.76, 0.18], "#b48860", "#70492b", 0.09);
    pawFoot(s, `leg${tag}`, "#b48860", "#70492b", [side * 0.21, 0.4, 0.02], 0.125, { long: 1.48 });
  });
  puffTail(s, "#f3e5d0", [0, 0.5, -0.42], 0.18);
  return {
    head: host,
    body: { p: [0, 0.8, 0], r: [0.46, 0.44, 0.42] },
    eyes: [0.48, 0.06],
    mouth,
    crown: [0, 2.0, 0.04],
  };
}

export const RABBITS: Record<string, Look> = {
  gazapo: {
    main: "#ffe9ef",
    dark: "#f3b5c9",
    light: "#ffffff",
    feet: "rabbit",
    eye: { size: 1.04 },
    sculpt: gazapo,
  },
  conejo_miel: {
    main: "#f3bd84",
    dark: "#cc8a4e",
    light: "#fff4e6",
    feet: "rabbit",
    eye: { size: 1.0 },
    sculpt: conejoMiel,
  },
  conejo_lop: {
    main: "#cbb8ff",
    dark: "#9775fa",
    light: "#fbf8ff",
    ears: "lop",
    feet: "rabbit",
    eye: { color: "#5b21b6", lashes: "#4c1d95", size: 0.96 },
    sculpt: conejoLop,
  },
  liebre: {
    main: "#d99f6c",
    dark: "#7d4f2e",
    light: "#fff1de",
    feet: "rabbit",
    eye: { color: "#b45309", pupil: "round", size: 0.94, tilt: 0.12 },
    sculpt: liebre,
  },
  conejo_nieve: {
    main: "#f4f9ff",
    dark: "#bcd3f2",
    light: "#ffffff",
    feet: "rabbit",
    eye: { color: "#1d4ed8", lashes: "#1e3a8a", size: 0.94 },
    sculpt: conejoNieve,
  },
  conejo_luna: {
    main: "#ddd2ff",
    dark: "#9c80f0",
    light: "#ffffff",
    feet: "rabbit",
    eye: { color: "#3a2a7a", lashes: "#2e1065", size: 0.92 },
    sculpt: conejoLuna,
  },
  conejo_zanahoria: {
    main: "#ffd09a",
    dark: "#d98f4a",
    light: "#fff6ea",
    feet: "rabbit",
    eye: { size: 0.96 },
    sculpt: conejoZanahoria,
  },
  conejo_bosque: {
    main: "#b48860",
    dark: "#70492b",
    light: "#f3e5d0",
    feet: "rabbit",
    eye: { color: "#166534", pupil: "round", size: 0.92 },
    sculpt: conejoBosque,
  },
};
