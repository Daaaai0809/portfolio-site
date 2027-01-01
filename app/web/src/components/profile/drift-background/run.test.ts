import { describe, expect, test } from "bun:test";
import {
  carCount,
  type DriftPattern,
  type DriftRoad,
  type DriftRun,
  pickInterval,
  pickRun,
  planRun,
  samplePose,
} from "./run";

/** 渡した値を順に返す乱数 */
const sequence = (...values: number[]) => {
  let index = 0;
  return () => values[index++] ?? 0;
};

/** 奥ほど広く映る路面 */
const road: DriftRoad = {
  depthAt: (height) => (height - 0.87) * 24,
  halfLengthAt: (z) => 14 - z * 0.3,
};
const TURNS = [1, -1] as const;
const VARIATIONS = [0, 0.5, 1].flatMap((start) =>
  [0, 0.5, 1].flatMap((end) => [0, 0.25, 0.5, 0.75, 1].map((middle) => ({ start, end, middle }))),
);
const plan = (
  pattern: DriftPattern,
  turn: 1 | -1 = -1,
  variation: DriftRun["variation"] = { start: 0.3, end: 0.5, middle: 0.5 },
) => planRun({ pattern, direction: 1, turn, variation }, road);
const PATTERNS: DriftPattern[] = ["drift", "transition", "spin", "tandem", "tandem-transition"];

describe("pickRun", () => {
  test("10% で追走、そのうち半分が振っ返し", () => {
    expect(pickRun(sequence(0, 0.49)).pattern).toBe("tandem-transition");
    expect(pickRun(sequence(0.099, 0.5)).pattern).toBe("tandem");
  });

  test("30% で振っ返し、そのうち 30% がスピン", () => {
    expect(pickRun(sequence(0.1, 0.29)).pattern).toBe("spin");
    expect(pickRun(sequence(0.1, 0.3)).pattern).toBe("transition");
    expect(pickRun(sequence(0.399, 0.99)).pattern).toBe("transition");
  });

  test("残りは通常のドリフト", () => {
    expect(pickRun(sequence(0.401)).pattern).toBe("drift");
    expect(pickRun(sequence(0.999)).pattern).toBe("drift");
  });

  test("全体では 通常 60% / 振っ返し 21% / スピン 9% / 追走 5% / 追走の振っ返し 5% になる", () => {
    const count = { drift: 0, transition: 0, spin: 0, tandem: 0, "tandem-transition": 0 };
    const steps = 100;
    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < steps; j++) {
        count[pickRun(sequence((i + 0.5) / steps, (j + 0.5) / steps)).pattern]++;
      }
    }
    expect(count).toEqual({
      drift: 6000,
      transition: 2100,
      spin: 900,
      tandem: 500,
      "tandem-transition": 500,
    });
  });

  test("左右どちらからも来る", () => {
    expect(pickRun(sequence(0.9, 0.49)).direction).toBe(1);
    expect(pickRun(sequence(0.9, 0.5)).direction).toBe(-1);
  });

  test("曲がる向きと高さがばらつく", () => {
    expect(pickRun(sequence(0.9, 0, 0.49)).turn).toBe(1);
    expect(pickRun(sequence(0.9, 0, 0.5, 0.1, 0.2, 0.3))).toMatchObject({
      turn: -1,
      variation: { start: 0.1, end: 0.2, middle: 0.3 },
    });
  });

  test("固定した項目は抽選しない", () => {
    expect(pickRun(sequence(0.9, 0.9), { pattern: "spin", direction: 1 })).toMatchObject({
      pattern: "spin",
      direction: 1,
    });
  });
});

test("pickInterval は 2〜5 秒", () => {
  expect(pickInterval(() => 0)).toBe(2);
  expect(pickInterval(() => 1)).toBe(5);
});

describe("samplePose", () => {
  for (const pattern of PATTERNS) {
    for (const turn of TURNS) {
      test(`${pattern} (${turn}): 画面の外から始まり、反対側の画面の外で終わる`, () => {
        for (const variation of VARIATIONS) {
          const target = plan(pattern, turn, variation);
          for (let car = 0; car < carCount(target.run); car++) {
            const start = samplePose(target, car, 0);
            const end = samplePose(target, car, target.duration);
            expect(start.x).toBeLessThanOrEqual(-road.halfLengthAt(start.z) + 0.5);
            expect(end.x).toBeGreaterThanOrEqual(road.halfLengthAt(end.z) - 0.5);
          }
        }
      });

      test(`${pattern} (${turn}): 後戻りせず、位置・向きが飛ばない。上下より左右に大きく動く`, () => {
        for (const variation of VARIATIONS) {
          const target = plan(pattern, turn, variation);
          const step = 1 / 120;
          let previous = samplePose(target, 0, 0);
          for (let time = step; time < target.duration; time += step) {
            const pose = samplePose(target, 0, time);
            expect(pose.x).toBeGreaterThanOrEqual(previous.x - 1e-9);
            expect(pose.x - previous.x).toBeLessThan(0.2);
            // NOTE: 追走で画面の外にいる車は対象外 (1 台目だけを見るため、走り抜けた後が当たる)
            if (pose.x <= target.halfLength) {
              expect(Math.abs(pose.z - previous.z)).toBeLessThanOrEqual(pose.x - previous.x + 1e-9);
            }
            expect(Math.abs(pose.heading - previous.heading)).toBeLessThan(0.1);
            expect(Math.abs(pose.steer - previous.steer)).toBeLessThan(0.1);
            previous = pose;
          }
        }
      });
    }
  }

  test("登場する高さは走行ごとに変わる", () => {
    const startZ = (start: number, middle: number) =>
      samplePose(plan("drift", -1, { start, end: 0.5, middle }), 0, 0).z;
    expect(Math.abs(startZ(0, 0.5) - startZ(1, 0.5))).toBeGreaterThan(2);
    expect(Math.abs(startZ(0.5, 0.5) - startZ(0.5, 1))).toBeGreaterThan(2);
  });

  test("通常のドリフトは 1 つの向きに曲がり、鼻先を内側に向け続ける", () => {
    for (const turn of TURNS) {
      const target = plan("drift", turn, { start: 0.3, end: 0.5, middle: 0.5 });
      const at = (rate: number) => samplePose(target, 0, target.duration * rate);
      // NOTE: 奥 (-z) への向きが、回転の正の向き
      expect(Math.sign(at(1).heading - at(0).heading)).toBe(-turn);
      for (const rate of [0, 0.5, 1]) expect(at(rate).slip * -turn).toBeGreaterThan(0.5);
    }
  });

  test("追走の 2 台目は、1 台目より少し内側のラインを通る", () => {
    for (const turn of TURNS) {
      for (const variation of VARIATIONS) {
        const target = plan("tandem", turn, variation);
        for (const rate of [-1, -0.5, 0, 0.5, 1]) {
          const x = target.halfLength * rate;
          // NOTE: 曲がる向き (turn) の側が、コーナーの内側
          const offset = (target.pathAt(x, 1).z - target.pathAt(x, 0).z) * target.turn;
          expect(offset).toBeGreaterThanOrEqual(0.7 - 1e-9);
          expect(offset).toBeLessThanOrEqual(1.5 + 1e-9);
        }
      }
    }
  });

  test("上端の近くでは手前へ、下端の近くでは奥へ曲がる", () => {
    const turnAt = (turn: 1 | -1, middle: number) =>
      plan("drift", turn, { start: 0.5, end: 0.5, middle }).turn;
    expect(turnAt(-1, 0)).toBe(1);
    expect(turnAt(1, 1)).toBe(-1);
  });

  test("振っ返しは、曲がる向きと車体の向きが途中で反対になる", () => {
    const target = plan("transition");
    const curve = (x: number) => target.pathAt(x + 0.1, 0).slope - target.pathAt(x - 0.1, 0).slope;
    const half = target.halfLength / 2;
    expect(Math.sign(curve(-half))).toBe(-Math.sign(curve(half)));
    const start = samplePose(target, 0, 0).slip;
    const end = samplePose(target, 0, target.duration).slip;
    expect(Math.abs(start)).toBeGreaterThan(0.5);
    expect(Math.abs(end)).toBeGreaterThan(0.5);
    expect(Math.sign(start)).toBe(-Math.sign(end));
  });

  test("追走の振っ返しは、2 台とも同じ所で続けて切り返し、2 台目は前後とも内側を通る", () => {
    for (const turn of TURNS) {
      const target = plan("tandem-transition", turn);
      const switchTime = (car: number) => {
        const sign = Math.sign(samplePose(target, car, 0).slip);
        let time = 0;
        while (Math.sign(samplePose(target, car, time).slip) === sign) time += 1 / 120;
        return time;
      };
      expect(samplePose(target, 0, switchTime(0)).x).toBeCloseTo(0, 0);
      expect(samplePose(target, 1, switchTime(1)).x).toBeCloseTo(0, 0);
      expect(switchTime(1)).toBeGreaterThan(switchTime(0));

      const offset = (x: number) => (target.pathAt(x, 1).z - target.pathAt(x, 0).z) * turn;
      expect(offset(-target.halfLength / 2)).toBeGreaterThanOrEqual(0.7);
      expect(offset(target.halfLength / 2)).toBeLessThanOrEqual(-0.7);
    }
  });

  test("スピンは 1 回転し、進む向きを向いて走り去る", () => {
    const target = plan("spin");
    const end = samplePose(target, 0, target.duration);
    expect(Math.abs(end.slip)).toBeCloseTo(2 * Math.PI);
    expect(end.steer).toBeCloseTo(0);
  });
});
