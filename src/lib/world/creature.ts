import * as THREE from "three";
import type { Mood } from "@/lib/game/mood";
import { getSpecies } from "@/lib/game/species";
import { getCreatureSprite } from "@/lib/game/sprites";
import type { Stage } from "@/lib/game/types";
import { buildSickKit, type SickKit } from "./sick-kit";
import { buildFigure, UNIT, type FaceAnchor, type Figure } from "./figure";

const STAGE_SCALE: Record<Stage, number> = { egg: 0.8, baby: 0.78, child: 0.9, teen: 1.02, adult: 1.16 };
const FLOATERS = new Set(["sombro", "nubea", "umbra"]);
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
    const sick = { value: 0 };
    material.userData.sick = sick;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uSick = sick;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aBack;\nvarying float vBack;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBack = aBack;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vBack;\nuniform float uSick;")
        .replace(
          "#include <map_fragment>",
          `vec2 skinUv = vec2(clamp(vMapUv.x, 0.01, 0.99) * 0.5, vMapUv.y);
          diffuseColor *= mix(texture2D(map, skinUv), texture2D(map, skinUv + vec2(0.5, 0.0)), vBack);
          // Verde de mareo sobre cualquier color, sin perder las marcas de la piel.
          float shade = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.03, 0.14, 0.02), vec3(0.24, 0.66, 0.09), sqrt(shade)), uSick);`
        );
    };
    material.customProgramCacheKey = () => "tamago-skin";
  }
  return material;
}

type EyeLook = "open" | "closed" | "happy" | "half";
type MouthLook = "smile" | "open" | "sad" | "flat";

interface Face {
  group: THREE.Group;
  setEyes: (look: EyeLook) => void;
  setMouth: (look: MouthLook) => void;
  blink: (amount: number) => void;
  look: (x: number, y: number) => void;
  chew: (amount: number) => void;
  anchors: Array<{ node: THREE.Object3D; rest: THREE.Vector3 }>;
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
export function addFace(parent: THREE.Object3D, figure: Figure): Face {
  const group = new THREE.Group();
  parent.add(group);
  const ink = new THREE.MeshPhysicalMaterial({ color: INK, roughness: 0.16, clearcoat: 1 });
  const shine = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const anchors: Face["anchors"] = [];
  const place = (a: FaceAnchor) => {
    const node = new THREE.Group();
    node.position.copy(a.position);
    node.quaternion.setFromUnitVectors(Z, a.normal.clone().lerp(Z, 0.35).normalize());
    group.add(node);
    anchors.push({ node, rest: a.position.clone() });
    return node;
  };

  const R = UNIT * (figure.eyes.length === 1 ? 1.3 : 0.92);
  const balls: THREE.Group[] = [];
  const lids: Array<{ closed: THREE.Mesh; happy: THREE.Mesh }> = [];
  for (const eye of figure.eyes) {
    const node = place(eye);
    const ball = new THREE.Group();
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 16), ink);
    pupil.scale.set(0.86, 1.18, 0.42);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(R * 0.3, 10, 8), shine);
    glint.position.set(-R * 0.26, R * 0.5, R * 0.36);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(R * 0.15, 8, 6), shine);
    glint2.position.set(R * 0.3, -R * 0.42, R * 0.36);
    ball.add(pupil, glint, glint2);
    const closed = new THREE.Mesh(arc(R * 0.95, -R * 1.1, R * 0.2), ink);
    const happy = new THREE.Mesh(arc(R * 0.95, R * 1.5, R * 0.22), ink);
    closed.position.z = happy.position.z = R * 0.2;
    closed.visible = happy.visible = false;
    node.add(ball, closed, happy);
    balls.push(ball);
    lids.push({ closed, happy });
  }

  const mouths: Partial<Record<MouthLook, THREE.Mesh>> = {};
  let jaw: THREE.Mesh | null = null;
  if (figure.beak) {
    const node = place(figure.beak.anchor);
    const skin = new THREE.MeshPhysicalMaterial({ color: figure.beak.color, roughness: 0.4, clearcoat: 0.6 });
    const upper = new THREE.Mesh(new THREE.ConeGeometry(UNIT * 1.15, UNIT * 1.9, 18), skin);
    upper.rotation.x = Math.PI / 2 + 0.12;
    upper.scale.set(1.15, 1, 0.55);
    upper.position.set(0, UNIT * 0.2, UNIT * 0.55);
    jaw = new THREE.Mesh(new THREE.ConeGeometry(UNIT * 0.9, UNIT * 1.4, 18), skin);
    jaw.rotation.x = Math.PI / 2 + 0.2;
    jaw.scale.set(1, 1, 0.4);
    jaw.position.set(0, -UNIT * 0.28, UNIT * 0.4);
    node.add(upper, jaw);
  } else if (figure.mouth && figure.eyes.length) {
    const node = place(figure.mouth);
    const red = new THREE.MeshPhysicalMaterial({ color: "#a32148", roughness: 0.4 });
    const open = new THREE.Mesh(new THREE.SphereGeometry(UNIT * 0.72, 18, 12), red);
    open.scale.set(1, 0.95, 0.3);
    mouths.smile = new THREE.Mesh(arc(UNIT * 0.72, -UNIT * 0.85, UNIT * 0.13), ink);
    mouths.sad = new THREE.Mesh(arc(UNIT * 0.62, UNIT * 0.75, UNIT * 0.13), ink);
    mouths.flat = new THREE.Mesh(arc(UNIT * 0.5, 0, UNIT * 0.13), ink);
    mouths.open = open;
    for (const m of Object.values(mouths)) {
      m.position.z = UNIT * 0.1;
      node.add(m);
    }
  }

  let eyeLook: EyeLook = "open";
  const face: Face = {
    group,
    anchors,
    setEyes(look) {
      eyeLook = look;
      balls.forEach((b) => (b.visible = look === "open" || look === "half"));
      lids.forEach((l) => {
        l.closed.visible = look === "closed";
        l.happy.visible = look === "happy";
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
    chew(amount) {
      if (jaw) jaw.position.y = -UNIT * (0.28 + amount * 0.45);
      if (mouths.open) mouths.open.scale.y = 0.3 + amount * 0.8;
    },
  };
  face.setEyes("open");
  face.setMouth("smile");
  return face;
}

type Act = "idle" | "walk" | "eat" | "cheer" | "shake" | "refuse" | "look" | "peck" | "sleep";

export interface CreatureEvents {
  onStep?: () => void;
  onLand?: (force: number) => void;
}

/** Una mascota con física propia: gravedad, inercia, pasos, parpadeo y ganas de moverse. */
export class Creature {
  readonly root = new THREE.Group();
  readonly height: number;
  readonly material: THREE.MeshPhysicalMaterial;
  private readonly body = new THREE.Group();
  private readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private readonly face: Face;
  private readonly figure: Figure;
  private kit: SickKit | null = null;
  private sickness = 0;
  private readonly rest: Float32Array;
  private readonly scale: number;
  private readonly hopper: boolean;
  private readonly floater: boolean;
  private readonly pace: number;
  private readonly figureHeight: number;
  private readonly tint = new THREE.Color("#ffffff");

  mood: Mood = "neutral";
  asleep = false;
  resting = false;
  gravity = 11;
  roam = 1.25;
  /** Punto que sigue con la mirada, en el plano de la cámara (-1..1). */
  gaze = new THREE.Vector2();
  /** Ángulo de la cámara: en reposo mira a quien juega aunque se gire la isla. */
  viewYaw = 0;
  glow = 0;
  /** Quieta y de frente, sin decidir nada: la usa la evolución. */
  frozen = false;
  /** Sigue con fiebre hasta que la medicina le cae encima. */
  healing = false;
  spin = 0;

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

  constructor(speciesId: string, stage: Stage, private readonly calm: boolean, private readonly events: CreatureEvents = {}) {
    const species = getSpecies(speciesId);
    const sprite = getCreatureSprite(speciesId);
    const figure = buildFigure(sprite.frames[0], sprite.palette, {
      detail: 3,
      beakKey: species.lineage === "aves" ? "A" : undefined,
    });
    this.figure = figure;
    this.material = figureMaterial(figure.skin);
    this.scale = STAGE_SCALE[stage];
    this.figureHeight = figure.height;
    this.height = figure.height * this.scale;
    this.hopper = species.lineage === "conejos" || species.id.startsWith("slime");
    this.floater = FLOATERS.has(speciesId);
    this.pace = species.lineage === "roedores" ? 1.5 : species.lineage === "cachorros" ? 1.35 : 1;
    this.mesh = new THREE.Mesh(figure.geometry, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.rest = (figure.geometry.getAttribute("position").array as Float32Array).slice();
    this.body.add(this.mesh);
    this.face = addFace(this.body, figure);
    this.root.add(this.body);
    this.root.scale.setScalar(this.scale);
  }

  get position() {
    return this.root.position;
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

  refuse(seconds = 0.9) {
    if (this.asleep) return;
    this.arrive = null;
    this.set("refuse", seconds);
  }

  eat(seconds = 1.9) {
    this.set("eat", seconds);
  }

  walkTo(x: number, z: number, done?: () => void) {
    this.target.set(x, 0, z);
    this.arrive = done ?? null;
    this.set("walk", 6);
  }

  private set(act: Act, seconds: number) {
    this.act = act;
    this.clock = 0;
    this.until = seconds;
  }

  private decide() {
    if (this.asleep || this.resting) {
      this.set("sleep", 1);
      return;
    }
    const low = this.ill || this.mood === "sad" || this.mood === "tired" || this.mood === "hungry";
    const roll = Math.random();
    if (this.act !== "walk" && roll < (low ? 0.3 : 0.62)) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * this.roam;
      this.walkTo(Math.cos(a) * r, Math.sin(a) * r * 0.7 + 0.25);
      return;
    }
    if (low) this.set(roll < 0.7 ? "idle" : "look", rand(1.8, 3.4));
    else if (roll < 0.72) this.set("look", rand(1.4, 2.4));
    else if (roll < 0.8) this.set("peck", 1.5);
    else if (roll < 0.86) this.set("shake", 0.8);
    else if (roll < 0.93) this.cheer(1);
    else this.set("idle", rand(1.2, 2.8));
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
    this.moving += (walking - this.moving) * Math.min(1, dt * 9);

    // Orientación: hacia donde va; en reposo, hacia quien mira.
    let want = heading ?? this.viewYaw + (this.frozen ? 0 : this.gaze.x * 0.55);
    if (this.act === "look") want = this.viewYaw + Math.sin(this.clock * 2.1) * 0.75;
    if (this.act === "refuse") want = this.viewYaw + Math.sin(this.clock * 22) * 0.48 * Math.max(0, 1 - this.clock / this.until);
    if (this.asleep) want = 0.35;
    let diff = ((want - this.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    const turned = diff * Math.min(1, dt * (heading === null ? 4 : 7));
    this.yaw += turned;
    if (this.act === "cheer" && this.cheers >= 3) this.spin = Math.max(0, 1 - this.clock / 1.3) ** 2 * Math.PI * 2;
    else if (this.glow === 0) this.spin = 0;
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
    this.deform(time);
  }

  private pose(time: number, low: boolean) {
    const calm = this.calm ? 0.35 : 1;
    const breath = Math.sin(time * (this.asleep ? 1.5 : low ? 1.7 : 2.7)) * (this.asleep ? 0.045 : 0.022);
    let y = Math.abs(Math.sin(this.phase)) * 0.07 * this.moving * (this.hopper ? 0 : 1);
    let pitch = this.moving * 0.09;
    let roll = Math.sin(this.phase) * 0.075 * this.moving * calm * (this.hopper ? 0 : 1);
    let x = 0;
    let flat = this.squash;
    if (this.floater) y += 0.22 + Math.sin(time * 1.9) * 0.07 * calm;
    if (this.act === "sleep") {
      flat += 0.16;
      roll += 0.1;
    } else if (low) {
      flat += 0.05;
      pitch += 0.1;
    }
    if (this.ill) {
      // Se tambalea mareada y le dan escalofríos a ratos.
      const chill = Math.max(0, Math.sin(time * 1.3)) ** 6;
      x += Math.sin(time * 38) * 0.022 * chill * calm;
      if (!this.asleep) roll += Math.sin(time * 1.1) * 0.06 * calm;
      flat += Math.sin(time * 38) * 0.006 * chill * calm;
    }
    if (this.act === "eat") pitch += 0.2 + Math.abs(Math.sin(this.clock * 9)) * 0.12;
    if (this.act === "peck") pitch += Math.max(0, Math.sin(this.clock * 8.4)) * 0.38 * calm;
    if (this.act === "shake") roll += Math.sin(this.clock * 34) * 0.13 * calm * Math.max(0, 1 - this.clock / this.until);
    this.body.position.set(x, y, 0);
    this.body.rotation.set(pitch, 0, roll);
    this.body.scale.set(1 + flat * 0.55 - breath * 0.5, 1 - flat + breath, 1 + flat * 0.55 - breath * 0.5);

    const targetTint = !this.ill && this.mood === "sad" ? "#c6d0f0" : "#ffffff";
    this.tint.lerp(new THREE.Color(targetTint), 0.05);
    this.material.color.copy(this.tint);
    this.material.userData.sick.value = this.sickness * (0.82 + Math.sin(time * 1.6) * 0.08);
    this.material.emissive.set(this.glow > 1.2 ? "#ffffff" : "#fff4d0");
    this.material.emissiveIntensity = this.glow;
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
    const { figure, rest } = this;
    const box = new THREE.Box3().setFromArray(rest);
    let y = 0;
    let z = 0;
    for (let i = 0; i < rest.length; i += 3) {
      if (Math.abs(rest[i]) < UNIT * 0.8 && rest[i + 1] > y) {
        y = rest[i + 1];
        z = rest[i + 2];
      }
    }
    const place = (a: FaceAnchor) => {
      const node = new THREE.Group();
      node.position.copy(a.position);
      this.face.group.add(node);
      this.face.anchors.push({ node, rest: a.position.clone() });
      return node;
    };
    const crown = { position: new THREE.Vector3(0, y + UNIT * 0.1, z), normal: new THREE.Vector3(0, 1, 0) };
    return buildSickKit(place, crown, box.max.x - box.min.x, figure.beak?.anchor ?? (figure.eyes.length ? figure.mouth : null));
  }

  private express(dt: number, time: number) {
    const { face } = this;
    const eating = this.act === "eat";
    const joyful = this.act === "cheer" || this.mood === "happy";
    face.setEyes(
      this.act === "sleep"
        ? "closed"
        : this.act === "cheer" || eating
          ? "happy"
          : this.mood === "tired" || this.ill
            ? "half"
            : "open"
    );
    face.setMouth(
      eating || this.act === "cheer" || (this.mood === "hungry" && this.act !== "sleep")
        ? "open"
        : this.ill || this.act === "refuse"
          ? "flat"
          : this.mood === "sad"
          ? "sad"
          : this.mood === "tired" || this.act === "sleep"
            ? "flat"
            : "smile"
    );
    face.chew(eating ? Math.abs(Math.sin(this.clock * 9)) : joyful ? 0.9 : this.mood === "hungry" ? 0.55 + Math.sin(time * 3) * 0.2 : 0);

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

  /** Orejas, crestas y patas se mueven doblando la propia malla. */
  private warp(x: number, y: number, z: number, time: number, out: THREE.Vector3) {
    const H = this.figureHeight;
    const up = Math.max(0, y / H - 0.55) / 0.45;
    const tip = up * up;
    const flutter = Math.sin(time * 3.1 + x * 4) * 0.012 * (this.calm ? 0 : 1);
    let ox = x + tip * (this.sway.x * 0.16 + flutter);
    let oy = y + tip * Math.abs(x) * this.sway.y * 0.12;
    let oz = z - tip * this.sway.y * 0.07;
    // Con fiebre se le caen las orejas.
    ox += Math.sign(x) * Math.min(1, Math.abs(x) * 3) * tip * 0.1 * this.sickness;
    oy -= tip * Math.min(1, Math.abs(x) * 2) * 0.16 * this.sickness;
    const foot = Math.max(0, 1 - y / (UNIT * 2.6));
    if (foot > 0 && this.moving > 0.02 && !this.hopper) {
      const s = Math.sin(this.phase + (x < 0 ? Math.PI : 0));
      oy += Math.max(0, s) * foot * 0.16 * this.moving;
      oz += Math.cos(this.phase + (x < 0 ? Math.PI : 0)) * foot * 0.16 * this.moving;
    }
    if (this.floater) {
      const hem = Math.max(0, 1 - y / (H * 0.4));
      ox += Math.sin(time * 3.4 + y * 6) * hem * 0.05;
    }
    out.set(ox, oy, oz);
  }

  private deform(time: number) {
    const attr = this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const o = TMP;
    for (let i = 0; i < arr.length; i += 3) {
      this.warp(this.rest[i], this.rest[i + 1], this.rest[i + 2], time, o);
      arr[i] = o.x;
      arr[i + 1] = o.y;
      arr[i + 2] = o.z;
    }
    attr.needsUpdate = true;
    for (const a of this.face.anchors) {
      this.warp(a.rest.x, a.rest.y, a.rest.z, time, o);
      a.node.position.copy(o);
    }
  }

  dispose() {
    this.root.removeFromParent();
    this.material.map?.dispose();
    this.root.traverse((n) => {
      if (n instanceof THREE.Mesh) {
        n.geometry.dispose();
        (n.material as THREE.Material).dispose();
      }
    });
  }
}

const TMP = new THREE.Vector3();
