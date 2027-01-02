import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { getSpecies } from "@/lib/game/species";
import { ICON_SPRITES } from "@/lib/game/sprites";
import { buildMenuIcon } from "./menu-icons";
import { buildFigure } from "./figure";
import type { PaletteId } from "@/lib/game/personality";
import { buildItem } from "./items";
import { buildCreature, figureMaterial, putHat } from "./creature";
import { buildEgg, isEggSpecies } from "./egg";
import { buildIsland, type IslandId } from "./islands";

export type SnapshotKey = `creature:${string}:${number}:${string}:${string}` | `item:${string}` | `icon:${string}` | `menu:${string}` | `island:${IslandId}`;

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
  const [kind, id, yaw, palette, hat] = key.split(":");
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
    const egg = buildEgg(id, palette as PaletteId);
    egg.rotation.set(0.12, Number(yaw) || 0, -0.12);
    holder.add(egg);
    // Orejas, cuernos y alas también entran en el retrato.
    const box = new THREE.Box3().setFromObject(egg);
    const reach = Math.max(1.95, box.max.y - box.min.y, box.max.x - box.min.x);
    const middle = (box.max.y + box.min.y) / 2;
    camera.position.set(0, middle + 0.5, reach * 2.5);
    camera.lookAt(0, middle, 0);
  } else if (kind === "creature") {
    const { anatomy } = buildCreature(id, getSpecies(id).stage, palette as PaletteId);
    if (hat) putHat(anatomy, hat);
    const { root } = anatomy.joints;
    root.rotation.y = Number(yaw) || 0;
    holder.add(root);
    // Encuadra a cada especie entera, con su cola y sus orejas.
    const box = new THREE.Box3().setFromObject(root);
    const reach = Math.max(1.5, box.max.y - box.min.y, (box.max.x - box.min.x) * 0.96);
    const center = box.getCenter(new THREE.Vector3());
    camera.position.set(center.x, center.y + reach * 0.3, reach * 2.75);
    camera.lookAt(center.x, center.y, 0);
  } else if (kind === "item") {
    const item = buildItem(id);
    item.rotation.y = -0.5;
    holder.add(item);
    const box = new THREE.Box3().setFromObject(item);
    const center = box.getCenter(new THREE.Vector3());
    const extent = box.getSize(new THREE.Vector3());
    const reach = Math.max(extent.y, extent.x, extent.z * 0.8) * 1.12;
    camera.position.set(center.x, center.y + reach * 0.75, center.z + reach * 2.45);
    camera.lookAt(center);
  } else if (kind === "menu") {
    const icon = buildMenuIcon(id);
    icon.rotation.y = -0.34;
    holder.add(icon);
    const box = new THREE.Box3().setFromObject(icon);
    const center = box.getCenter(new THREE.Vector3());
    const extent = box.getSize(new THREE.Vector3());
    const reach = Math.max(extent.y, extent.x) * 1.08;
    camera.position.set(center.x, center.y + reach * 0.55, reach * 2.5);
    camera.lookAt(center.x, center.y, 0);
  } else {
    const def = ICON_SPRITES[id];
    const figure = buildFigure(def.matrix, def.palette, { detail: 3 });
    const mesh = new THREE.Mesh(figure.geometry, figureMaterial(figure.skin));
    mesh.position.y = -figure.height / 2;
    holder.add(mesh);
    holder.rotation.y = -0.42;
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
