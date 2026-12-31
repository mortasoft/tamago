import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { PaletteId } from "@/lib/game/personality";
import type { MiniGameType, Stage } from "@/lib/game/types";
import { readBatterySaver } from "../../graphics";
import { Creature } from "../creature";
import type { IslandId } from "../island-list";
import { buildIsland, disposeTree, type Island } from "../islands";
import { buildSmall } from "../items";
import { ball, cone, cyl, Kit } from "../kit";
import { ISLAND_GAMES } from "./goals";
import {
  createGame,
  DirectionGame,
  HOLES,
  RPS_SLOTS,
  type FishingGame,
  type GameEvent,
  type GameInput,
  type IslandGame,
  type SledGame,
} from "./logic";

export interface GameHandlers {
  onTick: (score: number, left: number, statusText: string, banner: string | null) => void;
  onEvent: (kind: GameEvent["kind"]) => void;
  onDone: (score: number) => void;
}

/** Encuadre: punto que se mira y tamaño que debe caber siempre en pantalla. */
const VIEWS: Record<MiniGameType, { at: [number, number, number]; from: [number, number, number]; width: number; height: number }> = {
  fruta: { at: [0, 2, 0], from: [0, 0.16, 1], width: 5.6, height: 5.4 },
  pesca: { at: [0, 0.8, 1.2], from: [0.75, 0.42, 1], width: 5, height: 4.2 },
  setas: { at: [0, 0.35, 0.5], from: [0, 0.8, 1], width: 5, height: 4.4 },
  trineo: { at: [0, 0.6, -2.4], from: [0, 0.46, 1], width: 5, height: 5 },
  luna: { at: [1.2, 1.35, 0], from: [0, 0.12, 1], width: 5.6, height: 4.6 },
  catch: { at: [0, 2, 0], from: [0, 0.16, 1], width: 5.6, height: 5.4 },
  direction: { at: [0, 1.05, 0.2], from: [0, 0.22, 1], width: 5.2, height: 4.2 },
  rps: { at: [0, 0.95, 0.85], from: [0, 0.38, 1], width: 5.2, height: 4.2 },
};
const MOON_RADIUS = 14;
const UP = new THREE.Vector3(0, 1, 0);

/** Escena de un juego de isla. Copia la posición de cada cosa desde las reglas. */
export class GameScene {
  readonly game: IslandGame;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 90);
  private readonly pet: Creature;
  private readonly island: Island | null = null;
  private readonly moving: Array<(dt: number, speed: number) => void> = [];
  private readonly meshes = new Map<number, THREE.Mesh>();
  private readonly models = new Map<string, THREE.Mesh>();
  private readonly pops: Array<{ mesh: THREE.Mesh; age: number }> = [];
  private readonly observer: ResizeObserver;
  private readonly line: THREE.Line | null = null;
  private frame = 0;
  private last = 0;
  private clock = 0;
  private started = false;
  private over = false;
  private stumble = 0;
  private readonly batterySaver = readBatterySaver();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly id: MiniGameType,
    island: IslandId,
    pet: { speciesId: string; stage: Stage; palette: PaletteId; hat: string | null },
    calm: boolean,
    private readonly handlers: GameHandlers
  ) {
    this.game = createGame(id);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.batterySaver, powerPreference: "low-power" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = !this.batterySaver;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.45;
    room.dispose();
    pmrem.dispose();

    const islandId = ISLAND_GAMES.find((g) => g.id === id)?.island ?? island;
    const built = buildIsland(islandId);
    const sky = built.sky.day;
    this.scene.background = new THREE.Color(sky.mid);
    this.scene.fog = new THREE.Fog(id === "trineo" ? sky.low : sky.mid, 16, 32);
    if (id === "trineo") this.scene.background = new THREE.Color(sky.low);

    const sun = new THREE.DirectionalLight("#fff3dc", 2.5);
    sun.position.set(-4, 8, 5);
    sun.castShadow = !this.batterySaver;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 24 });
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun, new THREE.HemisphereLight(sky.low, "#8a7a9a", 1.1));

    if (id === "trineo") {
      disposeTree(built.group);
      this.buildSlope();
    } else if (id === "luna") {
      disposeTree(built.group);
      this.buildMoon();
    } else {
      this.island = built;
      this.scene.add(built.group);
      if (id === "setas") this.buildHoles();
    }

    this.pet = new Creature(pet.speciesId, pet.stage, calm, {}, pet.palette);
    this.pet.setHat(pet.hat);
    // Todas ocupan un sitio parecido: un bebé y un adulto juegan igual.
    this.pet.resize(1.15 / this.pet.height);
    this.pet.gravity = 11;
    this.pet.mood = "happy";
    this.scene.add(this.pet.root);
    if (id === "trineo") this.pet.wear(this.sled());
    if (id === "pesca") {
      this.line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineBasicMaterial({ color: "#ffffff" })
      );
      this.line.frustumCulled = false;
      const kit = new Kit();
      kit.add(cyl(0.018, 0.035, 1.7, 8), "#9a5f34", { p: [0.45, 1.05, 0.75], r: [0.75, 0, 0], top: "#e8b872" });
      this.scene.add(this.line, kit.build());
    }

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    this.frame = requestAnimationFrame(this.loop);
  }

  start() {
    this.started = true;
  }

  input(input: GameInput) {
    if (!this.started || this.over) return;
    this.game.input(input);
  }

  /** Convierte un toque en la jugada que toca en cada juego. */
  press(clientX: number, clientY: number, first: boolean) {
    const box = this.canvas.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * 2 - 1;
    const y = 1 - ((clientY - box.top) / box.height) * 2;
    if (this.id === "fruta" || this.id === "catch") {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
      const at = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.3), new THREE.Vector3());
      if (at) this.input({ kind: "aim", x: THREE.MathUtils.clamp(at.x / 2.1, -1, 1) });
      return;
    }
    if (!first) return;
    if (this.id === "trineo" || this.id === "direction") return this.input({ kind: "step", dir: x < 0 ? -1 : 1 });
    if (this.id === "rps") {
      let best = -1;
      let near = 0.52;
      RPS_SLOTS.forEach((sx, i) => {
        const p = new THREE.Vector3(sx, 0.9, 1.65).project(this.camera);
        const d = Math.hypot((p.x - x) * this.camera.aspect, p.y - y);
        if (d < near) {
          near = d;
          best = i;
        }
      });
      if (best >= 0) this.input({ kind: "choice", index: best as 0 | 1 | 2 });
      return;
    }
    if (this.id !== "setas") return this.input({ kind: "tap" });
    let best = -1;
    let near = 0.42;
    HOLES.forEach(([hx, hz], i) => {
      const p = new THREE.Vector3(hx, 0.4, hz).project(this.camera);
      const d = Math.hypot((p.x - x) * this.camera.aspect, p.y - y);
      if (d < near) {
        near = d;
        best = i;
      }
    });
    if (best >= 0) this.input({ kind: "hole", index: best });
  }

  private buildHoles() {
    const kit = new Kit();
    for (const [x, z] of HOLES) kit.add(cyl(0.5, 0.56, 0.07, 28), "#6b4a34", { p: [x, 0.02, z], top: "#8a6246" }).add(cyl(0.4, 0.4, 0.075, 28), "#35211a", { p: [x, 0.024, z] });
    this.scene.add(kit.build());
  }

  private buildSlope() {
    const snow = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#f4f8ff", roughness: 0.9 }));
    snow.position.z = -18;
    snow.receiveShadow = true;
    this.scene.add(snow);
    const tracks = new Kit();
    [-1.95, -0.65, 0.65, 1.95].forEach((x) => tracks.add(new THREE.BoxGeometry(0.05, 0.012, 50), "#c9dcf5", { p: [x, 0.004, -20] }));
    this.scene.add(tracks.build());
    // Los árboles de los lados pasan de largo y vuelven al fondo.
    const pine = this.model("pino");
    for (let i = 0; i < 18; i += 1) {
      const tree = new THREE.Mesh(pine.geometry, pine.material);
      const side = i % 2 ? 1 : -1;
      tree.position.set(side * (2.9 + ((i * 7) % 10) / 4), 0, 3 - i * 1.7);
      tree.scale.setScalar(1.1 + ((i * 3) % 5) * 0.16);
      tree.castShadow = true;
      this.scene.add(tree);
      this.moving.push((dt, speed) => {
        tree.position.z += speed * dt;
        if (tree.position.z > 5) tree.position.z -= 18 * 1.7;
      });
    }
  }

  private buildMoon() {
    const kit = new Kit();
    kit.add(ball(MOON_RADIUS, 96, 64), "#8f86c9", { top: "#cfc6f2" });
    for (let i = 0; i < 70; i += 1) {
      // Cráteres solo en la franja que se ve al rodar.
      const a = (i / 70) * Math.PI * 2;
      const tilt = Math.sin(i * 5.3) * 0.22;
      const dir = new THREE.Vector3(Math.sin(a) * Math.cos(tilt), Math.cos(a) * Math.cos(tilt), Math.sin(tilt));
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir));
      const at = dir.clone().multiplyScalar(MOON_RADIUS + 0.005);
      const r = 0.2 + ((i * 7) % 6) * 0.06;
      kit.add(new THREE.TorusGeometry(r, 0.05, 8, 24).rotateX(Math.PI / 2), "#b6acdf", { p: [at.x, at.y, at.z], r: [e.x, e.y, e.z] });
      kit.add(cyl(r * 0.92, r * 0.92, 0.02, 24), "#7a70b8", { p: [at.x, at.y, at.z], r: [e.x, e.y, e.z] });
    }
    const moon = kit.build();
    moon.position.y = -MOON_RADIUS;
    moon.castShadow = false;
    this.scene.add(moon);
    this.moving.push((dt, speed) => (moon.rotation.z += (speed / MOON_RADIUS) * dt));
    const stars = new THREE.InstancedMesh(ball(0.04, 6, 5), new THREE.MeshBasicMaterial({ color: "#fff4c9", fog: false }), 70);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 70; i += 1) stars.setMatrixAt(i, m.makeTranslation(-11 + ((i * 37) % 220) / 10, ((i * 53) % 90) / 10 - 0.5, -8));
    this.scene.add(stars);
    const planet = new Kit().add(ball(1, 32, 24), "#3f7fe0", { top: "#9fe0ff" }).add(new THREE.TorusGeometry(1.5, 0.07, 8, 48), "#ffd98a", { r: [1.25, 0.25, 0] }).build();
    planet.position.set(3.4, 4.1, -7.5);
    (planet.material as THREE.Material as THREE.MeshStandardMaterial).fog = false;
    this.scene.add(planet);
  }

  private sled() {
    const mesh = this.model("trineo").clone();
    mesh.scale.setScalar(1.15 / this.pet.root.scale.x);
    mesh.position.y = -0.28 / this.pet.root.scale.x;
    return mesh;
  }

  private model(id: string) {
    let mesh = this.models.get(id);
    if (!mesh) {
      mesh = buildSmall(id);
      this.models.set(id, mesh);
    }
    return mesh;
  }

  private place(node: THREE.Object3D, x: number, y: number, z: number) {
    if (this.id !== "luna") {
      node.position.set(x, y, z);
      return;
    }
    // En la Luna el suelo es redondo.
    const a = x / MOON_RADIUS;
    const r = MOON_RADIUS + y;
    node.position.set(Math.sin(a) * r, Math.cos(a) * r - MOON_RADIUS, z);
    node.rotation.z = -a;
  }

  private react(event: GameEvent) {
    this.handlers.onEvent(event.kind);
    if (event.kind === "bite" || event.kind === "jump") return;
    const good = event.kind === "good";
    if (good && this.id !== "luna" && this.id !== "trineo") this.pet.cheer(1);
    if (!good && this.id === "rps") this.pet.cheer(0.7);
    if (!good && this.id !== "rps") this.stumble = 0.5;
    const spark = this.model(good ? "estrella" : "piedra");
    for (let i = 0; i < 6; i += 1) {
      const mesh = new THREE.Mesh(spark.geometry, spark.material);
      this.place(mesh, event.x, event.y + 0.3, event.z);
      mesh.userData.v = new THREE.Vector3(Math.cos(i * 1.05) * 1.7, 1.6 + Math.sin(i * 1.05) * 1.4, 0.4);
      mesh.scale.setScalar(0.15);
      this.scene.add(mesh);
      this.pops.push({ mesh, age: 0 });
    }
  }

  private readonly loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop);
    if (this.batterySaver && this.last && now - this.last < 33) return;
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0);
    this.last = now;
    this.clock += dt;
    const { game } = this;
    if (this.started && !this.over) {
      game.update(dt);
      game.events.forEach((e) => this.react(e));
      game.events = [];
      this.handlers.onTick(game.score, game.left, game.statusText, game.banner);
      if (game.done) {
        this.over = true;
        this.handlers.onDone(game.score);
      }
    }
    const running = this.started && !this.over;
    this.syncThings();

    const speed = this.id === "trineo" ? (game as SledGame).speed : 3.6;
    if (running) this.moving.forEach((move) => move(dt, speed));
    this.stumble = Math.max(0, this.stumble - dt);
    this.posePet(dt, running);
    this.island?.update(this.clock, dt, 0, 0);
    if (this.line) {
      const f = game as FishingGame;
      const pos = this.line.geometry.getAttribute("position") as THREE.BufferAttribute;
      pos.setXYZ(0, 0.45, 1.67, 1.33);
      pos.setXYZ(1, f.float.x, f.float.y + 0.42, f.float.z);
      pos.needsUpdate = true;
    }
    for (const p of [...this.pops]) {
      p.age += dt;
      const v = p.mesh.userData.v as THREE.Vector3;
      v.y -= 7 * dt;
      p.mesh.position.addScaledVector(v, dt);
      p.mesh.rotation.y += dt * 7;
      p.mesh.scale.setScalar(Math.max(0.001, 0.15 * (1 - p.age / 0.7)));
      if (p.age > 0.7) {
        p.mesh.removeFromParent();
        this.pops.splice(this.pops.indexOf(p), 1);
      }
    }
    this.renderer.render(this.scene, this.camera);
  };

  private posePet(dt: number, running: boolean) {
    const { pet, game } = this;
    const before = pet.position.x;
    if (this.id === "fruta" || this.id === "catch") {
      const vx = running ? (game.pet.x - before) / Math.max(dt, 0.001) : 0;
      pet.drive(Math.min(1, Math.abs(vx) / 2.4), Math.abs(vx) > 0.25 ? Math.sign(vx) * 1.05 : 0);
      pet.position.x = game.pet.x;
      pet.position.z = 0.3;
    } else if (this.id === "direction") {
      const d = game as DirectionGame;
      const facing = d.state === "reveal" ? d.petDir * 1.25 : 0;
      pet.drive(0, facing);
      pet.position.set(0, pet.position.y, 0.15);
    } else if (this.id === "rps") {
      pet.drive(0, 0);
      pet.position.set(0, pet.position.y, -0.35);
    } else if (this.id === "pesca") {
      pet.drive(0, 0.1);
      pet.position.set(0, pet.position.y, 0.35);
    } else if (this.id === "setas") {
      pet.drive(0, 0);
      pet.position.set(0, pet.position.y, -1);
    } else if (this.id === "trineo") {
      pet.drive(0, Math.PI);
      pet.position.set(game.pet.x, 0, 0);
    } else {
      pet.position.y = game.pet.y;
      pet.drive(running && game.pet.y === 0 ? 1 : 0, Math.PI / 2);
    }
    pet.update(dt, this.clock);
    if (this.id === "trineo") {
      pet.position.y = 0.28;
      pet.root.rotation.z = (game.pet.x - before) * -2.5;
    }
    if (this.id === "luna") pet.position.set(0, game.pet.y, 0);
    if (this.stumble > 0) pet.root.rotation.z = Math.sin(this.stumble * 34) * 0.2 * this.stumble * 2;
    else if (this.id !== "trineo") pet.root.rotation.z = 0;
  }

  private syncThings() {
    const alive = new Set<number>();
    for (const t of this.game.things) {
      alive.add(t.id);
      let mesh = this.meshes.get(t.id);
      if (!mesh) {
        const shared = this.model(t.model);
        mesh = new THREE.Mesh(shared.geometry, shared.material);
        mesh.castShadow = true;
        mesh.scale.setScalar(t.size);
        this.scene.add(mesh);
        this.meshes.set(t.id, mesh);
      }
      this.place(mesh, t.x, t.y, t.z);
      if (this.id === "fruta") mesh.rotation.set(0.25, this.clock * 1.6 + t.id, Math.sin(this.clock * 2 + t.id) * 0.25);
      if (this.id === "catch" && t.model === "caca") mesh.rotation.set(0.15, this.clock * 2.5 + t.id, Math.sin(this.clock * 2 + t.id) * 0.2);
      if (t.model === "estrella") mesh.rotation.y = this.clock * 2.4 + t.id;
      if (t.model === "flecha") {
        mesh.rotation.y = t.x < 0 ? Math.PI : 0;
        mesh.position.x += Math.sin(this.clock * 4 + t.id) * 0.08 * (t.x < 0 ? -1 : 1);
      }
      if (this.id === "rps") {
        mesh.position.y += Math.sin(this.clock * 3 + t.id) * 0.07;
        mesh.rotation.y = Math.sin(this.clock * 1.1 + t.id) * 0.45;
      }
      if (t.model === "pez") mesh.rotation.z = -Math.PI / 2 + Math.sin(this.clock * 24) * 0.2;
      if (this.id === "setas") mesh.visible = t.y > -0.75;
    }
    for (const [id, mesh] of this.meshes)
      if (!alive.has(id)) {
        mesh.removeFromParent();
        this.meshes.delete(id);
      }
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this.batterySaver ? 1 : Math.min(2, window.devicePixelRatio));
    this.renderer.setSize(w, h, false);
    const view = VIEWS[this.id];
    this.camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const distance = Math.max(view.height / 2 / half, view.width / 2 / half / this.camera.aspect);
    this.camera.position.set(...view.from).normalize().multiplyScalar(distance).add(new THREE.Vector3(...view.at));
    this.camera.lookAt(...view.at);
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.pet.dispose();
    this.models.forEach((m) => disposeTree(m));
    disposeTree(this.scene);
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
