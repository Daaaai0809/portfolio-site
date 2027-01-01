import { BufferGeometry, Float32BufferAttribute } from "three";

/*
 * NB ロードスターをモチーフにした車体の形
 *
 * 座標は車体の前方が +x、上が +y、右が +z (単位は m)。原点は前後の車軸の中央の路面上。
 * 車体は、前後方向に並べた断面 (STATIONS) を滑らかにつないだ曲面で表し、
 * ライト・ドア・ボンネットなどの線は、その曲面の上に投影して作る
 */

export type Point = readonly [x: number, y: number, z: number];
export type Polyline = readonly Point[];

export const WHEEL = {
  radius: 0.3,
  width: 0.2,
  /** 車体の中央から前後の車軸までの距離 */
  axleX: 1.1325,
  /** 車体の中央からタイヤの外側の面までの距離 */
  outerZ: 0.84,
  /** ホイールアーチの半径 */
  archRadius: 0.36,
} as const;

/** 室内の開口部。角の丸い長方形で、車体の上面を抜く */
export const COCKPIT = {
  centerX: -0.14,
  halfLength: 0.6,
  halfWidth: 0.645,
  /** 開口部の縁より下の、室内の底の高さ */
  floorY: 0.59,
  /** 角の丸め具合 (大きいほど角ばる) */
  exponent: 6,
} as const;

/** 前後の位置ごとの断面。halfWidth: 最大の幅の半分、top: 中央の高さ、shoulder: フェンダーの高さ、sill: 下端の高さ */
const STATIONS = [
  { x: -1.97, halfWidth: 0.52, top: 0.62, shoulder: 0.58, sill: 0.38 },
  { x: -1.92, halfWidth: 0.68, top: 0.77, shoulder: 0.71, sill: 0.28 },
  { x: -1.7, halfWidth: 0.79, top: 0.86, shoulder: 0.79, sill: 0.21 },
  { x: -1.13, halfWidth: 0.84, top: 0.87, shoulder: 0.83, sill: 0.16 },
  { x: -0.6, halfWidth: 0.82, top: 0.82, shoulder: 0.78, sill: 0.15 },
  { x: 0, halfWidth: 0.8, top: 0.8, shoulder: 0.75, sill: 0.15 },
  { x: 0.5, halfWidth: 0.81, top: 0.82, shoulder: 0.75, sill: 0.15 },
  { x: 1.13, halfWidth: 0.84, top: 0.76, shoulder: 0.76, sill: 0.16 },
  { x: 1.55, halfWidth: 0.79, top: 0.66, shoulder: 0.66, sill: 0.18 },
  { x: 1.8, halfWidth: 0.68, top: 0.57, shoulder: 0.55, sill: 0.2 },
  { x: 1.91, halfWidth: 0.54, top: 0.5, shoulder: 0.48, sill: 0.24 },
  { x: 1.95, halfWidth: 0.4, top: 0.44, shoulder: 0.42, sill: 0.29 },
] as const;

const NOSE_X = 1.95;
const TAIL_X = -1.97;

const catmullRom = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 *
  (2 * p1 +
    (p2 - p0) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t +
    (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);

/** 断面の値を前後方向に滑らかに補間する */
const stationAt = (x: number) => {
  const last = STATIONS.length - 1;
  let index = 0;
  while (index < last - 1 && STATIONS[index + 1]!.x < x) index++;
  const at = (i: number) => STATIONS[Math.min(last, Math.max(0, i))]!;
  const [a, b, c, d] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
  const t = Math.min(1, Math.max(0, (x - b.x) / (c.x - b.x)));
  const mix = (key: "halfWidth" | "top" | "shoulder" | "sill") =>
    catmullRom(a[key], b[key], c[key], d[key], t);
  return {
    halfWidth: mix("halfWidth"),
    top: mix("top"),
    shoulder: mix("shoulder"),
    sill: mix("sill"),
  };
};

const SECTION_STEPS = 32;

/** 右半分の断面の点 [z, y]。下端の中央から側面を通り、上端の中央までを並べる */
const sectionAt = (x: number): [z: number, y: number][] => {
  const { halfWidth: w, top, shoulder, sill } = stationAt(x);
  const height = shoulder - sill;
  const controls: [number, number][] = [
    [0, sill],
    [w * 0.84, sill],
    [w * 0.96, sill + height * 0.25],
    [w, sill + height * 0.58],
    [w * 0.95, sill + height * 0.88],
    [w * 0.8, shoulder + (top - shoulder) * 0.25 + 0.01],
    [w * 0.45, shoulder + (top - shoulder) * 0.8],
    [0, top],
  ];
  const points: [number, number][] = [];
  const segments = controls.length - 1;
  for (let step = 0; step <= SECTION_STEPS; step++) {
    const position = (step / SECTION_STEPS) * segments;
    const index = Math.min(segments - 1, Math.floor(position));
    const t = position - index;
    const at = (i: number) => controls[Math.min(segments, Math.max(0, i))]!;
    const [a, b, c, d] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    points.push([
      Math.max(0, catmullRom(a[0], b[0], c[0], d[0], t)),
      catmullRom(a[1], b[1], c[1], d[1], t),
    ]);
  }
  return points;
};

/** 車体の上面の高さ */
const topAt = (x: number, z: number) => {
  const section = sectionAt(x);
  const target = Math.abs(z);
  for (let i = section.length - 1; i > 0; i--) {
    const [z1, y1] = section[i]!;
    const [z0, y0] = section[i - 1]!;
    if (target >= z1 && target <= z0) return y1 + ((y0 - y1) * (target - z1)) / (z0 - z1 || 1);
  }
  return stationAt(x).shoulder;
};

/** 車体の側面の、中央からの距離。高さが車体の外なら undefined */
const sideAt = (x: number, y: number) => {
  const section = sectionAt(x);
  let widest: number | undefined;
  for (let i = 1; i < section.length; i++) {
    const [z0, y0] = section[i - 1]!;
    const [z1, y1] = section[i]!;
    if ((y - y0) * (y - y1) > 0 || y0 === y1) continue;
    const z = z0 + ((z1 - z0) * (y - y0)) / (y1 - y0);
    widest = Math.max(widest ?? 0, z);
  }
  return widest;
};

/** 車体の前端・後端の面の前後の位置 */
const endAt = (end: "nose" | "tail", y: number, z: number) => {
  const [tip, inner] = end === "nose" ? [NOSE_X, 1.2] : [TAIL_X, -1.4];
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    const x = tip + ((inner - tip) * i) / steps;
    const side = sideAt(x, y);
    if (side !== undefined && side >= Math.abs(z)) return x;
  }
  return inner;
};

const range = (from: number, to: number, steps: number) =>
  Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);

const mirror = (line: Polyline): Polyline => line.map(([x, y, z]) => [x, y, -z] as const);
const bothSides = (line: Polyline) => [line, mirror(line)];

const ellipse = (steps: number, point: (cos: number, sin: number) => Point): Polyline =>
  range(0, Math.PI * 2, steps).map((angle) => point(Math.cos(angle), Math.sin(angle)));

/** 折れ線を細かく分け、点ごとに変換する (曲面に沿わせるため) */
const trace = (
  corners: readonly (readonly [number, number])[],
  point: (a: number, b: number) => Point,
): Polyline =>
  corners.slice(1).flatMap((to, i) => {
    const from = corners[i]!;
    const steps = 12;
    return range(0, 1, steps)
      .slice(i === 0 ? 0 : 1)
      .map((t) => point(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t));
  });

/** 折れ線の角を丸める。両端の点は動かさない */
const round = (corners: readonly (readonly [number, number])[], times = 2) => {
  let points = corners;
  for (let i = 0; i < times; i++) {
    const cut = points.slice(1).flatMap((to, index) => {
      const from = points[index]!;
      const at = (t: number) =>
        [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t] as const;
      return [at(0.25), at(0.75)];
    });
    points = [points[0]!, ...cut.slice(1, -1), points.at(-1)!];
  }
  return points;
};

const onTop = (x: number, z: number): Point => [x, topAt(x, z), z];
const onSide = (x: number, y: number): Point => [x, y, sideAt(x, y) ?? 0];
const onNose = (y: number, z: number): Point => [endAt("nose", y, z), y, z];
const onTail = (y: number, z: number): Point => [endAt("tail", y, z), y, z];

/** 車体の曲面 */
export const createBodyGeometry = () => {
  const columns = range(TAIL_X, NOSE_X, 72);
  const positions: number[] = [];
  const indices: number[] = [];
  // NOTE: 1 つの断面を、右の下端 → 上端 → 左の下端の順に並べる
  const rowLength = SECTION_STEPS * 2 + 1;
  for (const x of columns) {
    const right = sectionAt(x);
    const left = right.slice(0, -1).reverse();
    for (const [z, y] of right) positions.push(x, y, z);
    for (const [z, y] of left) positions.push(x, y, -z);
  }
  for (let column = 0; column < columns.length - 1; column++) {
    for (let row = 0; row < rowLength - 1; row++) {
      const a = column * rowLength + row;
      const b = a + rowLength;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  // NOTE: 前端・後端の断面を、中央の点とつないで塞ぐ
  for (const [column, reversed] of [
    [0, true],
    [columns.length - 1, false],
  ] as const) {
    const { top, sill } = stationAt(columns[column]!);
    const center = positions.length / 3;
    positions.push(columns[column]!, (top + sill) / 2, 0);
    for (let row = 0; row < rowLength - 1; row++) {
      const a = column * rowLength + row;
      if (reversed) indices.push(center, a, a + 1);
      else indices.push(center, a + 1, a);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

/** 車体に描く線 (ライト・ドア・ボンネット・フロントガラス・座席など) */
export const createBodyLines = (): Polyline[] => {
  const lines: Polyline[] = [];

  // ボンネット
  lines.push(
    ...bothSides(
      trace(
        round([
          [0.66, 0],
          [0.6, 0.5],
          [0.72, 0.61],
          [1.2, 0.57],
          [1.68, 0.42],
          [1.78, 0],
        ]),
        onTop,
      ),
    ),
  );
  // ヘッドライト (NB は固定式の丸みのある楕円)
  for (const scale of [1, 0.55]) {
    lines.push(
      ...bothSides(
        ellipse(28, (cos, sin) =>
          onTop(1.64 + 0.15 * scale * cos - 0.07 * scale * sin, 0.53 + 0.11 * scale * sin),
        ),
      ),
    );
  }
  // フロントの開口部 (横長の楕円) とウインカー
  lines.push(ellipse(36, (cos, sin) => onNose(0.335 + 0.055 * sin, 0.33 * cos)));
  lines.push(
    ...bothSides(ellipse(16, (cos, sin) => onNose(0.36 + 0.028 * sin, 0.52 + 0.06 * cos))),
  );

  // ホイールアーチ
  for (const axle of [WHEEL.axleX, -WHEEL.axleX]) {
    lines.push(
      ...bothSides(
        range(-0.3, Math.PI + 0.3, 30).map((angle) =>
          onSide(
            axle + WHEEL.archRadius * Math.cos(angle),
            WHEEL.radius + WHEEL.archRadius * Math.sin(angle),
          ),
        ),
      ),
    );
  }
  // サイドシル・ドア・ドアノブ
  lines.push(...bothSides(range(-0.76, 0.76, 16).map((x) => onSide(x, 0.24))));
  lines.push(
    ...bothSides(
      trace(
        round([
          [0.5, 0.72],
          [0.55, 0.5],
          [0.48, 0.27],
          [-0.48, 0.27],
          [-0.62, 0.5],
          [-0.6, 0.74],
        ]),
        onSide,
      ),
    ),
  );
  lines.push(...bothSides(range(-0.52, -0.36, 4).map((x) => onSide(x, 0.64))));
  // 側面のキャラクターライン
  lines.push(...bothSides(range(-0.72, 0.72, 20).map((x) => onSide(x, 0.55))));

  // 室内の開口部
  lines.push(
    ellipse(72, (cos, sin) => {
      const corner = (value: number) =>
        Math.sign(value) * Math.abs(value) ** (2 / COCKPIT.exponent);
      return onTop(
        COCKPIT.centerX + COCKPIT.halfLength * corner(cos),
        COCKPIT.halfWidth * corner(sin),
      );
    }),
  );
  // 後ろにたたんだ幌
  lines.push(
    ...bothSides(
      trace(
        round([
          [-0.72, 0.56],
          [-0.98, 0.52],
          [-1.06, 0],
        ]),
        (x, z) => [x, topAt(x, z) + 0.03, z],
      ),
    ),
  );

  // フロントガラス (外枠と内枠)
  for (const inset of [0, 0.045]) {
    const baseZ = 0.64 - inset;
    const topZ = 0.53 - inset;
    const topY = 1.2 - inset;
    lines.push([
      ...range(-1, 1, 16).map((t): Point => {
        const x = 0.6 - 0.16 * t * t;
        return [x, topAt(x, baseZ * t) + inset * 0.6, baseZ * t];
      }),
      ...range(1, -1, 16).map((t): Point => [0.14 - 0.08 * t * t, topY - 0.05 * t * t, topZ * t]),
      [0.44, topAt(0.44, baseZ) + inset * 0.6, -baseZ],
    ]);
  }
  // ルームミラー
  lines.push(ellipse(14, (cos, sin) => [0.16, 1.1 + 0.025 * sin, 0.1 * cos]));

  // 座席 (ヘッドレスト一体の背もたれ)。正面と背面の輪郭をつないで厚みを出す
  for (const seat of [0.35, -0.35]) {
    const outline: (readonly [number, number])[] = [
      [0.22, 0.62],
      [0.21, 0.86],
      [0.13, 0.94],
      [0.11, 1.05],
      [0.07, 1.09],
      [-0.07, 1.09],
      [-0.11, 1.05],
      [-0.13, 0.94],
      [-0.21, 0.86],
      [-0.22, 0.62],
    ];
    const face = (offset: number): Polyline =>
      outline.map(([z, y]) => [-0.36 - (y - 0.6) * 0.3 + offset, y, seat + z] as const);
    const [front, back] = [face(0), face(-0.1)];
    lines.push(front, back);
    for (const i of [1, 4, 5, 8]) lines.push([front[i]!, back[i]!]);
  }
  // ハンドル (右ハンドル)
  lines.push(
    ellipse(22, (cos, sin) => [0.24 + 0.07 * sin, 0.86 + 0.15 * sin, 0.35 + 0.17 * cos]),
    [
      [0.24, 0.86, 0.19],
      [0.24, 0.86, 0.51],
    ],
  );
  // ドアミラー
  for (const offset of [0, 0.07]) {
    lines.push(
      ...bothSides(
        ellipse(16, (cos, sin) => [0.38 + offset, 0.87 + 0.055 * sin, 0.84 + 0.085 * cos]),
      ),
    );
  }

  // トランク・テールランプ・ナンバープレート・リアバンパー
  lines.push(
    ...bothSides(
      trace(
        round([
          [-1.14, 0],
          [-1.16, 0.5],
          [-1.3, 0.57],
          [-1.8, 0.5],
          [-1.88, 0],
        ]),
        onTop,
      ),
    ),
  );
  for (const scale of [1, 0.5]) {
    lines.push(
      ...bothSides(
        ellipse(24, (cos, sin) => onTail(0.61 + 0.06 * scale * sin, 0.5 + 0.13 * scale * cos)),
      ),
    );
  }
  lines.push(
    trace(
      [
        [0.66, -0.18],
        [0.66, 0.18],
        [0.54, 0.18],
        [0.54, -0.18],
        [0.66, -0.18],
      ],
      onTail,
    ),
  );
  lines.push(range(-0.6, 0.6, 24).map((z) => onTail(0.47, z)));

  return lines;
};

/** 車輪に描く線。車輪の中心を原点とし、外側の面を +z とする */
export const createWheelLines = (): Polyline[] => {
  const z = WHEEL.width / 2 + 0.004;
  const circle = (radius: number, steps: number) =>
    ellipse(steps, (cos, sin) => [radius * cos, radius * sin, z]);
  const rim = WHEEL.radius * 0.72;
  const lines = [circle(WHEEL.radius * 0.97, 32), circle(rim, 28), circle(0.04, 10)];
  const spokes = 5;
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2;
    for (const offset of [-0.16, 0.16]) {
      lines.push([
        [0.04 * Math.cos(angle + offset * 2), 0.04 * Math.sin(angle + offset * 2), z],
        [rim * Math.cos(angle + offset), rim * Math.sin(angle + offset), z],
      ]);
    }
  }
  return lines;
};
