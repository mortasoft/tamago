import * as THREE from "three";
import {
  both,
  clawFoot,
  featherWings,
  flip,
  gem,
  horn,
  mix,
  petal,
  ramp,
  shift,
  smooth,
  star,
  type Side,
} from "../mythic/kit";
import type { Host, JointName, Sculpt, V3 } from "../sculpt";

export { both, clawFoot, featherWings, flip, gem, horn, mix, petal, ramp, shift, smooth, star, type Side };

/** Pelaje con lomo oscuro y vientre claro según la normal. */
export const furCoat = (main: string, dark: string, light: string, belly = 0.52) =>
  (_t: number, n: THREE.Vector3) => {
    if (n.z > belly) return new THREE.Color(light);
    return mix(main, dark, smooth(-n.z, 0.08, 1) * 0.58);
  };

/** Igual que `furCoat`, pero para torneados (`lathe`), que reciben el acimut. */
export const latheFur = (main: string, dark: string, light: string, belly = 0.52) =>
  (_t: number, a: number) => {
    const z = Math.cos(a);
    if (z > belly) return new THREE.Color(light);
    return mix(main, dark, smooth(-z, 0.08, 1) * 0.58);
  };

/** Rubor suave sobre las mejillas de un elipsoide. */
export const blush = (s: Sculpt, host: Host, color: string, az = 0.76, el = -0.26, size: [number, number] = [0.16, 0.095]) =>
  both((side) => s.patch("head", color, host, [side * az, el], size, { lift: 0.015 }));

/** Pluma curva y suave con nervio central claro. */
export function plumeFeather(
  s: Sculpt,
  joint: JointName,
  color: string,
  tip: string,
  at: V3,
  side: Side,
  rot: V3,
  len: number,
  wide: number
) {
  const shape = petal([
    [0, 0],
    [len * 0.34, wide],
    [len * 0.78, wide * 0.88],
    [len, 0.04 * wide],
    [len * 0.76, -wide * 0.68],
    [len * 0.3, -wide * 0.72],
  ]);
  s.sheet(
    joint,
    (q, _k, x, y) =>
      Math.abs(y) < wide * 0.09 && q < 0.94
        ? mix(color, "#ffffff", 0.45)
        : mix(color, tip, smooth(x / len, 0.32, 1)),
    shape,
    { at, side, rot, from: [len * 0.45, 0], bend: (x) => -0.18 * x * x, thick: 0.012, rings: 5, seg: 28 }
  );
}

/** Ala-brazo emplumada en capas conectada a armL/armR para que `this.winged` la aletee. */
export function birdWingArm(
  s: Sculpt,
  at: V3,
  k: number,
  colors: { covert: string; mid: string; tip: string },
  open = 0.45
) {
  both((side, tag) => {
    const joint = `arm${tag}` as const;
    const pivot: V3 = [at[0] * side, at[1], at[2]];
    s.pivot(joint, pivot);
    s.blob(joint, colors.covert, [pivot[0] + side * 0.14 * k, pivot[1] - 0.12 * k, pivot[2] - 0.02], [0.14 * k, 0.24 * k, 0.16 * k], {
      rot: [0.12, 0, side * open],
      taper: -0.35,
    });
    for (let i = 0; i < 4; i += 1) {
      const len = (0.34 - i * 0.045) * k;
      plumeFeather(
        s,
        joint,
        i < 2 ? colors.mid : colors.covert,
        colors.tip,
        [at[0] + 0.14 * k, at[1] - 0.12 * k - i * 0.055 * k, at[2] - 0.02 - i * 0.015],
        side,
        [0.12 - i * 0.06, -0.32, -0.82 - i * 0.14],
        len,
        0.085 * k
      );
    }
  });
}

/** Pata de ave apoyada sobre y = 0. */
export function birdFoot(
  s: Sculpt,
  joint: JointName,
  footColor: string,
  legColor: string,
  [x, hipY, z]: V3,
  r: number,
  kind: "bird" | "web" | "talon" = "bird"
) {
  s.pivot(joint, [x, hipY, z]);
  s.blob(joint, legColor, [x, hipY - 0.02, z], [r * 0.95, r * 1.05, r * 1.0]);
  s.sweep(
    joint,
    footColor,
    [
      [x, hipY - r * 0.4, z],
      [x, hipY * 0.46, z - r * 0.12],
      [x, 0.055, z],
    ],
    (t) => Math.max(0.032, r * (0.48 - 0.16 * t)),
    { steps: 12, seg: 10 }
  );
  if (kind === "web") {
    s.blob(joint, footColor, [x, 0.042, z + r * 1.05], [r * 1.18, 0.042, r * 1.32], { taper: -0.35, square: 2.2 });
  }
  for (const a of [-0.52, 0, 0.52]) {
    const len = kind === "talon" ? r * 1.45 : r * 1.25;
    s.blob(
      joint,
      footColor,
      [x + Math.sin(a) * len * 0.75, 0.042, z + Math.cos(a) * len * 0.72],
      [r * 0.3, 0.04, len * 0.65],
      { rot: [0, a, 0], taper: kind === "talon" ? 0.5 : 0.25 }
    );
    if (kind === "talon") {
      s.blob(
        joint,
        "#2f2a2a",
        [x + Math.sin(a) * len * 1.22, 0.03, z + Math.cos(a) * len * 1.18],
        [r * 0.14, 0.032, r * 0.24],
        { rot: [0.35, a, 0], taper: 0.85 }
      );
    }
  }
  // Espolón o dedo trasero para estabilidad visual
  s.blob(joint, footColor, [x, 0.042, z - r * 0.62], [r * 0.26, 0.038, r * 0.45], { taper: 0.4 });
}

/** Pata trasera mullida de mamífero apoyada en y = 0. */
export function pawFoot(
  s: Sculpt,
  joint: JointName,
  legColor: string,
  footColor: string,
  [x, hipY, z]: V3,
  r: number,
  opts: { long?: number; sock?: string } = {}
) {
  const long = opts.long ?? 1;
  s.pivot(joint, [x, hipY, z]);
  if (hipY > 0.14) {
    s.sweep(
      joint,
      (t) => (opts.sock ? mix(legColor, opts.sock, smooth(t, 0.52, 0.68)) : legColor),
      [
        [x, hipY, z],
        [x, hipY * 0.54, z - r * 0.15],
        [x, r * 0.72, z + r * 0.1],
      ],
      (t) => r * (1.02 - 0.18 * t),
      { steps: 14, seg: 12 }
    );
  }
  const c: V3 = [x, r * 0.62, z + r * 0.45 * long];
  const fColor = opts.sock ?? footColor;
  s.blob(joint, fColor, c, [r * 1.05, r * 0.62, r * 1.25 * long], { square: 2.3 });
  for (const d of [-0.55, 0, 0.55]) {
    s.blob(
      joint,
      fColor,
      [c[0] + d * r * 0.92, r * 0.48, c[2] + r * (1.04 * long - Math.abs(d) * 0.22)],
      [r * 0.34, r * 0.44, r * 0.42]
    );
  }
}

/** Mano/pata delantera mullida con pulgar y tres dedos. */
export function pawHand(s: Sculpt, joint: JointName, armColor: string, handColor: string, [x, y, z]: V3, r: number, side: Side) {
  s.blob(joint, armColor, [x, y + r * 0.18, z - r * 0.1], [r * 0.96, r * 0.85, r * 0.88]);
  s.blob(joint, handColor, [x, y, z], [r * 1.08, r * 1.02, r * 0.95]);
  for (const d of [-0.56, 0, 0.56]) {
    s.blob(joint, handColor, [x + d * r * 0.86, y - r * 0.68, z + r * 0.26], [r * 0.33, r * 0.4, r * 0.34]);
  }
  s.blob(joint, handColor, [x - side * r * 0.86, y + r * 0.08, z + r * 0.35], [r * 0.34, r * 0.3, r * 0.34]);
}

/** Bigotes curvos simétricos a ambos lados del hocico. */
export function whiskers(s: Sculpt, joint: JointName, color: string, [x, y, z]: V3, spread = 0.07, len = 0.28) {
  both((side) => {
    for (const dy of [-0.5, 0.45]) {
      s.sweep(
        joint,
        color,
        [
          [side * x, y + dy * spread * 0.5, z],
          [side * (x + len * 0.55), y + dy * spread * 0.9, z - 0.02],
          [side * (x + len), y + dy * spread * 1.45, z - 0.07],
        ],
        (t) => 0.011 * (1 - t * 0.45),
        { steps: 10, seg: 6 }
      );
    }
  });
}

/** Bufanda de punto con extremo colgante y flecos. */
export function scarfWrap(
  s: Sculpt,
  joint: JointName,
  color: string,
  stripe: string,
  y: number,
  r: number,
  side: Side = 1
) {
  s.solid(joint, color, new THREE.TorusGeometry(r, 0.078, 12, 36), [0, y, 0.01], [Math.PI / 2, 0, 0]);
  s.solid(joint, stripe, new THREE.TorusGeometry(r * 1.03, 0.024, 8, 36), [0, y + 0.04, 0.01], [Math.PI / 2, 0, 0]);
  s.sweep(
    joint,
    (t) => (Math.floor(t * 5) % 2 ? stripe : color),
    [
      [side * r * 0.42, y - 0.02, r * 0.9],
      [side * r * 0.52, y - 0.2, r * 0.96],
      [side * r * 0.64, y - 0.36, r * 0.88],
    ],
    (t) => 0.075 - 0.012 * t,
    { steps: 16, seg: 10, flat: 0.45 }
  );
  for (const dx of [-0.045, 0, 0.045]) {
    s.blob(joint, stripe, [side * r * 0.64 + dx, y - 0.41, r * 0.88], [0.015, 0.042, 0.015]);
  }
}

/** Collar con cascabel o medallón colgante. */
export function collarTag(s: Sculpt, joint: JointName, strap: string, charm: string, y: number, r: number, zOff = 0.02) {
  s.solid(joint, strap, new THREE.TorusGeometry(r, 0.048, 10, 32), [0, y, zOff], [Math.PI / 2, 0, 0]);
  s.blob(joint, charm, [0, y - 0.075, zOff + r * 0.98], [0.075, 0.075, 0.068]);
  s.blob(joint, "#3a2a1f", [0, y - 0.1, zOff + r * 1.04], [0.024, 0.018, 0.016]);
}
