import * as THREE from "three";

const DROPS = 150;
const MOTES = 40;
const M = new THREE.Matrix4();
const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;

/** Lluvia, haz de luz y motas de la despedida. */
export class DeathFx {
  readonly root = new THREE.Group();
  private readonly beam: THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial>;
  private readonly rain: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly motes: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

  constructor(private readonly at: THREE.Vector3, private readonly height: number) {
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.35, 9, 48, 1, true),
      new THREE.ShaderMaterial({
        ...additive,
        side: THREE.DoubleSide,
        uniforms: { power: { value: 0 }, time: { value: 0 } },
        vertexShader: `varying vec2 p; varying float facing;
          void main() { p = uv; facing = abs(normalize(normalMatrix * normal).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying vec2 p; varying float facing; uniform float power, time;
          void main() {
            float dust = 0.85 + 0.15 * sin(p.x * 50.0 + time * 0.7) * sin(p.x * 23.0 - time * 0.4);
            float light = pow(facing, 1.6) * smoothstep(0.0, 0.12, p.y) * mix(0.55, 1.0, p.y) * dust * power * 0.34;
            gl_FragColor = vec4(vec3(1.0, 0.93, 0.72) * light, light);
          }`,
      })
    );
    this.beam.position.set(at.x, 4.45, at.z);
    this.rain = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4),
      new THREE.MeshBasicMaterial({ color: "#a9c4e8", transparent: true, opacity: 0, depthWrite: false }),
      DROPS
    );
    this.motes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: "#fff3c9" }), MOTES);
    this.rain.frustumCulled = this.motes.frustumCulled = false;
    this.root.add(this.beam, this.rain, this.motes);
    this.update(0, 0, 0, 0);
  }

  /** `rain`: 0-1; `beam`: 0-1; `rise`: avance de las motas del cuerpo al cielo (0-1). */
  update(time: number, rain: number, beam: number, rise: number) {
    this.rain.visible = rain > 0.01;
    this.rain.material.opacity = rain * 0.55;
    if (this.rain.visible) {
      for (let i = 0; i < DROPS; i += 1) {
        const x = ((i * 0.618) % 1) * 8 - 4;
        const z = ((i * 0.377) % 1) * 6 - 2.6;
        M.makeTranslation(x, 6.5 - ((time * (6.5 + ((i * 0.271) % 1) * 3) + ((i * 0.7549) % 1) * 6.8) % 6.8), z);
        this.rain.setMatrixAt(i, M);
      }
      this.rain.instanceMatrix.needsUpdate = true;
    }
    this.beam.visible = beam > 0.01;
    this.beam.material.uniforms.power.value = beam;
    this.beam.material.uniforms.time.value = time;
    this.motes.visible = rise > 0 && rise < 1;
    if (!this.motes.visible) return;
    for (let i = 0; i < MOTES; i += 1) {
      const t = Math.min(1, Math.max(0, rise * 1.6 - ((i * 0.618) % 1) * 0.6));
      const a = i * 2.4 + t * 2.2;
      const r = (0.25 + ((i * 0.37) % 1) * 0.6) * (1 - t * 0.5);
      const size = Math.sin(t * Math.PI) * (0.025 + (i % 3) * 0.012);
      M.makeScale(size, size, size).setPosition(this.at.x + Math.cos(a) * r, ((i * 0.23) % 1) * this.height * 0.6 + t * t * 4.5, this.at.z + Math.sin(a) * r);
      this.motes.setMatrixAt(i, M);
    }
    this.motes.instanceMatrix.needsUpdate = true;
  }
}

/** Aureola y alitas para el alma; se cuelgan de su figura. */
export function buildAngelKit(height: number, width: number) {
  const root = new THREE.Group();
  const gold = new THREE.MeshBasicMaterial({ color: "#ffe27a", transparent: true });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(width * 0.2, width * 0.028, 12, 48), gold);
  halo.rotation.x = Math.PI / 2 - 0.25;
  halo.position.y = height + 0.24;
  const feather = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#cfe4ff", emissiveIntensity: 0.75, transparent: true });
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), feather);
      const length = width * (0.26 - i * 0.04);
      m.scale.set(length, width * 0.075, width * 0.035);
      const tilt = 0.75 - i * 0.42;
      m.position.set(side * length * Math.cos(tilt), length * Math.sin(tilt), -i * 0.015);
      m.rotation.z = side * tilt;
      wing.add(m);
    }
    wing.position.set(side * width * 0.38, height * 0.52, -0.22);
    root.add(wing);
    return wing;
  });
  root.add(halo);
  return {
    root,
    update(time: number, opacity: number) {
      gold.opacity = feather.opacity = opacity;
      halo.position.y = height + 0.24 + Math.sin(time * 2.6) * 0.03;
      wings.forEach((w, i) => (w.rotation.y = (i ? -1 : 1) * (0.15 + Math.sin(time * 5.5) * 0.5)));
    },
  };
}

/** Lápida de piedra redondeada con un corazón, sobre un montículo de hierba. */
export function buildTombstone() {
  const root = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: "#b9c0cf", roughness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: "#737c93", roughness: 0.9 });
  const grass = new THREE.MeshStandardMaterial({ color: "#5cb84f", roughness: 0.95 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  const bevel = { bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 4, curveSegments: 28 };
  const slab = new THREE.Shape();
  slab.moveTo(-0.34, 0).lineTo(0.34, 0).lineTo(0.34, 0.58).absarc(0, 0.58, 0.34, 0, Math.PI, false).lineTo(-0.34, 0);
  add(new THREE.ExtrudeGeometry(slab, { depth: 0.13, ...bevel }), stone, 0, 0.12, -0.12);
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.13).bezierCurveTo(-0.2, 0.01, -0.13, 0.16, 0, 0.07).bezierCurveTo(0.13, 0.16, 0.2, 0.01, 0, -0.13);
  add(new THREE.ExtrudeGeometry(heart, { depth: 0.012, bevelEnabled: false, curveSegments: 16 }), dark, 0, 0.74, 0.04);
  for (const [w, y] of [[0.36, 0.5], [0.24, 0.41]]) add(new THREE.BoxGeometry(w, 0.035, 0.012), dark, 0, y, 0.047);
  add(new THREE.BoxGeometry(0.94, 0.14, 0.34), stone, 0, 0.1, -0.05);
  add(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), grass, 0, 0, 0.12).scale.set(0.72, 0.1, 0.52);
  return root;
}

/** Flores que crecen al pie de la lápida. `bloom`: 0-1. */
export function buildFlowers() {
  const root = new THREE.Group();
  const stem = new THREE.MeshStandardMaterial({ color: "#3f8f45", roughness: 0.8 });
  const heart = new THREE.MeshStandardMaterial({ color: "#ffd23f", roughness: 0.6 });
  const colors = ["#ffffff", "#ff8fb8", "#c9a5ff"].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
  const petal = new THREE.SphereGeometry(0.05, 12, 8);
  const flowers = Array.from({ length: 7 }, (_, i) => {
    const f = new THREE.Group();
    const h = 0.14 + (i % 3) * 0.05;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, h, 6), stem);
    s.position.y = h / 2;
    f.add(s);
    for (let k = 0; k < 5; k += 1) {
      const a = (k / 5) * Math.PI * 2;
      const m = new THREE.Mesh(petal, colors[i % 3]);
      m.position.set(Math.cos(a) * 0.055, h + Math.sin(a) * 0.055, 0.015);
      m.scale.z = 0.5;
      f.add(m);
    }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), heart);
    c.position.set(0, h, 0.04);
    f.add(c);
    const x = (i - 3) * 0.32;
    f.position.set(x * 0.62, 0.05, 0.42 - Math.abs(x) * 0.22);
    f.rotation.z = -x * 0.25;
    root.add(f);
    return f;
  });
  return {
    root,
    bloom(t: number) {
      flowers.forEach((f, i) => {
        const k = Math.min(1, Math.max(0, t * 1.8 - ((i * 3) % 7) * 0.11));
        f.scale.setScalar(Math.max(0.001, 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2));
      });
    },
  };
}
