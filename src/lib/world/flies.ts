import * as THREE from "three";
import { ball, Kit } from "./kit";

interface Fly {
  node: THREE.Group;
  wings: THREE.Mesh[];
  seed: number;
}

/** Más grandes que las de verdad, para que se vean en un móvil. */
const SIZE = 1.75;
const NEXT = new THREE.Vector3();

/** Moscas que rondan una caca: zumban a tirones, se posan un rato y huyen al limpiar. */
export class Flies {
  readonly root = new THREE.Group();
  private readonly flies: Fly[] = [];
  /** Segundos desde que se espantaron; -1 si siguen rondando. */
  private fled = -1;

  constructor(count: number, seed: number, private readonly calm: boolean) {
    const kit = new Kit()
      .add(ball(0.03, 12, 8), "#2a2f4a", { s: [0.85, 0.85, 1.3], top: "#5a6392" })
      .add(ball(0.023, 12, 8), "#2a2f4a", { p: [0, 0.006, 0.042] });
    for (const s of [-1, 1]) kit.add(ball(0.013, 8, 6), "#e0344e", { p: [s * 0.016, 0.013, 0.054] });
    const body = kit.build({ roughness: 0.35 });
    const wing = ball(0.034, 10, 6).scale(1, 0.08, 0.6).translate(0.034, 0, 0);
    const glass = new THREE.MeshBasicMaterial({ color: "#f3f8ff", transparent: true, opacity: 0.6, depthWrite: false });
    for (let i = 0; i < count; i += 1) {
      const node = new THREE.Group();
      const wings = [0, Math.PI].map((turn) => {
        const side = new THREE.Group();
        side.rotation.y = turn;
        side.position.set(0, 0.024, -0.008);
        const mesh = new THREE.Mesh(wing, glass);
        side.add(mesh);
        node.add(side);
        return mesh;
      });
      const shell = new THREE.Mesh(body.geometry, body.material);
      shell.castShadow = true;
      node.add(shell);
      node.scale.setScalar(0.001);
      this.root.add(node);
      this.flies.push({ node, wings, seed: seed * 7.3 + i * 2.1 });
    }
  }

  scare() {
    if (this.fled < 0) this.fled = 0;
  }

  /** Devuelve falso cuando ya se han ido todas. */
  update(dt: number, time: number) {
    if (this.fled >= 0) this.fled += dt;
    const pace = this.calm ? 0.35 : 1;
    this.flies.forEach(({ node, wings, seed }, i) => {
      const t = time * pace + seed;
      const cycle = (t * 0.17 + i * 0.37) % 1;
      const rest = this.fled >= 0 ? 0 : THREE.MathUtils.smoothstep(cycle, 0.72, 0.78) * (1 - THREE.MathUtils.smoothstep(cycle, 0.95, 1));
      const a = t * (2.3 + i * 0.35) * (i % 2 ? -1 : 1) + Math.sin(t * 3.1) * 0.7;
      const r = 0.34 + Math.sin(t * 1.9) * 0.08 + Math.sin(t * 7.3) * 0.03;
      NEXT.set(Math.cos(a) * r, 0.56 + i * 0.09 + Math.sin(t * 4.3) * 0.08 + Math.sin(t * 11) * 0.02, Math.sin(a) * r);
      // Se posa en un lado de la caca.
      const perch = seed * 1.7;
      NEXT.x += (Math.cos(perch) * 0.13 - NEXT.x) * rest;
      NEXT.y += (0.27 - NEXT.y) * rest;
      NEXT.z += (Math.sin(perch) * 0.13 - NEXT.z) * rest;
      if (this.fled >= 0) {
        const away = this.fled ** 2 * 2.6;
        NEXT.x += Math.cos(seed * 3) * away;
        NEXT.y += this.fled * 0.8 + away * 0.8;
        NEXT.z += Math.sin(seed * 3) * away;
      }
      const dx = NEXT.x - node.position.x;
      const dz = NEXT.z - node.position.z;
      if (rest < 0.5 && Math.hypot(dx, dz) > 1e-4) node.rotation.y = Math.atan2(dx, dz);
      node.position.copy(NEXT);
      const flap = rest > 0.9 ? 0.12 : 0.25 + Math.sin(time * (this.calm ? 9 : 75) + seed) * 0.75;
      wings.forEach((w) => (w.rotation.z = flap));
      const want = this.fled >= 0 ? Math.max(0.001, SIZE * (1 - this.fled / 1.1)) : SIZE;
      node.scale.setScalar(node.scale.x + (want - node.scale.x) * Math.min(1, dt * 5));
    });
    return this.fled < 1.2;
  }
}
