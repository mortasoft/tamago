import * as THREE from "three";
import type { Season, Weather } from "@/lib/game/calendar";
import type { IslandId } from "./island-list";

const RAINBOW = ["#ff5d6c", "#ff9f43", "#ffd93b", "#5fd77a", "#4db8ff", "#9a7bff"];

/** Partículas y luces del tiempo que hace en la isla. */
export class WeatherFx {
  readonly root = new THREE.Group();
  /** Cuánto se nubla el cielo, de 0 a 1. */
  readonly gloom: number;
  private readonly steps: Array<(time: number, night: number) => void> = [];

  constructor(weather: Weather, season: Season, island: IslandId, calm: boolean) {
    this.gloom = { sol: 0, nubes: 0.45, lluvia: 0.75, nevada: 0.35, niebla: 0.5, arcoiris: 0.1, aurora: 0, estrellas: 0 }[weather];
    const n = calm ? 0.3 : 1;
    if (weather === "lluvia") {
      this.fall(Math.round(150 * n), new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), "#d3ecff", { speed: 7.5, sway: 0, opacity: 0.65 });
      this.puddles(calm);
    }
    // La isla de nieve ya tiene sus propios copos.
    if (weather === "nevada") this.fall(Math.round((island === "nieve" ? 110 : 80) * n), new THREE.SphereGeometry(0.035, 8, 6), "#ffffff", { speed: 0.8, sway: 0.4, opacity: 0.95 });
    if (weather === "niebla") this.fog();
    if (weather === "arcoiris") this.rainbow();
    if (weather === "aurora") this.aurora();
    if (weather === "estrellas") this.meteors(calm);
    const green = island === "pradera" || island === "bosque";
    if (green && weather !== "lluvia" && weather !== "nevada") {
      const petal = () => new THREE.SphereGeometry(0.055, 8, 6).scale(1, 0.25, 0.65);
      if (season === "primavera") this.fall(Math.round(26 * n), petal(), "#ffb3d1", { speed: 0.55, sway: 0.7, opacity: 1, spin: true });
      if (season === "otono") this.fall(Math.round(30 * n), petal().scale(1.35, 1.35, 1.35), "#e8842e", { speed: 0.7, sway: 0.8, opacity: 1, spin: true });
    }
  }

  private fall(count: number, geometry: THREE.BufferGeometry, color: string, o: { speed: number; sway: number; opacity: number; spin?: boolean }) {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: o.opacity < 1, opacity: o.opacity }), count);
    mesh.frustumCulled = false;
    this.root.add(mesh);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3(1, 1, 1);
    this.steps.push((time) => {
      for (let i = 0; i < count; i += 1) {
        const a = i * 2.39996;
        const r = Math.sqrt((i + 0.5) / count) * 3;
        const y = 5.4 - ((time * o.speed * (0.8 + (i % 5) * 0.1) + i * 1.37) % 5.6);
        p.set(Math.cos(a) * r + Math.sin(time * 0.8 + i) * o.sway, y, Math.sin(a) * r + Math.cos(time * 0.6 + i) * o.sway * 0.6);
        if (o.spin) q.setFromEuler(e.set(time * 1.3 + i, i, time + i * 2));
        mesh.setMatrixAt(i, m.compose(p, q, s));
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  private puddles(calm: boolean) {
    const count = calm ? 5 : 14;
    const mesh = new THREE.InstancedMesh(new THREE.TorusGeometry(0.12, 0.008, 4, 22).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#e6f6ff", transparent: true, opacity: 0.6 }), count);
    mesh.frustumCulled = false;
    this.root.add(mesh);
    const m = new THREE.Matrix4();
    this.steps.push((time) => {
      for (let i = 0; i < count; i += 1) {
        const t = time * 1.4 + i * 0.37;
        const k = t % 1;
        const a = Math.floor(t) * 1.9 + i * 2.4;
        const r = 0.5 + ((Math.floor(t) * 7 + i * 5) % 20) / 10;
        m.makeScale(k * 1.5 * (1 - k) * 3, 1, k * 1.5 * (1 - k) * 3).setPosition(Math.cos(a) * r, 0.015, Math.sin(a) * r);
        mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  private fog() {
    const size = 64;
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i += 1) {
      const d = Math.hypot((i % size) / size - 0.5, Math.floor(i / size) / size - 0.5) * 2;
      data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - d) ** 1.6)], i * 4);
    }
    const map = new THREE.DataTexture(data, size, size);
    map.magFilter = map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    const material = new THREE.SpriteMaterial({ map, color: "#eef2ff", transparent: true, opacity: 0.4, depthWrite: false });
    for (let i = 0; i < 9; i += 1) {
      const puff = new THREE.Sprite(material);
      const a = i * 0.72;
      puff.scale.set(3.6, 1.3, 1);
      this.root.add(puff);
      this.steps.push((time, night) => {
        puff.position.set(Math.cos(a + time * 0.05) * 2.3, 0.35 + (i % 3) * 0.22, Math.sin(a + time * 0.05) * 1.9);
        material.opacity = 0.4 - night * 0.22;
      });
    }
  }

  private rainbow() {
    const group = new THREE.Group();
    RAINBOW.forEach((color, i) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(5.4 - i * 0.2, 0.1, 6, 80, Math.PI), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false }));
      group.add(band);
      this.steps.push((_t, night) => ((band.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - night)));
    });
    group.position.set(0.6, -1.4, -9);
    this.root.add(group);
  }

  private aurora() {
    ["#5dffc0", "#7ab8ff", "#c98bff"].forEach((color, i) => {
      const g = new THREE.PlaneGeometry(15, 2.6, 60, 1);
      const fade = new Float32Array(g.getAttribute("position").count * 4);
      const c = new THREE.Color(color);
      const pos = g.getAttribute("position") as THREE.BufferAttribute;
      for (let v = 0; v < pos.count; v += 1) {
        const side = 1 - Math.abs(pos.getX(v)) / 7.5;
        fade.set([c.r, c.g, c.b, pos.getY(v) > 0 ? 0 : Math.max(0, side)], v * 4);
      }
      g.setAttribute("color", new THREE.BufferAttribute(fade, 4));
      const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      mesh.position.set(0, 2 + i * 0.5, -9 - i);
      this.root.add(mesh);
      this.steps.push((time, night) => {
        for (let v = 0; v < pos.count; v += 1) pos.setZ(v, Math.sin(pos.getX(v) * 0.8 + time * 0.5 + i * 2) * 1.1);
        pos.needsUpdate = true;
        mesh.rotation.z = Math.sin(time * 0.2 + i) * 0.05;
        (mesh.material as THREE.MeshBasicMaterial).opacity = 0.45 + night * 0.4;
      });
    });
  }

  private meteors(calm: boolean) {
    for (let i = 0; i < (calm ? 2 : 7); i += 1) {
      const streak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 1.5, 6).rotateZ(-Math.PI / 2 - 0.6), new THREE.MeshBasicMaterial({ color: "#fff6cf", transparent: true, depthWrite: false }));
      this.root.add(streak);
      this.steps.push((time) => {
        const t = (time * 0.32 + i * 0.41) % 1;
        const lane = Math.floor(time * 0.32 + i * 0.41);
        const x = -5 + ((lane * 3 + i * 5) % 9);
        streak.position.set(x + t * 5, 4.4 - t * 3.2, -8);
        (streak.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * Math.PI) ** 2;
      });
    }
  }

  update(time: number, night: number) {
    this.steps.forEach((step) => step(time, night));
  }
}
