import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { MAX_IMAGE_SIZE, MAX_VIDEO_SIZE } from "@portfolio/schema";
import { type IStorage, StoredSizeMismatchError } from "../../domain/storage/storage";
import { MediaInteractor } from ".";

// NOTE: 保存先はメモリ上のモックに置き換え、検証と保存の流れだけを確かめる

class InMemoryStorage implements IStorage {
  files = new Map<string, { bytes: number[]; contentType: string }>();
  deleted: string[] = [];

  async list() {
    return [];
  }
  async exists(key: string) {
    return this.files.has(key);
  }
  async put(key: string, data: Uint8Array, contentType: string) {
    this.files.set(key, { bytes: [...data], contentType });
  }
  /** 実際の保存先と同じく、宣言したサイズと違えば StoredSizeMismatchError にする */
  async putStream(
    key: string,
    data: ReadableStream<Uint8Array>,
    size: number,
    contentType: string,
  ) {
    const bytes = new Uint8Array(await new Response(data).arrayBuffer());
    if (bytes.byteLength !== size) throw new StoredSizeMismatchError(key);
    this.files.set(key, { bytes: [...bytes], contentType });
  }
  async delete(key: string) {
    this.deleted.push(key);
    this.files.delete(key);
  }
  getUrl(key: string) {
    return `https://cdn.example.com/${key}`;
  }
}

const setup = () => {
  const storage = new InMemoryStorage();
  return { storage, interactor: new MediaInteractor(storage) };
};

/**
 * チャンクごとに流す byte stream。取り消されたかを state.cancelled で確かめる
 * open にすると最後まで流しても閉じない (送り元がまだ送っている途中の状況。閉じた stream は取り消しを受け取らない)
 */
const streamOf = (...chunks: number[][]) => streamWith({ open: false }, ...chunks);

const streamWith = ({ open }: { open: boolean }, ...chunks: number[][]) => {
  const state = { cancelled: false };
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new Uint8Array(chunk));
      if (!open) controller.close();
    },
    cancel() {
      state.cancelled = true;
    },
  });
  return Object.assign(stream, { state });
};

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2];
const MP4_HEAD = [0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d];
const UNSAFE_SVG = [...new TextEncoder().encode("<svg><script>alert(1)</script></svg>")];

describe("MediaInteractor.uploadImage", () => {
  test("画像を検証して {種別}/{UUID v7}.{拡張子} に保存し、配信 URL を返す", async () => {
    const { storage, interactor } = setup();
    const result = await interactor.uploadImage({
      kind: "careers",
      contentType: "image/png",
      data: new Uint8Array(PNG).buffer,
    });
    if (!result.ok) throw new Error(result.error.message);
    expect(result.data.key).toMatch(/^careers\/[0-9a-f-]{36}\.png$/);
    expect(result.data.url).toBe(`https://cdn.example.com/${result.data.key}`);
    expect(storage.files.get(result.data.key)).toEqual({ bytes: PNG, contentType: "image/png" });
  });

  test("中身が形式と違う・安全でない SVG は保存しない", async () => {
    const { storage, interactor } = setup();
    const mismatch = await interactor.uploadImage({
      kind: "careers",
      contentType: "image/jpeg",
      data: new Uint8Array(PNG).buffer,
    });
    expect(!mismatch.ok && mismatch.error.fieldErrors?.data).toEqual([
      "image/jpeg の画像ではありません",
    ]);
    const unsafe = await interactor.uploadImage({
      kind: "careers",
      contentType: "image/svg+xml",
      data: new Uint8Array(UNSAFE_SVG).buffer,
    });
    expect(!unsafe.ok && unsafe.error.message).toBe("SVG に使用できない内容が含まれています");
    expect(storage.files.size).toBe(0);
  });
});

describe("MediaInteractor.uploadProductThumbnail", () => {
  const PRODUCT_ID = "0193b2c4-0000-7000-8000-000000000001";
  const upload = (overrides: Record<string, unknown> = {}) => {
    const { storage, interactor } = setup();
    const result = interactor.uploadProductThumbnail({
      productId: PRODUCT_ID,
      contentType: "image/png",
      data: new Uint8Array(PNG).buffer,
      ...overrides,
    });
    return { storage, interactor, result };
  };

  test("product/thumbnail/{Product の ID}/{UUID v7}.{拡張子} に保存し、そのキーで削除できる", async () => {
    const { storage, interactor, result } = upload();
    const saved = await result;
    if (!saved.ok) throw new Error("failed");
    expect(saved.data.key).toMatch(
      new RegExp(`^product/thumbnail/${PRODUCT_ID}/[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f-]{21}\\.png$`),
    );
    expect((await interactor.deleteImage(saved.data.key)).ok).toBe(true);
    expect(storage.deleted).toEqual([saved.data.key]);
  });

  test("ID の形式の誤り・中身が形式と違う画像・動画は受け付けない", async () => {
    for (const overrides of [
      { productId: "../x" },
      { contentType: "image/jpeg" },
      { contentType: "video/mp4" },
      { data: new ArrayBuffer(0) },
    ]) {
      const result = await upload(overrides).result;
      expect(!result.ok && result.error.code).toBe("VALIDATION_ERROR");
    }
  });
});

describe("MediaInteractor.uploadMedia", () => {
  test("動画は分けて届いても、形式を確かめてそのまま保存する", async () => {
    const { storage, interactor } = setup();
    const chunks = [MP4_HEAD.slice(0, 5), MP4_HEAD.slice(5), [1, 2, 3]];
    const result = await interactor.uploadMedia({
      kind: "blogs",
      contentType: "video/mp4",
      size: 15,
      data: streamOf(...chunks),
    });
    if (!result.ok) throw new Error(result.error.message);
    expect(result.data.key).toMatch(/^blogs\/[0-9a-f-]{36}\.mp4$/);
    expect(storage.files.get(result.data.key)).toEqual({
      bytes: [...MP4_HEAD, 1, 2, 3],
      contentType: "video/mp4",
    });
  });

  test("動画の中身が形式と違えば、読むのをやめて保存しない", async () => {
    const { storage, interactor } = setup();
    const data = streamWith({ open: true }, PNG, [1, 2, 3, 4, 5]);
    const result = await interactor.uploadMedia({
      kind: "blogs",
      contentType: "video/webm",
      size: 15,
      data,
    });
    expect(!result.ok && result.error.message).toBe("ファイルの中身が形式と一致しません");
    expect(data.state.cancelled).toBe(true);
    expect(storage.files.size).toBe(0);
  });

  test("動画の実際のサイズが宣言と違えば保存しない", async () => {
    const { storage, interactor } = setup();
    const result = await interactor.uploadMedia({
      kind: "blogs",
      contentType: "video/mp4",
      size: 100,
      data: streamOf(MP4_HEAD),
    });
    expect(!result.ok && result.error.message).toBe("ファイルのサイズが宣言と一致しません");
    expect(storage.files.size).toBe(0);
  });

  test("画像は uploadImage と同じ検証をして保存する", async () => {
    const { storage, interactor } = setup();
    const saved = await interactor.uploadMedia({
      kind: "blogs",
      contentType: "image/png",
      size: PNG.length,
      data: streamOf(PNG.slice(0, 3), PNG.slice(3)),
    });
    expect(saved.ok).toBe(true);
    const unsafe = await interactor.uploadMedia({
      kind: "blogs",
      contentType: "image/svg+xml",
      size: UNSAFE_SVG.length,
      data: streamOf(UNSAFE_SVG),
    });
    expect(!unsafe.ok && unsafe.error.message).toBe("SVG に使用できない内容が含まれています");
    expect(storage.files.size).toBe(1);
  });

  test("形式ごとの上限を超える・動画を置けない種別は、読まずに断って中身を取り消す", async () => {
    const { storage, interactor } = setup();
    const cases = [
      { kind: "blogs", contentType: "image/png", size: MAX_IMAGE_SIZE + 1 },
      { kind: "blogs", contentType: "video/mp4", size: MAX_VIDEO_SIZE + 1 },
      { kind: "careers", contentType: "video/mp4", size: 10 },
    ] as const;
    for (const input of cases) {
      const data = streamWith({ open: true }, MP4_HEAD);
      const result = await interactor.uploadMedia({ ...input, data });
      expect(!result.ok && result.error.code).toBe("VALIDATION_ERROR");
      expect(data.state.cancelled).toBe(true);
    }
    expect(storage.files.size).toBe(0);
  });
});

describe("MediaInteractor.deleteImage", () => {
  test("キーがなければ何もせず、形式の正しいキーだけを削除する", async () => {
    const { storage, interactor } = setup();
    expect((await interactor.deleteImage(null)).ok).toBe(true);
    const invalid = await interactor.deleteImage("../secret");
    expect(!invalid.ok && invalid.error.code).toBe("VALIDATION_ERROR");
    const key = "careers/0193b2c4-0000-7000-8000-000000000001.png";
    expect((await interactor.deleteImage(key)).ok).toBe(true);
    expect(storage.deleted).toEqual([key]);
  });
});
