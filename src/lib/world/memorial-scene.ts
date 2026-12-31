import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { MemorialEntryDTO } from "@/lib/game/types";
import { readBatterySaver } from "../graphics";
import { Creature } from "./creature";
import { buildAngelKit, buildFlowers, buildTombstone } from "./death-fx";
import { disposeTree } from "./islands";
import { gravePositions, type GraveSlot, type TributeMap } from "./memorial";

export interface MemorialHandlers {
  onSelect?: (index: number) => void;
  onSpiritTap?: () => void;
}

interface GraveNode {
  entry: MemorialEntryDTO;
  slot: GraveSlot;
  root: THREE.Group;
  flowers: ReturnType<typeof buildFlowers>;
  bloom: number;
  bloomGoal: number;
  candlesGroup: THREE.Group;
  flames: THREE.Mesh[];
  candleCount: number;
}

interface Spark {
  mesh: THREE.Mesh;
  v: THREE.Vector3;
  age: number;
  life: number;
  size: number;
}

const FIREFLIES = 28;
const STARS = 110;
const M = new THREE.Matrix4();

function buildCandle(x: number, z: number, scale: number) {
  const group = new THREE.Group();
  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.062, 0.22, 14),
    new THREE.MeshStandardMaterial({ color: "#fff5d6", roughness: 0.7 })
  );
  wax.position.y = 0.11;
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.042, 0.13, 10),
    new THREE.MeshBasicMaterial({ color: "#ffcb47" })
  );
  flame.position.y = 0.28;
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshBasicMaterial({ color: "#ffcf66", transparent: true, opacity: 0.28, depthWrite: false })
  );
  halo.position.y = 0.27;
  group.add(wax, flame, halo);
  group.position.set(x, 0.06, z);
  group.scale.setScalar(scale);
  return { group, flame };
}

/** Escena 3D interactiva del Jardín del Recuerdo. */
export class MemorialScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(34, 1, 0.2, 80);
  private readonly garden = new THREE.Group();
  private readonly ring: THREE.Mesh;
  private readonly fireflies: THREE.InstancedMesh;
  private readonly flySeeds: Array<{ base: THREE.Vector3; speed: number; phase: number }> = [];
  private readonly sparks: Spark[] = [];
  private readonly sparkGeo = new THREE.SphereGeometry(1, 8, 6);
  private readonly sparkMats = {
    pink: new THREE.MeshBasicMaterial({ color: "#ff9cc6" }),
    gold: new THREE.MeshBasicMaterial({ color: "#ffe07a" }),
    blue: new THREE.MeshBasicMaterial({ color: "#b6dbff" }),
  };
  private readonly lanternLight = new THREE.PointLight("#ffc97a", 3.5, 9, 1.5);
  private readonly spiritLight = new THREE.PointLight("#b6dbff", 1.8, 6, 1.6);
  private readonly observer: ResizeObserver;
  private readonly cleanups: Array<() => void> = [];
  private readonly batterySaver = readBatterySaver();

  private graves: GraveNode[] = [];
  private selectedIndex = 0;
  private spirit: Creature | null = null;
  private angel: ReturnType<typeof buildAngelKit> | null = null;
  private camTargetX = 0;
  private camTargetZ = -0.3;
  private camX = 0;
  private camZ = -0.3;
  private yaw = 0;
  private yawGoal = 0;
  private drag: { x: number; moved: number } | null = null;
  private frame = 0;
  private last = 0;
  private time = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly calm: boolean,
    private readonly handlers: MemorialHandlers = {}
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.batterySaver, powerPreference: "low-power" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = !this.batterySaver;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.25;
    room.dispose();
    pmrem.dispose();

    this.scene.background = new THREE.Color("#121736");
    this.scene.fog = new THREE.Fog("#171d42", 14, 34);

    const moon = new THREE.DirectionalLight("#c8d8ff", 1.6);
    moon.position.set(-4, 9, 5);
    moon.castShadow = !this.batterySaver;
    moon.shadow.mapSize.set(1024, 1024);
    Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, near: 1, far: 25 });
    const hemi = new THREE.HemisphereLight("#4e5fa8", "#1b2436", 0.9);
    this.scene.add(moon, hemi, this.garden, this.spiritLight);

    // Prado lunar redondeado
    const meadow = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 32, 2.4, 48),
      new THREE.MeshStandardMaterial({ color: "#274e42", roughness: 0.95 })
    );
    meadow.position.y = -1.2;
    meadow.receiveShadow = true;
    this.scene.add(meadow);

    // Sendero suave de piedra
    const path = new THREE.Mesh(
      new THREE.BoxGeometry(60, 0.04, 1.35),
      new THREE.MeshStandardMaterial({ color: "#4e5c75", roughness: 0.9 })
    );
    path.position.set(0, 0.005, 0.95);
    path.receiveShadow = true;
    this.scene.add(path);

    // Farol de piedra acogedor junto al sendero
    const lantern = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: "#8e9ab5", roughness: 0.85 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.72, 8), stone);
    base.position.y = 0.36;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 12),
      new THREE.MeshBasicMaterial({ color: "#ffe5a8" })
    );
    bulb.position.y = 0.82;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 6), stone);
    cap.position.y = 1.02;
    this.lanternLight.position.set(0, 0.9, 0);
    lantern.add(base, bulb, cap, this.lanternLight);
    lantern.position.set(-1.35, 0, 1.0);
    this.scene.add(lantern);

    // Estrellas del cielo
    const stars = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 6, 5),
      new THREE.MeshBasicMaterial({ color: "#fff6d6", fog: false }),
      STARS
    );
    for (let i = 0; i < STARS; i += 1) {
      const a = (i * 2.3999) % (Math.PI * 2);
      const r = 8 + ((i * 37) % 16);
      const y = 3.5 + ((i * 19) % 11);
      stars.setMatrixAt(i, M.makeTranslation(Math.cos(a) * r, y, -Math.abs(Math.sin(a) * r) - 2));
    }
    stars.instanceMatrix.needsUpdate = true;
    this.scene.add(stars);

    // Luciérnagas doradas flotando
    this.fireflies = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.032, 6, 5),
      new THREE.MeshBasicMaterial({ color: "#ffe184", fog: false }),
      FIREFLIES
    );
    this.fireflies.frustumCulled = false;
    for (let i = 0; i < FIREFLIES; i += 1) {
      this.flySeeds.push({
        base: new THREE.Vector3((((i * 73) % 100) / 100 - 0.5) * 9, 0.45 + ((i * 29) % 100) / 55, -1.8 + ((i * 41) % 100) / 28),
        speed: 0.4 + ((i * 13) % 10) * 0.06,
        phase: i * 1.7,
      });
    }
    this.scene.add(this.fireflies);

    // Aro luminoso bajo la lápida elegida
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.66, 0.78, 36).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#9ec8ff", transparent: true, opacity: 0.55, depthWrite: false })
    );
    this.ring.position.y = 0.03;
    this.ring.visible = false;
    this.scene.add(this.ring);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    this.listen();
    this.frame = requestAnimationFrame(this.loop);
  }

  setEntries(entries: MemorialEntryDTO[], tributes: TributeMap) {
    this.graves.forEach((g) => disposeTree(g.root));
    this.graves = [];
    const slots = gravePositions(entries.length);
    entries.forEach((entry, i) => {
      const slot = slots[i];
      const root = buildTombstone();
      const flowers = buildFlowers();
      const t = tributes[entry.id] ?? { flowers: 0, candles: 0 };
      const bloom = t.flowers > 0 ? 1 : 0.18;
      flowers.bloom(bloom);
      root.add(flowers.root);
      const candlesGroup = new THREE.Group();
      root.add(candlesGroup);
      root.position.set(slot.x, 0, slot.z);
      root.rotation.y = slot.yaw;
      this.garden.add(root);
      const node: GraveNode = {
        entry,
        slot,
        root,
        flowers,
        bloom,
        bloomGoal: bloom,
        candlesGroup,
        flames: [],
        candleCount: 0,
      };
      this.syncCandles(node, t.candles);
      this.graves.push(node);
    });
    if (entries.length > 0) this.select(Math.min(this.selectedIndex, entries.length - 1));
    else {
      this.clearSpirit();
      this.ring.visible = false;
      this.camTargetX = 0;
      this.camTargetZ = -0.3;
    }
  }

  private syncCandles(node: GraveNode, count: number) {
    const shown = Math.min(3, count);
    if (shown <= node.candleCount) return;
    const spots: Array<[number, number, number]> = [
      [0.54, 0.24, 1.0],
      [-0.54, 0.22, 0.88],
      [0.68, -0.05, 0.78],
    ];
    for (let i = node.candleCount; i < shown; i += 1) {
      const [x, z, s] = spots[i];
      const { group, flame } = buildCandle(x, z, s);
      node.candlesGroup.add(group);
      node.flames.push(flame);
    }
    node.candleCount = shown;
  }

  private clearSpirit() {
    if (this.spirit) {
      this.spirit.dispose();
      this.spirit = null;
      this.angel = null;
    }
  }

  select(index: number) {
    if (!this.graves[index]) return;
    this.selectedIndex = index;
    const node = this.graves[index];
    this.camTargetX = node.slot.x;
    this.camTargetZ = node.slot.z;
    this.ring.visible = true;
    this.ring.position.set(node.slot.x, 0.03, node.slot.z);

    this.clearSpirit();
    const spirit = new Creature(node.entry.speciesId, node.entry.stage, this.calm);
    spirit.soul = true;
    spirit.gravity = 0;
    spirit.glow = 0.55;
    spirit.material.transparent = true;
    spirit.material.opacity = 0.72;
    spirit.root.traverse((o) => (o.castShadow = false));
    spirit.resize(Math.min(1.15, 0.92 / Math.max(0.55, spirit.height)));
    const angel = buildAngelKit(spirit.height / spirit.root.scale.y, spirit.width);
    spirit.wear(angel.root);
    spirit.position.set(node.slot.x, 0.98, node.slot.z - 0.12);
    this.scene.add(spirit.root);
    this.spirit = spirit;
    this.angel = angel;
  }

  leaveFlowers(index: number) {
    const node = this.graves[index];
    if (!node) return;
    node.bloom = 0.05;
    node.bloomGoal = 1;
    this.burst(new THREE.Vector3(node.slot.x, 0.45, node.slot.z + 0.3), "pink", 12);
    if (index === this.selectedIndex && this.spirit) this.spirit.cheer(1);
  }

  lightCandle(index: number, totalCandles: number) {
    const node = this.graves[index];
    if (!node) return;
    this.syncCandles(node, totalCandles);
    this.burst(new THREE.Vector3(node.slot.x + 0.52, 0.45, node.slot.z + 0.25), "gold", 14);
    if (index === this.selectedIndex && this.spirit) this.spirit.gesture("wave", 2.2);
  }

  greetSpirit() {
    if (!this.spirit) return;
    this.spirit.cheer(1);
    this.burst(this.spirit.position.clone().add(new THREE.Vector3(0, 0.5, 0)), "blue", 10);
  }

  private burst(at: THREE.Vector3, color: keyof typeof this.sparkMats, count: number) {
    if (this.sparks.length > (this.batterySaver ? 30 : 80)) return;
    const total = this.calm ? Math.min(4, count) : count;
    for (let i = 0; i < total; i += 1) {
      const mesh = new THREE.Mesh(this.sparkGeo, this.sparkMats[color]);
      mesh.position.copy(at);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.5 + Math.random() * 1.1;
      const size = 0.04 + Math.random() * 0.04;
      mesh.scale.setScalar(size);
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        v: new THREE.Vector3(Math.cos(a) * spd, 1.1 + Math.random() * 1.1, Math.sin(a) * spd),
        age: 0,
        life: 0.9 + Math.random() * 0.6,
        size,
      });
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
      if (this.drag && this.drag.moved < 8 && e.type === "pointerup") {
        this.handleTap(e);
      }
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

    if (this.spirit) {
      const center = this.spirit.position.clone().add(new THREE.Vector3(0, 0.35, 0));
      if (ray.ray.distanceToPoint(center) < 0.72) {
        this.greetSpirit();
        this.handlers.onSpiritTap?.();
        return;
      }
    }
    for (let i = 0; i < this.graves.length; i += 1) {
      const g = this.graves[i];
      if (ray.ray.distanceToPoint(new THREE.Vector3(g.slot.x, 0.45, g.slot.z)) < 0.72) {
        if (i !== this.selectedIndex) this.handlers.onSelect?.(i);
        else {
          this.greetSpirit();
          this.handlers.onSpiritTap?.();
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

    // Cámara suave hacia la lápida seleccionada
    if (!this.drag) this.yawGoal *= 1 - dt * 1.4;
    this.yaw += (this.yawGoal - this.yaw) * Math.min(1, dt * 6);
    this.camX += (this.camTargetX - this.camX) * Math.min(1, dt * 4.5);
    this.camZ += (this.camTargetZ - this.camZ) * Math.min(1, dt * 4.5);
    const dist = this.camera.aspect < 1 ? 6.6 : 5.3;
    const lookY = this.camera.aspect < 1 ? 0.55 : 0.75;
    this.camera.position.set(this.camX + Math.sin(this.yaw) * dist, 1.95, this.camZ + Math.cos(this.yaw) * dist);
    this.camera.lookAt(this.camX, lookY, this.camZ);

    // Flores y velas
    for (const g of this.graves) {
      if (Math.abs(g.bloomGoal - g.bloom) > 0.005) {
        g.bloom += Math.sign(g.bloomGoal - g.bloom) * Math.min(Math.abs(g.bloomGoal - g.bloom), dt * 0.9);
        g.flowers.bloom(g.bloom);
      }
      g.flames.forEach((f, idx) => {
        const flicker = 0.88 + Math.sin(this.time * 12 + idx * 2.1) * 0.14;
        f.scale.set(1, flicker, 1);
      });
    }

    // Aro respirando
    if (this.ring.visible) {
      const mat = this.ring.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.38 + Math.sin(this.time * 2.6) * 0.16;
    }

    // Espíritu ángel
    if (this.spirit && this.angel) {
      const node = this.graves[this.selectedIndex];
      if (node) {
        this.spirit.position.set(node.slot.x, 1.0 + Math.sin(this.time * 2.1) * 0.12, node.slot.z - 0.12);
        this.spiritLight.position.set(node.slot.x, 1.4, node.slot.z + 0.4);
      }
      this.spirit.viewYaw = this.yaw;
      this.spirit.update(dt, this.time);
      this.angel.update(this.time, 0.78);
    }

    // Luciérnagas
    this.flySeeds.forEach((f, i) => {
      const t = this.time * f.speed + f.phase;
      const x = this.camX + f.base.x + Math.sin(t) * 0.55;
      const y = f.base.y + Math.sin(t * 1.4) * 0.25;
      const z = f.base.z + Math.cos(t * 0.8) * 0.45;
      const s = 0.75 + Math.sin(t * 2.8) * 0.35;
      M.makeScale(s, s, s).setPosition(x, y, z);
      this.fireflies.setMatrixAt(i, M);
    });
    this.fireflies.instanceMatrix.needsUpdate = true;
    this.lanternLight.intensity = 3.2 + Math.sin(this.time * 4.5) * 0.35;

    // Partículas de tributo
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const p = this.sparks[i];
      p.age += dt;
      p.v.y -= 1.4 * dt;
      p.mesh.position.addScaledVector(p.v, dt);
      const k = Math.max(0.001, 1 - p.age / p.life);
      p.mesh.scale.setScalar(p.size * k);
      if (p.age >= p.life) {
        p.mesh.removeFromParent();
        this.sparks.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.frame);
    this.cleanups.forEach((fn) => fn());
    this.observer.disconnect();
    this.clearSpirit();
    disposeTree(this.scene);
    this.sparkGeo.dispose();
    Object.values(this.sparkMats).forEach((m) => m.dispose());
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
