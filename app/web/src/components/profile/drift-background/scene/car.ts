import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  BackSide,
  GreaterDepth,
  Group,
  Mesh,
  ShaderMaterial,
  type Side,
  Vector2,
} from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import type { CarPose, DriftDirection } from "../run";
import {
  COCKPIT,
  createBodyGeometry,
  createBodyLines,
  createWheelLines,
  type Polyline,
  WHEEL,
} from "./body";

/*
 * 描く順番
 *
 * 1. 面 (色を書かず、奥行きだけを書く)。手前の面に隠れる線を見分けるために使う
 * 2. 輪郭: 裏返した面を外側に太らせて描き、面からはみ出した部分だけを線に見せる
 * 3. 見えている線
 * 4. 面に隠れている線 (薄く描き、スケルトン調にする)
 */
const ORDER = { depth: 0, outline: 1, line: 2, hiddenLine: 3 };

const LINE_WIDTH = 1.6;
const HIDDEN_LINE_OPACITY = 0.16;

/** 車体の面のうち、ホイールアーチの内側 (タイヤ) と室内の開口部 (座席) を抜く */
const CUTOUT_FRAGMENT = /* glsl */ `
  varying vec3 vPosition;
  void cutBody() {
    #ifdef CUTOUT
      vec2 fromAxle = vec2(abs(vPosition.x) - ${WHEEL.axleX.toFixed(4)}, vPosition.y - ${WHEEL.radius.toFixed(4)});
      vec2 fromCockpit = abs(vPosition.xz - vec2(${COCKPIT.centerX.toFixed(4)}, 0.0))
        / vec2(${COCKPIT.halfLength.toFixed(4)}, ${COCKPIT.halfWidth.toFixed(4)});
      vec2 corner = pow(fromCockpit, vec2(${COCKPIT.exponent.toFixed(1)}));
      if (vPosition.y > ${COCKPIT.floorY.toFixed(4)} && corner.x + corner.y < 1.0) discard;
      if (abs(vPosition.z) > 0.56 && length(fromAxle) < ${WHEEL.archRadius.toFixed(4)}) discard;
    #endif
  }
`;

const createDepthMaterial = (cutout: boolean, side: Side = DoubleSide) =>
  new ShaderMaterial({
    defines: cutout ? { CUTOUT: "" } : {},
    vertexShader: /* glsl */ `
      varying vec3 vPosition;
      void main() {
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${CUTOUT_FRAGMENT}
      void main() {
        cutBody();
        gl_FragColor = vec4(0.0);
      }
    `,
    side,
    colorWrite: false,
    // NOTE: 面の上に描く線が面に埋もれないよう、面を少し奥にずらす
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 4,
  });

const createOutlineMaterial = (color: Color, resolution: Vector2, cutout: boolean) =>
  new ShaderMaterial({
    defines: cutout ? { CUTOUT: "" } : {},
    uniforms: {
      color: { value: color },
      resolution: { value: resolution },
      width: { value: LINE_WIDTH },
    },
    vertexShader: /* glsl */ `
      uniform vec2 resolution;
      uniform float width;
      varying vec3 vPosition;
      void main() {
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec2 direction = (projectionMatrix * vec4(normalMatrix * normal, 0.0)).xy * resolution;
        gl_Position.xy +=
          normalize(direction + vec2(1e-6)) * width * 2.0 / resolution * gl_Position.w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      ${CUTOUT_FRAGMENT}
      void main() {
        cutBody();
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: BackSide,
    // NOTE: 透過する線・煙と同じ段階で、ORDER の順に描く
    transparent: true,
    depthWrite: false,
  });

const toSegments = (lines: readonly Polyline[]) => {
  const positions: number[] = [];
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) positions.push(...line[i - 1]!, ...line[i]!);
  }
  return new LineSegmentsGeometry().setPositions(positions);
};

/** 複数の車で共有する形と材質 */
export const createCarAssets = (color: Color, resolution: Vector2) => {
  const wheel = new CylinderGeometry(WHEEL.radius, WHEEL.radius, WHEEL.width, 32);
  wheel.rotateX(Math.PI / 2);
  // NOTE: ホイールアーチを抜いた部分から車体の反対側が見えないように、内側を塞ぐ
  const core = new BoxGeometry(3.1, 0.42, 1.08);
  core.translate(0, 0.38, 0);
  // NOTE: 室内の壁。内側の面だけを使い、開口部から車体の反対側が見えないようにする
  const cockpit = new BoxGeometry(COCKPIT.halfLength * 2, 0.4, COCKPIT.halfWidth * 2);
  cockpit.translate(COCKPIT.centerX, COCKPIT.floorY + 0.2, 0);
  const assets = {
    body: createBodyGeometry(),
    core,
    cockpit,
    wheel,
    bodyLines: toSegments(createBodyLines()),
    wheelLines: toSegments(createWheelLines()),
    bodyDepth: createDepthMaterial(true),
    depth: createDepthMaterial(false),
    innerDepth: createDepthMaterial(false, BackSide),
    bodyOutline: createOutlineMaterial(color, resolution, true),
    outline: createOutlineMaterial(color, resolution, false),
    line: new LineMaterial({ color, linewidth: LINE_WIDTH, transparent: true, depthWrite: false }),
    hiddenLine: new LineMaterial({
      color,
      linewidth: 1,
      transparent: true,
      opacity: HIDDEN_LINE_OPACITY,
      depthWrite: false,
      depthFunc: GreaterDepth,
    }),
  };
  return {
    ...assets,
    dispose: () => {
      for (const asset of Object.values(assets)) asset.dispose();
    },
  };
};

export type CarAssets = ReturnType<typeof createCarAssets>;

const ordered = <T extends Mesh>(object: T, order: number) => {
  object.renderOrder = order;
  return object;
};

const createShape = (
  assets: CarAssets,
  geometry: BufferGeometry,
  lines: LineSegmentsGeometry,
  cutout: boolean,
) => {
  const group = new Group();
  group.add(
    ordered(new Mesh(geometry, cutout ? assets.bodyDepth : assets.depth), ORDER.depth),
    ordered(new Mesh(geometry, cutout ? assets.bodyOutline : assets.outline), ORDER.outline),
    ordered(new LineSegments2(lines, assets.line), ORDER.line),
    ordered(new LineSegments2(lines, assets.hiddenLine), ORDER.hiddenLine),
  );
  return group;
};

/** 線画の車 1 台 */
export class Car {
  readonly object = new Group();
  readonly #body: Group;
  readonly #wheels: { steering: Group; spin: Group; front: boolean; side: 1 | -1 }[] = [];

  constructor(assets: CarAssets) {
    this.#body = createShape(assets, assets.body, assets.bodyLines, true);
    this.#body.add(
      ordered(new Mesh(assets.core, assets.depth), ORDER.depth),
      ordered(new Mesh(assets.cockpit, assets.innerDepth), ORDER.depth),
    );
    this.object.add(this.#body);

    for (const front of [true, false]) {
      for (const side of [1, -1] as const) {
        const steering = new Group();
        steering.position.set(
          front ? WHEEL.axleX : -WHEEL.axleX,
          WHEEL.radius,
          side * (WHEEL.outerZ - WHEEL.width / 2),
        );
        // NOTE: 車輪の線は外側の面だけにあるため、左側は裏返す
        const mount = new Group();
        mount.rotation.y = side === 1 ? 0 : Math.PI;
        const spin = createShape(assets, assets.wheel, assets.wheelLines, false);
        mount.add(spin);
        steering.add(mount);
        this.object.add(steering);
        this.#wheels.push({ steering, spin, front, side });
      }
    }
  }

  /** 車の状態を反映する。delta は前回からの時間 (秒) */
  update(pose: CarPose, direction: DriftDirection, delta: number) {
    this.object.position.set(pose.x * direction, 0, pose.z);
    this.object.rotation.y = (direction === 1 ? 0 : Math.PI) + direction * pose.heading;
    // NOTE: 滑る向きの外側へ車体を傾ける
    this.#body.rotation.x = direction * Math.sin(pose.slip) * Math.min(1, pose.speed / 6) * 0.05;
    for (const { steering, spin, front, side } of this.#wheels) {
      if (front) steering.rotation.y = direction * pose.steer;
      // NOTE: 後輪は空転しているため、進む速さより速く回す
      const speed = front ? pose.speed * Math.cos(pose.slip) : pose.speed + pose.smoke * 5;
      spin.rotation.z -= (side * speed * delta) / WHEEL.radius;
    }
    this.object.updateMatrixWorld();
  }
}

/** 後輪の接地点 (車体の座標) */
export const REAR_CONTACTS = [1, -1].map(
  (side) => [-WHEEL.axleX, 0, side * (WHEEL.outerZ - WHEEL.width / 2)] as const,
);
