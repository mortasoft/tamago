import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Mood } from "@/lib/game/mood";
import type { PaletteId } from "@/lib/game/personality";
import { getSpecies } from "@/lib/game/species";
import { Creature } from "./creature";
import { EggModel, isEggSpecies } from "./egg";
import type { Habit } from "./habits";
import { disposeTree } from "./islands";

interface PoseDef {
  label: string;
  mood?: Mood;
  asleep?: boolean;
  faint?: number;
  angry?: boolean;
  disgusted?: boolean;
  /** A su aire: pasea y decide sola. */
  free?: boolean;
  walk?: boolean;
  /** Gesto que se repite y cada cuántos segundos. */
  act?: [(pet: Creature) => void, number];
  /** Solo para las que saben volar. */
  flier?: boolean;
}
const habit = (id: Habit, every: number): PoseDef["act"] => [(pet) => pet.perform(id), every];

export const STATES = {
  tranquila: { label: "Tranquila" },
  feliz: { label: "Feliz", mood: "happy" },
  triste: { label: "Triste", mood: "sad" },
  hambrienta: { label: "Hambrienta", mood: "hungry" },
  cansada: { label: "Cansada", mood: "tired" },
  enferma: { label: "Enferma", mood: "sick" },
  dormida: { label: "Dormida", mood: "asleep", asleep: true },
  asco: { label: "Con asco", disgusted: true },
  enfadada: { label: "Enfadada", angry: true },
  debil: { label: "Sin fuerzas", faint: 0.5 },
} satisfies Record<string, PoseDef>;

export const GESTURES = {
  libre: { label: "A su aire", free: true },
  camina: { label: "Camina", walk: true },
  vuela: { label: "Vuela", flier: true, act: habit("fly", 7.2) },
  come: { label: "Come", act: [(pet) => pet.eat(2.6), 3.2] },
  celebra: { label: "Celebra", act: [(pet) => pet.cheer(3), 3] },
  saluda: { label: "Saluda", act: habit("wave", 2.6) },
  baila: { label: "Baila", act: habit("dance", 4.8) },
  canta: { label: "Canta", act: [(pet) => pet.sing(4), 4.4] },
  gira: { label: "Pirueta", act: [(pet) => pet.twirl(), 2.4] },
  reverencia: { label: "Reverencia", act: [(pet) => pet.bow(1.4), 2.2] },
  sentada: { label: "Se sienta", act: habit("sit", 6.5) },
  rueda: { label: "Rueda", act: habit("roll", 3.8) },
  bosteza: { label: "Bosteza", act: habit("yawn", 3) },
  estira: { label: "Se estira", act: habit("stretch", 3) },
  rasca: { label: "Se rasca", act: habit("scratch", 2.4) },
  acicala: { label: "Se acicala", act: habit("groom", 3.5) },
  estornuda: { label: "Estornuda", act: habit("sneeze", 2.2) },
  pide: { label: "Pide jugar", act: habit("beg", 3) },
  pisotea: { label: "Pisotea", angry: true, act: habit("stomp", 2.8) },
  enfurruna: { label: "Se enfurruña", angry: true, act: habit("sulk", 8) },
} satisfies Record<string, PoseDef>;

export const EGG_POSES = {
  frio: { label: "Recién puesto", heat: 0 },
  tibio: { label: "Tibio", heat: 60 },
  listo: { label: "A punto", heat: 100 },
  nace: { label: "Naciendo", heat: 100 },
} as const;

const POSES: Record<string, PoseDef> = { ...STATES, ...GESTURES };

export interface GalleryInfo {
  triangles: number;
  height: number;
  width: number;
  flier: boolean;
}

/** Visor de desarrollo: una figura, girable y ampliable, en el estado que se le pida. */
export class GalleryScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  private readonly orbit: OrbitControls;
  private readonly observer: ResizeObserver;
  private readonly box = new THREE.Box3();
  private pet: Creature | null = null;
  private egg: EggModel | null = null;
  private pose = "tranquila";
  private wait = 0;
  private frame = 0;
  private last = 0;
  private time = 0;
  /** Congela el movimiento para mirar con calma. */
  paused = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.5;
    room.dispose();
    pmrem.dispose();
    const sun = new THREE.DirectionalLight("#fff7e8", 2.4);
    sun.position.set(-3, 6, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.03;
    const rim = new THREE.DirectionalLight("#9ec8ff", 0.9);
    rim.position.set(3, 3, -4);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.78, 0.14, 72), new THREE.MeshStandardMaterial({ color: "#a5d98a", roughness: 0.9 }));
    floor.position.y = -0.07;
    floor.receiveShadow = true;
    this.scene.add(sun, rim, new THREE.HemisphereLight("#d8e8ff", "#b8a898", 1.1), floor);

    this.orbit = new OrbitControls(this.camera, canvas);
    this.orbit.enableDamping = true;
    this.orbit.enablePan = false;
    this.orbit.maxPolarAngle = Math.PI * 0.62;
    this.orbit.autoRotateSpeed = 2.4;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    this.frame = requestAnimationFrame(this.loop);
  }

  show(speciesId: string, palette: PaletteId, hat: string | null, pose: string): GalleryInfo {
    this.clear();
    this.pose = pose;
    this.wait = 0;
    let root: THREE.Object3D;
    if (isEggSpecies(speciesId)) {
      const egg = new EggModel(speciesId, false, palette);
      egg.progress = EGG_POSES[pose as keyof typeof EGG_POSES]?.heat ?? 0;
      this.egg = egg;
      root = egg.root;
    } else {
      const def = POSES[pose] ?? {};
      const pet = new Creature(speciesId, getSpecies(speciesId).stage, false, {}, palette);
      pet.setHat(hat);
      pet.mood = def.mood ?? "neutral";
      pet.asleep = def.asleep ?? false;
      pet.faint = def.faint ?? 0;
      pet.disgusted = def.disgusted ?? false;
      pet.temper = def.angry ? 2 : 0;
      pet.roam = 0.9;
      pet.home.set(0, 0, 0);
      if (!def.free && !def.asleep) pet.drive(def.walk ? 1 : 0, 0);
      this.pet = pet;
      root = pet.root;
    }
    this.scene.add(root);
    root.updateMatrixWorld(true);
    this.box.setFromObject(root);
    let triangles = 0;
    root.traverse((o) => {
      if (o instanceof THREE.Mesh) triangles += (o.geometry.index?.count ?? o.geometry.getAttribute("position").count) / 3;
    });
    return { triangles, height: this.box.max.y, width: this.box.max.x - this.box.min.x, flier: this.pet?.flier ?? false };
  }

  /** Coloca la cámara a un ángulo dado y encuadra la figura entera. */
  view(yaw: number) {
    // Hueco de sobra arriba: para volar y para la ficha con el nombre.
    const top = this.box.max.y * 1.16 + (this.pose === "vuela" ? 1.3 : 0.1);
    const middle = Math.max(0.5, top / 2);
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const wide = Math.max(Math.abs(this.box.min.x), this.box.max.x, this.box.max.z, -this.box.min.z, 0.8);
    const distance = Math.max((top / 2 + 0.3) / tan, (wide + 0.15) / (tan * this.camera.aspect)) + 0.9;
    this.orbit.minDistance = distance * 0.25;
    this.orbit.maxDistance = distance * 2;
    this.orbit.target.set(0, middle, 0);
    this.camera.position.set(Math.sin(yaw) * distance, middle + distance * 0.12, Math.cos(yaw) * distance);
    this.orbit.update();
  }

  zoom(factor: number) {
    const arm = this.camera.position.clone().sub(this.orbit.target);
    arm.setLength(THREE.MathUtils.clamp(arm.length() * factor, this.orbit.minDistance, this.orbit.maxDistance));
    this.camera.position.copy(this.orbit.target).add(arm);
  }

  set turning(on: boolean) {
    this.orbit.autoRotate = on;
  }

  private step(dt: number) {
    this.time += dt;
    this.wait -= dt;
    const { pet, egg } = this;
    if (egg) {
      egg.update(dt, this.time);
      if (this.pose === "nace") {
        // Espera un segundo, rompe el cascarón y vuelve a empezar.
        const t = (this.time % 3.4) - 1.2;
        if (t > 0) egg.burst();
        egg.fly(THREE.MathUtils.clamp(t / 1.5, 0, 1));
      }
    }
    if (!pet) return;
    const def = POSES[this.pose];
    if (def?.act && this.wait <= 0) {
      def.act[0](pet);
      this.wait = def.act[1];
    }
    // Al caminar en el sitio, los conejos avanzan a saltitos.
    if (def?.walk && this.wait <= 0 && getSpecies(pet.speciesId).lineage === "conejos") {
      pet.jump(2.3);
      this.wait = 0.62;
    }
    pet.update(dt, this.time);
  }

  private resize() {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private readonly loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016);
    this.last = now;
    if (!this.paused) this.step(dt);
    this.orbit.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private clear() {
    this.pet?.dispose();
    this.pet = null;
    if (this.egg) disposeTree(this.egg.root);
    this.egg = null;
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.orbit.dispose();
    this.clear();
    disposeTree(this.scene);
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
