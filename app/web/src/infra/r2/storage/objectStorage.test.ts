import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { StoredSizeMismatchError } from "../../../domain/storage/storage";
import { ObjectStorage } from "./objectStorage";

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

/** R2 の代わり (保存した中身を Map に持つ) */
const createBucket = () => {
  const store = new Map<string, { bytes: number[]; contentType?: string }>();
  const bucket = {
    put: async (
      key: string,
      value: Uint8Array | ReadableStream<Uint8Array>,
      options?: { httpMetadata?: { contentType?: string } },
    ) => {
      const bytes =
        value instanceof ReadableStream
          ? new Uint8Array(await new Response(value).arrayBuffer())
          : value;
      store.set(key, { bytes: [...bytes], contentType: options?.httpMetadata?.contentType });
    },
    delete: async (key: string) => {
      store.delete(key);
    },
    head: async (key: string) => (store.has(key) ? {} : null),
  };
  return {
    store,
    storage: new ObjectStorage(bucket as unknown as R2Bucket, "https://cdn.example.com/"),
  };
};

const streamOf = (...chunks: number[][]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new Uint8Array(chunk));
      controller.close();
    },
  });

describe("ObjectStorage", () => {
  test("中身と形式を保存し、配信 URL を作る", async () => {
    const { store, storage } = createBucket();
    await storage.put("blogs/a.png", new Uint8Array([1, 2]), "image/png");
    expect(store.get("blogs/a.png")).toEqual({ bytes: [1, 2], contentType: "image/png" });
    expect(await storage.exists("blogs/a.png")).toBe(true);
    expect(storage.getUrl("blogs/a.png")).toBe("https://cdn.example.com/blogs/a.png");
  });

  test("ストリームは分けて届いても、宣言したサイズどおりならそのまま保存する", async () => {
    const { store, storage } = createBucket();
    await storage.putStream("blogs/a.mp4", streamOf([1, 2], [3], [4, 5]), 5, "video/mp4");
    expect(store.get("blogs/a.mp4")).toEqual({ bytes: [1, 2, 3, 4, 5], contentType: "video/mp4" });
  });

  test("ストリームの実際のサイズが宣言と違えば StoredSizeMismatchError にし、保存しない", async () => {
    const { store, storage } = createBucket();
    const short = storage.putStream("blogs/a.mp4", streamOf([1, 2, 3]), 5, "video/mp4");
    expect(await short.catch((e: unknown) => e)).toBeInstanceOf(StoredSizeMismatchError);
    const long = storage.putStream("blogs/b.mp4", streamOf([1, 2], [3]), 2, "video/mp4");
    expect(await long.catch((e: unknown) => e)).toBeInstanceOf(StoredSizeMismatchError);
    expect([...store.keys()]).toEqual([]);
  });
});

describe("list", () => {
  test("続きがあればすべてのページを取得し、キーと保存した日時を返す", async () => {
    const uploaded = new Date("2026-12-01T00:00:00Z");
    const calls: R2ListOptions[] = [];
    const bucket = {
      list: async (options: R2ListOptions) => {
        calls.push(options);
        return options.cursor
          ? { objects: [{ key: "blogs/b.png", uploaded }], truncated: false }
          : { objects: [{ key: "blogs/a.png", uploaded }], truncated: true, cursor: "next" };
      },
    };
    const storage = new ObjectStorage(bucket as unknown as R2Bucket, "https://cdn.example.com");
    expect(await storage.list("blogs/")).toEqual([
      { key: "blogs/a.png", uploadedAt: uploaded },
      { key: "blogs/b.png", uploadedAt: uploaded },
    ]);
    expect(calls).toEqual([
      { prefix: "blogs/", cursor: undefined },
      { prefix: "blogs/", cursor: "next" },
    ]);
  });
});
