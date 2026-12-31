import * as THREE from "three";

const ORBS = 34;
const M = new THREE.Matrix4();

/** Luces de la evolución: rayos, motas que caen en espiral, onda y destello. */
export class EvolutionFx {
  readonly root = new THREE.Group();
  private readonly rays: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly orbs: THREE.InstancedMesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private readonly ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly flash: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor(at: THREE.Vector3, private readonly height: number) {
    this.root.position.set(at.x, 0, at.z);
    const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
    this.rays = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9),
      new THREE.ShaderMaterial({
        ...glow,
        uniforms: { power: { value: 0 }, time: { value: 0 } },
        vertexShader: `varying vec2 p; void main() { p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying vec2 p; uniform float power, time;
          void main() {
            float r = length(p), a = atan(p.y, p.x);
            float beam = pow(0.5 + 0.5 * sin(a * 9.0 + time * 0.9), 5.0) + 0.7 * pow(0.5 + 0.5 * sin(a * 7.0 - time * 0.6 + 1.7), 7.0);
            float reach = smoothstep(1.0, 0.1, r);
            float light = beam * reach * 0.55 + exp(-r * 5.0) * 0.8;
            light *= smoothstep(-0.2, 0.06, p.y) * power;
            gl_FragColor = vec4(mix(vec3(0.45, 0.62, 1.0), vec3(1.0, 0.95, 0.8), exp(-r * 3.0)) * light, light);
          }`,
      })
    );
    this.orbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#dff0ff" }), ORBS);
    this.orbs.frustumCulled = false;
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 72),
      new THREE.MeshBasicMaterial({ ...glow, color: "#fff2c4", opacity: 0, side: THREE.DoubleSide })
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.08;
    this.flash = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: { alpha: { value: 0 } },
        vertexShader: `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
        fragmentShader: `uniform float alpha; void main() { gl_FragColor = vec4(1.0, 0.99, 0.95, alpha); }`,
      })
    );
    this.flash.frustumCulled = false;
    this.flash.renderOrder = 999;
    this.root.add(this.rays, this.orbs, this.ring, this.flash);
    this.update(0, 0, 0, 0, 0);
  }

  /** `power`: rayos; `pull`: motas; `burst`: avance de la onda (0-1); `flash`: blanco en pantalla. */
  update(time: number, power: number, pull: number, burst: number, flash: number, camera?: THREE.Camera) {
    if (camera) {
      this.rays.quaternion.copy(camera.quaternion);
      const away = new THREE.Vector3(0, 0, -0.9).applyQuaternion(camera.quaternion);
      this.rays.position.set(away.x, this.height * 0.5 + away.y, away.z);
    }
    this.rays.material.uniforms.power.value = power;
    this.rays.material.uniforms.time.value = time;
    this.flash.material.uniforms.alpha.value = flash;
    this.flash.visible = flash > 0.001;
    this.orbs.visible = pull > 0.01;
    for (let i = 0; i < ORBS; i += 1) {
      const t = (time * (0.45 + (i % 5) * 0.07) + i * 0.618) % 1;
      const r = (1 - t) ** 1.4 * 2.3 + 0.12;
      const a = i * 2.4 + t * 5;
      const size = Math.sin(t * Math.PI) * 0.045 * pull;
      M.makeScale(size, size, size).setPosition(Math.cos(a) * r, 0.15 + ((i * 0.37) % 1) * this.height * 1.4 * (1 - t * 0.4), Math.sin(a) * r);
      this.orbs.setMatrixAt(i, M);
    }
    this.orbs.instanceMatrix.needsUpdate = true;
    this.ring.visible = burst > 0 && burst < 1;
    this.ring.scale.setScalar(0.3 + (1 - (1 - burst) ** 3) * 3.4);
    this.ring.material.opacity = (1 - burst) * 0.9;
  }
}
