import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { PaletteId } from "@/lib/game/personality";
import { getSpecies } from "@/lib/game/species";
import type { TrickId } from "@/lib/game/tricks";
import { readBatterySaver } from "../graphics";
import { Creature } from "./creature";
import { buildIsland, disposeTree, type IslandId } from "./islands";
import { buildSmall } from "./items";

export interface DuelSceneOptions {
  island: IslandId;
  playerSpeciesId: string;
  playerPalette: PaletteId;
  playerHat: string | null;
  rivalSpeciesId: string;
  rivalPalette: PaletteId;
  rivalHat: string | null;
}



/** Escenario 3D compacto para el duelo amistoso de trucos (Simón dice). */
export class DuelScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(34, 1, 0.2, 60);
  private readonly player: Creature;
  private readonly rival: Creature;
  private readonly chest: THREE.Mesh;
  private readonly observer: ResizeObserver;
  private readonly batterySaver = readBatterySaver();
  private readonly calm =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private frame = 0;
  private last = 0;
  private time = 0;
  private disposed = false;

  constructor(private readonly canvas: HTMLCanvasElement, opts: DuelSceneOptions) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.batterySaver,
      alpha: true,
      powerPreference: this.batterySaver ? "low-power" : "default",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.batterySaver ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.45;
    pmrem.dispose();

    const sun = new THREE.DirectionalLight("#fff3dc", 2.8);
    sun.position.set(-3, 7, 5);
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight("#d8efff", "#9ab690", 1.1));

    const island = buildIsland(opts.island);
    this.scene.add(island.group);

    this.player = new Creature(
      opts.playerSpeciesId,
      getSpecies(opts.playerSpeciesId).stage,
      this.calm,
      {},
      opts.playerPalette
    );
    this.player.setHat(opts.playerHat);
    this.player.home.set(-1.15, 0, 0.35);
    this.player.position.set(-1.15, 0, 0.35);
    this.player.roam = 0;
    this.player.partner = { x: 1.15, z: 0.35 };
    this.player.resize(0.95);
    this.scene.add(this.player.root);

    this.rival = new Creature(
      opts.rivalSpeciesId,
      getSpecies(opts.rivalSpeciesId).stage,
      this.calm,
      {},
      opts.rivalPalette
    );
    this.rival.setHat(opts.rivalHat);
    this.rival.home.set(1.15, 0, 0.35);
    this.rival.position.set(1.15, 0, 0.35);
    this.rival.roam = 0;
    this.rival.partner = { x: -1.15, z: 0.35 };
    this.rival.resize(0.95);
    this.scene.add(this.rival.root);

    this.chest = buildSmall("cofre");
    this.chest.position.set(0, 0, -0.55);
    this.chest.scale.setScalar(0.75);
    this.scene.add(this.chest);

    this.camera.position.set(0, 2.2, 6.2);
    this.camera.lookAt(0, 0.72, 0);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.loop);
  }

  private resize() {
    const w = this.canvas.clientWidth || 320;
    const h = this.canvas.clientHeight || 220;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  perform(who: "player" | "rival", trick: TrickId) {
    const target = who === "player" ? this.player : this.rival;
    if (trick === "saludar") {
      target.gesture("wave", 0.9);
    } else if (trick === "girar") {
      target.gesture("cheer", 0.9);
      target.jump(4.2);
      target.root.rotation.y += Math.PI * 2;
    } else {
      target.gesture("look", 0.9);
      target.jump(2.4);
    }
  }

  celebrate(winner: "player" | "rival") {
    const target = winner === "player" ? this.player : this.rival;
    target.gesture("cheer", 2.2);
    target.jump(5.4);
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    this.player.update(dt, this.time);
    this.rival.update(dt, this.time);
    this.chest.rotation.y = Math.sin(this.time * 1.4) * 0.08;
    this.renderer.render(this.scene, this.camera);
    this.frame = requestAnimationFrame(this.loop);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.player.dispose();
    this.rival.dispose();
    disposeTree(this.scene);
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
