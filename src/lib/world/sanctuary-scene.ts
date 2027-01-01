import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { getSpecies } from "@/lib/game/species";
import type { ResidentDTO } from "@/lib/game/types";
import { readBatterySaver } from "../graphics";
import { Creature } from "./creature";
import { disposeTree } from "./islands";
import { buildDecor, type LiveModel } from "./items";
import { sanctuaryPositions, type PedestalSlot, isAway } from "./sanctuary";

export interface SanctuaryHandlers {
  onSelect?: (index: number) => void;
  onResidentTap?: (index: number) => void;
}

interface ResidentNode {
  resident: ResidentDTO;
  slot: PedestalSlot;
  pedestal: THREE.Group;
  pet: Creature;
}

interface ConfettiPiece {
  mesh: THREE.Mesh;
  v: THREE.Vector3;
  spin: number;
  age: number;
  life: number;
}

const PEDESTAL_HEIGHT = 0.28;
const CONFETTI_COLORS = ["#ff5c8a", "#ffd23f", "#4cc9f0", "#7ed36a"];

function buildPedestal() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.76, PEDESTAL_HEIGHT, 32),
    new THREE.MeshStandardMaterial({ color: "#fff8eb", roughness: 0.65 })
  );
  body.position.y = PEDESTAL_HEIGHT / 2;
  body.receiveShadow = true;
  body.castShadow = true;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.69, 0.045, 10, 36).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#f5bd38", roughness: 0.35, metalness: 0.2 })
  );
  rim.position.y = PEDESTAL_HEIGHT;
  group.add(body, rim);
  return group;
}

/** Escena 3D soleada y festiva de la Plaza del Santuario. */
export class SanctuaryScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(34, 1, 0.2, 80);
  private readonly plaza = new THREE.Group();
  private readonly ring: THREE.Mesh;
  private readonly decor: LiveModel[] = [];
  private readonly clouds: THREE.Group[] = [];
  private social = 4;
  private readonly confetti: ConfettiPiece[] = [];
  private readonly confettiGeo = new THREE.BoxGeometry(0.08, 0.018, 0.055);
  private readonly confettiMats = CONFETTI_COLORS.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
  private readonly starGeo = new THREE.OctahedronGeometry(0.055, 0);
  private readonly starMat = new THREE.MeshBasicMaterial({ color: "#ffd23f" });
  private readonly observer: ResizeObserver;
  private readonly cleanups: Array<() => void> = [];
  private readonly batterySaver = readBatterySaver();

  private nodes: ResidentNode[] = [];
  private selectedIndex = 0;
  private camTargetX = 0;
  private camTargetZ = -0.2;
  private camX = 0;
  private camZ = -0.2;
  private yaw = 0;
  private yawGoal = 0;
  private drag: { x: number; moved: number } | null = null;
  private frame = 0;
  private last = 0;
  private time = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly calm: boolean,
    private readonly handlers: SanctuaryHandlers = {}
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.batterySaver, powerPreference: "low-power" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = !this.batterySaver;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    room.dispose();
    pmrem.dispose();

    this.scene.background = new THREE.Color("#7acdff");
    this.scene.fog = new THREE.Fog("#bde8ff", 16, 40);

    const sun = new THREE.DirectionalLight("#fff6df", 2.5);
    sun.position.set(-5, 10, 6);
    sun.castShadow = !this.batterySaver;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, near: 1, far: 26 });
    this.scene.add(sun, new THREE.HemisphereLight("#bfe8ff", "#72b86e", 1.15), this.plaza);

    // Prado soleado
    const lawn = new THREE.Mesh(
      new THREE.CylinderGeometry(30, 34, 2.4, 48),
      new THREE.MeshStandardMaterial({ color: "#63c75a", roughness: 0.92 })
    );
    lawn.position.y = -1.2;
    lawn.receiveShadow = true;
    this.scene.add(lawn);

    // Explanada clara
    const courtyard = new THREE.Mesh(
      new THREE.BoxGeometry(60, 0.05, 2.2),
      new THREE.MeshStandardMaterial({ color: "#f4ebd9", roughness: 0.85 })
    );
    courtyard.position.set(0, 0.005, -0.2);
    courtyard.receiveShadow = true;
    this.scene.add(courtyard);

    // Decoración de la plaza: fuente central y globos
    const fountain = buildDecor("fuente");
    if (fountain) {
      fountain.root.position.set(0, 0, -2.6);
      fountain.root.scale.setScalar(1.15);
      this.scene.add(fountain.root);
      this.decor.push(fountain);
    }
    [-2.4, 2.4].forEach((x) => {
      const balloons = buildDecor("globos");
      if (!balloons) return;
      balloons.root.position.set(x, 0, -2.1);
      balloons.root.scale.setScalar(1.1);
      this.scene.add(balloons.root);
      this.decor.push(balloons);
    });

    // Nubes esponjosas
    const puffGeo = new THREE.SphereGeometry(0.65, 14, 10);
    const puffMat = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });
    for (let i = 0; i < 6; i += 1) {
      const cloud = new THREE.Group();
      for (let p = -1; p <= 1; p += 1) {
        const m = new THREE.Mesh(puffGeo, puffMat);
        m.position.set(p * 0.55, p === 0 ? 0.16 : 0, 0);
        m.scale.setScalar(p === 0 ? 1 : 0.72);
        cloud.add(m);
      }
      cloud.position.set(-10 + i * 4.2, 4.4 + (i % 2) * 1.1, -9 - (i % 3) * 2.5);
      this.scene.add(cloud);
      this.clouds.push(cloud);
    }

    // Aro dorado bajo el pedestal seleccionado
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 0.94, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#ffd23f", transparent: true, opacity: 0.72, depthWrite: false })
    );
    this.ring.position.y = 0.04;
    this.ring.visible = false;
    this.scene.add(this.ring);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    this.listen();
    this.frame = requestAnimationFrame(this.loop);
  }

  setResidents(list: ResidentDTO[]) {
    this.clearNodes();
    const slots = sanctuaryPositions(list.length);
    list.forEach((resident, i) => {
      const slot = slots[i];
      const pedestal = buildPedestal();
      pedestal.position.set(slot.x, 0, slot.z);
      this.plaza.add(pedestal);

      const pet = new Creature(resident.speciesId, getSpecies(resident.speciesId).stage, this.calm, {}, resident.palette);
      pet.setHat("birrete");
      pet.mood = "happy";
      pet.roam = 0;
      pet.home.set(slot.x, PEDESTAL_HEIGHT, slot.z);
      pet.position.set(slot.x, PEDESTAL_HEIGHT, slot.z);
      pet.resize(Math.min(1.15, 0.96 / Math.max(0.55, pet.height)));
      pet.root.traverse((o) => {
        if (o instanceof THREE.Mesh) o.castShadow = !this.batterySaver;
      });
      // Si está de expedición, su pedestal la espera vacío.
      pet.root.visible = !isAway(resident);
      this.plaza.add(pet.root);

      this.nodes.push({ resident, slot, pedestal, pet });
    });

    if (list.length > 0) this.select(Math.min(this.selectedIndex, list.length - 1));
    else {
      this.ring.visible = false;
      this.camTargetX = 0;
      this.camTargetZ = -0.6;
    }
  }

  private clearNodes() {
    this.nodes.forEach((n) => {
      n.pet.dispose();
      disposeTree(n.pedestal);
    });
    this.nodes = [];
  }

  select(index: number) {
    const node = this.nodes[index];
    if (!node) return;
    this.selectedIndex = index;
    this.camTargetX = node.slot.x;
    this.camTargetZ = node.slot.z;
    this.ring.visible = true;
    this.ring.position.set(node.slot.x, 0.04, node.slot.z);
  }

  celebrate(index: number) {
    const node = this.nodes[index];
    if (!node) return;
    node.pet.cheer(2);
    if (this.nodes[index - 1]) this.nodes[index - 1].pet.gesture("wave", 2.0);
    if (this.nodes[index + 1]) this.nodes[index + 1].pet.gesture("wave", 2.0);
    const total = this.calm ? 8 : 34;
    if (this.confetti.length > (this.batterySaver ? 32 : 90)) return;
    for (let i = 0; i < total; i += 1) {
      const mesh = new THREE.Mesh(this.confettiGeo, this.confettiMats[i % this.confettiMats.length]);
      mesh.position.set(node.slot.x, PEDESTAL_HEIGHT + 1.05, node.slot.z);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.9;
      this.scene.add(mesh);
      this.confetti.push({
        mesh,
        v: new THREE.Vector3(Math.cos(a) * spd, 2.8 + Math.random() * 2.4, Math.sin(a) * spd),
        spin: 6 + Math.random() * 6,
        age: 0,
        life: 1.4 + Math.random() * 0.7,
      });
    }
  }

  wave(index: number) {
    const node = this.nodes[index];
    if (!node) return;
    node.pet.gesture("wave", 2.4);
    const total = this.calm ? 3 : 8;
    for (let i = 0; i < total; i += 1) {
      const mesh = new THREE.Mesh(this.starGeo, this.starMat);
      mesh.position.set(node.slot.x, PEDESTAL_HEIGHT + 0.9, node.slot.z + 0.15);
      const a = (i / total) * Math.PI * 2;
      this.scene.add(mesh);
      this.confetti.push({
        mesh,
        v: new THREE.Vector3(Math.cos(a) * 1.1, 1.8 + Math.random() * 0.8, Math.sin(a) * 0.7),
        spin: 5,
        age: 0,
        life: 0.9,
      });
    }
  }

  /** Cada tanto, la elegida y una vecina se dedican un gesto. */
  private mingle(dt: number) {
    if ((this.social -= dt) > 0) return;
    this.social = 7 + Math.random() * 5;
    for (const n of this.nodes) n.pet.partner = null;
    const near = [this.selectedIndex - 1, this.selectedIndex + 1].filter((i) => this.nodes[i]);
    const a = this.nodes[this.selectedIndex]?.pet;
    const b = this.nodes[near[Math.floor(Math.random() * near.length)]]?.pet;
    if (!a?.root.visible || !b?.root.visible) return;
    a.partner = b.position;
    b.partner = a.position;
    const roll = Math.random();
    if (roll < 0.35) [a, b].forEach((p) => p.gesture("wave", 2.2));
    else if (roll < 0.7) [a, b].forEach((p) => p.twirl(1, 1.4));
    else {
      a.sing(2.6);
      b.gesture("cheer");
    }
  }

  private listen() {
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      this.canvas.addEventListener(type, fn);
      this.cleanups.push(() => this.canvas.removeEventListener(type, fn));
    };
    on("pointerdown", (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      this.drag = { x: e.clientX, moved: 0 };
    });
    on("pointermove", (e) => {
      if (!this.drag) return;
      const dx = e.clientX - this.drag.x;
      this.drag.moved += Math.abs(dx);
      this.drag.x = e.clientX;
      this.yawGoal = THREE.MathUtils.clamp(this.yawGoal - dx * 0.006, -0.65, 0.65);
    });
    const release = (e: PointerEvent) => {
      if (this.drag && this.drag.moved < 8 && e.type === "pointerup") this.handleTap(e);
      this.drag = null;
    };
    on("pointerup", release);
    on("pointercancel", release);
  }

  private handleTap(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    const y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    for (let i = 0; i < this.nodes.length; i += 1) {
      const n = this.nodes[i];
      if (ray.ray.distanceToPoint(new THREE.Vector3(n.slot.x, PEDESTAL_HEIGHT + 0.55, n.slot.z)) < 0.78) {
        if (i !== this.selectedIndex) this.handlers.onSelect?.(i);
        else {
          this.wave(i);
          this.handlers.onResidentTap?.(i);
        }
        return;
      }
    }
  }

  private resize() {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.renderer.setPixelRatio(this.batterySaver ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private readonly loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop);
    if (this.batterySaver && this.last && now - this.last < 33) return;
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016);
    this.last = now;
    this.time += dt;

    if (!this.drag) this.yawGoal *= 1 - dt * 1.4;
    this.yaw += (this.yawGoal - this.yaw) * Math.min(1, dt * 6);
    this.camX += (this.camTargetX - this.camX) * Math.min(1, dt * 4.5);
    this.camZ += (this.camTargetZ - this.camZ) * Math.min(1, dt * 4.5);
    const dist = this.camera.aspect < 1 ? 6.6 : 5.4;
    const lookY = this.camera.aspect < 1 ? 0.55 : 0.72;
    this.camera.position.set(this.camX + Math.sin(this.yaw) * dist, 1.9, this.camZ + Math.cos(this.yaw) * dist);
    this.camera.lookAt(this.camX, lookY, this.camZ);

    this.mingle(dt);
    for (const n of this.nodes) {
      n.pet.position.x = n.slot.x;
      n.pet.position.z = n.slot.z;
      n.pet.viewYaw = this.yaw;
      n.pet.update(dt, this.time);
      n.pet.position.y = Math.max(PEDESTAL_HEIGHT, n.pet.position.y);
    }

    if (this.ring.visible) {
      (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(this.time * 3) * 0.2;
    }

    for (const d of this.decor) d.update(this.time, 0);
    for (const c of this.clouds) {
      c.position.x += dt * (this.calm ? 0.1 : 0.3);
      if (c.position.x > 13) c.position.x = -13;
    }

    for (let i = this.confetti.length - 1; i >= 0; i -= 1) {
      const p = this.confetti[i];
      p.age += dt;
      p.v.y -= 5.2 * dt;
      p.mesh.position.addScaledVector(p.v, dt);
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * 0.7 * dt;
      const k = Math.max(0.001, 1 - p.age / p.life);
      p.mesh.scale.setScalar(k);
      if (p.age >= p.life) {
        p.mesh.removeFromParent();
        this.confetti.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.frame);
    this.cleanups.forEach((fn) => fn());
    this.observer.disconnect();
    this.clearNodes();
    disposeTree(this.scene);
    this.confettiGeo.dispose();
    this.confettiMats.forEach((m) => m.dispose());
    this.starGeo.dispose();
    this.starMat.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
