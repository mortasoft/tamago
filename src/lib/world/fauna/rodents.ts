import * as THREE from "three";
import type { Figure, Look } from "../anatomy";
import type { Host, Sculpt, V3 } from "../sculpt";
import { blush, both, furCoat, mix, pawFoot, pawHand, scarfWrap, smooth, whiskers, type Side } from "./kit";

/** Roedores: orejas parabólicas, bigotes, semillas, quesos, colas de pluma y capibara zen. */

function roundEars(s: Sculpt, base: V3, r: number, color: string, inner: string, notch = false) {
  both((side, tag) => {
    const joint = `ear${tag}` as const;
    const pivot: V3 = [base[0] * side, base[1], base[2]];
    s.pivot(joint, pivot);
    const scale = notch && side > 0 ? 0.94 : 1;
    s.blob(joint, color, [pivot[0] + side * r * 0.45, pivot[1] + r * 0.55, pivot[2]], [r * scale, r * scale, r * 0.34], { rot: [0, side * 0.22, -side * 0.45] });
    s.blob(joint, inner, [pivot[0] + side * r * 0.46, pivot[1] + r * 0.53, pivot[2] + r * 0.24], [r * 0.66 * scale, r * 0.66 * scale, r * 0.18], { rot: [0, side * 0.22, -side * 0.45] });
  });
}

function mouseMuzzle(s: Sculpt, host: Host, light: string, nose: string, hasWhiskers = true): V3 {
  const z = host.p[2] + host.r[2] * 0.9;
  const y = host.p[1] - host.r[1] * 0.24;
  s.blob("head", light, [0, y, z], [0.18, 0.13, 0.18]);
  s.blob("head", nose, [0, y + 0.048, z + 0.165], [0.056, 0.048, 0.046]);
  s.blob("head", "#ffffff", [0, y - 0.11, z + 0.09], [0.044, 0.046, 0.022], { square: 4 });
  if (hasWhiskers) whiskers(s, "head", "#4a4358", [0.14, y - 0.01, z + 0.08], 0.055, 0.24);
  return [0, y - 0.02, z + 0.16];
}

function mouseTail(s: Sculpt, color: string, base: V3, scale = 1) {
  s.pivot("tail", base).pivot("flow", [base[0] + 0.42 * scale, base[1] + 0.04 * scale, base[2] - 0.16 * scale]);
  s.sweep(
    "tail",
    color,
    [
      base,
      [base[0] + 0.24 * scale, base[1] - 0.12 * scale, base[2] - 0.16 * scale],
      [base[0] + 0.44 * scale, base[1] + 0.04 * scale, base[2] - 0.16 * scale],
    ],
    (t) => (0.048 - 0.014 * t) * scale,
    { steps: 14, seg: 10 }
  );
  s.sweep(
    "flow",
    color,
    [
      [base[0] + 0.42 * scale, base[1] + 0.04 * scale, base[2] - 0.16 * scale],
      [base[0] + 0.56 * scale, base[1] + 0.34 * scale, base[2] - 0.08 * scale],
      [base[0] + 0.72 * scale, base[1] + 0.48 * scale, base[2]],
    ],
    (t) => (0.034 - 0.018 * t) * scale,
    { steps: 16, seg: 10 }
  );
}

function rodentArm(s: Sculpt, side: Side, at: V3, to: V3, armColor: string, handColor: string, r = 0.082) {
  const tag = side < 0 ? "L" : "R";
  const joint = `arm${tag}` as const;
  const p0: V3 = [at[0] * side, at[1], at[2]];
  const p1: V3 = [to[0] * side, to[1], to[2]];
  s.pivot(joint, p0);
  s.sweep(joint, armColor, [p0, [(p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, (p0[2] + p1[2]) * 0.5], p1], (t) => r * (1.02 - 0.18 * t), { steps: 12, seg: 10 });
  pawHand(s, joint, armColor, handColor, p1, r * 0.96, side);
}

// ── Ratoncito (baby): orejas satélite y cola rosa sin brazos

function ratoncito(s: Sculpt): Figure {
  const host: Host = { p: [0, 0.72, 0.02], r: [0.46, 0.44, 0.44] };
  s.pivot("head", [0, 0.34, 0]);
  s.blob("body", "#d3dce1", [0, 0.36, 0], [0.4, 0.26, 0.38]);
  s.blob("head", "#d3dce1", host.p, host.r, { taper: 0.04 });
  blush(s, host, "#ff9ebb", 0.76, -0.2);
  roundEars(s, [0.34, 0.98, -0.02], 0.24, "#d3dce1", "#ffb3c9");
  const mouth = mouseMuzzle(s, host, "#ffffff", "#ff8cb8", true);
  both((side, tag) => {
    pawFoot(s, `leg${tag}`, "#d3dce1", "#ffc2d2", [side * 0.19, 0.16, 0.04], 0.095);
  });
  mouseTail(s, "#ff9ebb", [0, 0.3, -0.36], 0.85);
  return {
    head: host,
    body: { p: [0, 0.36, 0], r: [0.42, 0.26, 0.38] },
    eyes: [0.46, 0.06],
    mouth,
    crown: [0, 1.16, 0.02],
  };
}

// ── Hámster (child): mofletes enormes y pipa de girasol ───

function hamster(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.02, 0.02], r: [0.48, 0.42, 0.44] };
  s.pivot("head", [0, 0.66, 0]);
  s.sweep(
    "body",
    furCoat("#f5bd78", "#cf8a3f", "#fffaf0", 0.5),
    [
      [0, 0.24, -0.02],
      [0, 0.52, 0],
      [0, 0.76, 0.02],
    ],
    (t) => 0.42 + Math.sin(t * Math.PI * 0.85) * 0.1 - t * 0.1,
    { steps: 24, seg: 28 }
  );
  s.blob("head", "#f5bd78", host.p, host.r);
  // Mofletes hinchados llenos de comida
  both((side) => {
    s.blob("head", "#fffaf0", [side * 0.38, 0.88, 0.18], [0.25, 0.22, 0.25]);
    s.patch("head", "#cf8a3f", host, [side * 0.16, 0.96], [0.055, 0.24], { lift: 0.02 });
  });
  blush(s, host, "#ff9ebb", 0.84, -0.22);
  roundEars(s, [0.36, 1.32, -0.02], 0.16, "#cf8a3f", "#ffc2d2");
  const mouth = mouseMuzzle(s, host, "#fffaf0", "#ff7f96", false);
  both((side, tag) => {
    rodentArm(s, side, [0.36, 0.66, 0.08], [0.54, 0.52, 0.22], "#f5bd78", "#ffd9c2", 0.082);
    pawFoot(s, `leg${tag}`, "#f5bd78", "#ffd9c2", [side * 0.22, 0.24, 0.04], 0.11);
  });
  // Semilla de girasol rayada en mano derecha
  s.blob("armR", "#3b302a", [0.56, 0.58, 0.28], [0.065, 0.115, 0.042], { rot: [0.1, 0, -0.25], taper: 0.6 });
  s.blob("armR", "#fff8e6", [0.56, 0.58, 0.32], [0.015, 0.095, 0.012], { rot: [0.1, 0, -0.25] });
  s.pivot("tail", [0, 0.34, -0.44]);
  s.blob("tail", "#fffaf0", [0, 0.34, -0.48], [0.11, 0.1, 0.1]);
  return {
    head: host,
    body: { p: [0, 0.5, 0], r: [0.5, 0.34, 0.44] },
    eyes: [0.46, 0.08],
    mouth,
    crown: [0, 1.44, 0.02],
  };
}

// ── Ratón Pillo (child): pañuelo rojo y parche en el ojo ──

function ratonPillo(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.08, 0.02], r: [0.45, 0.42, 0.42] };
  s.pivot("head", [0, 0.72, 0]);
  s.sweep(
    "body",
    furCoat("#93a0ae", "#55626f", "#eef1f4", 0.52),
    [
      [0, 0.28, -0.02],
      [0, 0.54, 0],
      [0, 0.78, 0.02],
    ],
    (t) => 0.32 + Math.sin(t * Math.PI * 0.85) * 0.07 - t * 0.1,
    { steps: 22, seg: 24 }
  );
  s.blob("head", "#93a0ae", host.p, host.r);
  s.patch("head", "#424c57", host, [0.46, 0.08], [0.3, 0.34], { lift: 0.014 });
  blush(s, host, "#ff9ebb", 0.78, -0.22);
  roundEars(s, [0.36, 1.36, -0.02], 0.24, "#93a0ae", "#ffb3c6", true);
  // Mechón rebelde en `hat`
  for (let i = -1; i <= 1; i += 1) {
    s.blob("hat", "#55626f", [i * 0.09, 1.52, 0.08], [0.055, 0.13, 0.048], { rot: [0.25, 0, -i * 0.42], taper: 0.8 });
  }
  scarfWrap(s, "body", "#e0453f", "#ffffff", 0.76, 0.31, 1);
  const mouth = mouseMuzzle(s, host, "#eef1f4", "#ff6f9c", true);
  both((side, tag) => {
    rodentArm(s, side, [0.29, 0.68, 0.04], [0.48, 0.5, 0.16], "#93a0ae", "#ffc2d2", 0.078);
    pawFoot(s, `leg${tag}`, "#93a0ae", "#ffc2d2", [side * 0.19, 0.28, 0.02], 0.105);
  });
  mouseTail(s, "#ff9ebb", [0, 0.36, -0.34], 0.98);
  return {
    head: host,
    body: { p: [0, 0.5, 0], r: [0.38, 0.34, 0.36] },
    eyes: [0.46, 0.06],
    mouth,
    crown: [0, 1.5, 0.02],
  };
}

// ── Ardilla (teen): bellota y gran cola de llama ──────────

function ardilla(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.38, 0.04], r: [0.44, 0.4, 0.42] };
  s.pivot("head", [0, 1.02, 0.02]);
  s.sweep(
    "body",
    furCoat("#dd6f4c", "#96401f", "#fff2df", 0.5),
    [
      [0, 0.38, -0.04],
      [0, 0.7, 0],
      [0, 1.02, 0.02],
    ],
    (t) => 0.33 + Math.sin(t * Math.PI * 0.85) * 0.08 - t * 0.11,
    { steps: 26, seg: 26 }
  );
  s.blob("head", "#dd6f4c", host.p, host.r);
  blush(s, host, "#ff9d8a", 0.76, -0.22);
  // Orejas puntiagudas con penachos
  both((side, tag) => {
    const joint = `ear${tag}` as const;
    s.pivot(joint, [side * 0.28, 1.66, -0.02]);
    s.blob(joint, "#dd6f4c", [side * 0.34, 1.84, -0.02], [0.115, 0.2, 0.075], { rot: [0, 0, -side * 0.28], taper: 0.75 });
    s.blob(joint, "#96401f", [side * 0.39, 2.04, -0.02], [0.04, 0.1, 0.036], { rot: [0, 0, -side * 0.32], taper: 0.85 });
  });
  const mouth = mouseMuzzle(s, host, "#fff2df", "#5a2618", true);
  both((side, tag) => {
    rodentArm(s, side, [0.3, 0.9, 0.04], [0.5, 0.68, 0.2], "#dd6f4c", "#96401f", 0.082);
    pawFoot(s, `leg${tag}`, "#dd6f4c", "#96401f", [side * 0.2, 0.36, 0.02], 0.115);
  });
  // Bellota en mano izquierda
  s.blob("armL", "#a8713c", [-0.54, 0.74, 0.24], [0.1, 0.12, 0.1], { taper: -0.4 });
  s.blob("armL", "#6e4524", [-0.54, 0.83, 0.24], [0.118, 0.065, 0.118]);
  s.blob("armL", "#5a361a", [-0.54, 0.92, 0.24], [0.02, 0.045, 0.02]);
  // Cola enorme en S con punta dorada
  s.pivot("tail", [0, 0.44, -0.34]).pivot("flow", [0.32, 1.08, -0.68]);
  s.sweep(
    "tail",
    (t) => mix("#dd6f4c", "#c45128", t),
    [
      [0, 0.46, -0.32],
      [0.24, 0.52, -0.6],
      [0.36, 1.04, -0.68],
    ],
    (t) => 0.16 + Math.sin(t * Math.PI * 0.7) * 0.14,
    { steps: 20, seg: 16 }
  );
  s.sweep(
    "flow",
    (t) => mix("#dd6f4c", "#f6b45a", smooth(t, 0.25, 0.9)),
    [
      [0.32, 1.08, -0.68],
      [0.34, 1.56, -0.58],
      [0.18, 1.9, -0.36],
    ],
    (t) => 0.26 * (1 - t * 0.55),
    { steps: 20, seg: 16 }
  );
  return {
    head: host,
    body: { p: [0, 0.68, 0], r: [0.4, 0.36, 0.38] },
    eyes: [0.48, 0.06],
    mouth,
    crown: [0, 1.78, 0.04],
  };
}

// ── Erizo (teen): cúpula de púas y hoja otoñal ────────────

function erizo(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.32, 0.06], r: [0.46, 0.42, 0.42] };
  s.pivot("head", [0, 0.96, 0.04]);
  s.sweep(
    "body",
    furCoat("#ecd3b8", "#7d6350", "#fff4e6", 0.48),
    [
      [0, 0.36, -0.02],
      [0, 0.68, 0],
      [0, 0.98, 0.04],
    ],
    (t) => 0.4 + Math.sin(t * Math.PI * 0.85) * 0.1 - t * 0.1,
    { steps: 24, seg: 26 }
  );
  s.blob("head", "#ecd3b8", host.p, host.r);
  blush(s, host, "#ff9ebb", 0.74, -0.2);
  roundEars(s, [0.32, 1.6, 0.06], 0.15, "#cfa988", "#ffc2d2");
  // Cúpula densa de púas (low-detail para mantener bajo el conteo de triángulos)
  const dome = (joint: "head" | "body", p: V3, r: V3, count: number, from: number) => {
    for (let i = 0; i < count; i += 1) {
      const u = (i + 0.5) / count;
      const el = from + (1.42 - from) * u;
      const az = Math.PI + (((i * 0.618) % 1) * 2 - 1) * 1.9;
      if (joint === "head" && Math.cos(az) > -0.05 && el < 0.75) continue;
      const d = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
      s.blob(
        joint,
        i % 3 ? "#6e5645" : "#c9ad92",
        [p[0] + d.x * r[0] * 1.06, p[1] + d.y * r[1] * 1.06, p[2] + d.z * r[2] * 1.06],
        [0.068, 0.18, 0.068],
        { rot: [e.x, e.y, e.z], taper: 0.88, detail: 7 }
      );
    }
  };
  dome("head", host.p, host.r, 46, 0.15);
  dome("body", [0, 0.7, -0.06], [0.46, 0.42, 0.42], 36, -0.65);
  // Hoja otoñal y baya roja sobre las púas (`hat`)
  s.blob("hat", "#e76f51", [0.18, 1.78, -0.06], [0.11, 0.19, 0.03], { rot: [0.3, 0.4, -0.75], taper: 0.55 });
  s.blob("hat", "#d62828", [0.06, 1.78, 0.04], [0.055, 0.055, 0.055]);
  const mouth = mouseMuzzle(s, host, "#fff4e6", "#3b2a26", false);
  both((side, tag) => {
    rodentArm(s, side, [0.36, 0.86, 0.08], [0.54, 0.64, 0.22], "#ecd3b8", "#cfa988", 0.088);
    pawFoot(s, `leg${tag}`, "#ecd3b8", "#cfa988", [side * 0.22, 0.34, 0.04], 0.115);
  });
  s.pivot("tail", [0, 0.42, -0.44]);
  s.blob("tail", "#6e5645", [0, 0.42, -0.48], [0.1, 0.09, 0.1]);
  return {
    head: host,
    body: { p: [0, 0.68, 0], r: [0.48, 0.42, 0.44] },
    eyes: [0.46, 0.06],
    mouth,
    crown: [0, 1.74, 0.06],
  };
}

// ── Capibara (adult): cuadrúpedo zen con mandarina y toalla

function capibara(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.56, 0.38], r: [0.46, 0.42, 0.46] };
  s.pivot("head", [0, 1.18, 0.24]);
  s.sweep(
    "body",
    furCoat("#b97f52", "#75492a", "#d19c6e", 0.6),
    [
      [0, 0.66, -0.58],
      [0, 0.78, -0.1],
      [0, 0.94, 0.24],
    ],
    (t) => 0.46 + Math.sin(t * Math.PI * 0.85) * 0.12 - t * 0.08,
    { steps: 28, seg: 28 }
  );
  // Toallita blanca de aguas termales doblada sobre el lomo
  s.blob("body", "#ffffff", [0, 1.32, -0.26], [0.3, 0.07, 0.22], { square: 3.4 });
  s.blob("body", "#90e0ef", [0, 1.32, -0.14], [0.31, 0.025, 0.04], { square: 3 });
  s.blob("head", "#b97f52", host.p, host.r, { square: 2.3 });
  // Hocico cuadrado característico de capibara
  s.blob("head", "#9c6740", [0, 1.44, 0.72], [0.3, 0.25, 0.28], { square: 3.2 });
  s.blob("head", "#4a2c1d", [0, 1.6, 0.94], [0.14, 0.062, 0.05]);
  roundEars(s, [0.34, 1.84, 0.26], 0.13, "#8f5a38", "#75492a");
  // Mandarina yuzu en `hat`
  s.blob("hat", "#ff9326", [0, 2.1, 0.38], [0.19, 0.175, 0.19]);
  s.blob("hat", "#5a7d32", [0, 2.27, 0.38], [0.032, 0.028, 0.032]);
  s.blob("hat", "#5cc265", [0.11, 2.29, 0.38], [0.09, 0.04, 0.028], { rot: [0.2, 0, -0.45] });
  both((side, tag) => {
    // 4 patas robustas de cuadrúpedo
    const arm = `arm${tag}` as const;
    s.pivot(arm, [side * 0.34, 0.72, 0.24]);
    s.sweep(arm, "#a87047", [[side * 0.34, 0.74, 0.24], [side * 0.36, 0.4, 0.24], [side * 0.36, 0.1, 0.26]], (t) => 0.15 - 0.02 * t, { steps: 14, seg: 12 });
    s.blob(arm, "#75492a", [side * 0.36, 0.09, 0.31], [0.14, 0.09, 0.18], { square: 2.5 });
    pawFoot(s, `leg${tag}`, "#a87047", "#75492a", [side * 0.36, 0.56, -0.48], 0.145);
  });
  s.pivot("tail", [0, 0.62, -0.78]);
  s.blob("tail", "#75492a", [0, 0.62, -0.82], [0.1, 0.1, 0.1]);
  return {
    head: host,
    body: { p: [0, 0.78, -0.15], r: [0.56, 0.46, 0.62] },
    eyes: [0.64, 0.14],
    mouth: [0, 1.36, 0.99],
    crown: [0, 1.98, 0.38],
  };
}

// ── Ratón Gourmet (adult): toque de chef y cuña de queso ──

function ratonQueso(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.6, 0.04], r: [0.46, 0.42, 0.43] };
  s.pivot("head", [0, 1.2, 0.02]);
  s.sweep(
    "body",
    furCoat("#b3bfcb", "#6d7a88", "#fbfcfd", 0.54),
    [
      [0, 0.4, -0.02],
      [0, 0.78, 0],
      [0, 1.2, 0.02],
    ],
    (t) => 0.39 + Math.sin(t * Math.PI * 0.85) * 0.1 - t * 0.14,
    { steps: 28, seg: 28 }
  );
  // Chaleco y pajarita roja gourmet
  s.patch("body", "#ffffff", { p: [0, 0.8, 0], r: [0.45, 0.44, 0.43] }, [0, -0.06], [0.7, 0.86], { lift: 0.036 });
  for (const y of [0.92, 0.76, 0.6]) s.blob("body", "#ffd166", [0, y, 0.46], [0.032, 0.032, 0.02]);
  both((side) => s.blob("body", "#ff5c6c", [side * 0.1, 1.12, 0.38], [0.1, 0.072, 0.038], { rot: [0, 0, side * 0.32] }));
  s.blob("body", "#d6384c", [0, 1.12, 0.41], [0.042, 0.042, 0.03]);
  s.blob("head", "#b3bfcb", host.p, host.r);
  blush(s, host, "#ff9ebb", 0.76, -0.22);
  roundEars(s, [0.36, 1.88, -0.02], 0.24, "#b3bfcb", "#ffc2d2");
  // Toque de chef francés
  s.solid("hat", "#ffffff", new THREE.CylinderGeometry(0.22, 0.22, 0.2, 24), [0, 2.1, 0.04]);
  s.blob("hat", "#ffffff", [0, 2.26, 0.04], [0.28, 0.14, 0.26]);
  const mouth = mouseMuzzle(s, host, "#fbfcfd", "#ff6f9c", true);
  both((side, tag) => {
    rodentArm(s, side, [0.36, 1.02, 0.04], [0.58, 0.74, 0.22], "#b3bfcb", "#ffc2d2", 0.09);
    pawFoot(s, `leg${tag}`, "#b3bfcb", "#ffc2d2", [side * 0.22, 0.4, 0.02], 0.125);
  });
  // Cuña de queso suizo en mano derecha
  const wedge = new THREE.Shape();
  wedge.moveTo(-0.2, -0.11).lineTo(0.2, -0.11).lineTo(0.2, 0.15).lineTo(-0.2, -0.11);
  s.solid("armR", "#ffd23f", new THREE.ExtrudeGeometry(wedge, { depth: 0.18, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 2 }), [0.64, 0.84, 0.22]);
  for (const [dx, dy, r] of [[0.08, 0.05, 0.04], [0, 0, 0.028], [0.14, -0.02, 0.026]]) {
    s.blob("armR", "#e09f1f", [0.64 + dx, 0.84 + dy, 0.42], [r, r, 0.015]);
  }
  mouseTail(s, "#ff9ebb", [0, 0.48, -0.38], 1.05);
  return {
    head: host,
    body: { p: [0, 0.8, 0], r: [0.46, 0.44, 0.43] },
    eyes: [0.46, 0.06],
    mouth,
    crown: [0, 2.02, 0.04],
  };
}

// ── Chinchilla (adult): orejas de terciopelo y cola nube ──

function chinchilla(s: Sculpt): Figure {
  const host: Host = { p: [0, 1.62, 0.04], r: [0.48, 0.42, 0.44] };
  s.pivot("head", [0, 1.24, 0.02]);
  s.sweep(
    "body",
    furCoat("#cfd6e2", "#8d98ad", "#ffffff", 0.48),
    [
      [0, 0.4, -0.02],
      [0, 0.8, 0],
      [0, 1.22, 0.02],
    ],
    (t) => 0.42 + Math.sin(t * Math.PI * 0.85) * 0.12 - t * 0.12,
    { steps: 28, seg: 28 }
  );
  // Gorguera de terciopelo blanco
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    s.blob("body", "#ffffff", [Math.sin(a) * 0.36, 1.18, Math.cos(a) * 0.34], [0.14, 0.16, 0.11]);
  }
  s.blob("head", "#cfd6e2", host.p, host.r);
  both((side) => s.blob("head", "#e6ebf3", [side * 0.44, 1.5, 0.08], [0.16, 0.18, 0.16]));
  blush(s, host, "#ff99c8", 0.78, -0.2);
  roundEars(s, [0.38, 1.9, -0.02], 0.28, "#aab4c6", "#ffb8d8");
  const mouth = mouseMuzzle(s, host, "#ffffff", "#ff7fae", true);
  both((side, tag) => {
    rodentArm(s, side, [0.38, 1.04, 0.04], [0.58, 0.78, 0.2], "#cfd6e2", "#ffd6e6", 0.095);
    pawFoot(s, `leg${tag}`, "#cfd6e2", "#ffd6e6", [side * 0.23, 0.4, 0.02], 0.13);
  });
  // Cola mullida en nube ascendente
  s.pivot("tail", [0, 0.48, -0.42]).pivot("flow", [0.42, 1.02, -0.6]);
  for (const [x, y, z, r, c] of [
    [0.2, 0.54, -0.52, 0.18, "#cfd6e2"],
    [0.36, 0.78, -0.6, 0.22, "#aab4c6"],
  ] as const) {
    s.blob("tail", c, [x, y, z], [r, r, r * 0.9]);
  }
  for (const [x, y, z, r, c] of [
    [0.46, 1.12, -0.62, 0.24, "#cfd6e2"],
    [0.48, 1.44, -0.56, 0.22, "#aab4c6"],
    [0.42, 1.68, -0.48, 0.18, "#ffffff"],
  ] as const) {
    s.blob("flow", c, [x, y, z], [r, r * 1.05, r * 0.88]);
  }
  return {
    head: host,
    body: { p: [0, 0.8, 0], r: [0.52, 0.44, 0.46] },
    eyes: [0.46, 0.06],
    mouth,
    crown: [0, 2.04, 0.04],
  };
}

export const RODENTS: Record<string, Look> = {
  ratoncito: {
    main: "#d3dce1",
    dark: "#90a4ae",
    light: "#ffffff",
    eye: { size: 1.04 },
    sculpt: ratoncito,
  },
  hamster: {
    main: "#f5bd78",
    dark: "#cf8a3f",
    light: "#fffaf0",
    eye: { size: 1.02 },
    sculpt: hamster,
  },
  raton_pillo: {
    main: "#93a0ae",
    dark: "#55626f",
    light: "#eef1f4",
    eye: { size: 1.0, tilt: 0.12 },
    sculpt: ratonPillo,
  },
  ardilla: {
    main: "#dd6f4c",
    dark: "#96401f",
    light: "#fff2df",
    eye: { size: 0.98 },
    sculpt: ardilla,
  },
  erizo: {
    main: "#ecd3b8",
    dark: "#6e5645",
    light: "#fff4e6",
    eye: { size: 0.96 },
    sculpt: erizo,
  },
  capibara: {
    main: "#b97f52",
    dark: "#75492a",
    light: "#9c6740",
    fours: true,
    seat: 0.28,
    eye: { size: 0.82, shape: [1.05, 0.72] },
    sculpt: capibara,
  },
  raton_queso: {
    main: "#b3bfcb",
    dark: "#6d7a88",
    light: "#fbfcfd",
    eye: { size: 0.96 },
    sculpt: ratonQueso,
  },
  chinchilla: {
    main: "#cfd6e2",
    dark: "#8d98ad",
    light: "#ffffff",
    eye: { color: "#4c1d95", lashes: "#3b0764", size: 0.96 },
    sculpt: chinchilla,
  },
};
