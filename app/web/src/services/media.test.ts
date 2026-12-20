import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { MAX_IMAGE_SIZE, MAX_VIDEO_SIZE } from "@portfolio/schema";
import type { ServiceContext } from "./context";
import { matchesVideoSignature, readAll, readHead, uploadMedia } from "./media";

// NOTE: Workers の FixedLengthStream は Bun にないため、宣言した長さと違えばエラーにする TransformStream で代わりにする
const original = (globalThis as { FixedLengthStream?: unknown }).FixedLengthStream;
beforeAll(() => {
  (globalThis as { FixedLengthStream?: unknown }).FixedLengthStream = class extends TransformStream<
    Uint8Array,
    Uint8Array
  > {
    constructor(length: number) {
      let total = 0;
      super({
        transform(chunk, controller) {
          total += chunk.byteLength;
          if (total > length) throw new Error("too long");
          controller.enqueue(chunk);
        },
        flush() {
          if (total !== length) throw new Error("too short");
        },
      });
    }
  };
});
afterAll(() => {
  (globalThis as { FixedLengthStream?: unknown }).FixedLengthStream = original;
});

/** チャンクごとに流す byte stream */
const streamOf = (...chunks: number[][]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new Uint8Array(chunk));
      controller.close();
    },
  });

/** R2 の代わり (保存した中身を Map に持つ) */
const createBucket = () => {
  const store = new Map<string, { bytes: Uint8Array; contentType?: string }>();
  return {
    store,
    put: async (
      key: string,
      value: ArrayBuffer | ReadableStream<Uint8Array>,
      options?: { httpMetadata?: { contentType?: string } },
    ) => {
      const bytes =
        value instanceof ReadableStream
          ? new Uint8Array(await new Response(value).arrayBuffer())
          : new Uint8Array(value);
      store.set(key, { bytes, contentType: options?.httpMetadata?.contentType });
    },
    delete: async (key: string) => {
      store.delete(key);
    },
  };
};

const setup = () => {
  const bucket = createBucket();
  const ctx = {
    bucket,
    assetsBaseUrl: "https://assets.example.com",
  } as unknown as ServiceContext;
  return { bucket, ctx };
};

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3];
// NOTE: mp4 は 4 バイト目から "ftyp"
const MP4 = [0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d];
const WEBM = [0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3, 4, 5, 6, 7, 8];

describe("matchesVideoSignature", () => {
  test("先頭のバイト列で形式を判定する", () => {
    expect(matchesVideoSignature("video/mp4", new Uint8Array(MP4))).toBe(true);
    expect(matchesVideoSignature("video/webm", new Uint8Array(WEBM))).toBe(true);
    expect(matchesVideoSignature("video/mp4", new Uint8Array(WEBM))).toBe(false);
    expect(matchesVideoSignature("video/webm", new Uint8Array(PNG))).toBe(false);
  });
});

describe("readAll / readHead", () => {
  test("宣言したサイズと一致するときだけ中身を返す", async () => {
    expect(await readAll(streamOf([1, 2], [3]), 3)).toEqual(new Uint8Array([1, 2, 3]));
    expect(await readAll(streamOf([1, 2], [3]), 2)).toBeNull();
    expect(await readAll(streamOf([1, 2], [3]), 4)).toBeNull();
  });

  test("先頭は指定したバイト数を超えるまでチャンクを読む", async () => {
    const reader = streamOf([1, 2], [3, 4], [5]).getReader();
    expect(await readHead(reader, 3)).toEqual(new Uint8Array([1, 2, 3, 4]));
    expect((await reader.read()).value).toEqual(new Uint8Array([5]));
  });
});

describe("uploadMedia", () => {
  test("動画は分けて届いても、形式を確かめてそのまま保存する", async () => {
    const { bucket, ctx } = setup();
    const result = await uploadMedia(ctx, {
      kind: "blogs",
      contentType: "video/mp4",
      size: MP4.length + 3,
      data: streamOf(MP4.slice(0, 5), MP4.slice(5), [7, 8, 9]),
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.key).toMatch(/^blogs\/[0-9a-f-]{36}\.mp4$/);
    expect(result.data.url).toBe(`https://assets.example.com/${result.data.key}`);
    expect(bucket.store.get(result.data.key)).toEqual({
      bytes: new Uint8Array([...MP4, 7, 8, 9]),
      contentType: "video/mp4",
    });
  });

  test("動画の中身が形式と違えば保存しない", async () => {
    const { bucket, ctx } = setup();
    const result = await uploadMedia(ctx, {
      kind: "blogs",
      contentType: "video/webm",
      size: MP4.length,
      data: streamOf(MP4),
    });
    expect(!result.ok && result.error.message).toBe("ファイルの中身が形式と一致しません");
    expect(bucket.store.size).toBe(0);
  });

  test("動画の実際のサイズが宣言と違えば保存しない", async () => {
    const { bucket, ctx } = setup();
    const original = console.error;
    console.error = () => {};
    try {
      const result = await uploadMedia(ctx, {
        kind: "blogs",
        contentType: "video/webm",
        size: WEBM.length + 10,
        data: streamOf(WEBM),
      });
      expect(!result.ok && result.error.message).toBe("ファイルのサイズが宣言と一致しません");
      expect(bucket.store.size).toBe(0);
    } finally {
      console.error = original;
    }
  });

  test("画像は既存の画像と同じ検証をして保存する", async () => {
    const { bucket, ctx } = setup();
    const result = await uploadMedia(ctx, {
      kind: "blogs",
      contentType: "image/png",
      size: PNG.length,
      data: streamOf(PNG),
    });
    expect(result.ok && result.data.key).toMatch(/^blogs\/.+\.png$/);
    const svg = await uploadMedia(ctx, {
      kind: "blogs",
      contentType: "image/svg+xml",
      size: 41,
      data: streamOf([...new TextEncoder().encode("<svg><script>alert(1)</script></svg>     ")]),
    });
    expect(!svg.ok && svg.error.message).toBe("SVG に使用できない内容が含まれています");
    expect(bucket.store.size).toBe(1);
  });

  test("形式ごとの上限を超える・動画を置けない種別は、読まずに断る", async () => {
    const { ctx } = setup();
    const tooLarge = await uploadMedia(ctx, {
      kind: "blogs",
      contentType: "video/mp4",
      size: MAX_VIDEO_SIZE + 1,
      data: streamOf(MP4),
    });
    expect(!tooLarge.ok && tooLarge.error.fieldErrors?.data).toEqual([
      "ファイルサイズは 50MB 以下にしてください",
    ]);
    const largeImage = await uploadMedia(ctx, {
      kind: "blogs",
      contentType: "image/png",
      size: MAX_IMAGE_SIZE + 1,
      data: streamOf(PNG),
    });
    expect(!largeImage.ok && largeImage.error.fieldErrors?.data).toEqual([
      "ファイルサイズは 5MB 以下にしてください",
    ]);
    const video = await uploadMedia(ctx, {
      kind: "careers",
      contentType: "video/mp4",
      size: MP4.length,
      data: streamOf(MP4),
    });
    expect(!video.ok && video.error.fieldErrors?.contentType).toEqual([
      "この種別には動画を置けません",
    ]);
  });
});
