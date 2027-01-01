import { Color, PerspectiveCamera, Scene, Vector2, Vector3, WebGLRenderer } from "three";
import {
  carCount,
  type DriftPlan,
  type DriftRoad,
  type DriftRun,
  pickInterval,
  pickRun,
  planRun,
  samplePose,
} from "../run";
import { Car, createCarAssets, REAR_CONTACTS } from "./car";
import { Smoke } from "./smoke";
import { type MarkTrail, TireMarks } from "./tire-marks";

/** 線の色。vars.color.primary[200] と同じ色 (WebGL では CSS 変数・oklch を使えないため、sRGB の値で書く) */
const LINE_COLOR = "#e2d0f8";

/** 路面を見下ろす角度 (rad) と、画角 (度) */
const CAMERA_PITCH = (33 * Math.PI) / 180;
const CAMERA_FOV = 24;

/** 路面の原点が見える高さ (画面の上端からの割合)。この位置で車が pixelsPerMeter の大きさになり、奥ほど小さくなる */
const ORIGIN_HEIGHT = 0.87;
/** 車の長さの半分と、煙が画面に残らないための余裕 (m) */
const ROAD_MARGIN = 3.5;
const MAX_PIXEL_RATIO = 2;
/** 表示してから最初の走行までの時間 (秒) */
const FIRST_DELAY = 0.6;
/** 1 秒あたりに後輪 1 つから出す煙の数 */
const SMOKE_RATE = 26;

/** カメラに映る路面の範囲を求める。distance はカメラから路面の原点までの距離 (m) */
const createRoad = (width: number, height: number, distance: number): DriftRoad => {
  const halfFov = Math.tan((CAMERA_FOV * Math.PI) / 360);
  return {
    depthAt: (screenHeight) => {
      const angle = CAMERA_PITCH + Math.atan((screenHeight - ORIGIN_HEIGHT) * 2 * halfFov);
      return distance * (Math.cos(CAMERA_PITCH) - Math.sin(CAMERA_PITCH) / Math.tan(angle));
    },
    halfLengthAt: (z) =>
      (distance - z * Math.cos(CAMERA_PITCH)) * halfFov * (width / height) + ROAD_MARGIN,
  };
};

/** 画面の大きさに合わせた、1m あたりのピクセル数 */
const pixelsPerMeter = (width: number, height: number) =>
  Math.min(90, Math.max(40, Math.min(height * 0.078, width * 0.15)));

export type DriftSceneOptions = {
  /** 抽選せずに固定する項目 (Storybook での確認用) */
  fixed?: Partial<DriftRun>;
};

/** ドリフトの背景の描画。start / stop で描画を再開・停止し、dispose で破棄する */
export class DriftScene {
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(CAMERA_FOV, 1, 1, 200);
  readonly #resolution = new Vector2(1, 1);
  readonly #assets: ReturnType<typeof createCarAssets>;
  readonly #cars: Car[];
  readonly #smoke: Smoke;
  readonly #marks: TireMarks;
  readonly #fixed: Partial<DriftRun>;
  readonly #contact = new Vector3();

  #road: DriftRoad = createRoad(1, 1, 1);
  /** 走行中の軌道。走行の途中で画面の大きさが変わっても、車の位置が飛ばないように固定する */
  #plan: DriftPlan | undefined;
  #runTime = 0;
  #wait = FIRST_DELAY;
  #time = 0;
  #trails: MarkTrail[] = [];
  #smokeDebt = 0;
  #lastFrame: number | undefined;

  constructor(canvas: HTMLCanvasElement, { fixed = {} }: DriftSceneOptions = {}) {
    // NOTE: WebGL が使えない環境では、ここで例外になる
    this.#renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    const color = new Color(LINE_COLOR);
    this.#fixed = fixed;
    this.#assets = createCarAssets(color, this.#resolution);
    this.#cars = [new Car(this.#assets), new Car(this.#assets)];
    this.#smoke = new Smoke(color);
    this.#marks = new TireMarks(color);
    this.#scene.add(this.#marks.mesh, this.#smoke.mesh);
    for (const car of this.#cars) {
      car.object.visible = false;
      this.#scene.add(car.object);
    }
  }

  resize(width: number, height: number) {
    if (width === 0 || height === 0) return;
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    this.#renderer.setSize(width, height, false);
    this.#resolution.set(width, height);

    const scale = pixelsPerMeter(width, height);
    const distance = height / scale / (2 * Math.tan((CAMERA_FOV * Math.PI) / 360));
    this.#camera.aspect = width / height;
    this.#camera.position.set(
      0,
      Math.sin(CAMERA_PITCH) * distance,
      Math.cos(CAMERA_PITCH) * distance,
    );
    this.#camera.lookAt(0, 0, 0);
    // NOTE: カメラを傾けずに、路面の原点 を画面の下の方へずらす
    this.#camera.setViewOffset(width, height, 0, (0.5 - ORIGIN_HEIGHT) * height, width, height);
    this.#road = createRoad(width, height, distance);
    // NOTE: 大きさを変えると canvas が消えるため、次のフレームを待たずに描く
    this.#render();
  }

  start() {
    this.#lastFrame = undefined;
    this.#renderer.setAnimationLoop((now) => {
      // NOTE: 描画が止まっていた間の時間は進めない
      const delta = Math.min(0.05, (now - (this.#lastFrame ?? now)) / 1000);
      this.#lastFrame = now;
      this.#advance(delta);
      this.#render();
    });
  }

  stop() {
    this.#renderer.setAnimationLoop(null);
    this.#lastFrame = undefined;
  }

  dispose() {
    this.stop();
    this.#assets.dispose();
    this.#smoke.dispose();
    this.#marks.dispose();
    this.#renderer.dispose();
  }

  #render() {
    this.#renderer.render(this.#scene, this.#camera);
  }

  #advance(delta: number) {
    this.#time += delta;
    if (this.#plan) {
      this.#runTime += delta;
      this.#drive(this.#plan, delta);
      if (this.#runTime >= this.#plan.duration) this.#finish();
    } else {
      this.#wait -= delta;
      if (this.#wait <= 0) this.#begin();
    }
    this.#smoke.update(delta);
    this.#marks.update(this.#time);
  }

  #begin() {
    const run = pickRun(Math.random, this.#fixed);
    this.#plan = planRun(run, this.#road);
    this.#runTime = 0;
    this.#trails = [];
    for (const [i, car] of this.#cars.entries()) car.object.visible = i < carCount(run);
    this.#drive(this.#plan, 0);
  }

  #finish() {
    this.#plan = undefined;
    this.#wait = pickInterval(Math.random);
    for (const car of this.#cars) car.object.visible = false;
  }

  #drive(plan: DriftPlan, delta: number) {
    const { run } = plan;
    this.#smokeDebt += SMOKE_RATE * delta;
    const puffs = Math.floor(this.#smokeDebt);
    this.#smokeDebt -= puffs;

    for (let index = 0; index < carCount(run); index++) {
      const car = this.#cars[index]!;
      const pose = samplePose(plan, index, this.#runTime);
      car.update(pose, run.direction, delta);
      for (const [wheel, position] of REAR_CONTACTS.entries()) {
        const contact = car.object.localToWorld(this.#contact.set(...position));
        const trail = index * REAR_CONTACTS.length + wheel;
        this.#trails[trail] = this.#marks.extend(
          this.#trails[trail],
          contact,
          pose.smoke,
          this.#time,
        );
        if (pose.smoke < 0.1) continue;
        for (let i = 0; i < puffs; i++) {
          this.#smoke.emit(contact, run.direction * pose.speed * 0.3, pose.smoke);
        }
      }
    }
  }
}
