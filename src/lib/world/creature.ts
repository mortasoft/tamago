import * as THREE from "three";
import type { Mood } from "@/lib/game/mood";
import { getSpecies } from "@/lib/game/species";
import type { Stage } from "@/lib/game/types";
import { buildSickKit, type SickKit } from "./sick-kit";
import type { PaletteId, TraitId } from "@/lib/game/personality";
import { buildHat } from "./items";
import { pickHabit, SECONDS, type Habit, type Temper } from "./habits";
import { tintTree } from "./palette";
import { buildAnatomy, type Anatomy } from "./anatomy";
import { UNIT } from "./figure";
import { getLook } from "./looks";
import { GEL_OPACITY, type FaceAnchor, type JointName } from "./sculpt";

const STAGE_SCALE: Record<Stage, number> = { egg: 0.8, baby: 1.06, child: 1.1, teen: 1.07, adult: 1.07 };
const FLOATERS = new Set(["sombro", "nubea", "umbra", "axol", "nimbo", "draco_jade", "maestro_zen", "conejo_luna"]);
/** Gestos con cara neutra: con ellos sí se le nota el asco. */
const CALM_FACE = new Set<string>(["idle", "look", "sit", "wave", "peck", "shake"]);
const INK = "#1c1230";
const Z = new THREE.Vector3(0, 0, 1);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Vinilo suave. Con `skin` pinta la figura mezclando su cara y su espalda. */
export function figureMaterial(skin?: THREE.Texture) {
  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: !skin,
    map: skin ?? null,
    roughness: 0.46,
    clearcoat: 0.55,
    clearcoatRoughness: 0.32,
    sheen: 0.4,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color("#ffffff"),
  });
  if (skin) {
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aBack;\nvarying float vBack;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBack = aBack;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vBack;")
        .replace(
          "#include <map_fragment>",
          `vec2 skinUv = vec2(clamp(vMapUv.x, 0.01, 0.99) * 0.5, vMapUv.y);
          diffuseColor *= mix(texture2D(map, skinUv), texture2D(map, skinUv + vec2(0.5, 0.0)), vBack);`
        );
    };
    material.customProgramCacheKey = () => "tamago-skin";
  }
  return material;
}

/** Vinilo pintado por vértices, que puede ponerse verde de fiebre. */
function skinMaterial() {
  const material = figureMaterial();
  const sick = { value: 0 };
  material.userData.sick = sick;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSick = sick;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uSick;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
          // Verde de mareo sobre cualquier color, sin perder las marcas de la piel.
          float shade = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.03, 0.14, 0.02), vec3(0.24, 0.66, 0.09), sqrt(shade)), uSick);`
      );
  };
  material.customProgramCacheKey = () => "tamago-creature";
  return material;
}

/** Figura completa de una especie en su etapa, sin vida todavía. */
export function buildCreature(speciesId: string, stage: Stage, palette: PaletteId = "normal") {
  const material = skinMaterial();
  const anatomy = buildAnatomy(getLook(speciesId), stage, material);
  tintTree(anatomy.joints.root, palette, anatomy.joints.hat);
  const face = addFace(anatomy.joints.head, anatomy);
  return { material, anatomy, face };
}

/** Pone un sombrero en la coronilla. Oculta el que la especie trae de serie. */
export function putHat(anatomy: Anatomy, id: string | null) {
  const { head, hat } = anatomy.joints;
  const old = head.getObjectByName("sombrero");
  if (old instanceof THREE.Mesh) {
    old.removeFromParent();
    old.geometry.dispose();
    (old.material as THREE.Material).dispose();
  }
  const node = id ? buildHat(id) : null;
  if (hat) hat.visible = !node;
  if (!node) return null;
  node.name = "sombrero";
  node.scale.setScalar(anatomy.headWidth);
  node.position.copy(anatomy.crown.position);
  node.position.y -= anatomy.headWidth * 0.03;
  head.add(node);
  return node;
}

type EyeLook = "open" | "closed" | "happy" | "half" | "gross";
type MouthLook = "smile" | "open" | "sad" | "flat" | "gross";

interface Face {
  group: THREE.Group;
  setEyes: (look: EyeLook) => void;
  setMouth: (look: MouthLook) => void;
  blink: (amount: number) => void;
  look: (x: number, y: number) => void;
  chew: (amount: number) => void;
  /** Cejas de enfado: 0 no se ven, 1 ceño fruncido. */
  frown: (amount: number) => void;
}

function arc(width: number, bend: number, radius: number) {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-width, 0, 0),
    new THREE.Vector3(0, bend, 0.02),
    new THREE.Vector3(width, 0, 0)
  );
  return new THREE.TubeGeometry(curve, 10, radius, 6);
}

/** Ojos, boca y pico van aparte de la figura para que puedan expresarse. */
function addFace(parent: THREE.Object3D, figure: Anatomy): Face {
  const group = new THREE.Group();
  parent.add(group);
  const ink = new THREE.MeshPhysicalMaterial({ color: INK, roughness: 0.16, clearcoat: 1 });
  const style = figure.eye;
  const [eyeW, eyeH] = style.shape ?? [0.86, 1.18];
  const iris = !style.color ? ink : style.glow ? new THREE.MeshBasicMaterial({ color: style.color }) : new THREE.MeshPhysicalMaterial({ color: style.color, roughness: 0.16, clearcoat: 1 });
  const lash = style.lashes ? new THREE.MeshStandardMaterial({ color: style.lashes, roughness: 0.6 }) : null;
  const lips = figure.lips ? new THREE.MeshStandardMaterial({ color: figure.lips, roughness: 0.5 }) : ink;
  const shine = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const place = (a: FaceAnchor) => {
    const node = new THREE.Group();
    node.position.copy(a.position);
    node.quaternion.setFromUnitVectors(Z, a.normal.clone().lerp(Z, 0.35).normalize());
    group.add(node);
    return node;
  };

  const R = UNIT * 0.86 * figure.eyeScale;
  const balls: THREE.Group[] = [];
  const lids: Array<{ closed: THREE.Mesh; happy: THREE.Mesh; gross: THREE.Group }> = [];
  const brows: THREE.Mesh[] = [];
  const grossBarGeo = new THREE.CapsuleGeometry(R * 0.16, R * 0.85, 4, 8);
  figure.eyes.forEach((eye, i) => {
    const side = i === 0 ? -1 : 1;
    const node = place(eye);
    const ball = new THREE.Group();
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 16), iris);
    pupil.scale.set(eyeW, eyeH, 0.42);
    node.rotateZ(-side * (style.tilt ?? 0));
    if (style.pupil) {
      const core = new THREE.Mesh(new THREE.SphereGeometry(R, 16, 12), ink);
      core.scale.set(eyeW * (style.pupil === "slit" ? 0.34 : 0.62), eyeH * (style.pupil === "slit" ? 0.82 : 0.62), 0.2);
      core.position.z = R * 0.27;
      ball.add(core);
    }
    if (lash)
      for (const a of [0.5, 0.88, 1.26]) {
        const hair = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.07, R * 0.42, 3, 6), lash);
        hair.position.set(side * Math.sin(a) * eyeW * R * 1.18, Math.cos(a) * eyeH * R * 1.12, R * 0.08);
        hair.rotation.z = -side * (a + 0.1);
        ball.add(hair);
      }
    const glint = new THREE.Mesh(new THREE.SphereGeometry(R * 0.3, 10, 8), shine);
    const front = R * (style.pupil ? 0.45 : 0.36);
    glint.position.set(-R * 0.3 * eyeW, R * 0.42 * eyeH, front);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(R * 0.15, 8, 6), shine);
    glint2.position.set(R * 0.35 * eyeW, -R * 0.36 * eyeH, front);
    ball.add(pupil, glint, glint2);
    const closed = new THREE.Mesh(arc(R * 0.95, -R * 1.1, R * 0.2), ink);
    const happy = new THREE.Mesh(arc(R * 0.95, R * 1.5, R * 0.22), ink);
    const gross = new THREE.Group();
    const upper = new THREE.Mesh(grossBarGeo, ink);
    upper.position.set(0, R * 0.24, R * 0.22);
    upper.rotation.z = -side * 1.12;
    const lower = new THREE.Mesh(grossBarGeo, ink);
    lower.position.set(0, -R * 0.24, R * 0.22);
    lower.rotation.z = side * 1.12;
    gross.add(upper, lower);
    closed.position.z = happy.position.z = R * 0.2;
    closed.visible = happy.visible = gross.visible = false;
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.2, R * 1.75, 4, 10), ink);
    brow.rotation.z = Math.PI / 2 + (eye.position.x < 0 ? -0.5 : 0.5);
    brow.position.set((eye.position.x < 0 ? 1 : -1) * R * 0.1, R * 1.25, R * 0.45);
    brow.visible = false;
    brows.push(brow);
    node.add(ball, closed, happy, gross, brow);
    balls.push(ball);
    lids.push({ closed, happy, gross });
  });

  const mouths: Partial<Record<MouthLook, THREE.Mesh>> = {};
  let jaw: THREE.Mesh | null = null;
  if (figure.beak) {
    const node = place(figure.beak.anchor);
    const skin = new THREE.MeshPhysicalMaterial({ color: figure.beak.color, roughness: 0.4, clearcoat: 0.6 });
    const { kind } = figure.beak;
    const upper = new THREE.Mesh(kind === "bill" ? new THREE.SphereGeometry(UNIT * 1.25, 22, 14) : new THREE.ConeGeometry(UNIT * 0.8, UNIT * 1.6, 18), skin);
    jaw = new THREE.Mesh(kind === "bill" ? new THREE.SphereGeometry(UNIT * 1.05, 20, 12) : new THREE.ConeGeometry(UNIT * 0.62, UNIT * 1.05, 18), skin);
    if (kind === "bill") {
      upper.scale.set(1.15, 0.3, 1.05);
      upper.position.set(0, UNIT * 0.1, UNIT * 0.75);
      upper.rotation.x = 0.12;
      jaw.scale.set(1.05, 0.24, 0.95);
      jaw.position.z = UNIT * 0.62;
    } else {
      // De gancho apunta hacia abajo; de cono, al frente.
      upper.rotation.x = Math.PI / 2 + (kind === "hook" ? 0.85 : 0.12);
      upper.scale.set(1.1, 1, kind === "hook" ? 0.85 : 0.6);
      upper.position.set(0, UNIT * (kind === "hook" ? -0.1 : 0.16), UNIT * (kind === "hook" ? 0.3 : 0.5));
      jaw.rotation.x = Math.PI / 2 + 0.2;
      jaw.scale.set(1, 1, 0.45);
      jaw.position.z = UNIT * (kind === "hook" ? 0.1 : 0.32);
    }
    jaw.position.y = -UNIT * 0.28;
    node.add(upper, jaw);
  } else {
    const node = place(figure.mouth);
    node.scale.setScalar(figure.mouthSize);
    const red = new THREE.MeshPhysicalMaterial({ color: figure.maw ? "#5e1024" : "#a32148", roughness: 0.5 });
    const open = new THREE.Mesh(new THREE.SphereGeometry(UNIT * 0.5, 18, 12), red);
    open.scale.set(figure.maw ?? 1, 0.95, 0.3);
    mouths.smile = new THREE.Mesh(arc(UNIT * 0.5, -UNIT * 0.62, UNIT * 0.1), lips);
    mouths.sad = new THREE.Mesh(arc(UNIT * 0.45, UNIT * 0.55, UNIT * 0.1), lips);
    mouths.flat = new THREE.Mesh(arc(UNIT * 0.38, 0, UNIT * 0.1), lips);
    const wave = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-UNIT * 0.48, -UNIT * 0.08, 0.01),
      new THREE.Vector3(-UNIT * 0.24, UNIT * 0.14, 0.02),
      new THREE.Vector3(0, -UNIT * 0.1, 0.02),
      new THREE.Vector3(UNIT * 0.24, UNIT * 0.14, 0.02),
      new THREE.Vector3(UNIT * 0.48, -UNIT * 0.08, 0.01),
    ]);
    mouths.gross = new THREE.Mesh(new THREE.TubeGeometry(wave, 18, UNIT * 0.105, 6), lips);
    mouths.open = open;
    for (const m of Object.values(mouths)) {
      m.position.z = UNIT * 0.1;
      if (figure.maw && m === open) m.position.y = -UNIT * 0.2;
      node.add(m);
    }
  }

  let eyeLook: EyeLook = "open";
  const face: Face = {
    group,
    setEyes(look) {
      eyeLook = look;
      balls.forEach((b) => (b.visible = look === "open" || look === "half"));
      lids.forEach((l) => {
        l.closed.visible = look === "closed";
        l.happy.visible = look === "happy";
        l.gross.visible = look === "gross";
      });
    },
    setMouth(look) {
      for (const [key, m] of Object.entries(mouths)) m.visible = key === look;
    },
    blink(amount) {
      const openness = (eyeLook === "half" ? 0.5 : 1) * (1 - amount * 0.94);
      balls.forEach((b) => (b.scale.y = openness));
    },
    look(x, y) {
      balls.forEach((b) => b.position.set(x * R * 0.34, y * R * 0.26, 0));
    },
    frown(amount) {
      for (const b of brows) {
        b.visible = amount > 0.02;
        b.scale.setScalar(Math.max(0.01, amount));
        b.position.y = R * (1.75 - amount * 0.5);
      }
    },
    chew(amount) {
      if (jaw) jaw.position.y = -UNIT * (0.28 + amount * 0.45);
      if (mouths.open) mouths.open.scale.y = (0.3 + amount * 0.8) * (figure.maw ? 0.8 : 1);
    },
  };
  face.setEyes("open");
  face.setMouth("smile");
  return face;
}

export type Act = "wave" | "refuse" | "idle" | "walk" | "eat" | "cheer" | "shake" | "bathe" | "look" | "peck" | "sleep" | "petted" | "sit" | "spin" | "sing" | "bow" | Habit;

export interface CreatureEvents {
  onStep?: () => void;
  onLand?: (force: number) => void;
  onJump?: () => void;
  onAct?: (act: Act) => void;
  /** El momento fuerte de un gesto: el pisotón, el estornudo o cada paso de baile. */
  onBeat?: (act: Act) => void;
}

/** Una mascota con física propia: gravedad, inercia, pasos, parpadeo y ganas de moverse. */
export class Creature {
  readonly root = new THREE.Group();
  readonly height: number;
  readonly material: THREE.MeshPhysicalMaterial;
  private readonly body = new THREE.Group();
  private readonly anatomy: Anatomy;
  private readonly face: Face;
  private kit: SickKit | null = null;
  private sickness = 0;
  private readonly scale: number;
  private readonly hopper: boolean;
  private readonly floater: boolean;
  private readonly pace: number;
  private readonly figureHeight: number;
  private readonly halfWidth: number;
  private readonly winged: boolean;
  /** Puede echarse a volar por gusto. */
  readonly flier: boolean;
  /** 0 en su sitio, 1 en pleno vuelo. */
  private aloft = 0;
  /** Cuánto baja al sentarse. Un bebé no tiene piernas que doblar. */
  private readonly seat: number;
  private readonly fours: boolean;
  private readonly droop: boolean;
  private readonly tint = new THREE.Color("#ffffff");

  mood: Mood = "neutral";
  disgusted = false;
  asleep = false;
  resting = false;
  gravity = 11;
  roam = 1.25;
  /** Centro de sus paseos. */
  readonly home = new THREE.Vector3(0, 0, 0.25);
  /** En un minijuego la mueve la partida: aquí solo anda y gira. */
  private driven: { moving: number; yaw: number } | null = null;
  /** Altura a la que la suben los globos. */
  lift = 0;
  /** Punto que sigue con la mirada, en el plano de la cámara (-1..1). */
  gaze = new THREE.Vector2();
  /** Ángulo de la cámara: en reposo mira a quien juega aunque se gire la isla. */
  viewYaw = 0;
  glow = 0;
  /** Quieta y de frente, sin decidir nada: la usa la evolución. */
  frozen = false;
  /** Sigue con fiebre hasta que la medicina le cae encima. */
  healing = false;
  /** Fuerzas que le faltan: 0 bien, 1 ojos cerrados. */
  faint = 0;
  /** Caída de lado, en radianes. */
  topple = 0;
  /** Alma: brilla en azul y sonríe en paz. */
  soul = false;
  spin = 0;
  /** Compañera de juegos: la mira en tres cuartos y no se va de paseo. */
  partner: { x: number; z: number } | null = null;
  /** Se inclina con el móvil: -1 izquierda, 1 derecha. */
  lean = 0;
  /** Ganas de jugar sin atender: 1 lo pide, 2 está enfadada. */
  temper: Temper = 0;
  trait: TraitId | null = null;
  night = false;
  private anger = 0;
  private beats = 0;
  private habit = "";
  private turns = 1;

  private act: Act = "idle";
  private clock = 0;
  private until = 1.2;
  private phase = 0;
  private moving = 0;
  private readonly target = new THREE.Vector3();
  private arrive: (() => void) | null = null;
  private vy = 0;
  private squash = 0;
  private squashV = 0;
  private sway = new THREE.Vector2();
  private swayV = new THREE.Vector2();
  private yaw = 0;
  private lookYaw = 0;
  private nextBlink = 2;
  private blinkT = -1;
  private cheers = 0;
  private wag = 0;
  /** 0 de pie, 1 sentada. */
  private sit = 0;
  private faceTarget: { x: number; z: number } | null = null;

  constructor(readonly speciesId: string, readonly stage: Stage, private readonly calm: boolean, private readonly events: CreatureEvents = {}, palette: PaletteId = "normal") {
    const species = getSpecies(speciesId);
    const look = getLook(speciesId);
    const { material, anatomy, face } = buildCreature(speciesId, stage, palette);
    this.anatomy = anatomy;
    this.material = material;
    this.face = face;
    this.scale = STAGE_SCALE[stage];
    this.figureHeight = anatomy.height;
    this.halfWidth = anatomy.halfWidth;
    this.height = anatomy.height * this.scale;
    this.hopper = (species.lineage === "conejos" && !FLOATERS.has(speciesId)) || species.id.startsWith("slime");
    this.fours = look.fours ?? false;
    this.seat = look.seat ?? (stage === "baby" ? 0 : anatomy.pivotOf("legL").y * 0.72);
    this.floater = FLOATERS.has(speciesId) || species.lineage === "fantasma" || species.lineage === "hadas";
    this.winged = look.arms === "wing" || look.arms === "flipper" || speciesId === "pollito";
    this.flier = look.flies ?? false;
    this.droop = look.ears === "lop" || look.ears === "floppy";
    this.pace =
      species.lineage === "roedores"
        ? 1.5
        : species.lineage === "cachorros"
          ? 1.35
          : species.lineage === "pelea"
            ? 1.25
            : species.lineage === "dragones"
              ? 1.15
              : 1;
    this.body.add(anatomy.joints.root);
    this.root.add(this.body);
    this.root.scale.setScalar(this.scale);
  }

  get position() {
    return this.root.position;
  }

  get width() {
    return this.halfWidth * 2;
  }

  /** Radio del cuerpo ya escalado, sin contar alas ni cola: con él choca la pelota. */
  get girth() {
    return this.halfWidth * this.root.scale.x * 0.85;
  }

  private hat: THREE.Object3D | null = null;
  private hatId: string | null = null;

  setHat(id: string | null) {
    if (id === this.hatId) return;
    this.hatId = id;
    this.hat = putHat(this.anatomy, id);
  }

  /** Un gesto a petición: para saludar, posar o reaccionar. */
  gesture(act: "wave" | "cheer" | "look" | "idle", seconds = 2) {
    if (this.asleep) return;
    this.arrive = null;
    if (act === "cheer") this.cheer(3);
    else this.set(act, seconds);
  }

  /** Cuelga algo del cuerpo, en sus medidas sin escalar. */
  wear(node: THREE.Object3D) {
    this.body.add(node);
  }

  get ill() {
    return this.mood === "sick" || this.healing;
  }

  /** Alto con la bolsa de hielo puesta. */
  get top() {
    return this.height + this.sickness * 0.3 * this.scale;
  }

  get grounded() {
    return this.root.position.y <= 0.001;
  }

  jump(speed = 3.6) {
    if (this.calm || !this.grounded) return;
    this.vy = speed * Math.sqrt(this.gravity / 11);
    this.squashV -= 5;
    this.events.onJump?.();
  }

  poke() {
    this.squashV += 9;
    this.swayV.x += rand(-6, 6);
    if (this.ill) this.shake(0.7);
    else if (!this.asleep) this.cheer(1);
  }

  cheer(times = 3) {
    if (this.asleep) return;
    this.set("cheer", 0.5 + times * 0.62);
    this.cheers = times;
    this.arrive = null;
  }

  shake(seconds = 1.6) {
    if (!this.asleep) this.set("shake", seconds);
  }

  bathe(seconds = 2.05) {
    if (this.asleep) return;
    this.arrive = null;
    this.set("bathe", seconds);
  }

  refuse(seconds = 0.9) {
    if (this.asleep) return;
    this.arrive = null;
    this.set("refuse", seconds);
  }

  petted(seconds = 0.55) {
    if (this.asleep) return;
    this.arrive = null;
    this.faceTarget = null;
    const prev = this.act;
    this.act = "petted";
    this.clock = 0;
    this.until = seconds;
    this.squashV += 2.2;
    if (prev !== "petted") this.events.onAct?.("petted");
  }

  /** Pirueta. */
  twirl(turns = 2, seconds = 1.5) {
    if (this.asleep) return;
    this.arrive = null;
    this.turns = this.calm ? 1 : turns;
    this.set("spin", seconds);
    this.jump(2.6);
  }

  sing(seconds: number) {
    if (this.asleep) return;
    this.arrive = null;
    this.set("sing", seconds);
  }

  bow(seconds = 1.1) {
    if (this.asleep) return;
    this.arrive = null;
    this.set("bow", seconds);
  }

  sitDown(seconds = 4) {
    if (this.asleep) return;
    this.arrive = null;
    this.set("sit", seconds);
  }

  faceToward(x: number, z: number) {
    this.faceTarget = { x, z };
  }

  get isIdle(): boolean {
    return this.act === "idle" || this.act === "look";
  }

  eat(seconds = 1.9) {
    this.set("eat", seconds);
  }

  walkTo(x: number, z: number, done?: () => void) {
    this.target.set(x, 0, z);
    this.arrive = done ?? null;
    this.faceTarget = null;
    this.set("walk", 6);
  }

  private set(act: Act, seconds: number) {
    this.act = act;
    this.clock = 0;
    this.beats = 0;
    this.until = seconds;
    this.events.onAct?.(act);
  }

  drive(moving: number, yaw: number) {
    this.driven = { moving, yaw };
  }

  private decide() {
    this.faceTarget = null;
    if (this.driven) {
      this.set("idle", 1);
      return;
    }
    if (this.asleep || this.resting) {
      this.set("sleep", 1);
      return;
    }
    if (this.partner) {
      this.set("idle", 0.7);
      return;
    }
    const low = this.ill || this.mood === "sad" || this.mood === "tired" || this.mood === "hungry";
    if (this.act !== "walk" && Math.random() < (this.temper === 2 ? 0.15 : low || this.temper ? 0.3 : 0.5)) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * this.roam;
      this.walkTo(this.home.x + Math.cos(a) * r, this.home.z + Math.sin(a) * r * 0.7);
      return;
    }
    // Las almas solo flotan y miran.
    if (this.soul) return this.set(Math.random() < 0.5 ? "idle" : "look", rand(1.4, 2.8));
    const habit = pickHabit(Math.random(), { flier: this.flier, trait: this.trait, temper: low ? 0 : this.temper, weak: low || this.disgusted, tired: this.mood === "tired", night: this.night, last: this.habit });
    this.habit = habit;
    if (habit === "cheer") this.cheer(1);
    else this.set(habit, rand(...SECONDS[habit]));
  }

  /** Hace un gesto concreto ahora mismo. */
  perform(habit: Habit) {
    if (this.asleep) return;
    this.arrive = null;
    this.faceTarget = null;
    this.habit = habit;
    if (habit === "cheer") this.cheer(1);
    else this.set(habit, SECONDS[habit][1]);
  }

  /** Marca el compás de los gestos con golpe. */
  private beat() {
    const every = this.act === "stomp" ? 0.3 : this.act === "dance" ? 0.46 : this.act === "beg" ? 0.62 : 0;
    const due = every ? Math.floor(this.clock / every) : this.act === "sneeze" && this.clock > 0.62 ? 1 : 0;
    if (due <= this.beats) return;
    this.beats = due;
    if (this.act === "beg") this.jump(2.1);
    else this.squashV += this.act === "sneeze" ? 7 : this.act === "stomp" ? 3.4 : 2;
    this.events.onBeat?.(this.act);
  }

  /** Tamaño sobre el suyo propio (1 = normal). */
  resize(k: number) {
    this.root.scale.setScalar(this.scale * k);
  }

  update(dt: number, time: number) {
    if (this.frozen) {
      this.set("idle", 1);
      this.arrive = null;
      this.cheers = 0;
    }
    this.clock += dt;
    const p = this.root.position;
    const low = this.ill || this.mood === "sad" || this.mood === "tired";
    if (this.asleep && this.act !== "sleep" && this.act !== "walk") this.decide();
    if (!this.asleep && !this.resting && this.act === "sleep") this.cheer(1);
    if (this.clock > this.until) {
      const done = this.arrive;
      this.arrive = null;
      if (this.act === "walk" && done) done();
      else this.decide();
    }

    this.beat();
    const cross = this.temper === 2 && !low && !this.asleep && !this.soul && !["cheer", "petted", "eat", "bathe", "spin", "sing"].includes(this.act);
    this.anger += ((cross ? 1 : 0) - this.anger) * Math.min(1, dt * 5);

    // Desplazamiento
    let heading: number | null = null;
    let walking = 0;
    if (this.act === "walk") {
      const dx = this.target.x - p.x;
      const dz = this.target.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.06) {
        const done = this.arrive;
        this.arrive = null;
        this.set("idle", rand(0.6, 1.8));
        done?.();
      } else {
        heading = Math.atan2(dx, dz);
        // De lado va en tres cuartos, para no perderle nunca la cara.
        const seen = Math.atan2(Math.sin(heading - this.viewYaw), Math.cos(heading - this.viewYaw));
        if (Math.abs(seen) < 2.3) heading = this.viewYaw + THREE.MathUtils.clamp(seen, -1, 1);
        walking = 1;
        const facing = Math.max(0, Math.cos(heading - this.yaw));
        const speed = (low ? 0.45 : 0.95) * this.pace * facing;
        const air = this.hopper ? (this.grounded ? 0.15 : 1.7) : 1;
        const step = Math.min(dist, speed * air * dt);
        p.x += (dx / dist) * step;
        p.z += (dz / dist) * step;
        if (this.hopper && this.grounded && facing > 0.7) this.jump(low ? 1.7 : 2.5);
      }
    }
    if (this.driven) {
      heading = this.driven.yaw;
      walking = this.driven.moving;
    }
    this.moving += (walking - this.moving) * Math.min(1, dt * 9);

    // Orientación: hacia donde va; en reposo, hacia quien mira.
    let want = heading ?? this.viewYaw + (this.frozen ? 0 : this.gaze.x * 0.55);
    if (this.faceTarget && (this.act === "sit" || this.act === "look" || this.act === "peck" || this.act === "wave" || this.act === "cheer")) {
      want = Math.atan2(this.faceTarget.x - p.x, this.faceTarget.z - p.z);
    }
    if (this.partner && heading === null) {
      // De reojo: nunca llega a dar la espalda a quien juega.
      const side = Math.atan2(this.partner.x - p.x, this.partner.z - p.z) - this.viewYaw;
      want = this.viewYaw + THREE.MathUtils.clamp(Math.atan2(Math.sin(side), Math.cos(side)), -0.85, 0.85);
    } else if (this.act === "look" && !this.faceTarget) want = this.viewYaw + Math.sin(this.clock * 2.1) * 0.75;
    if (this.act === "refuse") want = this.viewYaw + Math.sin(this.clock * 22) * 0.48 * Math.max(0, 1 - this.clock / this.until);
    if (this.act === "sulk") {
      // Da la espalda, pero de vez en cuando mira de reojo si sigues ahí.
      const peek = this.clock % 2.6 > 1.9 ? 1 : 0;
      want = this.viewYaw + (peek ? 0.75 : 1.95);
    } else if (this.act === "stomp" || this.act === "beg" || this.act === "dance") want = this.viewYaw + (this.act === "dance" ? Math.sin(this.clock * 3.4) * 0.5 : 0);
    if (this.asleep) want = 0.35;
    let diff = ((want - this.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    const turned = diff * Math.min(1, dt * (heading === null ? 4 : 7));
    this.yaw += turned;
    if (this.act === "cheer" && this.cheers >= 3) this.spin = Math.max(0, 1 - this.clock / 1.3) ** 2 * Math.PI * 2;
    else if (this.act === "spin") {
      const t = Math.min(1, this.clock / this.until);
      this.spin = t * t * (3 - 2 * t) * this.turns * Math.PI * 2;
    } else if (this.glow === 0) this.spin = 0;
    this.root.rotation.y = this.yaw + this.spin;

    // Salto y caída
    if (this.act === "cheer" && this.grounded && this.cheers > 0) {
      this.cheers -= 1;
      this.jump(this.cheers % 2 ? 3 : 3.8);
    }
    if (!this.grounded || this.vy > 0) {
      this.vy -= this.gravity * dt;
      p.y += this.vy * dt;
      if (p.y <= 0) {
        const force = Math.min(1.4, -this.vy / 4);
        p.y = 0;
        this.vy = 0;
        this.squashV += 7 * force;
        this.events.onLand?.(force);
      }
    }

    // Muelles: el cuerpo se aplasta y lo de arriba llega tarde.
    this.squashV += (-this.squash * 190 - this.squashV * 13) * dt;
    this.squash = THREE.MathUtils.clamp(this.squash + this.squashV * dt, -0.28, 0.34);
    this.swayV.x += (-this.sway.x * 90 - this.swayV.x * 7 + turned * 260) * dt;
    this.swayV.y += (-this.sway.y * 90 - this.swayV.y * 7 - this.vy * 9 + this.moving * Math.sin(this.phase * 2) * 14) * dt;
    this.sway.addScaledVector(this.swayV, dt);

    const before = Math.sin(this.phase);
    this.phase += dt * 9.5 * this.pace * this.moving * (low ? 0.6 : 1);
    if (before * Math.sin(this.phase) < 0 && this.moving > 0.5) this.events.onStep?.();

    this.pose(time, low);
    this.express(dt, time);
    this.nurse(dt, time);
    this.articulate(dt, time, low);
  }

  private pose(time: number, low: boolean) {
    const calm = this.calm ? 0.35 : 1;
    const breath = Math.sin(time * (this.asleep ? 1.5 : low ? 1.7 : 2.7)) * (this.asleep ? 0.045 : 0.022);
    let y = Math.abs(Math.sin(this.phase)) * 0.07 * this.moving * (this.hopper || this.floater ? 0 : 1);
    let pitch = this.moving * 0.09;
    let roll = Math.sin(this.phase) * 0.075 * this.moving * calm * (this.hopper || this.floater ? 0 : 1);
    let x = 0;
    let flat = this.squash;
    if (this.aloft > 0.001) {
      // Traza un ocho en el aire, inclinándose en las curvas.
      const a = this.aloft;
      x += Math.sin(this.clock * 1.7) * 0.5 * a * calm;
      y += (0.55 + Math.sin(this.clock * 3.4) * 0.13 * calm) * a;
      roll -= Math.cos(this.clock * 1.7) * 0.2 * a * calm;
      pitch += 0.1 * a;
    }
    if (this.floater) y += 0.22 + Math.sin(time * 1.9) * 0.07 * calm;
    if (this.act === "sleep") {
      flat += 0.05;
      roll += 0.1;
    } else if (low) {
      flat += 0.05;
      pitch += 0.05;
    }
    if (this.ill) {
      // Se tambalea mareada y le dan escalofríos a ratos.
      const chill = Math.max(0, Math.sin(time * 1.3)) ** 6;
      x += Math.sin(time * 38) * 0.022 * chill * calm;
      if (!this.asleep) roll += Math.sin(time * 1.1) * 0.06 * calm;
      flat += Math.sin(time * 38) * 0.006 * chill * calm;
    } else if (
      this.disgusted &&
      !this.soul &&
      this.faint === 0 &&
      !this.asleep &&
      this.act !== "sleep" &&
      this.act !== "eat" &&
      this.act !== "cheer" &&
      this.act !== "bathe" &&
      this.act !== "petted" &&
      this.act !== "spin" &&
      this.act !== "sing"
    ) {
      pitch -= 0.05;
      const ew = Math.max(0, Math.sin(time * 1.7)) ** 8;
      roll += Math.sin(time * 28) * 0.045 * ew * calm;
    }
    if (this.act === "eat") pitch += 0.06;
    if (this.act === "peck") pitch += Math.max(0, Math.sin(this.clock * 8.4)) * 0.16 * calm;
    if (this.act === "shake") roll += Math.sin(this.clock * 34) * 0.13 * calm * Math.max(0, 1 - this.clock / this.until);
    if (this.act === "bathe") {
      roll += Math.sin(this.clock * 6.5) * 0.1 * calm;
      flat += Math.abs(Math.sin(this.clock * 6.5)) * 0.045 * calm;
    }
    if (this.act === "bow") pitch += Math.sin(Math.min(1, this.clock / this.until) * Math.PI) * 0.5;
    if (this.act === "sing") {
      roll += Math.sin(this.clock * 5) * 0.09 * calm;
      pitch -= 0.06;
      flat -= Math.abs(Math.sin(this.clock * 5)) * 0.04 * calm;
    }
    const hold = Math.sin(Math.min(1, this.clock / this.until) * Math.PI) ** 0.5;
    if (this.act === "yawn") {
      pitch -= 0.1 * hold;
      flat -= 0.05 * hold;
    } else if (this.act === "stretch") {
      pitch -= 0.1 * hold;
      flat -= 0.13 * hold;
      roll += Math.sin(this.clock * 2.9) * 0.1 * hold * calm;
    } else if (this.act === "scratch") roll += (0.12 + Math.sin(this.clock * 26) * 0.02) * hold * calm;
    else if (this.act === "groom") roll += Math.sin(this.clock * 4.2) * 0.05 * calm;
    else if (this.act === "dance") {
      x += Math.sin(this.clock * 6.8) * 0.1 * calm;
      roll += Math.sin(this.clock * 6.8) * 0.14 * calm;
      y += Math.abs(Math.sin(this.clock * 6.8)) * 0.07 * calm;
    } else if (this.act === "sneeze") pitch += this.clock < 0.62 ? -0.24 * (this.clock / 0.62) : 0.42 * Math.max(0, 1 - (this.clock - 0.62) / 0.45);
    else if (this.act === "doze") {
      // Da cabezadas: cae despacio y se despierta de golpe.
      const nod = (this.clock % 2.2) / 2.2;
      pitch += (nod < 0.85 ? nod * 0.2 : (1 - nod) * 1.1) * calm;
    } else if (this.act === "stomp") {
      roll += Math.sin((this.clock / 0.3) * Math.PI) * 0.1 * calm;
      pitch += 0.1;
    } else if (this.act === "sulk") pitch += 0.06;
    else if (this.act === "roll") {
      // Panza arriba, rebozándose de lado a lado.
      const down = THREE.MathUtils.smoothstep(this.clock, 0, 0.45) * (1 - THREE.MathUtils.smoothstep(this.clock, this.until - 0.5, this.until));
      pitch -= 1.25 * down;
      y += this.halfWidth * 0.3 * down;
      roll += Math.sin(this.clock * 7) * 0.3 * down * calm;
    }
    if (!this.asleep) roll -= this.lean * 0.28 * calm;
    if (this.act === "petted") {
      roll += Math.sin(time * 9) * 0.08 * calm;
      flat += 0.06;
    }
    if (this.topple) {
      // Al volcar se apoya en el costado, no se hunde.
      y += Math.abs(Math.sin(this.topple)) * this.halfWidth * 0.68;
      x += Math.sin(this.topple) * this.figureHeight * 0.4;
    }
    y -= this.sit * this.seat;
    y += this.lift / this.scale;
    this.body.position.set(x, y, 0);
    this.body.rotation.set(pitch, 0, roll + this.topple);
    this.body.scale.set(1 + flat * 0.55 - breath * 0.5, 1 - flat + breath, 1 + flat * 0.55 - breath * 0.5);

    const targetTint = !this.ill && this.mood === "sad" ? "#c6d0f0" : this.anger > 0.5 && this.act === "stomp" ? "#ffae9c" : "#ffffff";
    this.tint.lerp(new THREE.Color(targetTint), 0.05);
    this.material.color.copy(this.tint);
    this.material.userData.sick.value = this.sickness * (0.82 + Math.sin(time * 1.6) * 0.08);
    this.material.emissive.set(this.glow > 1.2 ? "#ffffff" : this.soul ? "#8fc4ff" : "#fff4d0");
    this.material.emissiveIntensity = this.glow;
    // Velos y luces acompañan a la piel cuando brilla o se desvanece.
    const { veil, gel, glow: lamp } = this.material.userData as { veil?: THREE.MeshPhysicalMaterial; gel?: THREE.MeshPhysicalMaterial; glow?: THREE.MeshBasicMaterial };
    const show = this.material.transparent ? this.material.opacity : 1;
    for (const [clear, opacity] of [[veil, 0.74], [gel, GEL_OPACITY]] as const) {
      if (!clear) continue;
      clear.opacity = (this.glow > 1.2 ? 1 : opacity) * show;
      clear.emissive.copy(this.material.emissive);
      clear.emissiveIntensity = Math.max(0.06, this.glow);
    }
    if (lamp) {
      lamp.transparent = show < 1;
      lamp.opacity = show;
      lamp.color.setScalar((1 + this.glow * 2 + Math.sin(time * 3.1) * 0.06 + Math.sin(time * 7.3) * 0.04) * (this.asleep ? 0.75 : 1));
    }
    // Con tanta luz solo queda la silueta.
    this.face.group.visible = this.glow < 1.2;
  }

  private nurse(dt: number, time: number) {
    if (!this.ill && this.sickness === 0) return;
    this.kit ??= this.dress();
    const goal = this.ill ? 1 : 0;
    this.sickness += Math.sign(goal - this.sickness) * Math.min(Math.abs(goal - this.sickness), dt * 1.8);
    this.kit.update(this.sickness, time, this.squash - this.sway.y * 0.3, this.act === "eat");
  }

  /** La bolsa se apoya donde acaba la cabeza de verdad, entre las orejas. */
  private dress() {
    const { anatomy, face } = this;
    const place = (a: FaceAnchor) => {
      const node = new THREE.Group();
      node.position.copy(a.position);
      face.group.add(node);
      return node;
    };
    return buildSickKit(place, anatomy.crown, anatomy.headWidth * 1.25, anatomy.beak?.anchor ?? anatomy.mouth);
  }

  private express(dt: number, time: number) {
    const { face } = this;
    const eating = this.act === "eat";
    const joyful = this.act === "cheer" || this.mood === "happy";
    const gross =
      (this.disgusted || this.act === "refuse") &&
      !(this.act in SECONDS && !CALM_FACE.has(this.act)) &&
      !this.soul &&
      this.faint === 0 &&
      !this.ill &&
      !this.asleep &&
      this.act !== "sleep" &&
      !eating &&
      this.act !== "cheer" &&
      this.act !== "bathe" &&
      this.act !== "petted" &&
      this.act !== "spin" &&
      this.act !== "sing";
    face.setEyes(
      this.soul
        ? "happy"
        : this.faint >= 1
        ? "closed"
        : this.faint > 0
        ? "half"
        : this.act === "sleep" || this.act === "yawn" || this.act === "sneeze" || (this.act === "doze" && this.clock % 2.2 > 0.5)
        ? "closed"
        : this.act === "cheer" || this.act === "bathe" || this.act === "petted" || this.act === "spin" || this.act === "sing" || this.act === "stretch" || this.act === "groom" || this.act === "dance" || this.act === "roll" || eating
          ? "happy"
          : gross
            ? "gross"
          : this.mood === "tired" || this.ill || this.act === "sulk" || this.act === "doze"
            ? "half"
            : this.act === "sit" && this.mood === "happy"
              ? "happy"
              : "open"
    );
    face.setMouth(
      this.soul
        ? "smile"
        : this.faint > 0
        ? this.faint >= 1 ? "flat" : "sad"
        : eating || this.act === "cheer" || this.act === "sing" || this.act === "spin" || this.act === "yawn" || this.act === "dance" || this.act === "roll" || this.act === "fly" || this.act === "beg" || this.act === "stomp" || (this.act === "sneeze" && this.clock < 0.8)
        ? "open"
        : gross
        ? "gross"
        : this.mood === "hungry" && this.act !== "sleep"
        ? "open"
        : this.ill
          ? "flat"
          : this.mood === "sad" || this.anger > 0.5
          ? "sad"
          : this.mood === "tired" || this.act === "sleep"
            ? "flat"
            : "smile"
    );
    face.chew(gross ? 0 : this.act === "sing" ? 0.35 + Math.abs(Math.sin(this.clock * 7.5)) * 0.65 : eating ? Math.abs(Math.sin(this.clock * 9)) : this.act === "yawn" ? Math.sin(Math.min(1, this.clock / this.until) * Math.PI) * 1.5 : this.act === "stomp" ? 0.4 + Math.abs(Math.sin(this.clock * 10)) * 0.6 : this.act === "beg" || this.act === "dance" || this.act === "roll" || this.act === "fly" ? 0.8 : joyful ? 0.9 : this.mood === "hungry" ? 0.55 + Math.sin(time * 3) * 0.2 : 0);

    face.frown(this.anger);

    if (time > this.nextBlink) {
      this.blinkT = 0;
      this.nextBlink = time + (Math.random() < 0.2 ? 0.28 : rand(1.8, 5));
    }
    let lid = 0;
    if (this.blinkT >= 0) {
      this.blinkT += dt * 7;
      lid = Math.sin(Math.min(1, this.blinkT) * Math.PI);
      if (this.blinkT >= 1) this.blinkT = -1;
    }
    face.blink(lid);
    const gx = this.act === "look" ? Math.sin(this.clock * 2.1) : this.gaze.x - (this.yaw - this.viewYaw) * 0.6;
    this.lookYaw += (THREE.MathUtils.clamp(gx, -1, 1) - this.lookYaw) * Math.min(1, dt * 8);
    face.look(this.lookYaw, this.mood === "sad" ? -0.8 : THREE.MathUtils.clamp(this.gaze.y, -1, 1));
  }

  /** Mueve cada articulación según lo que esté haciendo. */
  private articulate(dt: number, time: number, low: boolean) {
    const { joints } = this.anatomy;
    const calm = this.calm ? 0.35 : 1;
    const k = Math.min(1, dt * 11);
    const ease = (name: JointName, x: number, y: number, z: number, speed = k) => {
      const joint = joints[name];
      if (!joint) return;
      joint.rotation.x += (x - joint.rotation.x) * speed;
      joint.rotation.y += (y - joint.rotation.y) * speed;
      joint.rotation.z += (z - joint.rotation.z) * speed;
    };
    const { act, clock, moving } = this;
    const air = !this.grounded;
    const soaring = act === "fly" && clock < this.until - 0.8;
    this.aloft += ((soaring ? 1 : 0) - this.aloft) * Math.min(1, dt * 3);
    // Quien flota no da pasos: deja las piernas atrás.
    const stride = this.floater ? 0 : Math.sin(this.phase);
    const asleep = act === "sleep" || this.faint >= 1;
    const cheering = act === "cheer";
    this.sit += ((act === "sleep" || act === "sit" || act === "doze" ? 1 : 0) - this.sit) * Math.min(1, dt * 5);

    // Cabeza: mira, asiente y va un pelín por detrás del cuerpo.
    const nod = act === "eat" ? 0.14 + Math.abs(Math.sin(clock * 9)) * 0.16 : act === "peck" ? Math.max(0, Math.sin(clock * 8.4)) * 0.55 * calm : 0;
    const turn = act === "look" && !this.faceTarget ? Math.sin(clock * 2.1) * 0.3 : THREE.MathUtils.clamp(this.lookYaw, -1, 1) * 0.3;
    const tilt = act === "wave" ? 0.14 : act === "sing" ? Math.sin(clock * 5) * 0.12 : act === "petted" ? Math.sin(time * 7) * 0.16 : cheering ? Math.sin(clock * 9) * 0.1 : Math.sin(time * 0.9) * 0.035;
    ease("head", nod + (asleep ? 0.2 : low || this.faint ? 0.16 : -0.02) + moving * 0.04, this.soul ? 0 : turn, tilt * calm + (asleep ? 0.12 : 0) - this.sway.x * 0.12);

    for (const [tag, side] of [["L", -1], ["R", 1]] as const) {
      const step = stride * side * moving;
      // Piernas
      const tuck = air ? (this.hopper || cheering ? 0.75 : 0.45) : 0;
      ease(`leg${tag}`, this.hopper && this.sit < 0.05 ? tuck * (this.vy > 0 ? 1.1 : -0.7) : (-step * 0.85 + tuck * 0.5) * (1 - this.sit) - this.sit * 1.3, 0, air ? side * 0.28 : this.sit * side * 0.3, Math.min(1, dt * 22));

      const leg = joints[`leg${tag}`];
      if (this.floater || this.aloft > 0.05) ease(`leg${tag}`, 0.12 + moving * 0.45 + this.aloft * 0.5 + Math.sin(time * 1.9 + side) * 0.1 * calm - this.sit * (this.floater ? 0.35 : 1.2), 0, side * 0.04, k);
      if (leg && act === "stomp") leg.rotation.x = -Math.max(0, Math.sin((clock / 0.3) * Math.PI + (side > 0 ? 0 : Math.PI))) * 0.9;
      else if (leg && act === "roll") leg.rotation.x = -0.5 + Math.sin(clock * 11 + side * 1.5) * 0.5 * calm;
      else if (leg && act === "sulk" && side > 0) leg.rotation.x = -Math.max(0, Math.sin(clock * 9)) * 0.3 * calm;

      // Brazos: `lift` los separa del cuerpo, `reach` los echa hacia delante.
      let lift = 0.04 + Math.sin(time * 2.1 + side) * 0.035 * calm;
      let reach = step * 0.8;
      if (this.winged) {
        const beat = Math.sin(time * 26 + (side > 0 ? 0.25 : 0));
        if (this.aloft > 0.3) lift = 0.3 + Math.sin(time * 9) * 0.6 * calm;
        else if (air || cheering) lift = 0.95 + beat * 0.55 * calm;
        else if (moving > 0.3) lift = 0.2 + Math.abs(stride) * 0.25;
      } else if (cheering || (air && this.hopper)) lift = 1.75 + Math.sin(clock * 13 + side) * 0.28 * calm;
      else if (act === "shake") reach = Math.sin(clock * 30) * 0.4 * calm;
      if (act === "wave" && side > 0) lift = this.winged ? 1.2 + Math.sin(clock * 11) * 0.35 * calm : 1.95 + Math.sin(clock * 10) * 0.38 * calm;
      if (act === "spin") lift = this.winged ? 1.25 : 1.45;
      const hold = Math.sin(Math.min(1, clock / this.until) * Math.PI) ** 0.5;
      if (act === "yawn" && side > 0) {
        reach = -1.75 * hold;
        lift = -0.45 * hold;
      } else if (act === "stretch") lift = (this.winged ? 1.5 : 2.5) * hold;
      else if (act === "scratch" && side > 0) {
        lift = (this.winged ? 1.3 : 2.2) * hold;
        reach = Math.sin(clock * 26) * 0.45 * calm * hold;
      } else if (act === "groom") {
        // Se frota la cara con las dos manos.
        reach = -1.75 + Math.sin(clock * 9 + side) * 0.3 * calm;
        lift = -0.45 + Math.cos(clock * 9 + side) * 0.15 * calm;
      } else if (act === "dance") lift = 1.1 + Math.sin(clock * 6.8 + (side > 0 ? 0 : Math.PI)) * 0.8 * calm;
      else if (act === "roll") {
        lift = 1 + Math.sin(clock * 9 + side) * 0.4 * calm;
        reach = -0.7;
      } else if (act === "beg") {
        reach = -1.5 + Math.sin(clock * 10) * 0.2 * calm;
        lift = -0.25;
      } else if (act === "stomp") {
        reach = Math.sin(clock * 21 + side) * 0.35 * calm;
        lift = 0.4;
      } else if (act === "sulk") {
        // Brazos cruzados.
        reach = -1.05;
        lift = -0.62;
      }
      if (act === "bow") reach = side > 0 ? -0.9 : 0.5;
      if (act === "sing") {
        // Una mano al pecho y la otra acompaña.
        reach = side > 0 ? -0.9 + Math.sin(clock * 5) * 0.25 * calm : -1.1;
        lift = side > 0 ? 0.7 + Math.sin(clock * 5) * 0.3 * calm : -0.4;
      }
      if (act === "eat") {
        // Las dos manos a la boca.
        reach = -1.65 - Math.abs(Math.sin(clock * 9)) * 0.25;
        lift = -0.5;
      }
      if (asleep) {
        lift = -0.16;
        reach = -0.35;
      } else if ((this.ill || this.faint) && act !== "eat") {
        lift -= 0.12;
        reach -= 0.3;
      } else if (this.mood === "hungry" && !moving && act === "idle") {
        // Se sujeta la barriga.
        reach = -0.95 + Math.sin(time * 3) * 0.08;
        lift = -0.55;
      }
      if (this.fours && this.sit > 0.05) {
        reach = -1.42 * this.sit;
        lift = 0.12;
      }
      ease(`arm${tag}`, reach, 0, side * lift, this.winged ? Math.min(1, dt * 30) : k);

      // Orejas: llegan tarde a todo y se caen con fiebre o pena.
      const sad = Math.max(this.sickness, this.mood === "sad" || this.faint ? 0.7 : 0, asleep ? 0.6 : 0);
      const twitch = Math.max(0, Math.sin(time * 0.7 + side * 1.4)) ** 40 * 0.35;
      const flop = this.droop ? -side * Math.max(-0.1, this.sway.y * 0.9) : -side * (sad * 0.62 + twitch * calm);
      ease(`ear${tag}`, this.sway.y * (this.droop ? 0.2 : 0.5) + sad * (this.droop ? 0 : 0.12), 0, flop + this.sway.x * 0.35, Math.min(1, dt * 16));

      // Alas de la espalda
      const busy = air || cheering || this.aloft > 0.2;
      if (this.anatomy.flap === "beat") {
        // Golpe amplio desde el hombro; la punta lo sigue con retraso.
        const rate = busy ? 10 : 1.9;
        const force = (busy ? 0.62 : 0.07) * calm;
        const fold = asleep ? 0.95 : busy ? 0.1 : 0.34;
        ease(`wing${tag}`, 0, side * fold, side * (Math.sin(time * rate) * force + (busy ? 0.12 : 0)), Math.min(1, dt * 24));
        ease(`tip${tag}`, 0, side * fold * (asleep ? 0.9 : 0.3), side * Math.sin(time * rate - 0.95) * force * 1.15, Math.min(1, dt * 24));
      } else {
        const flap = busy ? Math.sin(time * 24) * 0.45 : this.floater && !asleep ? Math.sin(time * 8.5) * 0.3 : Math.sin(time * 2.4) * 0.16;
        ease(`wing${tag}`, 0, side * (0.25 + flap) * calm, 0, Math.min(1, dt * 30));
        ease(`tip${tag}`, 0, side * (busy ? Math.sin(time * 24 - 0.9) * 0.4 : Math.sin(time * 8.5 - 0.9) * 0.22) * calm, 0, Math.min(1, dt * 30));
      }
    }

    // Cola: cuanto más contenta, más rápido.
    const joy = cheering || act === "spin" || act === "sing" || act === "dance" || act === "beg" ? 15 : act === "petted" ? 14 : this.mood === "happy" ? 9 : moving > 0.3 ? 7 : 2.6;
    this.wag += dt * joy;
    const swing = asleep || low ? 0.05 : cheering ? 0.4 : 0.2;
    ease("tail", low ? -0.2 : 0, Math.sin(this.wag) * swing * calm, Math.sin(this.wag) * swing * 0.35 * calm - this.sway.x * 0.2, Math.min(1, dt * 18));

    ease("flow", 0, Math.sin(this.wag - 1.1) * swing * 1.3 * calm, Math.sin(this.wag - 1.1) * swing * 0.4 * calm, Math.min(1, dt * 18));
    if (joints.orbit) joints.orbit.rotation.y += dt * (cheering || act === "dance" ? 4 : asleep ? 0.25 : 1.1) * calm;

    // La bolsa de hielo ocupa el sitio de sombreros y coronas.
    if (joints.hat) joints.hat.scale.setScalar(Math.max(0.001, 1 - this.sickness));
    if (this.hat) this.hat.scale.setScalar(this.anatomy.headWidth * Math.max(0.001, 1 - this.sickness));
  }

  dispose() {
    this.root.removeFromParent();
    this.material.dispose();
    this.root.traverse((n) => {
      if (n instanceof THREE.Mesh) {
        n.geometry.dispose();
        (n.material as THREE.Material).dispose();
      }
    });
  }
}
