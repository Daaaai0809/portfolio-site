/**
 * 走行パターン
 *
 * - drift: 1 台がドリフトの角度を保ったまま走り抜ける
 * - transition: 途中で振っ返し (ドリフトの向きの切り返し) をして走り抜ける
 * - spin: 振っ返しに失敗してスピンし、止まってから走り去る
 * - tandem: 2 台が前後に連なってドリフトする (追走)
 * - tandem-transition: 追走の途中で、2 台が続けて振っ返しをして走り抜ける
 */
export type DriftPattern = "drift" | "transition" | "spin" | "tandem" | "tandem-transition";

/** 進む向き。1 は左から右、-1 は右から左 */
export type DriftDirection = 1 | -1;

export type DriftRun = {
  pattern: DriftPattern;
  direction: DriftDirection;
  /** 最初に曲がる向き。1 は手前、-1 は奥 */
  turn: 1 | -1;
  /** 軌道のばらつき (それぞれ 0〜1)。登場するとき・去るとき・画面の中央を通るときの高さを決める */
  variation: { start: number; end: number; middle: number };
};

/** 画面に見えている路面。位置は画面の中央を 0 とし、手前を正とする (m) */
export type DriftRoad = {
  /** 画面の高さ (上端が 0、下端が 1) に見える路面の奥行きの位置 */
  depthAt: (height: number) => number;
  /** 奥行きの位置ごとの、画面の中央から車が画面の外に隠れる位置までの距離 */
  halfLengthAt: (z: number) => number;
};

/** ある時刻の車の状態。角度は、進む向きが左から右のときの値 (右から左では左右を反転する) */
export type CarPose = {
  /** 進む向きの位置 (m) */
  x: number;
  /** 奥行きの位置 (m)。手前を正とする */
  z: number;
  /** 車体の向き (rad) */
  heading: number;
  /** 軌道の向きに対する車体の角度 (rad) */
  slip: number;
  /** 前輪の切れ角 (rad) */
  steer: number;
  /** 速さ (m/s) */
  speed: number;
  /** 煙・タイヤ痕の強さ (0〜1) */
  smoke: number;
};

type Random = () => number;

const TANDEM_RATE = 0.1;
/** 追走を行ったときに、振っ返しをする確率 */
const TRANSITION_RATE_IN_TANDEM = 0.5;
/** 1 台で振っ返しを行う確率 */
const TRANSITION_RATE = 0.3;
/** 振っ返しを行ったときに、失敗してスピンする確率 */
const SPIN_RATE_IN_TRANSITION = 0.3;

/** 次の走行までの間隔 (秒) */
const INTERVAL = { min: 2, max: 5 };

/** 画面の中央を通る高さの範囲 (画面の上端が 0、下端が 1)。S 字は上下に振れるため、下端からはみ出さない範囲にする */
const CORNER_HEIGHT = { min: 0.16, max: 0.89 };
const WAVE_HEIGHT = { min: 0.17, max: 0.79 };
/** コーナーの両端が画面の外へ出ないように、これより上では手前へ、これより下では奥へ曲げる */
const TURN_LIMIT = { min: 0.4, max: 0.6 };
/** コーナーの両端と中央の奥行きの差。走る距離の半分に対する割合 */
const CORNER_RISE = { min: 0.33, max: 0.49 };
/** S 字の振れ幅と、全体の傾きの最大値。走る距離の半分に対する割合 */
const WAVE_RISE = 0.17;
const WAVE_TILT = 0.16;

/** ドリフト中の、軌道の向きに対する車体の角度 (rad) */
const DRIFT_ANGLE = (36 * Math.PI) / 180;
const MAX_STEER = (36 * Math.PI) / 180;
/** 追走の 2 台の車体の中心の間隔 (m) */
const TANDEM_GAP = 5;
/** 追走の 2 台目が、1 台目のラインからコーナーの内側へずれる距離の範囲 (m) */
const TANDEM_OFFSET = { min: 0.7, max: 1.5 };
/** 走り抜けるまでの時間の目安を決める速さ (m/s) と、時間の範囲 (秒) */
const CRUISE_SPEED = 9;
const CROSSING = { min: 3.2, max: 4.6 };
/** 振っ返しで向きが入れ替わるのにかかる時間 (秒) */
const TRANSITION_TIME = 0.9;
/** スピンして止まるまで・止まっている時間 (秒) と、走り去るときの加速度 (m/s^2) */
const SPIN_TIME = 2;
const SPIN_REST = 0.7;
const LEAVE_ACCELERATION = 6;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const smoothstep = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

/** 走行パターンを抽選する。1 回の走行で 1 つだけ選ぶ */
const pickPattern = (random: Random): DriftPattern => {
  const value = random();
  if (value < TANDEM_RATE) {
    return random() < TRANSITION_RATE_IN_TANDEM ? "tandem-transition" : "tandem";
  }
  if (value >= TANDEM_RATE + TRANSITION_RATE) return "drift";
  return random() < SPIN_RATE_IN_TRANSITION ? "spin" : "transition";
};

/** 次の走行を抽選する。fixed に渡した項目は抽選せずにその値を使う */
export const pickRun = (random: Random, fixed: Partial<DriftRun> = {}): DriftRun => ({
  pattern: fixed.pattern ?? pickPattern(random),
  direction: fixed.direction ?? (random() < 0.5 ? 1 : -1),
  turn: fixed.turn ?? (random() < 0.5 ? 1 : -1),
  variation: fixed.variation ?? { start: random(), end: random(), middle: random() },
});

/** 次の走行までの間隔 (秒) を抽選する */
export const pickInterval = (random: Random) =>
  INTERVAL.min + (INTERVAL.max - INTERVAL.min) * random();

const isTandem = ({ pattern }: DriftRun) => pattern === "tandem" || pattern === "tandem-transition";

export const carCount = (run: DriftRun) => (isTandem(run) ? 2 : 1);

const mix = ({ min, max }: { min: number; max: number }, t: number) => min + (max - min) * t;

const cruiseSpeed = (halfLength: number) => {
  const distance = halfLength * 2;
  return distance / clamp(distance / CRUISE_SPEED, CROSSING.min, CROSSING.max);
};

/** スピンの各段階の時刻と位置。狭い画面でも車が画面に収まって止まるよう、中央の少し先で止める */
const spinTimeline = (halfLength: number) => {
  const speed = cruiseSpeed(halfLength);
  // NOTE: 一定の割合で減速するため、止まるまでの距離は 速さ × 時間 / 2
  const brakingDistance = (speed * SPIN_TIME) / 2;
  const startX = -brakingDistance * 0.8;
  const startTime = (startX + halfLength) / speed;
  const leaveTime = startTime + SPIN_TIME + SPIN_REST;
  const stopX = startX + brakingDistance;
  return {
    speed,
    startX,
    startTime,
    leaveTime,
    endTime: leaveTime + Math.sqrt((2 * (halfLength - stopX)) / LEAVE_ACCELERATION),
  };
};

export type DriftPlan = {
  run: DriftRun;
  halfLength: number;
  /** すべての車が走り抜けるまでの時間 (秒) */
  duration: number;
  /** 進む向きの位置 x での、car 台目 (0 始まり) の奥行きの位置と軌道の傾き */
  pathAt: (x: number, car: number) => { z: number; slope: number };
  turn: DriftRun["turn"];
};

/**
 * 抽選した走行の軌道を決める
 *
 * - 通常のドリフト・追走: 1 つのコーナー。両端が同じ側にある弧を描く。追走の 2 台目は少し内側のラインを通る
 * - 振っ返し・スピン: S 字。曲がる向きが変わる所で振っ返す (スピンはそこで失敗する)。追走の 2 台目は、振っ返す所で 1 台目のラインと交差し、前後とも少し内側を通る
 */
export const planRun = (run: DriftRun, road: DriftRoad): DriftPlan => {
  const { start, end, middle } = run.variation;
  const corner = run.pattern === "drift" || run.pattern === "tandem";
  const height = mix(corner ? CORNER_HEIGHT : WAVE_HEIGHT, middle);
  const middleZ = road.depthAt(height);
  let { turn } = run;
  if (corner && height < TURN_LIMIT.min) turn = 1;
  if (corner && height > TURN_LIMIT.max) turn = -1;

  // NOTE: 奥ほど画面に映る幅が広いため、軌道のうち最も奥の位置でも画面の外から始まる距離にする
  const near = road.halfLengthAt(middleZ);
  const cornerRise = turn === -1 ? CORNER_RISE.max : 0;
  const tandemRise = isTandem(run) && (!corner || turn === -1) ? TANDEM_OFFSET.max : 0;
  const halfLength = road.halfLengthAt(
    middleZ - near * (corner ? cornerRise : WAVE_RISE + WAVE_TILT) - tandemRise,
  );
  const shape = { run, halfLength, turn };
  const distance = halfLength * 2 + (carCount(run) - 1) * TANDEM_GAP;

  if (corner) {
    const startRise = turn * mix(CORNER_RISE, start) * halfLength;
    const endRise = turn * mix(CORNER_RISE, end) * halfLength;
    // NOTE: 両端と中央の 3 点を通る放物線
    const a = (startRise + endRise) / (2 * halfLength ** 2);
    const b = (endRise - startRise) / (2 * halfLength);
    // NOTE: 2 台のラインが平行に見えないよう、ずれる距離を登場するときから去るときまで少しずつ変える
    const startOffset = turn * mix(TANDEM_OFFSET, start);
    const endOffset = turn * mix(TANDEM_OFFSET, end);
    const offsetSlope = (endOffset - startOffset) / (2 * halfLength);
    const offsetAt = (x: number) => (startOffset + endOffset) / 2 + offsetSlope * x;
    return {
      ...shape,
      duration: distance / cruiseSpeed(halfLength),
      pathAt: (x, car) => ({
        z: middleZ + a * x ** 2 + b * x + car * offsetAt(x),
        slope: 2 * a * x + b + car * offsetSlope,
      }),
    };
  }

  const center = run.pattern === "spin" ? spinTimeline(halfLength).startX : 0;
  const wave = turn * WAVE_RISE * halfLength;
  const frequency = Math.PI / halfLength;
  const tilt = (end - start) * WAVE_TILT;
  const offset = -turn * mix(TANDEM_OFFSET, start);
  return {
    ...shape,
    duration:
      run.pattern === "spin"
        ? spinTimeline(halfLength).endTime
        : distance / cruiseSpeed(halfLength),
    pathAt: (x, car) => {
      const phase = frequency * (x - center);
      // NOTE: 内側になる側が振っ返す所で入れ替わる。S 字の頂点より外側では、ずれる距離を保つ
      const offsetPhase = clamp(phase, -Math.PI / 2, Math.PI / 2);
      return {
        z: middleZ + wave * Math.sin(phase) + tilt * x + car * offset * Math.sin(offsetPhase),
        slope:
          wave * frequency * Math.cos(phase) +
          tilt +
          car * offset * frequency * Math.cos(offsetPhase),
      };
    },
  };
};

/** 前輪は進む向きへ向ける (カウンターステア) */
const counterSteer = (slip: number) => clamp(-slip, -MAX_STEER, MAX_STEER);

const slideSmoke = (slip: number) => clamp(Math.abs(Math.sin(slip)) * 1.5, 0, 1);

/** 軌道の上の位置と車体の角度から、車の状態を作る */
const poseOnPath = (
  plan: DriftPlan,
  car: number,
  x: number,
  motion: { slip: number; speed: number; steer: number; smoke: number },
): CarPose => {
  const { z, slope } = plan.pathAt(x, car);
  return {
    ...motion,
    x,
    z,
    // NOTE: 手前 (+z) へ曲がる向きが、回転の負の向き
    heading: motion.slip - Math.atan(slope),
    speed: motion.speed * Math.hypot(1, slope),
  };
};

const sampleDrift = (plan: DriftPlan, car: number, time: number): CarPose => {
  const speed = cruiseSpeed(plan.halfLength);
  const x = -plan.halfLength + speed * time - car * TANDEM_GAP;
  // NOTE: 角度を一定にすると滑っているように見えないため、わずかに揺らす。追走の 2 台目は揺れをずらす
  const wobble = Math.sin(time * 3.1 - car * 0.9) * 0.07;
  // NOTE: 車体の鼻先は、曲がる向きの内側へ向ける
  let slip = -plan.turn * (DRIFT_ANGLE + wobble);
  if (plan.run.pattern === "transition" || plan.run.pattern === "tandem-transition") {
    // NOTE: 曲がる向きが変わる所 (x = 0) で、車体が進む向きを向くようにする
    slip *= 1 - 2 * smoothstep((x / speed + TRANSITION_TIME / 2) / TRANSITION_TIME);
  }
  return poseOnPath(plan, car, x, {
    slip,
    speed,
    steer: counterSteer(slip),
    smoke: slideSmoke(slip),
  });
};

const sampleSpin = (plan: DriftPlan, time: number): CarPose => {
  const line = spinTimeline(plan.halfLength);
  if (time < line.startTime) return sampleDrift(plan, 0, time);

  const entry = sampleDrift(plan, 0, line.startTime);
  const sliding = clamp((time - line.startTime) / SPIN_TIME, 0, 1);
  const leaving = Math.max(0, time - line.leaveTime);
  // NOTE: 振っ返しで反対を向いた勢いのまま 1 回転し、進む向きを向いて止まる
  const turned = smoothstep(sliding ** 0.85);
  const x =
    line.startX +
    line.speed * SPIN_TIME * (sliding - sliding ** 2 / 2) +
    (LEAVE_ACCELERATION * leaving ** 2) / 2;
  return poseOnPath(plan, 0, x, {
    slip: entry.slip + (plan.turn * 2 * Math.PI - entry.slip) * turned,
    speed: leaving > 0 ? LEAVE_ACCELERATION * leaving : line.speed * (1 - sliding),
    // NOTE: 切り返しに反応できず、カウンターを当てたまま回り、止まるまでに戻す
    steer: entry.steer * (1 - turned),
    smoke: leaving > 0 ? Math.max(0, 0.7 - leaving) : clamp(line.speed * (1 - sliding) * 0.4, 0, 1),
  });
};

/** 走り始めてから time 秒後の、car 台目 (0 始まり) の状態 */
export const samplePose = (plan: DriftPlan, car: number, time: number): CarPose =>
  plan.run.pattern === "spin" ? sampleSpin(plan, time) : sampleDrift(plan, car, time);
