import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Mood } from "@/lib/game/mood";
import { ICON_SPRITES } from "@/lib/game/sprites";
import { getEvent, getSeason, getWeather } from "@/lib/game/calendar";
import type { DailyChallenger } from "@/lib/game/challenger";
import type { PaletteId, TraitId } from "@/lib/game/personality";
import { isRainyWeather, isRareWeather, type ForageKind } from "@/lib/game/weather-effects";
import { isTrick, type TrickId } from "@/lib/game/tricks";
import type { Felt, Heard } from "@/lib/senses";
import { getSpecies } from "@/lib/game/species";
import type { DecorDTO, ResidentDTO, Stage } from "@/lib/game/types";
import { ROOM_SIZE } from "./house";
import { buildBall, buildDecor, buildParty, buildSmall, type LiveModel } from "./items";
import { Flies } from "./flies";
import { type Activity, pickActivity, Playdate, type Playmate } from "./friends";
import type { PlayOptions, SoundEffect, VoiceMood } from "../audio";
import { songLength } from "../audio/voices";
import { WeatherFx } from "./weather";
import { Creature, figureMaterial } from "./creature";
import { buildFigure } from "./figure";
import { buildAngelKit, buildFlowers, buildTombstone, DeathFx } from "./death-fx";
import { patsToForgive, temperAfter, type Temper } from "./habits";
import { COLLAPSE, deathPhaseAt, FAREWELL, GRAVE, heartbeatAt, SOUL, STAR, THUD, type DeathPhase } from "./death-timing";
import { EvolutionFx } from "./evolution-fx";
import { CHARGE, MORPH, morphAt, REVEAL } from "./evolution-timing";
import { EggModel, isEggSpecies } from "./egg";
import { buildDropping, buildIsland, disposeTree, type Island, type IslandId, type SkyColors } from "./islands";
import {
  approachPoint,
  DECOR_BEHAVIORS,
  PET_HEART_INTERVAL,
  PET_VOICE_INTERVAL,
  pickDecorInteraction,
  RUB_START_PX,
} from "./interactions";
import { BALL_RADIUS, chasePoint, GROUNDS, PONDS, SCENERY, stepFetch, throwBallAt, type BallState, type BallWorld, type Collider } from "./ball";
import { SHOWER_CALM_TOTAL, SHOWER_TOTAL, ShowerFx } from "./shower-fx";

export interface WorldState {
  island: IslandId;
  petId: string | null;
  speciesId: string | null;
  stage: Stage;
  mood: Mood;
  asleep: boolean;
  paused: boolean;
  eggProgress: number;
  evoReady: boolean;
  poops: number;
  grave: boolean;
  /** Está muriendo: se representa la despedida y luego llega `onDeath("end")`. */
  dying?: boolean;
  /** Sin fuerzas: espera a que alguien llegue para despedirse. */
  waiting?: boolean;
  /** Cuánto le pesa que nadie juegue con ella (1 normal). Sin valor, no se enfada. */
  craving?: number;
  /** Hora local, para la luz del día. */
  hour: number;
  /** Día local "AAAA-MM-DD": decide el tiempo, la estación y las fiestas. */
  day?: string;
  palette?: PaletteId;
  hat?: string | null;
  /** Linaje del huevo que espera en el nido, si lo hay. */
  nestEgg?: string | null;
  decor?: DecorDTO[];
  /** Graduadas que viven en esta isla. */
  residents?: Array<
    Pick<ResidentDTO, "id" | "speciesId" | "palette"> & {
      trait?: TraitId | null;
      tricks?: TrickId[];
      /** Mascota que viene de visita: conserva su edad, su tamaño y su sombrero. */
      guest?: { stage: Stage; hat: string | null };
    }
  >;
  /** Carácter, si ya se conoce: decide a qué juega y qué canta. */
  trait?: TraitId | null;
  /** Trucos que ya domina. */
  tricks?: TrickId[];
  /** Mascota retadora diaria si está presente en esta isla y aún no se jugó. */
  challenger?: (DailyChallenger & { doneToday: boolean }) | null;
  /** Recolección diaria por clima (setas en lluvia, estrellas en clima raro). */
  forage?: { kind: ForageKind; remaining: number } | null;
  /** Reliquias/tesoros pendientes de recoger hoy en esta isla. */
  treasuresRemaining?: number;
}

export type WorldAction = "feed_meal" | "feed_snack" | "clean" | "heal" | "happy" | "warm" | "refuse" | "graduate" | "pose_wave" | "pose_cheer" | "pose_look" | `item:${string}` | `trick:${TrickId}:${number}` | `play:${string}` | "played";

export type EvolvePhase = "start" | "reveal" | "end";

export const MIN_ZOOM = 0.55;
export const MAX_ZOOM = 2.2;
export const DEFAULT_ZOOM = 1;

export interface WorldHandlers {
  onPet?: () => void;
  onPoop?: () => void;
  onBubble?: (x: number, y: number) => void;
  /** Se apaga o se enciende la luz: avisa justo cuando la mascota ya está acostada. */
  onDark?: (dark: boolean) => void;
  onEvolve?: (phase: EvolvePhase) => void;
  onDeath?: (phase: DeathPhase) => void;
  onZoom?: (zoom: number) => void;
  onNest?: () => void;
  onResident?: (id: string) => void;
  onGraduated?: () => void;
  onSound?: (effect: SoundEffect, options?: PlayOptions) => void;
  onVoice?: (speciesId: string, stage: Stage, mood: VoiceMood, pan: number) => void;
  /** true mientras corre una animación de cuidado que no debe solaparse. */
  onBusy?: (busy: boolean) => void;
  onBallCatch?: () => void;
  onDecorInteract?: (itemId: string, text: string) => void;
  onSing?: (speciesId: string, stage: Stage, trait: TraitId, skill: number, pan: number) => void;
  onContextLost?: (lost: boolean) => void;
  /** La mascota activa y una graduada empiezan a jugar. */
  onPlaydate?: (friendId: string, activity: Activity) => void;
  /** Cambia de humor porque nadie juega con ella. 0 es que ya se le ha pasado. */
  onTemper?: (temper: Temper) => void;
  onChallenger?: () => void;
  onPuddle?: () => void;
  onForage?: (kind: ForageKind) => void;
  onTreasure?: () => void;
}

const clamp01 = (v: number) => THREE.MathUtils.clamp(v, 0, 1);
const isEgg = (s: WorldState) => s.stage === "egg" || (s.speciesId !== null && isEggSpecies(s.speciesId));
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 4;
const GRAVE_AT = new THREE.Vector3(-1.4, 0, 0.45);
const NEST_AT = new THREE.Vector3(1.02, 0, -0.95);
const CHALLENGER_AT = new THREE.Vector3(1.95, 0, 1.05);
const CHEST_AT = new THREE.Vector3(1.38, 0, 1.28);
const PUDDLE_SPOTS: Array<[number, number, number]> = [
  [-0.9, 1.55, 0.56],
  [0.65, 1.75, 0.44],
];
const FORAGE_SPOTS: Array<[number, number]> = [
  [-1.85, 1.25],
  [0.35, -1.65],
  [2.05, -0.85],
];
const TREASURE_SPOTS: Array<[number, number]> = [
  [-2.15, -0.55],
  [1.65, -1.45],
  [-0.45, 2.05],
];
const MAX_RESIDENTS = 3;
/** Muebles finos por abajo y anchos por arriba: su caja entera engañaría a la pelota. */
const THIN_DECOR: Record<string, { r: number; h: number; at?: number[] }> = {
  farola: { r: 0.18, h: 1.5 },
  molinillo: { r: 0.05, h: 1.2 },
  globos: { r: 0.2, h: 0.25 },
  columpio: { r: 0.08, h: 1.4, at: [-0.6, 0.6] },
};
/** x, z y giro; en la casa, además, altura y tamaño. */
type Spot = [x: number, z: number, turn: number, y?: number, size?: number];
/** Dónde caben los muebles en cada isla: izquierda, fondo y derecha. La casa sigue el orden de HOUSE_SLOTS. */
const DECOR_SPOTS: Record<IslandId, Spot[]> = {
  casa: [
    [0, 0, 0, 0, 1], [0, 0, 0, 0, 1], [0, 0.3, 0, 0.02, 1],
    [-1.9, -1.65, 0.12], [0, -1.8, 0], [1.9, -1.65, -0.12],
    [-2.3, 0.35, 1.35], [2.3, 0.35, -1.35],
    [-1.75, -2.25, 0, 2.35, 1], [1.75, -2.25, 0, 2.35, 1],
  ],
  pradera: [[-2.1, 1.0, 0.5], [-0.25, -1.75, 0], [2.3, -0.35, -0.7]],
  playa: [[-2.05, 1.15, 0.6], [-0.35, -1.6, 0], [2.25, -0.15, -0.7]],
  bosque: [[-0.95, 2.05, 0.3], [0.1, -1.55, 0], [2.0, 1.2, -0.6]],
  nieve: [[-2.0, 1.15, 0.5], [0.1, -1.6, 0], [0.85, 2.15, -0.3]],
  luna: [[-1.5, 1.7, 0.5], [0.3, -1.75, 0], [2.15, 0.2, -0.8]],
  guarderia: [],
};
/** Dónde pasean las graduadas. */
const HOMES: Array<[number, number]> = [[-1.75, -0.35], [1.75, 0.55], [0, -1.25]];
const HOUSE_HOMES: Array<[number, number]> = [[-1.2, 0.95], [1.2, 0.95], [0.1, -0.75]];
const POOP_SPOTS: Array<[number, number]> = [[1.35, 1.15], [-1.4, 1.25], [0.15, 1.95], [1.9, 0.1], [-1.95, 0.35]];

const Z_ICON = {
  palette: { B: "#fff3b0" },
  matrix: ["", "", "..BBBBBBBBBB....", "..BBBBBBBBBB....", ".......BBBB.....", "......BBBB......", ".....BBBB.......", "....BBBB........", "...BBBB.........", "..BBBBBBBBBB....", "..BBBBBBBBBB...."],
};

const NOTE_ICON = {
  palette: { B: "#ff5c9a" },
  matrix: ["", "......BBBBBB....", "......BBBBBB....", "......BB..BB....", "......BB..BB....", "......BB..BB....", "......BB..BB....", "....BBBB..BB....", "...BBBBBBBBB....", "...BBBBBBBBB....", "....BB.BBBB....."],
};

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 top, mid, low, sun;
  uniform float stars, disc, time, span, dim;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main() {
    float h = clamp(vDir.y / span * 0.5 + 0.5, 0.0, 1.0);
    vec3 c = mix(low, mid, smoothstep(0.1, 0.5, h));
    c = mix(c, top, smoothstep(0.48, 1.0, h));
    c *= 1.0 - dim;
    vec2 g = vec2(atan(vDir.x, -vDir.z), vDir.y) * 46.0;
    vec2 cell = floor(g);
    vec2 off = vec2(hash(cell), hash(cell + 7.0)) * 0.7 + 0.15;
    float r = hash(cell + 3.0);
    float star = smoothstep(0.1 * r + 0.02, 0.0, length(fract(g) - off)) * step(0.72, r);
    star *= 0.6 + 0.4 * sin(time * (1.0 + r * 2.0) + r * 60.0);
    c += star * stars * smoothstep(0.3, 0.7, h);
    float d = distance(vDir, normalize(sun));
    c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.062, 0.058, d) * disc);
    c += vec3(1.0, 0.85, 0.6) * exp(-d * 9.0) * 0.28 * disc * (1.0 - dim);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

interface Particle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  gravity: number;
  spin: number;
  size: number;
  life: number;
  age: number;
  delay: number;
}

interface Tween {
  age: number;
  length: number;
  step: (t: number) => void;
  done?: () => void;
}

/** Escena 3D del juego. React solo le pasa estado; el movimiento vive aquí. */
export class World {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 0.5, 120);
  private readonly stage = new THREE.Group();
  private readonly sun = new THREE.DirectionalLight("#fff", 3);
  private readonly fill = new THREE.HemisphereLight("#fff", "#889", 1);
  private readonly rim = new THREE.DirectionalLight("#bcd4ff", 1.1);
  private readonly sky: THREE.ShaderMaterial;
  private readonly clouds: THREE.Mesh[] = [];
  private readonly cloudMaterial = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
  private readonly props = new Map<string, { geometry: THREE.BufferGeometry; material: THREE.Material }>();
  private readonly particles: Particle[] = [];
  private readonly tweens: Tween[] = [];
  private readonly timers = new Set<number>();
  private readonly observer: ResizeObserver;
  private readonly cleanups: Array<() => void> = [];

  private island: Island | null = null;
  private islandHolder: THREE.Group | null = null;
  private islandId: IslandId | null = null;
  private pet: Creature | null = null;
  private egg: EggModel | null = null;
  private poops: Array<{ mesh: THREE.Mesh; flies: Flies; spot: number }> = [];
  private tappedPoopIndex: number | null = null;
  private readonly fleeing = new Set<Flies>();
  private chatter = 6;
  private snores = 0;
  private grave: THREE.Group | null = null;
  private bed: THREE.Group | null = null;
  private state: WorldState | null = null;
  private busy = false;
  private fx: WeatherFx | null = null;
  private party: LiveModel | null = null;
  private climate = "";
  private season = "";
  private readonly decor = new Map<number, { itemId: string; live: LiveModel; solids: Collider[] }>();
  private readonly residents = new Map<string, Creature>();
  private challengerPet: Creature | null = null;
  private challengerKey = "";
  private challengerChest: THREE.Mesh | null = null;
  private puddles: THREE.Mesh[] = [];
  private puddleCooldown = 0;
  private forageNodes: Array<{ kind: ForageKind; mesh: THREE.Object3D }> = [];
  private forageKey = "";
  private treasureNodes: THREE.Object3D[] = [];
  private treasureKey = "";
  /** Rato de juego en marcha y su pelota. */
  private date: Playdate | null = null;
  private dateBall: THREE.Mesh | null = null;
  private social = 9;
  private tilt = 0;
  private readonly lampStand = new THREE.Group();
  private nest: EggModel | null = null;
  private photo = false;
  /** Segundos sin que nadie juegue con ella. */
  private alone = 0;
  private temper: Temper = 0;
  private pats = 0;
  private graduating = false;

  private night = 0;
  /** 0 = luz encendida, 1 = recién apagada. */
  private dark = 0;
  /** La vista se acostumbra poco a poco a la oscuridad. */
  private adapted = 0;
  private wasDark = false;
  private bedtime = 0;
  private evo: { old: Creature; next: Creature; fx: EvolutionFx } | null = null;
  private evoDark = 0;
  private death: { ghost: Creature; fx: DeathFx } | null = null;
  /** Primer plano de la cámara sobre un punto. */
  private readonly focus = { at: new THREE.Vector3(), goal: 0, k: 0 };
  private readonly lamp = new THREE.PointLight("#ffb765", 0, 7, 1.6);
  private readonly lampShade = new THREE.MeshStandardMaterial({ color: "#ffe3b0", emissive: "#ffb04a", emissiveIntensity: 0, roughness: 0.6 });
  private golden = 0;
  private gloom = 0;
  private zzz = 1;
  private frame = 0;
  private last = 0;
  private time = 0;
  private running = true;
  private slow = 0;
  private lowQuality = false;
  private batterySaver = false;
  private contextLost = false;
  private yaw = 0;
  private yawGoal = 0;
  private pitch = 0;
  private pitchGoal = 0;
  private lastTouch = -10;
  private drag: {
    x: number;
    y: number;
    moved: number;
    onPet: boolean;
    petting: boolean;
    rub: number;
    heartCd: number;
    voiceCd: number;
  } | null = null;
  private fetch: { state: BallState; mesh: THREE.Mesh; world: BallWorld; retarget: number; held: number; seen: Map<Creature, { x: number; z: number }> } | null = null;
  private lastGroundTap = -10;
  private decorTimer = 12;
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private pinchDist: number | null = null;
  private hadPinch = false;
  private readonly pointer = new THREE.Vector2();
  private shakeAmount = 0;
  private distance = 14;
  private zoom = DEFAULT_ZOOM;
  private zoomGoal = DEFAULT_ZOOM;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly calm: boolean,
    private readonly handlers: WorldHandlers = {}
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.lightRoom();

    this.sky = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color("#2f8ff0") },
        mid: { value: new THREE.Color("#84cbff") },
        low: { value: new THREE.Color("#e6f6d8") },
        sun: { value: new THREE.Vector3(-0.28, 0.2, -1) },
        stars: { value: 0 },
        disc: { value: 1 },
        time: { value: 0 },
        span: { value: 0.4 },
        dim: { value: 0 },
      },
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), this.sky);
    dome.renderOrder = -1;
    this.scene.add(dome);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 22 });
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 5;
    this.rim.position.set(3, 4, -6);
    this.scene.add(this.sun, this.sun.target, this.fill, this.rim, this.stage);
    this.addClouds();
    this.addLamp();

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    this.listen();
    this.frame = requestAnimationFrame(this.loop);
  }

  // ── Estado ──────────────────────────────────────────────

  setState(next: WorldState) {
    const prev = this.state;
    this.state = next;
    const travelled = this.islandId !== next.island;
    if (travelled) this.travel(next.island, prev !== null);
    this.syncClimate(next);
    this.syncDecor(travelled ? [] : (next.decor ?? []));
    if (travelled) this.syncDecor(next.decor ?? []);
    this.syncResidents(next.residents ?? []);
    this.syncChallenger(next);
    this.syncPuddles(next);
    this.syncForage(next);
    this.syncTreasures(next);
    if (next.dying) {
      if (!this.death && !this.evo) this.die(next);
      return;
    }
    if (this.death) this.endDeath();

    const sameLife = prev?.petId === next.petId && prev?.petId !== null;
    if (prev?.speciesId !== next.speciesId || prev?.petId !== next.petId || prev?.stage !== next.stage) {
      // Un huevo nunca llega evolucionando: aparece en su nido.
      if (isEgg(next)) this.spawn(next, prev !== null);
      else if (sameLife && prev && isEgg(prev)) this.hatch(next);
      else if (sameLife && prev?.speciesId && next.speciesId) this.evolve(next);
      else this.spawn(next, prev !== null);
    }
    if (!this.graduating) this.pet?.setHat(next.hat ?? null);
    this.syncNest(next.nestEgg ?? null);
    this.applyMood();
    if (this.pet) this.pet.faint = next.waiting ? 0.5 : 0;
    this.syncPoops(isEgg(next) || !next.speciesId ? 0 : next.poops);
    this.syncGrave(next.grave);
    this.syncBed(next.asleep && !next.paused && !isEgg(next));
  }

  private applyMood() {
    const s = this.state;
    if (!s) return;
    if (this.egg) {
      this.egg.progress = s.eggProgress;
    }
    if (this.pet && !this.evo) {
      const wasAsleep = this.pet.asleep;
      this.pet.mood = s.mood;
      this.pet.disgusted = !s.paused && !isEgg(s) && s.poops > 0;
      this.pet.resting = s.paused;
      if (s.asleep && !wasAsleep) {
        this.interrupt();
        this.pet.walkTo(0, 0.2, () => { if (this.pet) this.pet.asleep = Boolean(this.state?.asleep); });
      }
      if (!s.asleep) this.pet.asleep = false;
    }
  }

  private spawn(s: WorldState, animate: boolean) {
    this.pet?.dispose();
    this.pet = null;
    if (this.egg) disposeTree(this.egg.root);
    this.egg = null;
    if (!s.speciesId) return;
    if (isEgg(s)) {
      this.egg = new EggModel(s.speciesId, this.calm, s.palette);
      this.stage.add(this.egg.root);
      if (animate) this.pop(this.egg.root, 1);
      return;
    }
    this.pet = this.makePet(s.speciesId, s.stage);
    if (s.asleep) {
      this.pet.asleep = true;
      this.pet.position.set(0, 0, 0.2);
    } else if (animate && !this.calm) {
      this.pet.position.y = 3.4;
    }
  }

  private makePet(speciesId: string, stage: Stage, palette = this.state?.palette ?? "normal") {
    const pet = new Creature(speciesId, stage, this.calm, {
      onLand: (force) => {
        if (force > 0.5) this.dust(pet.position, 5);
        if (force > 0.2) this.sound("land", pet, { force: Math.min(1, force) });
      },
      onStep: () => this.sound("step", pet),
      onJump: () => this.sound("jump", pet, { rate: 1.5 / Math.max(0.8, pet.height) }),
      onBeat: (act) => {
        const at = pet.position.clone();
        if (act === "stomp") {
          this.dust(at, 3);
          this.sound("land", pet, { force: 0.5 });
          // Echa humo por las orejas.
          for (const side of [-1, 1]) this.emit("dust", at.clone().add(new THREE.Vector3(side * 0.32, pet.height * 0.85, 0)), { up: 0.9, spread: 0.3, gravity: 0.2, size: 0.07, life: 0.8 });
        } else if (act === "sneeze") {
          for (let i = 0; i < 5; i += 1) this.emit("dust", at.clone().add(new THREE.Vector3(Math.sin(pet.root.rotation.y) * 0.4, pet.height * 0.55, Math.cos(pet.root.rotation.y) * 0.4)), { up: 0.3, spread: 0.9, gravity: 0.8, size: 0.05, life: 0.6 });
        } else if (act === "dance") this.emit("nota", at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.9, pet.height * 0.85, 0.2)), { up: 0.9, spread: 0.35, gravity: 0.25, size: 0.13, life: 1.5 });
      },
      onAct: (act) => {
        if (act === "cheer" || act === "bathe") this.say(pet, "happy");
        else if (act === "wave") this.say(pet, "hello");
        else if (act === "refuse") this.say(pet, "no");
        else if (act === "look" && Math.random() < 0.4) this.say(pet, "curious");
        else if (act === "peck") this.sound("peck", pet);
        else if (act === "yawn") this.say(pet, "tired");
        else if (act === "stomp") this.say(pet, "angry");
        else if (act === "sulk") this.say(pet, "no");
        else if (act === "beg") this.say(pet, "hello");
        else if (act === "dance" || act === "roll" || act === "fly") this.say(pet, "happy");
        else if (act === "sneeze") this.say(pet, "sneeze");
        else if (act === "shake") {
          if (pet.ill) this.say(pet, "sick");
          else this.sound("shake", pet);
        }
      },
    }, palette);
    pet.gravity = this.island?.gravity ?? 11;
    pet.night = this.state ? this.state.hour >= 21 || this.state.hour < 6 : false;
    this.stage.add(pet.root);
    return pet;
  }

  private panOf(at: THREE.Vector3) {
    return clamp01((TMP2.copy(at).project(this.camera).x + 1) / 2) * 1.2 - 0.6;
  }

  /** Suena donde está la mascota, si es la que se ve ahora. */
  private sound(effect: SoundEffect, pet?: Creature, options: PlayOptions = {}) {
    if (pet && pet !== this.pet && pet !== this.evo?.next) return;
    this.handlers.onSound?.(effect, pet ? { pan: this.panOf(pet.position), ...options } : options);
  }

  private say(pet: Creature, mood: VoiceMood) {
    if (this.death || (pet !== this.pet && pet !== this.evo?.next)) return;
    this.handlers.onVoice?.(pet.speciesId, pet.stage, mood, this.panOf(pet.position));
  }

  /** De vez en cuando dice cómo se siente. */
  private chat(dt: number) {
    const { pet, state } = this;
    if (!pet || !state || state.paused || this.busy || this.evo || this.death || pet.asleep) return;
    if ((this.chatter -= dt) > 0) return;
    const moods: Partial<Record<WorldState["mood"], VoiceMood>> = { hungry: "hungry", sad: "sad", tired: "tired", sick: "sick" };
    const complaint = moods[state.mood] ?? (this.temper === 2 ? "angry" : this.temper === 1 ? "sad" : undefined);
    this.chatter = (complaint ? 8 : 13) + Math.random() * 12;
    this.say(pet, complaint ?? (Math.random() < 0.5 ? "curious" : "happy"));
  }

  /** Si nadie juega con ella, primero lo pide y luego se enfada. */
  private longing(dt: number) {
    const { pet, state } = this;
    if (!pet || !state) {
      // La siguiente mascota no hereda el enfado.
      this.alone = this.temper = this.pats = 0;
      return;
    }
    pet.trait = state.trait ?? null;
    pet.night = state.hour >= 21 || state.hour < 6;
    if (this.date && this.date.includes(pet)) this.forgive(true);
    const able = Boolean(state.craving) && !state.asleep && !pet.asleep && !state.paused && !this.evo && !this.death && !this.photo && (state.mood === "neutral" || state.mood === "happy" || state.mood === "sad");
    if (able && !this.busy && !this.fetch && !this.drag?.petting) this.alone += dt * (state.craving ?? 0);
    const next = temperAfter(this.alone, pet.trait);
    if (able && next > this.temper) {
      this.temper = next;
      this.pats = 0;
      if (state.mood !== "sad") pet.perform(next === 2 ? "stomp" : "beg");
      this.handlers.onTemper?.(next);
    }
    pet.temper = able ? this.temper : 0;
  }

  /** Se le pasa. En silencio cuando ya está pasando otra cosa. */
  private forgive(quiet = false) {
    const was = this.temper;
    this.alone = 0;
    this.temper = 0;
    this.pats = 0;
    if (this.pet) this.pet.temper = 0;
    if (was === 2 && this.pet && !quiet) {
      this.pet.cheer(3);
      this.sparkle(this.pet.position.clone().setY(this.pet.height * 0.8), 10, ["heart"]);
    }
    if (was === 2) this.handlers.onTemper?.(0);
  }

  /** Un mimo. Enfadada se aparta las primeras veces; devuelve si aún no lo acepta. */
  private soothe() {
    if (this.temper !== 2) {
      this.forgive();
      return false;
    }
    this.pats += 1;
    if (this.pats >= patsToForgive(this.pet?.trait ?? null)) {
      this.forgive();
      return false;
    }
    return true;
  }

  private setBusy(next: boolean) {
    if (this.busy === next) return;
    this.busy = next;
    this.handlers.onBusy?.(next);
  }

  private hatch(s: WorldState) {
    const egg = this.egg;
    if (!egg) return this.spawn(s, true);
    this.setBusy(true);
    egg.shaking = 2.2;
    if (!this.calm) this.sound("crack");
    this.later(this.calm ? 50 : 900, () => {
      this.shakeAmount = 0.12;
      egg.burst();
      this.sound("hatch");
      this.egg = null;
      this.sparkle(new THREE.Vector3(0, 0.9, 0), 22, ["star", "heart"]);
      this.pet = this.makePet(this.state?.speciesId ?? s.speciesId!, this.state?.stage ?? s.stage);
      this.pop(this.pet.root, this.pet.root.scale.x);
      this.pet.jump(4.4);
      this.applyMood();
      this.later(500, () => this.pet?.cheer(3));
      this.tween(1.5, (t) => egg.fly(t), () => disposeTree(egg.root));
      this.setBusy(false);
    });
  }

  /** Evolución: se hace el silencio, la silueta alterna cada vez más rápido y un destello la revela. */
  private evolve(s: WorldState) {
    const old = this.pet;
    if (!old || this.calm || this.evo) {
      this.spawn(s, false);
      this.handlers.onEvolve?.("reveal");
      this.later(1800, () => this.handlers.onEvolve?.("end"));
      return;
    }
    this.setBusy(true);
    this.interrupt();
    const at = old.position.clone().setY(0);
    const next = this.makePet(s.speciesId!, s.stage);
    next.position.copy(at);
    next.root.visible = false;
    old.asleep = false;
    old.frozen = next.frozen = true;
    const fx = new EvolutionFx(at, Math.max(old.height, next.height));
    this.stage.add(fx.root);
    this.evo = { old, next, fx };
    this.focus.at.set(at.x, Math.max(old.height, next.height) * 0.55, at.z);
    this.focus.goal = 1;
    this.poops.forEach((p) => (p.mesh.visible = false));
    this.handlers.onEvolve?.("start");

    let revealed = false;
    this.tween(CHARGE + MORPH + REVEAL, (t) => {
      const now = t * (CHARGE + MORPH + REVEAL);
      const charge = clamp01(now / CHARGE);
      const after = now - CHARGE - MORPH;
      if (after < 0) {
        const { isNew, size } = morphAt(now - CHARGE);
        const morph = clamp01((now - CHARGE) / MORPH);
        old.glow = next.glow = charge * charge * 3.4;
        old.root.visible = !isNew;
        next.root.visible = isNew;
        old.resize(size);
        next.resize(size);
        this.shakeAmount = Math.max(this.shakeAmount, morph * morph * 0.025);
        this.evoDark = easeOut(charge);
        fx.update(this.time, charge * 0.45 + morph * 0.9, charge, 0, clamp01((after + 0.22) / 0.22), this.camera);
        return;
      }
      if (!revealed) {
        revealed = true;
        old.root.visible = false;
        next.root.visible = true;
        next.resize(1);
        this.shakeAmount = 0.14;
        this.sparkle(at.clone().setY(next.height * 0.6), 40, ["star", "heart"]);
        this.handlers.onEvolve?.("reveal");
      }
      next.glow = 3.4 * (1 - clamp01((after - 0.15) / 1.1)) ** 2;
      if (after > 1.1 && next.frozen) {
        next.glow = 0;
        next.frozen = false;
        next.cheer(3);
      }
      this.evoDark = 1 - clamp01((after - 0.15) / 1.3);
      fx.update(this.time, 1.35 * (1 - clamp01(after / 2.2)), 0, clamp01(after / 1.1), 1 - clamp01(after / 0.7), this.camera);
    }, () => {
      disposeTree(fx.root);
      this.poops.forEach((p) => (p.mesh.visible = true));
      this.evo = null;
      this.evoDark = 0;
      this.focus.goal = 0;
      this.setBusy(false);
      // Si entretanto cambió de vida o de especie, manda el estado actual.
      const current = this.state;
      if (this.pet === old && current?.speciesId === s.speciesId && current?.stage === s.stage) {
        this.pet = next;
        old.dispose();
      } else {
        next.dispose();
      }
      this.applyMood();
      this.handlers.onEvolve?.("end");
      if (this.state?.dying) this.die(this.state);
    });
  }

  /** Despedida: últimos latidos, caída, el alma sube al cielo y queda una lápida con flores. */
  private die(s: WorldState) {
    if (!this.pet) this.spawn({ ...s, asleep: false }, false);
    const pet = this.pet;
    if (!pet) return;
    this.setBusy(true);
    this.interrupt();
    this.syncPoops(0);
    this.syncBed(false);
    pet.asleep = false;
    pet.resting = false;
    pet.disgusted = false;
    pet.mood = s.mood;
    pet.frozen = true;
    pet.faint = 0.5;
    const at = pet.position.clone().setY(0);
    const side = at.x > 0 ? 1 : -1;
    const ghost = this.makePet(s.speciesId!, s.stage);
    ghost.frozen = ghost.soul = true;
    ghost.gravity = 0;
    ghost.root.visible = false;
    ghost.material.transparent = true;
    ghost.root.traverse((o) => (o.castShadow = false));
    const angel = buildAngelKit(ghost.height / ghost.root.scale.y, ghost.width);
    ghost.wear(angel.root);
    const fx = new DeathFx(at, pet.height);
    this.stage.add(fx.root);
    const death = { ghost, fx };
    this.death = death;
    const wet = this.islandId !== "luna" && this.islandId !== "nieve" && !this.calm ? 1 : 0;
    const eye = new THREE.Vector3(at.x, pet.height * 0.5, at.z);
    this.focus.at.copy(eye);
    this.focus.goal = 1;

    let phase: DeathPhase | null = null;
    let landed = false;
    let star = false;
    let thud = false;
    let flowers: ReturnType<typeof buildFlowers> | null = null;
    this.tween(FAREWELL, (k) => {
      if (this.death !== death) return;
      const t = k * FAREWELL;
      const now = deathPhaseAt(t);
      if (now !== phase && now !== "end") this.handlers.onDeath?.((phase = now));

      // Se apaga el mundo y late cada vez más despacio.
      const beat = heartbeatAt(t);
      this.evoDark = 0.8 * Math.min(1, t / 2.2) - 0.5 * clamp01((t - GRAVE) / 1.6);
      pet.resize(1 + beat * 0.07);
      this.shakeAmount = Math.max(this.shakeAmount, this.calm ? 0 : beat * 0.012);

      // Aguanta tambaleándose y al final se vence.
      const drop = clamp01((t - COLLAPSE + 0.55) / 0.55) ** 3;
      const weak = clamp01(t / COLLAPSE) * (1 - drop);
      const bounce = t > COLLAPSE ? Math.abs(Math.sin((t - COLLAPSE) * 11)) * Math.exp(-(t - COLLAPSE) * 5) * 0.16 : 0;
      pet.topple = side * (Math.sin(t * 1.7) * 0.13 * weak + drop * (this.calm ? 0.35 : 1.36) - (this.calm ? 0 : bounce));
      if (t > COLLAPSE && !landed) {
        landed = true;
        pet.faint = 1;
        this.dust(at, 16);
        if (!this.calm) this.shakeAmount = 0.16;
      }

      // El cuerpo se deshace en luz mientras el alma sube y se despide.
      const rise = clamp01((t - SOUL) / (STAR - SOUL));
      const melt = clamp01((t - SOUL - 0.7) / 1.5);
      pet.glow = melt * 3.4;
      if (melt > 0) pet.resize(1 - melt * melt);
      pet.root.visible = melt < 1;
      ghost.root.visible = rise > 0 && rise < 1;
      if (ghost.root.visible) {
        // Se separa, se queda un momento mirando y luego sube del todo.
        const up = easeOut(rise * 2.4) * 0.75 + Math.max(0, (rise - 0.5) / 0.5) ** 2 * 4.6;
        ghost.position.set(at.x + Math.sin(t * 1.5) * 0.14, 0.35 + up, at.z);
        ghost.glow = 0.55;
        const show = Math.min(1, rise * 6);
        ghost.material.opacity = show * 0.62;
        ghost.resize(0.8 * (1 - clamp01((rise - 0.72) / 0.28) ** 2 * 0.96));
        angel.update(t, show);
      }
      if (t > STAR && !star) {
        star = true;
        this.sparkle(new THREE.Vector3(at.x, 5.4, at.z), 14, ["star"]);
      }
      fx.update(this.time, wet * Math.min(1, t / 1.5) * (1 - clamp01((t - SOUL + 0.6) / 1.2)), clamp01((t - SOUL + 0.9) / 1.1) * (1 - clamp01((t - STAR) / 1)), melt);

      // La cámara sigue al alma y baja a la lápida.
      const pan = clamp01((t - STAR - 0.1) / 0.9);
      const smooth = pan * pan * (3 - 2 * pan);
      this.focus.at.copy(eye).setY(eye.y + rise * 1.7);
      this.focus.at.lerp(TMP2.set(GRAVE_AT.x, 0.6, GRAVE_AT.z), smooth);

      if (t >= GRAVE) {
        if (!this.grave) {
          flowers = this.placeGrave();
          flowers.bloom(0);
        }
        const fall = clamp01((t - GRAVE) / (THUD - GRAVE));
        this.grave!.position.y = GRAVE_AT.y + (this.calm ? 0 : 4.5 * (1 - fall * fall));
        if (t >= THUD && !thud) {
          thud = true;
          this.dust(GRAVE_AT, 14);
          if (!this.calm) this.shakeAmount = 0.15;
        }
        flowers?.bloom(clamp01((t - THUD - 0.35) / 1.5));
      }
    }, () => {
      if (this.death !== death) return;
      this.handlers.onDeath?.("end");
    });
  }

  /** Recoge la escena, tanto si terminó como si se saltó. */
  private endDeath() {
    if (!this.death) return;
    this.death.ghost.dispose();
    disposeTree(this.death.fx.root);
    this.death = null;
    this.evoDark = 0;
    this.focus.goal = 0;
    this.setBusy(false);
    this.syncGrave(false);
  }

  private travel(id: IslandId, animate: boolean) {
    this.interrupt();
    const old = this.islandHolder;
    const day = this.state?.day;
    const next = buildIsland(id, day ? getSeason(day) : undefined);
    this.season = day ? getSeason(day) : "";
    const holder = new THREE.Group();
    holder.add(next.group);
    this.scene.add(holder);
    this.islandHolder = holder;
    this.island = next;
    this.islandId = id;
    if (this.pet) this.pet.gravity = next.gravity;
    this.endDate();
    this.clearChallenger();
    this.clearPuddles();
    this.clearForage();
    this.clearTreasures();
    // En casa el farolillo se arrima a la pared para dejar libre el rincón.
    if (id === "casa") this.lampStand.position.set(-1.05, 0, -1.95);
    else this.lampStand.position.set(-1.6, 0, -0.55);
    const update = next.update;
    holder.userData.update = update;
    if (!old) return;
    if (!animate || this.calm) {
      disposeTree(old);
      return;
    }
    // En la despedida la isla cambia en silencio.
    if (!this.state?.dying && !this.death) this.sound("travel");
    // La isla vieja se hunde mientras la nueva llega; la mascota salta entre ambas.
    if (!this.pet?.asleep) this.pet?.jump(6.2);
    this.tween(1.25, (t) => {
      const e = easeOut(t);
      old.position.set(-16 * t * t, -3 * t * t, 0);
      old.rotation.z = t * 0.25;
      holder.position.set(16 * (1 - e), -1.5 * (1 - e), 0);
      holder.rotation.set(0, (1 - e) * -1.2, (1 - e) * -0.15);
    }, () => disposeTree(old));
  }

  /** Tiempo, estación y fiesta del día. */
  private syncClimate(s: WorldState) {
    const day = s.day ?? "";
    const key = `${day}:${s.island}`;
    if (key === this.climate) return;
    this.climate = key;
    if (this.fx) disposeTree(this.fx.root);
    if (this.party) disposeTree(this.party.root);
    this.fx = null;
    this.party = null;
    if (!day) return;
    const season = getSeason(day);
    if (season !== this.season) this.travel(s.island, false);
    this.fx = new WeatherFx(getWeather(day, s.island), season, s.island, this.calm);
    this.stage.add(this.fx.root);
    const event = getEvent(day);
    if (event && s.island !== "guarderia" && s.island !== "casa") {
      this.party = buildParty(event.id);
      this.stage.add(this.party.root);
    }
  }

  private syncDecor(list: DecorDTO[]) {
    const spots = DECOR_SPOTS[this.islandId!];
    const wanted = new Map(list.map((d) => [d.slot, d.itemId]));
    for (const [slot, item] of this.decor)
      if (wanted.get(slot) !== item.itemId) {
        disposeTree(item.live.root);
        this.decor.delete(slot);
      }
    for (const [slot, itemId] of wanted) {
      const spot = spots[slot];
      if (this.decor.has(slot) || !spot) continue;
      const live = buildDecor(itemId);
      if (!live) continue;
      const [x, z, turn, y = 0, size = 0.85] = spot;
      live.root.position.set(x, y, z);
      live.root.rotation.y = turn;
      live.root.scale.setScalar(size);
      const solids = y || slot < (this.islandId === "casa" ? 3 : 0) ? [] : this.solidsOf(itemId, live.root, spot);
      this.stage.add(live.root);
      // El papel y el suelo no brotan: ya están puestos.
      if (x || z) this.pop(live.root, size);
      this.decor.set(slot, { itemId, live, solids });
    }
  }

  /** Con qué choca la pelota al dar en un mueble. */
  private solidsOf(itemId: string, root: THREE.Object3D, [x, z, turn, , size = 0.85]: Spot): Collider[] {
    const thin = THIN_DECOR[itemId];
    if (thin)
      return (thin.at ?? [0]).map((side) => ({
        shape: "post", x: x + side * size * Math.cos(turn), z: z - side * size * Math.sin(turn), r: thin.r * size, h: thin.h * size,
      }));
    // Se mide sin girar: la caja gira después con él.
    root.rotation.y = 0;
    const box = new THREE.Box3().setFromObject(root);
    root.rotation.y = turn;
    if (box.isEmpty()) return [];
    const [cx, cz] = [(box.min.x + box.max.x) / 2 - x, (box.min.z + box.max.z) / 2 - z];
    return [{
      shape: "box", turn, h: box.max.y, hw: (box.max.x - box.min.x) / 2, hd: (box.max.z - box.min.z) / 2,
      x: x + cx * Math.cos(turn) + cz * Math.sin(turn), z: z - cx * Math.sin(turn) + cz * Math.cos(turn),
    }];
  }

  private syncResidents(list: NonNullable<WorldState["residents"]>) {
    const wanted = list.slice(0, MAX_RESIDENTS);
    for (const [id, pet] of this.residents)
      if (!wanted.some((r) => r.id === id)) {
        if (this.date?.includes(pet)) this.endDate();
        pet.dispose();
        this.residents.delete(id);
      }
    const homes = this.islandId === "casa" ? HOUSE_HOMES : HOMES;
    wanted.forEach((r, i) => {
      const [x, z] = homes[i];
      const here = this.residents.get(r.id);
      if (here) {
        if (here.home.x !== x || here.home.z !== z) here.position.copy(here.home.set(x, 0, z));
        return;
      }
      const pet = this.makePet(r.speciesId, r.guest?.stage ?? getSpecies(r.speciesId).stage, r.palette);
      pet.setHat(r.guest ? r.guest.hat : "birrete");
      pet.home.set(x, 0, z);
      pet.roam = 0.55;
      pet.position.copy(pet.home);
      pet.resize(r.guest ? 0.9 : 0.72);
      pet.trait = r.trait ?? null;
      this.residents.set(r.id, pet);
    });
  }

  private syncNest(speciesId: string | null) {
    if (Boolean(speciesId) === Boolean(this.nest)) return;
    if (!speciesId) {
      const nest = this.nest!;
      this.nest = null;
      this.tween(0.4, (t) => nest.root.scale.setScalar(Math.max(0.001, 0.55 * (1 - t))), () => disposeTree(nest.root));
      return;
    }
    this.nest = new EggModel(speciesId, this.calm);
    this.nest.progress = 40;
    this.nest.root.position.copy(NEST_AT);
    this.nest.root.scale.setScalar(0.55);
    this.stage.add(this.nest.root);
    this.pop(this.nest.root, 0.55);
    this.sparkle(NEST_AT.clone().setY(0.8), 10, ["heart", "star"]);
    if (this.time > 1) this.sound("lay");
  }

  private clearChallenger() {
    if (this.challengerPet) {
      this.challengerPet.dispose();
      this.challengerPet = null;
    }
    if (this.challengerChest) {
      disposeTree(this.challengerChest);
      this.challengerChest = null;
    }
    this.challengerKey = "";
  }

  private syncChallenger(s: WorldState) {
    const ch = s.challenger;
    const outdoor = s.island !== "casa" && s.island !== "guarderia";
    const visible = Boolean(ch && !ch.doneToday && ch.island === s.island && outdoor && !isEgg(s));
    const key = visible && ch ? `${ch.day}:${ch.speciesId}:${ch.palette}:${ch.hat}:${s.island}` : "";
    if (key === this.challengerKey) return;
    this.clearChallenger();
    if (!visible || !ch) return;
    this.challengerKey = key;
    const pet = this.makePet(ch.speciesId, getSpecies(ch.speciesId).stage, ch.palette);
    pet.setHat(ch.hat);
    pet.home.copy(CHALLENGER_AT);
    pet.roam = 0.08;
    pet.position.copy(CHALLENGER_AT);
    pet.resize(0.88);
    pet.root.rotation.y = -0.65;
    this.challengerPet = pet;

    const chest = buildSmall("cofre");
    chest.position.copy(CHEST_AT);
    chest.rotation.y = -0.45;
    chest.scale.setScalar(0.68);
    this.stage.add(chest);
    this.pop(chest, 0.68);
    this.challengerChest = chest;
  }

  private clearPuddles() {
    this.puddles.forEach((m) => {
      disposeTree(m);
    });
    this.puddles = [];
  }

  private syncPuddles(s: WorldState) {
    const outdoor = s.island !== "casa" && s.island !== "guarderia";
    const rain = Boolean(outdoor && s.day && isRainyWeather(getWeather(s.day, s.island)));
    if (!rain) {
      this.clearPuddles();
      return;
    }
    if (this.puddles.length > 0) return;
    PUDDLE_SPOTS.forEach(([x, z, r]) => {
      const mesh = new THREE.Mesh(
        new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: "#6ec4f2",
          roughness: 0.08,
          metalness: 0.18,
          transparent: true,
          opacity: 0.72,
        })
      );
      mesh.position.set(x, 0.025, z);
      mesh.scale.set(1.18, 1, 0.86);
      mesh.receiveShadow = true;
      this.stage.add(mesh);
      this.puddles.push(mesh);
    });
  }

  private clearForage() {
    this.forageNodes.forEach((n) => disposeTree(n.mesh));
    this.forageNodes = [];
    this.forageKey = "";
  }

  private syncForage(s: WorldState) {
    const outdoor = s.island !== "casa" && s.island !== "guarderia";
    const weather = s.day ? getWeather(s.day, s.island) : null;
    const allowed =
      outdoor &&
      weather &&
      ((s.forage?.kind === "mushroom" && isRainyWeather(weather)) ||
        (s.forage?.kind === "star" && isRareWeather(weather)));
    const count = allowed && s.forage ? Math.min(FORAGE_SPOTS.length, Math.max(0, s.forage.remaining)) : 0;
    const key = count > 0 && s.forage ? `${s.island}:${s.forage.kind}:${count}` : "";
    if (key === this.forageKey) return;
    this.clearForage();
    if (!count || !s.forage) return;
    this.forageKey = key;
    for (let i = 0; i < count; i++) {
      const [x, z] = FORAGE_SPOTS[i];
      let mesh: THREE.Object3D;
      if (s.forage.kind === "mushroom") {
        mesh = buildSmall("seta_buena");
        mesh.scale.setScalar(0.62);
        mesh.position.set(x, 0, z);
      } else {
        mesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 0),
          new THREE.MeshStandardMaterial({
            color: "#ffe169",
            emissive: "#ffb703",
            emissiveIntensity: 0.75,
            roughness: 0.25,
          })
        );
        mesh.position.set(x, 0.45, z);
      }
      this.stage.add(mesh);
      this.forageNodes.push({ kind: s.forage.kind, mesh });
    }
  }

  private clearTreasures() {
    this.treasureNodes.forEach((m) => disposeTree(m));
    this.treasureNodes = [];
    this.treasureKey = "";
  }

  private syncTreasures(s: WorldState) {
    const outdoor = s.island !== "casa" && s.island !== "guarderia";
    const count = outdoor && !isEgg(s) && !s.paused ? Math.min(TREASURE_SPOTS.length, Math.max(0, s.treasuresRemaining ?? 0)) : 0;
    const key = count > 0 ? `${s.island}:${count}` : "";
    if (key === this.treasureKey) return;
    this.clearTreasures();
    if (!count) return;
    this.treasureKey = key;
    for (let i = 0; i < count; i++) {
      const [x, z] = TREASURE_SPOTS[i];
      const group = new THREE.Group();
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.19, 0),
        new THREE.MeshStandardMaterial({
          color: "#6ef3d6",
          emissive: "#2dd4bf",
          emissiveIntensity: 0.72,
          roughness: 0.18,
          metalness: 0.35,
        })
      );
      gem.scale.set(0.9, 1.25, 0.9);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.25, 0.028, 10, 24),
        new THREE.MeshStandardMaterial({
          color: "#ffe082",
          emissive: "#f59e0b",
          emissiveIntensity: 0.55,
          roughness: 0.28,
          metalness: 0.5,
        })
      );
      ring.rotation.x = Math.PI / 2;
      group.add(gem, ring);
      group.position.set(x, 0.48, z);
      this.stage.add(group);
      this.pop(group, 1);
      this.treasureNodes.push(group);
    }
  }

  private syncPoops(count: number) {
    const total = Math.min(count, POOP_SPOTS.length);
    if (this.time > 1 && total !== this.poops.length) this.sound(total > this.poops.length ? "poop" : "swarm");
    while (this.poops.length > total) {
      const removed =
        this.tappedPoopIndex !== null && this.tappedPoopIndex < this.poops.length
          ? this.poops.splice(this.tappedPoopIndex, 1)[0]
          : this.poops.pop()!;
      this.tappedPoopIndex = null;
      removed.flies.scare();
      this.fleeing.add(removed.flies);
      this.tween(0.45, (t) => removed.mesh.scale.setScalar(Math.max(0.001, 1 - t)), () => disposeTree(removed.mesh));
    }
    while (this.poops.length < total) {
      const used = new Set(this.poops.map((p) => p.spot));
      const spot = POOP_SPOTS.findIndex((_, i) => !used.has(i));
      if (spot < 0) break;
      const [x, z] = POOP_SPOTS[spot];
      const p = buildDropping();
      p.position.set(x, 0, z);
      p.rotation.y = x;
      this.stage.add(p);
      this.pop(p, 1);
      const swarm = new Flies(3, spot + 1, this.calm);
      swarm.root.position.copy(p.position);
      this.stage.add(swarm.root);
      this.poops.push({ mesh: p, flies: swarm, spot });
    }
    this.tappedPoopIndex = null;
  }

  private syncGrave(show: boolean) {
    if (show === Boolean(this.grave)) return;
    if (!show) {
      if (this.grave) disposeTree(this.grave);
      this.grave = null;
      return;
    }
    this.placeGrave();
  }

  private placeGrave() {
    const grave = buildTombstone();
    grave.position.copy(GRAVE_AT);
    grave.rotation.y = 0.35;
    const flowers = buildFlowers();
    grave.add(flowers.root);
    this.stage.add(grave);
    this.grave = grave;
    return flowers;
  }

  private syncBed(show: boolean) {
    if (show === Boolean(this.bed)) return;
    if (!show) {
      const bed = this.bed!;
      this.bed = null;
      this.tween(0.35, (t) => bed.scale.setScalar(Math.max(0.001, 1 - t)), () => disposeTree(bed));
      return;
    }
    const bed = new THREE.Group();
    const soft = new THREE.MeshPhysicalMaterial({ color: "#ff8fb0", roughness: 0.8, sheen: 1, sheenColor: new THREE.Color("#ffe0ea") });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.24, 18, 48), soft);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.14;
    const pad = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 12),
      new THREE.MeshPhysicalMaterial({ color: "#fff1dc", roughness: 0.85, sheen: 1 })
    );
    pad.scale.set(1, 0.1, 1);
    pad.position.y = 0.05;
    for (const m of [ring, pad]) {
      m.castShadow = m.receiveShadow = true;
      bed.add(m);
    }
    bed.position.set(0, 0, 0.2);
    this.stage.add(bed);
    this.bed = bed;
    this.pop(bed, 1);
  }

  // ── Acciones ────────────────────────────────────────────

  act(action: WorldAction) {
    if (action === "graduate") return this.graduate();
    if (action === "warm") {
      if (!this.egg) return;
      this.egg.shaking = 0.7;
      this.sound("warm");
      this.sparkle(new THREE.Vector3(0, 0.9, 0.3), 3, ["heart"]);
      return;
    }
    if (action === "played") return this.forgive();
    if (action.startsWith("play:")) return void this.playWith(action.slice(5));
    const pet = this.pet;
    if (!pet || this.busy) return;
    if (action === "feed_meal" || action === "feed_snack" || action.startsWith("item:") || action === "clean" || action === "heal" || action.startsWith("trick:")) {
      this.interrupt();
    }
    if (action === "feed_meal" || action === "feed_snack") return this.serve(action === "feed_meal" ? "meal" : "snack");
    if (action.startsWith("item:")) return this.serve(action);
    if (action.startsWith("trick:")) {
      const [, trick, skill] = action.split(":");
      this.forgive(true);
      if (isTrick(trick)) this.perform(trick, Number(skill));
      return;
    }
    if (action === "pose_wave") return pet.gesture("wave", 3);
    if (action === "pose_cheer") return pet.gesture("cheer");
    if (action === "pose_look") return pet.gesture("look", 3);
    const at = pet.position.clone().setY(pet.height * 0.6);
    if (action === "refuse") {
      this.setBusy(true);
      pet.refuse(0.9);
      this.later(this.calm ? 250 : 900, () => this.setBusy(false));
    } else if (action === "happy") {
      this.forgive(true);
      pet.cheer(3);
      this.sparkle(at, 8, ["heart", "star"]);
    } else if (action === "clean") {
      this.bathe();
    } else if (action === "heal") {
      this.setBusy(true);
      const potion = this.prop("medicine", 0.5);
      this.sound("potion", pet);
      pet.healing = pet.top > pet.height;
      this.stage.add(potion);
      this.tween(this.calm ? 0.4 : 1.3, (t) => {
        potion.position.set(pet.position.x, pet.position.y + pet.top + 0.9 - easeOut(t) * 0.55, pet.position.z + 0.1);
        potion.rotation.y = t * 7;
        potion.rotation.z = clamp01((t - 0.55) * 3) * 1.9;
        potion.scale.setScalar(0.5 * Math.min(1, t * 6) * (1 - clamp01((t - 0.88) * 8)));
      }, () => {
        potion.removeFromParent();
        pet.healing = false;
        pet.cheer(2);
        this.sparkle(pet.position.clone().setY(pet.height * 0.6), 12, ["star", "heart"]);
        this.setBusy(false);
      });
    }
  }

  // ── Trucos ──────────────────────────────────────────────

  /** Hace un truco. Con `skill` por debajo de 1 todavía le sale a medias. */
  private perform(trick: TrickId, skill: number) {
    const pet = this.pet!;
    const good = skill >= 1;
    this.setBusy(true);
    const seconds = this.trick(pet, trick, skill, this.state?.trait ?? null);
    this.later(seconds * 1000, () => {
      this.setBusy(false);
      if (this.pet !== pet || pet.asleep) return;
      const at = pet.position.clone().setY(pet.height * 0.7);
      if (good) {
        this.sparkle(at, 10, ["star", "heart"]);
        this.sound("sparkle", pet);
      } else pet.shake(0.7);
    });
  }

  /** El gesto en sí, también para las graduadas. Devuelve cuánto dura. */
  private trick(pet: Creature, trick: TrickId, skill: number, trait: TraitId | null): number {
    const good = skill >= 1;
    if (trick === "saludar") {
      pet.gesture("wave", good ? 1.6 : 0.9);
      if (good) this.later(1600, () => this.stillHere(pet) && pet.bow(1.2));
      return good ? 2.8 : 1;
    }
    if (trick === "girar") {
      const seconds = good ? (trait === "dormilona" ? 2.4 : 1.6) : 1.1;
      pet.twirl(good ? (trait === "juguetona" ? 3 : 2) : 1, seconds);
      this.handlers.onSound?.("twirl", { pan: this.panOf(pet.position) });
      return seconds;
    }
    return this.song(pet, trait, skill);
  }

  private song(pet: Creature, trait: TraitId | null, skill = 1): number {
    const tune = trait ?? "tranquila";
    const seconds = songLength(tune) * Math.min(1, 0.4 + skill * 0.6);
    pet.sing(seconds);
    this.handlers.onSing?.(pet.speciesId, pet.stage, tune, skill, this.panOf(pet.position));
    for (let at = 0.2; at < seconds; at += this.calm ? 1.2 : 0.42)
      this.later(at * 1000, () => {
        if (!this.stillHere(pet)) return;
        const side = Math.random() < 0.5 ? -1 : 1;
        this.emit("nota", pet.position.clone().add(TMP.set(side * 0.35, pet.height * 0.85, 0.2)), { up: 0.9, spread: 0.35, gravity: 0.25, size: 0.14, life: 1.7 });
      });
    return seconds;
  }

  private stillHere(pet: Creature) {
    return (pet === this.pet || [...this.residents.values()].includes(pet)) && !pet.asleep;
  }

  // ── Amistades ───────────────────────────────────────────

  /** La mascota está libre para jugar con otra o reaccionar. */
  private get free() {
    const { pet, state } = this;
    return Boolean(pet && state && !state.waiting && !pet.asleep && !state.asleep && !state.paused && state.mood !== "sick" && !this.busy && !this.evo && !this.death && !this.fetch && !this.photo);
  }

  private friend(id: string) {
    return this.state?.residents?.find((r) => r.id === id);
  }

  private startDate(a: [Creature, TraitId | null], b: [Creature, TraitId | null]) {
    this.endDate();
    const activity = pickActivity(a[1], b[1]);
    const traits = new Map<Playmate, TraitId | null>([a, b]);
    this.date = new Playdate(a[0], b[0], activity, {
      hearts: (who) => this.sparkle(new THREE.Vector3(who.position.x, who.height * 0.85, who.position.z), 3, ["heart"]),
      song: (who) => this.song(who as Creature, traits.get(who) ?? null),
      hit: () => this.handlers.onSound?.("tap", { rate: 0.8, pan: this.panOf(a[0].position) }),
      ball: (at) => {
        if (!at) {
          if (this.dateBall) disposeTree(this.dateBall);
          this.dateBall = null;
          return;
        }
        if (!this.dateBall) {
          this.dateBall = buildBall(0.15);
          this.stage.add(this.dateBall);
        }
        this.dateBall.position.set(at.x, at.y, at.z);
        this.dateBall.rotation.x += 0.12;
      },
    });
    return activity;
  }

  private endDate() {
    this.date?.stop();
    this.date = null;
  }

  /** La mascota activa se va a jugar con una graduada. */
  private playWith(id: string): boolean {
    const friend = this.residents.get(id);
    if (!friend || !this.free) return false;
    this.interrupt();
    const activity = this.startDate([this.pet!, this.state?.trait ?? null], [friend, this.friend(id)?.trait ?? null]);
    this.handlers.onPlaydate?.(id, activity);
    return true;
  }

  /** De vez en cuando se juntan solas, o una graduada presume de truco. */
  private socialize(dt: number) {
    if (this.date) {
      const withPet = this.pet !== null && this.date.includes(this.pet);
      if (this.state?.asleep || this.evo || this.death || (withPet && !this.free)) this.endDate();
      else if (!this.date.update(dt)) this.date = null;
      return;
    }
    const { state } = this;
    if (!this.residents.size || !state || state.asleep || state.paused || this.evo || this.death || this.graduating || this.photo) return;
    if ((this.social -= dt) > 0) return;
    this.social = 14 + Math.random() * 14;
    const ids = [...this.residents.keys()].sort(() => Math.random() - 0.5);
    const [first, second] = ids;
    const roll = Math.random();
    if (roll < 0.45 && this.free && this.pet!.isIdle) {
      this.playWith(first);
      return;
    }
    if (second && roll < 0.8) {
      const pair = (id: string): [Creature, TraitId | null] => [this.residents.get(id)!, this.friend(id)?.trait ?? null];
      this.startDate(pair(first), pair(second));
      return;
    }
    const tricks = this.friend(first)?.tricks ?? [];
    if (tricks.length) this.trick(this.residents.get(first)!, tricks[Math.floor(Math.random() * tricks.length)], 1, this.friend(first)?.trait ?? null);
  }

  // ── Voz y movimiento ────────────────────────────────────

  /** Ha oído algo. Devuelve si le ha hecho caso. */
  hear(what: Heard): boolean {
    const { pet } = this;
    if (pet?.asleep && !this.busy) {
      pet.poke();
      this.say(pet, "tired");
      return false;
    }
    if (!pet || !this.free) return false;
    this.interrupt();
    if (what !== "grito") this.soothe();
    const known = this.state?.tricks ?? [];
    if (what === "grito") {
      pet.jump(4.2);
      pet.shake(0.9);
      this.say(pet, "no");
    } else if (what === "palmas") {
      if (known.includes("girar")) this.perform("girar", 1);
      else pet.cheer(2);
    } else if (what === "canto") {
      if (known.includes("cantar")) this.perform("cantar", 1);
      else {
        this.song(pet, this.state?.trait ?? null, 0.4);
        this.sparkle(pet.position.clone().setY(pet.height), 3, ["heart"]);
      }
    } else {
      // Se acerca a quien la llama.
      const near = Math.hypot(pet.position.x, pet.position.z - 1) < 0.4;
      const greet = () => {
        if (this.pet !== pet || !this.free) return;
        pet.gesture("wave", 1.8);
        this.sparkle(pet.position.clone().setY(pet.height), 3, ["heart"]);
      };
      if (near) greet();
      else pet.walkTo(0, 1, greet);
    }
    return true;
  }

  /** Han movido el móvil. */
  feel(what: Felt): boolean {
    const { pet, egg } = this;
    if (egg) {
      egg.shaking = 0.6;
      return false;
    }
    if (pet?.asleep && !this.busy) {
      if (what === "sacudida") {
        pet.poke();
        this.say(pet, "tired");
      }
      return false;
    }
    if (!pet || !this.free) return false;
    this.interrupt();
    if (what !== "sacudida") this.soothe();
    if (what === "sacudida") {
      pet.jump(4.6);
      pet.shake(1.4);
      this.sparkle(pet.position.clone().setY(pet.height), 5, ["star"]);
      this.say(pet, "no");
    } else {
      pet.petted(2.6);
      this.sparkle(pet.position.clone().setY(pet.height), 4, ["heart"]);
      this.say(pet, "happy");
    }
    return true;
  }

  /** Inclinación del móvil, de -1 a 1. Si es mucha, la mascota acaba andando cuesta abajo. */
  setTilt(tilt: number) {
    this.tilt = Math.abs(tilt) < 0.08 ? 0 : tilt;
  }

  private slide(dt: number) {
    const pet = this.pet!;
    const free = this.free && !this.date;
    pet.lean += ((free ? this.tilt : 0) - pet.lean) * Math.min(1, dt * 5);
    if (!free || Math.abs(this.tilt) < 0.38 || !pet.isIdle) return;
    const x = Math.sign(this.tilt) * 1.45;
    if (Math.abs(pet.position.x - x) > 0.35) pet.walkTo(x, pet.position.z);
  }

  private bathe() {
    const pet = this.pet!;
    this.setBusy(true);
    this.sound("shower", pet, { length: this.calm ? SHOWER_CALM_TOTAL : SHOWER_TOTAL });
    const fx = new ShowerFx();
    this.stage.add(fx.root);
    const duration = this.calm ? SHOWER_CALM_TOTAL : SHOWER_TOTAL;
    pet.bathe(this.calm ? 0.35 : 2.05);

    let lastElapsed = 0;
    let bubbleTimer = 0;
    let shook = false;
    let cleaned = false;

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      disposeTree(fx.root);
      this.setBusy(false);
    };

    this.tween(duration, (t) => {
      if (this.pet !== pet) {
        cleanup();
        return;
      }
      const elapsed = t * duration;
      const dt = Math.max(0, elapsed - lastElapsed);
      lastElapsed = elapsed;

      const info = fx.update(elapsed, dt, pet.position, pet.top, this.calm);

      if (info.phase === "spray") {
        bubbleTimer -= dt;
        if (bubbleTimer <= 0) {
          bubbleTimer = this.calm ? 0.16 : 0.055;
          const at = pet.position.clone().setY(pet.height * 0.55);
          this.emit("bubble", at, {
            up: 0.95,
            spread: 1.15,
            gravity: 0.38,
            size: 0.06 + Math.random() * 0.12,
            life: 1.45,
          });
        }
      } else if (info.phase === "dry" && !shook) {
        shook = true;
        pet.shake(this.calm ? 0.25 : 0.85);
        const at = pet.position.clone().setY(pet.height * 0.6);
        for (let i = 0; i < (this.calm ? 3 : 10); i += 1) {
          this.emit("bubble", at, {
            delay: i * 0.03,
            up: 1.25,
            spread: 1.35,
            gravity: 0.65,
            size: 0.05 + Math.random() * 0.1,
            life: 1.1,
          });
        }
      }
    }, () => {
      if (cleaned) return;
      cleanup();
      if (this.pet === pet) {
        const at = pet.position.clone().setY(pet.height * 0.6);
        pet.cheer(1);
        this.sparkle(at, 10, ["star", "heart"]);
      }
    });
  }

  private serve(kind: string) {
    const pet = this.pet!;
    this.setBusy(true);
    let released = false;
    const finish = () => {
      food.removeFromParent();
      if (released) return;
      released = true;
      this.setBusy(false);
    };
    const food = this.prop(kind, 0.5);
    const side = pet.position.x > 0 ? -1 : 1;
    const x = THREE.MathUtils.clamp(pet.position.x + side * 0.95, -1.3, 1.3);
    const z = THREE.MathUtils.clamp(pet.position.z + 0.35, -0.4, 1.1);
    food.position.set(x, 4, z);
    food.rotation.y = -0.4;
    this.stage.add(food);
    const drop = this.calm ? 0.01 : 0.55;
    this.sound("serve", pet);
    this.tween(drop, (t) => (food.position.y = 4 * (1 - t * t)), () => {
      this.dust(food.position, 5);
      this.tween(0.3, (t) => food.scale.set(0.5 * (1 + 0.3 * Math.sin(t * Math.PI)), 0.5 * (1 - 0.35 * Math.sin(t * Math.PI)), 0.5));
    });
    this.later(drop * 1000 + 80, () => {
      if (this.pet !== pet) return finish();
      const reach = 0.72;
      const dx = pet.position.x - x;
      const dz = pet.position.z - z;
      const d = Math.hypot(dx, dz) || 1;
      pet.walkTo(x + (dx / d) * reach, z + (dz / d) * reach - 0.05, () => {
        if (this.pet !== pet) return finish();
        pet.eat(1.9);
        let bites = 0;
        this.tween(1.8, (t) => {
          const now = Math.min(3, Math.floor(t * 4));
          if (now > bites) {
            bites = now;
            this.sound(kind === "meal" ? "bite" : "candy", pet, { rate: 1 + now * 0.08 });
            for (let i = 0; i < 6; i += 1) this.emit("crumb", food.position.clone().setY(0.35), { up: 1.6, spread: 1.4, gravity: 6, size: 0.05, life: 0.7 });
          }
          food.scale.setScalar(0.5 * (1 - bites * 0.3));
        }, () => {
          finish();
          this.sound("gulp", pet);
          this.say(pet, "yum");
          pet.cheer(1);
          this.sparkle(pet.position.clone().setY(pet.height), 4, ["heart"]);
        });
      });
    });
    // Si algo interrumpe el paseo, el plato no se queda para siempre ni bloquea el dock.
    this.later(9000, finish);
  }

  // ── Graduación ──────────────────────────────────────────

  /** Birrete, confeti y un paseo en globo hacia el Santuario. */
  graduate() {
    const pet = this.pet;
    if (!pet || this.graduating) {
      this.handlers.onGraduated?.();
      return;
    }
    this.graduating = true;
    this.setBusy(true);
    this.interrupt();
    pet.asleep = false;
    pet.setHat("birrete");
    const at = pet.position.clone().setY(0);
    const height = pet.height;
    const balloons = buildDecor("globos")!.root;
    balloons.children[0].visible = false;
    balloons.scale.setScalar(0.001);
    this.stage.add(balloons);
    this.focus.at.set(at.x, height * 0.6, at.z);
    this.focus.goal = 0.8;
    pet.gesture("cheer");
    this.confetti(at.clone().setY(height), 46);
    this.later(1700, () => pet.gesture("wave", 8));
    const total = this.calm ? 2.6 : 7.2;
    this.tween(total, (k) => {
      const t = k * total;
      const lift = this.calm ? 0 : clamp01((t - 3.2) / 4) ** 2 * 6.5;
      pet.lift = lift;
      balloons.scale.setScalar(0.9 * easeOut((t - 1.9) / 0.8) + 0.001);
      balloons.position.set(pet.position.x, height * 0.72 + lift, pet.position.z - 0.12);
      balloons.rotation.z = Math.sin(t * 1.6) * 0.08;
      this.focus.at.y = height * 0.6 + lift * 0.55;
    }, () => {
      disposeTree(balloons);
      this.focus.goal = 0;
      this.graduating = false;
      this.setBusy(false);
      this.handlers.onGraduated?.();
    });
  }

  private confetti(at: THREE.Vector3, count: number) {
    if (this.calm) return;
    for (let i = 0; i < count; i += 1)
      this.emit(`confeti${i % 4}`, at, { up: 4.2, spread: 2.4, gravity: 4.2, size: 0.07, life: 2.2, delay: (i % 6) * 0.07, spin: 9 });
  }

  // ── Foto ────────────────────────────────────────────────

  /** Encuadra a la mascota de cerca. */
  setPhoto(on: boolean) {
    this.photo = on;
    this.focus.goal = on ? 0.55 : 0;
  }

  /** Imagen de lo que se ve, reducida para el álbum. */
  capture(max = 900): string {
    this.renderer.render(this.scene, this.camera);
    const { width, height } = this.canvas;
    const k = Math.min(1, max / Math.max(width, height));
    const out = document.createElement("canvas");
    out.width = Math.round(width * k);
    out.height = Math.round(height * k);
    out.getContext("2d")!.drawImage(this.canvas, 0, 0, out.width, out.height);
    return out.toDataURL("image/jpeg", 0.85);
  }

  // ── Piezas ──────────────────────────────────────────────

  private prop(name: string, size: number) {
    let shared = this.props.get(name);
    if (!shared && name.startsWith("item:")) {
      const mesh = buildSmall(name.slice(5));
      shared = { geometry: mesh.geometry, material: mesh.material as THREE.Material };
      this.props.set(name, shared);
    }
    if (!shared) {
      const def = name === "zzz" ? Z_ICON : name === "nota" ? NOTE_ICON : ICON_SPRITES[name];
      const small = name === "heart" || name === "star" || name === "zzz" || name === "nota";
      const figure = buildFigure(def.matrix, def.palette, { detail: small ? 2 : 3 });
      shared = { geometry: figure.geometry, material: figureMaterial(figure.skin) };
      this.props.set(name, shared);
    }
    const mesh = new THREE.Mesh(shared.geometry, shared.material);
    mesh.castShadow = true;
    mesh.scale.setScalar(size);
    return mesh;
  }

  private particleMesh(name: string, size: number) {
    if (name === "heart" || name === "star" || name === "zzz" || name === "nota") return this.prop(name, size);
    let shared = this.props.get(name);
    if (!shared) {
      shared = {
        geometry: name.startsWith("confeti") ? new THREE.BoxGeometry(1.2, 0.2, 0.8) : new THREE.SphereGeometry(1, 14, 10),
        material:
          name === "bubble"
            ? new THREE.MeshPhysicalMaterial({ color: "#d9f6ff", transparent: true, opacity: 0.55, roughness: 0.05, clearcoat: 1 })
            : name.startsWith("confeti")
            ? new THREE.MeshStandardMaterial({ color: ["#ff5c8a", "#ffd23f", "#4cc9f0", "#7ed36a"][Number(name.slice(7))], roughness: 0.6 })
            : new THREE.MeshStandardMaterial({ color: name === "dust" ? "#ffffff" : "#d99252", roughness: 1, transparent: true, opacity: name === "dust" ? 0.7 : 1 }),
      };
      this.props.set(name, shared);
    }
    return new THREE.Mesh(shared.geometry, shared.material);
  }

  // ── Pelota y muebles ────────────────────────────────────

  setBatterySaver(on: boolean) {
    if (this.batterySaver === on) return;
    this.batterySaver = on;
    this.sun.castShadow = !on;
    this.renderer.shadowMap.autoUpdate = !on;
    this.renderer.shadowMap.needsUpdate = true;
    this.resize();
  }

  /** Deja lo que estuviera haciendo: la pelota o jugar con otra. */
  private interrupt() {
    if (this.pet && this.date?.includes(this.pet)) this.endDate();
    if (!this.fetch) return;
    disposeTree(this.fetch.mesh);
    this.fetch = null;
  }

  /** Todo lo que hay quieto ahora mismo en la isla. */
  private ballWorld(): BallWorld {
    const id = this.islandId!;
    const solids = [...SCENERY[id]];
    for (const item of this.decor.values()) solids.push(...item.solids);
    for (const { mesh } of this.poops) solids.push({ shape: "orb", x: mesh.position.x, y: 0.08, z: mesh.position.z, r: 0.18, bounce: 0.15 });
    for (const { kind, mesh } of this.forageNodes) if (kind === "mushroom") solids.push({ shape: "post", x: mesh.position.x, z: mesh.position.z, r: 0.16, h: 0.4 });
    if (this.nest) solids.push({ shape: "post", x: NEST_AT.x, z: NEST_AT.z, r: 0.36, h: 0.75, bounce: 0.25 });
    if (this.challengerChest) solids.push({ shape: "box", x: CHEST_AT.x, z: CHEST_AT.z, hw: 0.3, hd: 0.2, h: 0.42, turn: -0.45 });
    return {
      gravity: this.island?.gravity ?? 11,
      ground: GROUNDS[id],
      solids,
      patches: [...(PONDS[id] ?? []), ...this.puddles.map((m) => ({ x: m.position.x, z: m.position.z, rx: 0.5, rz: 0.4, kind: "water" as const }))],
      room: id === "casa" ? { x: ROOM_SIZE.x, back: ROOM_SIZE.back, front: ROOM_SIZE.front } : undefined,
    };
  }

  /** Las demás mascotas de la isla: la pelota les rebota y la empujan al andar. */
  private ballBodies(dt: number): Collider[] {
    const { seen } = this.fetch!;
    const others = [...this.residents.values()];
    if (this.challengerPet) others.push(this.challengerPet);
    return others.map((who) => {
      const { x, z } = who.position;
      const before = seen.get(who) ?? { x, z };
      seen.set(who, { x, z });
      const k = dt > 0 ? 1 / dt : 0;
      return { shape: "post", kind: "pet", x, z, r: who.girth, h: who.height * 0.9, bounce: 0.45, vx: (x - before.x) * k, vz: (z - before.z) * k };
    });
  }

  private playFetch(dt: number) {
    const pet = this.pet!;
    const play = this.fetch!;
    const { state, mesh } = play;
    const world = { ...play.world, solids: [...this.ballBodies(dt), ...play.world.solids] };
    const body = { x: pet.position.x, z: pet.position.z, r: pet.girth, h: pet.height * 0.9 };
    const result = stepFetch(state, dt, body, world);

    // Un golpe por fotograma y superficie: varios seguidos sonarían a ametralladora.
    for (const on of new Set(result.hits.map((h) => h.on))) {
      const force = Math.min(1, Math.max(...result.hits.filter((h) => h.on === on).map((h) => h.force)) / 6);
      const pan = this.panOf(mesh.position);
      if (on === "water") {
        this.sound("splash", undefined, { force: 0.3 + force * 0.5, pan });
        this.sparkle(TMP.set(state.x, 0.15, state.z), 5, ["bubble"]);
      } else if (on === "floor") {
        this.sound("land", undefined, { force: 0.15 + force * 0.5, pan });
        if (force > 0.3) this.dust(TMP.set(state.x, 0.05, state.z), Math.round(2 + force * 4));
      } else this.sound("tap", undefined, { force: 0.3 + force * 0.7, rate: on === "solid" ? 0.75 : 1.3, pan });
      if (on === "self" && result.started) {
        pet.poke();
        this.sparkle(TMP.set(state.x, state.y, state.z), 4, ["star"]);
      }
    }

    if (result.kicked) {
      this.sound("tap", pet, { rate: 1.15 });
      this.sparkle(TMP.set(state.x, state.y, state.z), 3, ["star"]);
      pet.jump(2.2);
    }
    if (state.phase === "chasing") {
      // Corrige el rumbo mientras rueda, en vez de ir a donde botó.
      play.retarget -= dt;
      if (play.retarget <= 0) {
        play.retarget = 0.3;
        const to = chasePoint(state, world);
        pet.walkTo(to.x, to.z);
      }
    }
    if (result.pickedUp) {
      this.sound("tap", pet);
      pet.walkTo(0, 0.45);
    }
    if (state.phase === "thrown" || state.phase === "chasing") {
      mesh.position.set(state.x, state.y, state.z);
      const spin = Math.hypot(state.wx, state.wy, state.wz);
      if (spin > 0.01) mesh.quaternion.premultiply(SPIN.setFromAxisAngle(TMP.set(state.wx, state.wy, state.wz).divideScalar(spin), spin * dt));
    } else {
      // La levanta hasta la boca en vez de aparecer en ella.
      play.held = Math.min(1, play.held + dt * 4);
      const facing = pet.root.rotation.y;
      const reach = pet.girth + BALL_RADIUS * 1.6;
      TMP.set(pet.position.x + Math.sin(facing) * reach, pet.position.y + pet.height * 0.42, pet.position.z + Math.cos(facing) * reach);
      mesh.position.lerp(TMP, play.held);
    }
    if (result.delivered) {
      this.fetch = null;
      pet.cheer(2);
      this.sparkle(pet.position.clone().setY(pet.height), 10, ["star", "heart"]);
      this.say(pet, "happy");
      this.handlers.onBallCatch?.();
      const size = mesh.scale.x;
      this.tween(0.35, (t) => mesh.scale.setScalar(Math.max(0.001, size * (1 - t))), () => disposeTree(mesh));
    }
  }

  throwBall(target?: { x: number; z: number }) {
    const pet = this.pet;
    if (!pet || pet.asleep || this.busy || this.evo || this.death || this.state?.paused || this.fetch) return;
    this.forgive(true);
    let tx: number;
    let tz: number;
    if (target) {
      tx = target.x;
      tz = target.z;
    } else {
      const baseAngle = pet.position.x >= 0 ? Math.PI : 0;
      const angle = baseAngle + (Math.random() - 0.5) * 1.4;
      // Con ganas: a menudo llega hasta los árboles o los muebles y rebota.
      const r = 1.5 + Math.random() * 0.25;
      tx = Math.cos(angle) * r;
      tz = Math.sin(angle) * r * 0.7 - 0.5;
    }
    this.interrupt();
    const mesh = buildBall(BALL_RADIUS);
    mesh.castShadow = !this.batterySaver;
    const world = this.ballWorld();
    const state = throwBallAt({ x: pet.position.x * 0.4, y: 1.6, z: 2.05 }, { x: tx, z: tz }, world, target ? 1 : 1.5);
    mesh.position.set(state.x, state.y, state.z);
    this.stage.add(mesh);
    this.fetch = { state, mesh, world, retarget: 0, held: 0, seen: new Map() };
    this.sound("jump", undefined, { rate: 1.25 });
  }

  private interactWithDecor(slot: number, announce: boolean) {
    const pet = this.pet;
    const item = this.decor.get(slot);
    const spot = this.islandId ? DECOR_SPOTS[this.islandId]?.[slot] : undefined;
    if (!pet || !item || !spot || pet.asleep || this.busy || this.evo || this.death || this.state?.paused) return;
    const behavior = DECOR_BEHAVIORS[item.itemId];
    if (!behavior) return;
    this.interrupt();
    const target = approachPoint(spot[0], spot[1], behavior.offset);
    if (announce) this.handlers.onDecorInteract?.(item.itemId, behavior.message);
    pet.walkTo(target.x, target.z, () => {
      if (this.pet !== pet || pet.asleep || this.busy) return;
      pet.faceToward(spot[0], spot[1]);
      if (behavior.act === "sit") pet.sitDown(behavior.duration);
      else if (behavior.act === "cheer") pet.cheer(1);
      else if (behavior.act === "spin") pet.twirl(2, behavior.duration);
      else if (behavior.act === "sing") this.song(pet, this.state?.trait ?? null);
      else if (behavior.act === "wave") pet.gesture("wave", behavior.duration);
      else pet.gesture("look", behavior.duration);
      if (behavior.sparkle) {
        this.sparkle(pet.position.clone().setY(pet.height * 0.85), 3, [behavior.sparkle]);
      }
    });
  }

  private emit(name: string, from: THREE.Vector3, o: { up: number; spread: number; gravity: number; size: number; life: number; delay?: number; spin?: number }) {
    if (this.particles.length > (this.batterySaver ? 40 : 120)) return;
    const mesh = this.particleMesh(name, o.size);
    mesh.position.copy(from);
    mesh.scale.setScalar(0.0001);
    this.stage.add(mesh);
    const a = Math.random() * Math.PI * 2;
    const s = Math.sqrt(Math.random()) * o.spread;
    this.particles.push({
      mesh,
      velocity: new THREE.Vector3(Math.cos(a) * s, o.up * (0.6 + Math.random() * 0.8), Math.sin(a) * s),
      gravity: o.gravity,
      spin: o.spin ?? 0,
      size: o.size,
      life: o.life * (0.75 + Math.random() * 0.5),
      age: -(o.delay ?? 0),
      delay: 0,
    });
  }

  private sparkle(at: THREE.Vector3, count: number, kinds: string[]) {
    const n = this.calm ? Math.min(3, count) : count;
    for (let i = 0; i < n; i += 1)
      this.emit(kinds[i % kinds.length], at, { up: 2.4, spread: count > 12 ? 2.6 : 1.1, gravity: 2.6, size: 0.1 + Math.random() * 0.08, life: 1.3, delay: i * 0.02, spin: 4 });
  }

  private dust(at: THREE.Vector3, count: number) {
    if (this.calm) return;
    for (let i = 0; i < count; i += 1) this.emit("dust", at.clone().setY(0.06), { up: 0.35, spread: 1.1, gravity: 0.4, size: 0.07, life: 0.5 });
  }

  private pop(node: THREE.Object3D, size: number) {
    if (this.calm) return;
    this.tween(0.6, (t) => {
      const k = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
      node.scale.setScalar(Math.max(0.001, size * k));
    }, () => node.scale.setScalar(size));
  }

  private tween(length: number, step: (t: number) => void, done?: () => void) {
    this.tweens.push({ age: 0, length, step, done });
  }

  private later(ms: number, run: () => void) {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      run();
    }, ms);
    this.timers.add(id);
  }

  private lightRoom() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }

  /** Farolillo junto a la cama: de noche alumbra hasta que la mascota se duerme. */
  private addLamp() {
    const group = this.lampStand;
    const wood = new THREE.MeshStandardMaterial({ color: "#8a5a3a", roughness: 0.7 });
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material, y: number) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.y = y;
      m.castShadow = material === wood;
      group.add(m);
    };
    add(new THREE.CylinderGeometry(0.17, 0.21, 0.08, 24), wood, 0.04);
    add(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 12), wood, 0.42);
    add(new THREE.SphereGeometry(0.23, 28, 20), this.lampShade, 0.92);
    add(new THREE.CylinderGeometry(0.09, 0.13, 0.07, 20), wood, 1.14);
    this.lamp.position.set(0.1, 1.05, 0.35);
    group.add(this.lamp);
    group.position.set(-1.6, 0, -0.55);
    this.stage.add(group);
  }

  private addClouds() {
    const puff = new THREE.SphereGeometry(1, 18, 14);
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 11; i += 1) {
      const cloud = new THREE.InstancedMesh(puff, this.cloudMaterial, 7);
      const m = new THREE.Matrix4();
      for (let k = 0; k < 7; k += 1) {
        const s = 0.72 + rnd() * 0.42 - Math.abs(k - 3) * 0.17;
        m.makeScale(s, s * 0.86, s).setPosition((k - 3) * 0.58, s * 0.45, rnd() * 0.5);
        cloud.setMatrixAt(k, m);
      }
      const high = i < 4;
      cloud.position.set(rnd() * 26 - 13, high ? 3.6 + i * 1.3 : -3.4 - rnd() * 3.6, high ? -11 - rnd() * 6 : -8 + rnd() * 7);
      cloud.scale.setScalar(high ? 0.8 + rnd() * 0.5 : 1 + rnd() * 0.9);
      cloud.userData.speed = 0.08 + rnd() * 0.14;
      this.clouds.push(cloud);
      this.scene.add(cloud);
    }
  }

  // ── Zoom ────────────────────────────────────────────────

  setZoom(next: number) {
    const clamped = THREE.MathUtils.clamp(next, MIN_ZOOM, MAX_ZOOM);
    if (Math.abs(clamped - this.zoomGoal) < 0.001) return;
    this.zoomGoal = clamped;
    this.handlers.onZoom?.(clamped);
  }

  zoomBy(factor: number) {
    this.setZoom(this.zoomGoal * factor);
  }

  resetZoom() {
    this.setZoom(DEFAULT_ZOOM);
  }

  // ── Entrada ─────────────────────────────────────────────

  private getPinchDistance(): number | null {
    if (this.pointers.size < 2) return null;
    const [a, b] = Array.from(this.pointers.values());
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  private listen() {
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      this.canvas.addEventListener(type, fn);
      this.cleanups.push(() => this.canvas.removeEventListener(type, fn));
    };
    on("pointerdown", (e) => {
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.canvas.setPointerCapture(e.pointerId);
      this.aim(e);
      if (this.pointers.size === 1) {
        this.hadPinch = false;
        const canRub = Boolean(this.pet && !this.pet.asleep && !this.busy && !this.evo && !this.death && !this.state?.paused);
        let onPet = false;
        if (canRub && this.pet) {
          const ray = new THREE.Raycaster();
          ray.setFromCamera(this.pointer, this.camera);
          const center = TMP.copy(this.pet.position).setY(this.pet.position.y + this.pet.height * 0.5);
          onPet = ray.ray.distanceToPoint(center) < this.pet.height * 0.62;
        } else if (this.egg && !this.busy && !this.evo && !this.state?.paused) {
          const ray = new THREE.Raycaster();
          ray.setFromCamera(this.pointer, this.camera);
          onPet = ray.ray.distanceToPoint(TMP.set(0, 0.9, 0)) < 0.85;
        }
        this.drag = { x: e.clientX, y: e.clientY, moved: 0, onPet, petting: false, rub: 0, heartCd: 0, voiceCd: 0 };
      } else {
        this.hadPinch = true;
        this.drag = null;
        this.pinchDist = this.getPinchDistance();
      }
    });
    on("pointermove", (e) => {
      this.aim(e);
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.pointers.size >= 2) {
        const curr = this.getPinchDistance();
        if (curr && this.pinchDist && this.pinchDist > 4) {
          this.zoomBy(curr / this.pinchDist);
        }
        this.pinchDist = curr;
        return;
      }

      if (!this.drag) return;
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      const step = Math.hypot(dx, dy);
      this.drag.moved += Math.abs(dx) + Math.abs(dy);
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
      if (this.drag.onPet && this.pet && !this.pet.asleep && !this.busy && !this.state?.paused) {
        this.drag.rub += step;
        if (this.drag.rub >= RUB_START_PX) {
          this.drag.petting = true;
          this.pet.petted(0.55);
          this.lastTouch = this.time;
          return;
        }
      }
      if (this.drag.onPet && this.egg && !this.pet && !this.busy && !this.state?.paused) {
        // Acariciar el huevo: lo hace temblar y le da calor cada poco.
        this.drag.rub += step;
        if (this.drag.rub >= RUB_START_PX) {
          this.drag.petting = true;
          this.egg.shaking = 0.5;
          this.lastTouch = this.time;
          if (this.time - this.drag.heartCd > 0.8) {
            this.drag.heartCd = this.time;
            this.sound("knock", undefined, { rate: 1 + (this.state?.eggProgress ?? 0) / 250 });
            this.handlers.onPet?.();
          }
          return;
        }
      }
      this.yawGoal = THREE.MathUtils.clamp(this.yawGoal - dx * 0.008, -1.25, 1.25);
      this.pitchGoal = THREE.MathUtils.clamp(this.pitchGoal + dy * 0.004, -0.22, 0.5);
      this.lastTouch = this.time;
    });
    const release = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size >= 2) {
        this.pinchDist = this.getPinchDistance();
        return;
      }
      if (this.pointers.size === 1) {
        this.pinchDist = null;
        const [remaining] = Array.from(this.pointers.values());
        this.drag = { x: remaining.x, y: remaining.y, moved: 999, onPet: false, petting: false, rub: 0, heartCd: 0, voiceCd: 0 };
        return;
      }
      this.pinchDist = null;
      if (!this.hadPinch && this.drag && !this.drag.petting && this.drag.moved < 8 && e.type === "pointerup") {
        this.tap();
      }
      this.drag = null;
      this.hadPinch = false;
    };
    on("pointerup", release);
    on("pointercancel", release);
    on("pointerleave", () => this.pointer.set(0, 0));
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const scale = e.ctrlKey ? 0.01 : 0.0014;
      const factor = Math.exp(-e.deltaY * scale);
      this.zoomBy(factor);
    };
    this.canvas.addEventListener("wheel", onWheel, { passive: false });
    this.cleanups.push(() => this.canvas.removeEventListener("wheel", onWheel));
    const onLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      this.setRunning(false);
      this.handlers.onContextLost?.(true);
    };
    this.canvas.addEventListener("webglcontextlost", onLost);
    this.cleanups.push(() => this.canvas.removeEventListener("webglcontextlost", onLost));
    // Al recuperar la GPU, Three.js repone mallas y texturas, pero no la luz ambiental.
    const restored = () => {
      this.contextLost = false;
      this.lightRoom();
      this.resize();
      this.setRunning(document.visibilityState === "visible");
      this.handlers.onContextLost?.(false);
    };
    this.canvas.addEventListener("webglcontextrestored", restored);
    this.cleanups.push(() => this.canvas.removeEventListener("webglcontextrestored", restored));
    const visibility = () => this.setRunning(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", visibility);
    this.cleanups.push(() => document.removeEventListener("visibilitychange", visibility));
  }

  private aim(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
  }

  private tap() {
    if (this.death) return;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(this.pointer, this.camera);
    const hits = (center: THREE.Vector3, radius: number) => ray.ray.distanceToPoint(center) < radius;
    const hitIndex = this.poops.findIndex((p) => hits(p.mesh.position.clone().setY(0.25), 0.36));
    if (hitIndex >= 0) {
      this.tappedPoopIndex = hitIndex;
      this.sparkle(this.poops[hitIndex].mesh.position.clone().setY(0.28), 6, ["bubble"]);
      this.handlers.onPoop?.();
      return;
    }
    if (this.pet && hits(this.pet.position.clone().setY(this.pet.position.y + this.pet.height * 0.5), this.pet.height * 0.55)) {
      const cross = !this.pet.asleep && this.soothe();
      if (cross) this.pet.refuse(0.8);
      else this.pet.poke();
      if (this.pet.asleep) this.say(this.pet, "tired");
      else if (!cross) this.sparkle(this.pet.position.clone().setY(this.pet.height), 3, ["heart"]);
      this.handlers.onPet?.();
      return;
    }
    if (this.egg && hits(new THREE.Vector3(0, 0.9, 0), 0.85)) {
      this.egg.shaking = 0.6;
      this.sound("knock", undefined, { rate: 1 + (this.state?.eggProgress ?? 0) / 250 });
      this.handlers.onPet?.();
      return;
    }
    if (this.nest && hits(NEST_AT.clone().setY(0.45), 0.5)) {
      this.nest.shaking = 0.6;
      this.sound("knock", undefined, { rate: 1.3 });
      this.handlers.onNest?.();
      return;
    }
    for (const [id, friend] of this.residents)
      if (hits(friend.position.clone().setY(friend.position.y + friend.height * 0.36), friend.height * 0.42)) {
        if (this.playWith(id)) return;
        friend.gesture("wave", 2.4);
        this.handlers.onVoice?.(friend.speciesId, this.friend(id)?.guest?.stage ?? "adult", "hello", this.panOf(friend.position));
        this.sparkle(friend.position.clone().setY(friend.height * 0.75), 3, ["heart"]);
        this.handlers.onResident?.(id);
        return;
      }
    if (this.challengerPet && hits(this.challengerPet.position.clone().setY(0.65), 0.75)) {
      this.challengerPet.gesture("wave", 1.8);
      this.sparkle(this.challengerPet.position.clone().setY(1.1), 5, ["star"]);
      this.handlers.onChallenger?.();
      return;
    }
    if (this.challengerChest && hits(CHEST_AT.clone().setY(0.35), 0.55)) {
      this.sparkle(CHEST_AT.clone().setY(0.65), 5, ["star"]);
      this.handlers.onChallenger?.();
      return;
    }
    for (const node of this.forageNodes) {
      if (hits(node.mesh.position.clone().setY(0.4), 0.52)) {
        this.sparkle(node.mesh.position.clone().setY(0.5), 6, ["star"]);
        this.sound("sparkle");
        this.handlers.onForage?.(node.kind);
        return;
      }
    }
    for (const node of this.treasureNodes) {
      if (hits(node.position.clone().setY(0.45), 0.54)) {
        this.sparkle(node.position.clone().setY(0.55), 8, ["star"]);
        this.sound("sparkle");
        this.handlers.onTreasure?.();
        return;
      }
    }
    for (const puddle of this.puddles) {
      if (hits(puddle.position.clone().setY(0.05), 0.62)) {
        if (this.pet && !this.pet.asleep && !this.busy && this.puddleCooldown <= 0) {
          this.puddleCooldown = 2.2;
          this.pet.walkTo(puddle.position.x, puddle.position.z);
          this.pet.jump(4.4);
          this.sound("splash");
          this.sparkle(puddle.position.clone().setY(0.25), 7, ["bubble", "star"]);
          this.handlers.onPuddle?.();
        }
        return;
      }
    }
    if (this.pet && !this.pet.asleep && !this.busy && !this.state?.paused) {
      const spots = this.islandId ? DECOR_SPOTS[this.islandId] : [];
      for (const [slot, item] of this.decor) {
        const spot = spots[slot];
        if (spot && hits(TMP.set(spot[0], 0.55, spot[1]), 0.75) && item.itemId in DECOR_BEHAVIORS) {
          this.interactWithDecor(slot, true);
          return;
        }
      }
    }
    // Tocar el suelo: camina; doble toque: lanza la pelota.
    const point = new THREE.Vector3();
    if (this.pet && !this.pet.asleep && !this.busy && !this.state?.paused && ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), point)) {
      if (point.length() < 2.6) {
        point.clampLength(0, 1.55);
        if (this.time - this.lastGroundTap < 0.35 && !this.fetch) {
          this.lastGroundTap = -10;
          this.throwBall({ x: point.x, z: point.z });
        } else {
          this.lastGroundTap = this.time;
          this.interrupt();
          this.pet.walkTo(point.x, point.z);
        }
      }
    }
  }

  // ── Fotogramas ──────────────────────────────────────────

  setRunning(on: boolean) {
    if (on === this.running) return;
    this.running = on;
    if (on) {
      this.last = 0;
      this.frame = requestAnimationFrame(this.loop);
    } else cancelAnimationFrame(this.frame);
  }

  private resize() {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.renderer.setPixelRatio(this.lowQuality || this.batterySaver ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.distance = Math.max(4.8 / (2 * half * aspect), 6.7 / (2 * half));
    this.sky.uniforms.span.value = Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 1.15;
    this.camera.updateProjectionMatrix();
  }

  private readonly loop = (now: number) => {
    if (!this.running) return;
    if (this.contextLost || this.renderer.getContext().isContextLost()) {
      this.contextLost = true;
      this.setRunning(false);
      this.handlers.onContextLost?.(true);
      return;
    }
    this.frame = requestAnimationFrame(this.loop);
    if (this.batterySaver && this.last && now - this.last < 33) return;
    const raw = this.last ? (now - this.last) / 1000 : 0.016;
    this.last = now;
    this.watchSpeed(raw);
    // Con el tiempo real: en un equipo lento no debe tardar más en aburrirse.
    this.longing(Math.min(raw, 1));
    // Con pocos fotogramas, el paso se parte para que los muelles no exploten.
    let left = Math.min(raw, 0.12);
    while (left > 0) {
      const dt = Math.min(left, 0.034);
      this.step(dt, left - dt <= 0);
      left -= dt;
    }
    this.renderer.render(this.scene, this.camera);
  };

  private watchSpeed(raw: number) {
    if (this.lowQuality || this.time < 3) return;
    this.slow = raw > 0.034 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 50) {
      this.lowQuality = true;
      this.sun.shadow.mapSize.set(512, 512);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      this.resize();
    }
  }

  private step(dt: number, visible: boolean) {
    this.time += dt;
    const { time, state } = this;
    for (let i = this.tweens.length - 1; i >= 0; i -= 1) {
      const t = this.tweens[i];
      t.age += dt;
      t.step(clamp01(t.age / t.length));
      if (t.age >= t.length) {
        this.tweens.splice(i, 1);
        t.done?.();
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age < 0) continue;
      p.velocity.y -= p.gravity * dt * (p.gravity < 1 ? -0.3 : 1);
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.velocity.x *= 1 - dt;
      p.velocity.z *= 1 - dt;
      p.mesh.rotation.y += p.spin * dt;
      const life = p.age / p.life;
      p.mesh.scale.setScalar(p.size * Math.max(0.001, Math.sin(Math.min(1, life) * Math.PI) ** 0.5));
      if (life >= 1) {
        p.mesh.removeFromParent();
        this.particles.splice(i, 1);
      }
    }

    // Si algo interrumpe el paseo hasta la cama, se duerme igualmente.
    this.bedtime = state?.asleep && this.pet && !this.pet.asleep && !this.busy ? this.bedtime + dt : 0;
    if (this.bedtime > 4 && this.pet) this.pet.asleep = true;

    if (this.pet) {
      if (this.drag?.petting && !this.pet.asleep && !this.busy && !this.state?.paused) {
        this.drag.heartCd -= dt;
        this.drag.voiceCd -= dt;
        if (this.drag.heartCd <= 0) {
          this.drag.heartCd = PET_HEART_INTERVAL;
          this.sparkle(this.pet.position.clone().setY(this.pet.height * 0.92), 1, ["heart"]);
        }
        if (this.drag.voiceCd <= 0) {
          this.drag.voiceCd = PET_VOICE_INTERVAL;
          this.say(this.pet, this.soothe() ? "no" : "happy");
          this.handlers.onPet?.();
        }
      }
      if (this.fetch) this.playFetch(dt);
      if (!this.pet.asleep && !this.busy && !this.evo && !this.death && !this.fetch && !this.date && !state?.paused && this.decor.size > 0) {
        this.decorTimer -= dt;
        if (this.decorTimer <= 0) {
          this.decorTimer = 13 + Math.random() * 10;
          if (this.pet.isIdle && this.islandId) {
            const spots = DECOR_SPOTS[this.islandId] ?? [];
            const placed = Array.from(this.decor.entries())
              .filter(([slot]) => Boolean(spots[slot]))
              .map(([slot, item]) => ({ slot, itemId: item.itemId, x: spots[slot][0], z: spots[slot][1] }));
            const pick = pickDecorInteraction(placed);
            if (pick) this.interactWithDecor(pick.slot, false);
          }
        }
      }
      const px = this.pet.position;
      const head = TMP.copy(px).setY(px.y + this.pet.height * 0.6).project(this.camera);
      this.pet.gaze.set(this.pointer.x - head.x, this.pointer.y - head.y);
      if (this.pointer.lengthSq() === 0) this.pet.gaze.set(0, 0);
      this.pet.roam = state?.paused ? 0.6 : 1.25;
      this.pet.viewYaw = this.yaw;
      this.slide(dt);
      this.pet.update(dt, time);
      if (this.evo) {
        this.evo.next.viewYaw = this.yaw;
        this.evo.next.update(dt, time);
      }
      if (this.death) {
        this.death.ghost.viewYaw = this.yaw;
        this.death.ghost.update(dt, time);
      }
      this.chat(dt);
      if (this.pet.asleep && (this.zzz -= dt) < 0) {
        this.zzz = 1.3;
        if ((this.snores += 1) % 3 === 0) this.say(this.pet, "snore");
        this.emit("zzz", this.pet.position.clone().add(new THREE.Vector3(0.35, this.pet.height * 0.85, 0.3)), { up: 0.55, spread: 0.15, gravity: 0.2, size: 0.16, life: 2.4 });
      }
      // Vapor de fiebre a los lados de la bolsa.
      if (this.pet.ill && !this.evo && !this.death && Math.random() < dt * (this.calm ? 0.6 : 2.4)) {
        const side = Math.random() < 0.5 ? -1 : 1;
        this.emit("dust", this.pet.position.clone().add(new THREE.Vector3(side * (0.3 + Math.random() * 0.25), this.pet.height * 0.92, 0.1)), { up: 0.55, spread: 0.12, gravity: 0.3, size: 0.075, life: 1.5 });
      }
      if (state?.evoReady && !this.busy) {
        this.pet.glow = 0.16 + Math.sin(time * 3) * 0.12;
        if (Math.random() < dt * 3) this.sparkle(this.pet.position.clone().setY(0.4), 1, ["star"]);
      } else if (!this.busy && this.pet.glow > 0 && this.pet.glow < 0.4) this.pet.glow = 0;
    }
    this.egg?.update(dt, time);
    this.nest?.update(dt, time);
    this.socialize(dt);
    const away = Boolean(this.evo || this.death);
    for (const friend of this.residents.values()) {
      friend.root.visible = !away;
      friend.asleep = Boolean(state?.asleep);
      friend.viewYaw = this.yaw;
      friend.gravity = this.island?.gravity ?? 11;
      friend.update(dt, time);
    }
    if (this.puddleCooldown > 0) this.puddleCooldown -= dt;
    if (this.challengerPet) {
      this.challengerPet.root.visible = !away;
      this.challengerPet.viewYaw = this.yaw;
      this.challengerPet.gravity = this.island?.gravity ?? 11;
      this.challengerPet.update(dt, time);
    }
    if (this.challengerChest) {
      this.challengerChest.visible = !away;
      if (!this.calm && Math.random() < dt * 1.4) {
        this.sparkle(CHEST_AT.clone().setY(0.62), 1, ["star"]);
      }
    }
    for (let i = 0; i < this.forageNodes.length; i++) {
      const node = this.forageNodes[i];
      node.mesh.visible = !away;
      if (node.kind === "star") {
        node.mesh.rotation.y = time * 2.2 + i;
        node.mesh.position.y = 0.42 + Math.sin(time * 3 + i) * 0.1;
      }
    }
    for (let i = 0; i < this.treasureNodes.length; i++) {
      const node = this.treasureNodes[i];
      node.visible = !away;
      node.rotation.y = time * 1.9 + i * 1.4;
      node.position.y = 0.48 + Math.sin(time * 2.6 + i * 1.2) * 0.09;
    }
    if (
      this.puddles.length > 0 &&
      this.pet &&
      !this.pet.asleep &&
      !this.pet.ill &&
      !this.busy &&
      this.puddleCooldown <= 0 &&
      Math.random() < dt * 0.03
    ) {
      const p = this.puddles[Math.floor(Math.random() * this.puddles.length)];
      this.puddleCooldown = 14;
      this.pet.walkTo(p.position.x, p.position.z);
      this.sparkle(p.position.clone().setY(0.25), 4, ["bubble"]);
    }
    if (this.photo && this.pet) this.focus.at.lerp(TMP.copy(this.pet.position).setY(this.pet.height * 0.55), Math.min(1, dt * 5));
    if (!visible) return;
    this.light(dt);
    this.fx?.update(time, this.night);
    this.party?.update(time, this.night);
    for (const p of this.poops) {
      p.flies.root.visible = p.mesh.visible;
      p.flies.update(dt, time);
    }
    for (const swarm of this.fleeing)
      if (!swarm.update(dt, time)) {
        disposeTree(swarm.root);
        this.fleeing.delete(swarm);
      }
    for (const d of this.decor.values()) d.live.update(time, this.night * (1 - this.dark));
    this.islandHolder?.userData.update(time, dt, this.night, Math.max(this.dark, this.evoDark));
    this.frameCamera(dt);
    for (const c of this.clouds) {
      c.position.x += c.userData.speed * dt * (this.calm ? 0.3 : 1);
      if (c.position.x > 14) c.position.x = -14;
    }
    this.sky.uniforms.time.value = time;
    this.reportBubble();
  }

  private light(dt: number) {
    const s = this.state;
    if (!s || !this.island) return;
    const h = s.hour;
    const isNight = s.asleep || h >= 20 || h < 6 ? 1 : 0;
    const isGolden = !isNight && (h >= 17 || h < 8) ? 1 : 0;
    const k = this.time < 0.3 ? 1 : Math.min(1, dt * 2.2);
    this.night += (isNight - this.night) * k;
    this.golden += (isGolden - this.golden) * k;
    const off = Boolean(this.pet?.asleep);
    if (off !== this.wasDark) {
      this.wasDark = off;
      if (this.time > 1) {
        this.sound(off ? "lightsOff" : "lightsOn");
        if (!off && this.pet) this.say(this.pet, "wake");
      }
      this.handlers.onDark?.(off);
    }
    // El interruptor es brusco; el cielo cambia despacio.
    this.dark += (Number(off) - this.dark) * (this.time < 0.3 ? 1 : Math.min(1, dt * (this.calm ? 3 : 11)));
    this.adapted += (Number(off) - this.adapted) * Math.min(1, dt * (off ? 0.5 : 6));
    const lit = 1 - Math.max(this.dark * (0.94 - this.adapted * 0.08), this.evoDark * 0.97);
    const { sky } = this.island;
    const mixed = (key: keyof SkyColors, uniform: string) => {
      A.set(sky.day[key]).lerp(B.set(sky.golden[key]), this.golden).lerp(B.set(sky.night[key]), this.night);
      (this.sky.uniforms[uniform].value as THREE.Color).lerp(A, k);
    };
    mixed("top", "top");
    mixed("mid", "mid");
    mixed("low", "low");
    const gloom = this.fx?.gloom ?? 0;
    this.gloom += (gloom - this.gloom) * k;
    const grey = B.set("#a9b6ca").lerp(A.set("#39415f"), this.night);
    for (const name of ["top", "mid", "low"]) (this.sky.uniforms[name].value as THREE.Color).lerp(grey, this.gloom * 0.5 * k);
    const space = this.islandId === "luna" ? 1 : 0;
    this.sky.uniforms.stars.value = Math.max(this.night, space);
    this.sky.uniforms.disc.value += ((space ? 0 : 1 - this.gloom) - this.sky.uniforms.disc.value) * k;
    this.sun.color.set("#fff1d6").lerp(A.set("#ffc592"), this.golden).lerp(A.set("#c3cbff"), this.night);
    this.sun.intensity = (3.3 - this.golden * 0.2 - this.night * 1.05) * lit * (1 - this.gloom * 0.35);
    this.sky.uniforms.dim.value = (1 - lit) * (0.88 + this.evoDark * 0.06);
    const glow = this.night * (1 - Math.max(this.dark, this.evoDark));
    this.lamp.intensity = glow * 9;
    this.lampShade.emissiveIntensity = glow * 1.5;
    this.sun.position.set(-3.6 - this.golden * 2, 7.5 - this.golden * 2.6, 5);
    const low = this.sky.uniforms.low.value as THREE.Color;
    this.fill.color.copy(this.sky.uniforms.mid.value as THREE.Color).lerp(WHITE, 0.55);
    this.fill.groundColor.copy(low).multiplyScalar(0.6);
    this.fill.intensity = (0.95 - this.night * 0.45) * lit;
    this.rim.intensity = (1 + this.night * 1.4) * (1 - Math.max(this.dark * 0.55, this.evoDark * 0.85));
    this.scene.environmentIntensity = (0.42 - this.night * 0.2) * lit;
    this.cloudMaterial.color.copy(low).lerp(WHITE, 0.72 - this.night * 0.45);
    this.cloudMaterial.emissive.copy(this.cloudMaterial.color);
    this.cloudMaterial.emissiveIntensity = (0.42 - this.night * 0.2) * lit;
  }

  private frameCamera(dt: number) {
    if (this.time - this.lastTouch > 5 && !this.drag) {
      this.yawGoal *= 1 - dt * 0.9;
      this.pitchGoal *= 1 - dt * 0.9;
    }
    const k = Math.min(1, dt * 6);
    this.yaw += (this.yawGoal + (this.calm ? 0 : this.pointer.x * 0.05) - this.yaw) * k;
    this.pitch += (this.pitchGoal - this.pitch) * k;
    this.zoom += (this.zoomGoal - this.zoom) * Math.min(1, dt * 8);
    this.focus.k += (this.focus.goal - this.focus.k) * Math.min(1, dt * 2.4);
    const close = this.focus.k;
    const p = (0.3 + this.pitch) * (1 - close * 0.55);
    const follow = this.pet ? this.pet.position.x * 0.12 : 0;
    this.shakeAmount *= 1 - dt * 5;
    const wobble = this.shakeAmount * Math.sin(this.time * 60);
    // En vertical la isla queda algo por debajo del centro, bajo la ficha.
    const lift = this.camera.aspect < 1 ? 1.75 : 0.55;
    const target = TMP.set(follow, lift, 0);
    if (this.zoom > 1) {
      const zoomInT = clamp01((this.zoom - 1) / (MAX_ZOOM - 1));
      const focusPoint = this.pet
        ? TMP2.set(this.pet.position.x, this.pet.position.y + this.pet.height * 0.5, this.pet.position.z)
        : TMP2.set(0, this.egg ? 0.8 : lift, 0);
      target.lerp(focusPoint, zoomInT * 0.65);
    }
    target.lerp(this.focus.at, close);
    const d = (this.distance / this.zoom) * (1 - close * 0.42);
    this.camera.position.set(
      target.x + Math.sin(this.yaw) * Math.cos(p) * d,
      target.y + Math.sin(p) * d + wobble,
      target.z + Math.cos(this.yaw) * Math.cos(p) * d
    );
    this.camera.lookAt(target);
    this.camera.updateMatrixWorld();
  }

  private reportBubble() {
    if (!this.handlers.onBubble) return;
    const base = this.pet ? this.pet.position : ZERO;
    const h = this.pet ? this.pet.top : this.egg ? 1.8 : 1.2;
    TMP.set(base.x, base.y * 0.5 + h + 0.18, base.z).project(this.camera);
    this.handlers.onBubble(((TMP.x + 1) / 2) * this.canvas.clientWidth, ((1 - TMP.y) / 2) * this.canvas.clientHeight);
  }

  dispose() {
    this.setRunning(false);
    this.timers.forEach((id) => window.clearTimeout(id));
    this.cleanups.forEach((fn) => fn());
    this.observer.disconnect();
    this.pet?.dispose();
    this.evo?.next.dispose();
    this.death?.ghost.dispose();
    this.residents.forEach((r) => r.dispose());
    this.clearChallenger();
    this.clearPuddles();
    this.clearForage();
    this.clearTreasures();
    disposeTree(this.scene);
    this.props.forEach((p) => {
      p.geometry.dispose();
      p.material.dispose();
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

const TMP = new THREE.Vector3();
const TMP2 = new THREE.Vector3();
const SPIN = new THREE.Quaternion();
const ZERO = new THREE.Vector3();
const WHITE = new THREE.Color("#ffffff");
const A = new THREE.Color();
const B = new THREE.Color();
