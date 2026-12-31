import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { getSpecies } from "@/lib/game/species";
import { getCreatureSprite, ICON_SPRITES } from "@/lib/game/sprites";
import { buildFigure } from "./figure";
import { addFace, figureMaterial } from "./creature";
import { buildEgg, isEggSpecies } from "./egg";
import { buildIsland, type IslandId } from "./islands";

export type SnapshotKey = `creature:${string}:${number}` | `icon:${string}` | `island:${IslandId}`;

const cache = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();
let studio: ReturnType<typeof createStudio> | null = null;

function createStudio() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  renderer.domElement.addEventListener("webglcontextlost", () => {
    cache.clear();
    studio = null;
  });
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight("#fff3df", 2.4);
  key.position.set(-2, 4, 5);
  scene.add(key, new THREE.HemisphereLight("#ffffff", "#c9b8ff", 0.9));
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  return { renderer, scene, camera };
}

function shoot(key: SnapshotKey): string {
  if (studio?.renderer.getContext().isContextLost()) {
    studio.renderer.dispose();
    studio = null;
  }
  studio ??= createStudio();
  const { renderer, scene, camera } = studio;
  const [kind, id, yaw] = key.split(":");
  const holder = new THREE.Group();
  let size = 176;
  if (kind === "island") {
    size = 320;
    const island = buildIsland(id as IslandId);
    island.group.position.y = -0.1;
    holder.add(island.group);
    const back = id === "playa" ? 1.32 : 1;
    camera.position.set(0, 7.5 * back, 17 * back);
    camera.lookAt(0, 0.1, 0);
  } else if (kind === "creature" && isEggSpecies(id)) {
    const egg = buildEgg(id);
    egg.rotation.set(0.12, Number(yaw) || 0, -0.12);
    holder.add(egg);
    camera.position.set(0, 0.5, 4.7);
    camera.lookAt(0, 0, 0);
  } else {
    const def = kind === "icon" ? ICON_SPRITES[id] : null;
    const creature = getCreatureSprite(id);
    const figure = def
      ? buildFigure(def.matrix, def.palette, { detail: 3 })
      : buildFigure(creature.frames[0], creature.palette, {
          detail: 3,
          beakKey: getSpecies(id).lineage === "aves" ? "A" : undefined,
        });
    const mesh = new THREE.Mesh(figure.geometry, figureMaterial(figure.skin));
    const turn = new THREE.Group();
    turn.add(mesh);
    if (!def) addFace(turn, figure);
    turn.position.y = -figure.height / 2;
    holder.add(turn);
    holder.rotation.y = def ? -0.42 : Number(yaw) || 0;
    const reach = Math.max(figure.height, 1.95);
    camera.position.set(0, reach * 0.5, reach * 2.75);
    camera.lookAt(0, 0, 0);
  }
  scene.add(holder);
  renderer.setSize(size, size, false);
  renderer.setClearColor(0, 0);
  renderer.render(scene, camera);
  const lost = renderer.getContext().isContextLost();
  const url = renderer.domElement.toDataURL("image/png");
  scene.remove(holder);
  holder.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
    }
  });
  if (lost) throw new Error("Contexto gráfico perdido");
  return url;
}

/** Retrato 3D de una criatura, un icono o una isla, uno por fotograma. */
export function getSnapshot(key: SnapshotKey): Promise<string> {
  const hit = cache.get(key);
  if (hit) return hit;
  const job = queue.then(
    () =>
      new Promise<string>((resolve, reject) => {
        window.setTimeout(() => {
          try {
            resolve(shoot(key));
          } catch (error) {
            reject(error);
          }
        }, 0);
      })
  );
  queue = job.catch(() => undefined);
  cache.set(key, job);
  job.catch(() => cache.delete(key));
  return job;
}
