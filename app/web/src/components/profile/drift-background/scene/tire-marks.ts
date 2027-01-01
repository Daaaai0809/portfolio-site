import {
  BufferAttribute,
  BufferGeometry,
  type Color,
  DoubleSide,
  DynamicDrawUsage,
  Mesh,
  ShaderMaterial,
  type Vector3,
} from "three";

const CAPACITY = 1600;
const VERTICES = 6;
const WIDTH = 0.18;
/** この距離 (m) を進むごとに 1 区間を描く */
const STEP = 0.12;
/** 跡が消えるまでの時間 (秒) */
const LIFE = 4;

/** タイヤの跡を 1 本ずつ描く間の、直前の位置 */
export type MarkTrail = { x: number; z: number; strength: number } | undefined;

/** 路面のタイヤ痕。両端の線と薄い面で描き、徐々に消す */
export class TireMarks {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  readonly #positions = new BufferAttribute(new Float32Array(CAPACITY * VERTICES * 3), 3);
  /** 幅方向の位置 (-1〜1)・描いた時刻・濃さ */
  readonly #marks = new BufferAttribute(new Float32Array(CAPACITY * VERTICES * 3), 3);
  #next = 0;

  constructor(color: Color) {
    this.#positions.setUsage(DynamicDrawUsage);
    this.#marks.setUsage(DynamicDrawUsage);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", this.#positions);
    geometry.setAttribute("mark", this.#marks);
    const material = new ShaderMaterial({
      uniforms: { color: { value: color }, time: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec3 mark;
        uniform float time;
        varying float vAcross;
        varying float vAlpha;
        void main() {
          vAcross = mark.x;
          vAlpha = mark.z * clamp(1.0 - (time - mark.y) / ${LIFE.toFixed(1)}, 0.0, 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 color;
        varying float vAcross;
        varying float vAlpha;
        void main() {
          float edge = (1.0 - abs(vAcross)) / max(fwidth(vAcross), 1e-4);
          float line = 1.0 - smoothstep(0.8, 1.8, edge);
          gl_FragColor = vec4(color, vAlpha * (0.1 + 0.4 * line));
          #include <colorspace_fragment>
        }
      `,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
  }

  /** 接地点 to まで跡を伸ばし、次に渡す位置を返す */
  extend(trail: MarkTrail, to: Vector3, strength: number, time: number): MarkTrail {
    const current = { x: to.x, z: to.z, strength };
    if (!trail) return current;
    const [dx, dz] = [to.x - trail.x, to.z - trail.z];
    const length = Math.hypot(dx, dz);
    if (length < STEP) return trail;
    const nx = (-dz / length) * (WIDTH / 2);
    const nz = (dx / length) * (WIDTH / 2);
    const corners = [
      [trail, 1],
      [trail, -1],
      [current, 1],
      [current, 1],
      [trail, -1],
      [current, -1],
    ] as const;
    const first = this.#next * VERTICES;
    for (const [i, [point, across]] of corners.entries()) {
      this.#positions.setXYZ(first + i, point.x + nx * across, 0.004, point.z + nz * across);
      this.#marks.setXYZ(first + i, across, time, point.strength);
    }
    this.#next = (this.#next + 1) % CAPACITY;
    this.#positions.needsUpdate = true;
    this.#marks.needsUpdate = true;
    return current;
  }

  update(time: number) {
    this.mesh.material.uniforms.time!.value = time;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
