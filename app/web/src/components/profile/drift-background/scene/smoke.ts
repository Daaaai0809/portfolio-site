import {
  type Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type Vector3,
} from "three";

const CAPACITY = 240;

type Puff = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
  strength: number;
};

/** タイヤスモーク。車の線画に合わせ、雲形の輪郭線で描く */
export class Smoke {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  /** 中心の位置と大きさ */
  readonly #centers = new InstancedBufferAttribute(new Float32Array(CAPACITY * 4), 4);
  /** 濃さと、形をばらつかせる値 */
  readonly #looks = new InstancedBufferAttribute(new Float32Array(CAPACITY * 2), 2);
  readonly #puffs: (Puff | undefined)[] = Array.from({ length: CAPACITY });
  #next = 0;

  constructor(color: Color) {
    this.#centers.setUsage(DynamicDrawUsage);
    this.#looks.setUsage(DynamicDrawUsage);
    const plane = new PlaneGeometry(2, 2);
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(plane.getIndex());
    geometry.setAttribute("position", plane.getAttribute("position"));
    geometry.setAttribute("center", this.#centers);
    geometry.setAttribute("look", this.#looks);
    geometry.instanceCount = CAPACITY;
    const material = new ShaderMaterial({
      uniforms: { color: { value: color } },
      vertexShader: /* glsl */ `
        attribute vec4 center;
        attribute vec2 look;
        varying vec2 vPoint;
        varying vec2 vLook;
        void main() {
          vPoint = position.xy;
          vLook = look;
          vec4 view = viewMatrix * vec4(center.xyz, 1.0);
          view.xy += position.xy * center.w;
          gl_Position = projectionMatrix * view;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 color;
        varying vec2 vPoint;
        varying vec2 vLook;
        void main() {
          float angle = atan(vPoint.y, vPoint.x);
          float seed = vLook.y * 6.2832;
          float lobes = abs(sin(angle * 2.5 + seed)) * 0.16;
          float edge = length(vPoint) - (0.72 + lobes);
          float pixel = max(fwidth(length(vPoint)), 1e-4);
          float line = 1.0 - smoothstep(0.5, 1.5, abs(edge) / pixel);
          // 輪郭の一部を途切れさせ、手描きの煙のように見せる
          line *= smoothstep(-0.5, 0.2, sin(angle + seed * 3.0));
          float fill = 1.0 - smoothstep(-0.5, 0.0, edge);
          gl_FragColor = vec4(color, vLook.x * (line + fill * 0.1));
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }

  /** position から煙を 1 つ出す。drift は進む向きに流れる速さ (m/s) */
  emit(position: Vector3, drift: number, strength: number) {
    const spread = () => Math.random() - 0.5;
    this.#puffs[this.#next] = {
      x: position.x + spread() * 0.2,
      y: 0.12,
      z: position.z + spread() * 0.2,
      vx: drift + spread() * 0.8,
      vy: 0.35 + Math.random() * 0.4,
      vz: spread() * 0.7,
      age: 0,
      life: 0.9 + Math.random() * 0.8,
      size: 0.45 + Math.random() * 0.4,
      strength,
    };
    this.#looks.setY(this.#next, Math.random());
    this.#next = (this.#next + 1) % CAPACITY;
  }

  update(delta: number) {
    for (const [i, puff] of this.#puffs.entries()) {
      if (!puff) continue;
      puff.age += delta;
      const progress = puff.age / puff.life;
      if (progress >= 1) {
        this.#puffs[i] = undefined;
        this.#centers.setW(i, 0);
        this.#looks.setX(i, 0);
        continue;
      }
      const drag = Math.exp(-1.6 * delta);
      puff.vx *= drag;
      puff.vz *= drag;
      puff.x += puff.vx * delta;
      puff.y += puff.vy * delta;
      puff.z += puff.vz * delta;
      this.#centers.setXYZW(i, puff.x, puff.y, puff.z, 0.12 + puff.size * Math.sqrt(progress));
      this.#looks.setX(i, puff.strength * 0.5 * Math.min(1, progress * 8) * (1 - progress));
    }
    this.#centers.needsUpdate = true;
    this.#looks.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
