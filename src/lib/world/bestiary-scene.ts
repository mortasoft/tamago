import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { PaletteId } from "@/lib/game/personality";
import type { Stage } from "@/lib/game/types";
import { readBatterySaver } from "../graphics";
import { Creature } from "./creature";
import { EggModel } from "./egg";
import { disposeTree } from "./islands";

/** Visor giratorio 3D tipo Pokédex para el Bestiario. */
export class BestiaryScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.2, 40);
  private readonly plinth: THREE.Mesh;
  private readonly ring: THREE.Mesh;
  private readonly observer: ResizeObserver;
  private readonly cleanups: Array<() => void> = [];
  private readonly batterySaver = readBatterySaver();

  private pet: Creature | null = null;
  private egg: EggModel | null = null;
  private unlocked = true;
  private yaw = 0.3;
  private yawGoal = 0.3;
  private drag: { x: number; moved: number } | null = null;
  private frame = 0;
  private last = 0;
  private time = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly calm: boolean
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.batterySaver, alpha: true, powerPreference: "low-power" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = !this.batterySaver;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.5;
    room.dispose();
    pmrem.dispose();

    const sun = new THREE.DirectionalLight("#fff7e8", 2.4);
    sun.position.set(-3, 6, 5);
    sun.castShadow = !this.batterySaver;
    const fill = new THREE.HemisphereLight("#d8e8ff", "#b8a898", 1.1);
    const rim = new THREE.DirectionalLight("#9ec8ff", 0.9);
    rim.position.set(3, 3, -4);
    this.scene.add(sun, fill, rim);

    this.plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.94, 0.22, 36),
      new THREE.MeshStandardMaterial({ color: "#fff8ee", roughness: 0.65 })
    );
    this.plinth.position.y = -0.11;
    this.plinth.receiveShadow = true;
    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.038, 10, 40).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: "#f5b400", roughness: 0.35 })
    );
    this.ring.position.y = 0;
    this.scene.add(this.plinth, this.ring);

    this.camera.position.set(0, 1.35, 3.8);
    this.camera.lookAt(0, 0.55, 0);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    this.listen();
    this.frame = requestAnimationFrame(this.loop);
  }

  show(speciesId: string, stage: Stage, palette: PaletteId, unlocked: boolean) {
    this.clearModel();
    this.unlocked = unlocked;
    const ringMat = this.ring.material as THREE.MeshStandardMaterial;
    const plinthMat = this.plinth.material as THREE.MeshStandardMaterial;
    ringMat.color.set(unlocked ? "#f5b400" : "#5e6785");
    plinthMat.color.set(unlocked ? "#fff8ee" : "#cfd5e6");

    if (stage === "egg") {
      const egg = new EggModel(speciesId, this.calm, palette);
      egg.progress = 35;
      egg.root.scale.setScalar(0.72);
      this.scene.add(egg.root);
      this.egg = egg;
      return;
    }

    const pet = new Creature(speciesId, stage, this.calm, {}, palette);
    pet.roam = 0;
    pet.mood = "happy";
    pet.gravity = 11;
    pet.resize(Math.min(1.2, 1.05 / Math.max(0.55, pet.height)));
    if (!unlocked) {
      const silhouette = new THREE.MeshStandardMaterial({
        color: "#151a2e",
        roughness: 0.96,
        metalness: 0,
        side: THREE.DoubleSide,
      });
      pet.frozen = true;
      // Velos y luces también cuentan: sin ellos la silueta perdería las alas.
      const { veil, gel, glow } = pet.material.userData;
      const body: unknown[] = [pet.material, veil, gel, glow].filter(Boolean);
      pet.root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        if (body.includes(o.material)) {
          o.material = silhouette;
        } else {
          o.visible = false;
        }
      });
    }
    this.scene.add(pet.root);
    this.pet = pet;
  }

  celebrate() {
    if (this.pet && this.unlocked) this.pet.cheer(1);
    else if (this.egg) this.egg.shaking = 0.7;
  }

  private clearModel() {
    if (this.pet) {
      this.pet.dispose();
      this.pet = null;
    }
    if (this.egg) {
      disposeTree(this.egg.root);
      this.egg = null;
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
      this.yawGoal += dx * 0.015;
    });
    const release = (e: PointerEvent) => {
      if (this.drag && this.drag.moved < 8 && e.type === "pointerup") {
        this.celebrate();
      }
      this.drag = null;
    };
    on("pointerup", release);
    on("pointercancel", release);
  }

  private resize() {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.renderer.setPixelRatio(this.batterySaver ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // En un visor estrecho se aleja para que no se corten las alas.
    this.camera.position.set(0, 1.35, 3.8 * Math.max(1, 1 / this.camera.aspect));
    this.camera.lookAt(0, 0.55, 0);
    this.camera.updateProjectionMatrix();
  }

  private readonly loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop);
    if (this.batterySaver && this.last && now - this.last < 33) return;
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016);
    this.last = now;
    this.time += dt;

    if (!this.drag && !this.calm) this.yawGoal += dt * 0.45;
    this.yaw += (this.yawGoal - this.yaw) * Math.min(1, dt * 8);

    if (this.pet) {
      if (this.unlocked) {
        this.pet.viewYaw = this.yaw;
        this.pet.update(dt, this.time);
      } else {
        this.pet.root.rotation.y = this.yaw;
      }
    }
    if (this.egg) {
      this.egg.root.rotation.y = this.yaw;
      this.egg.update(dt, this.time);
    }
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.frame);
    this.cleanups.forEach((fn) => fn());
    this.observer.disconnect();
    this.clearModel();
    disposeTree(this.scene);
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
