import "reflect-metadata";
import { beforeEach, describe, expect, spyOn, test } from "bun:test";
import type { IMediaReferenceRepository } from "../../domain/media/mediaReferenceRepository";
import type { IStorage, StoredFile } from "../../domain/storage/storage";
import { UnusedMediaRemover } from ".";

// NOTE: Infra (repository・storage) はモックに置き換える (参照を探す SQL は infra の repository のテストで確かめる)
const key = (n: number) => `blogs/0193b2c4-0000-7000-8000-${String(n).padStart(12, "0")}.png`;
const body = (...keys: string[]) =>
  keys.map((k) => `![画像](https://cdn.example.com/${k})`).join("\n\n");

let referenced: string[];
let lookups: string[][];
let deleteKey: (key: string) => Promise<void>;
let remover: UnusedMediaRemover;

beforeEach(() => {
  referenced = [];
  lookups = [];
  deleteKey = async () => {};
  const references: IMediaReferenceRepository = {
    async findReferencedKeys(keys) {
      lookups.push(keys);
      return referenced;
    },
  };
  const storage = { delete: (k: string) => deleteKey(k) } as unknown as IStorage;
  remover = new UnusedMediaRemover(references, storage);
  spyOn(console, "warn").mockImplementation(() => {});
});

/** 削除を記録する */
const recordDeleted = () => {
  const deleted: string[] = [];
  deleteKey = async (k) => {
    deleted.push(k);
  };
  return deleted;
};

describe("removeUnused", () => {
  test("記事の削除 (編集後の本文なし) では、本文のメディアをすべて削除する", async () => {
    const deleted = recordDeleted();
    await remover.removeUnused(body(key(1), key(2)));
    expect(deleted).toEqual([key(1), key(2)]);
  });

  test("編集では、本文から外したメディアだけを削除する", async () => {
    const deleted = recordDeleted();
    await remover.removeUnused(body(key(1), key(2)), body(key(2), key(3)));
    expect(deleted).toEqual([key(1)]);
  });

  test("ほかの本文から参照されているメディアは残す", async () => {
    const deleted = recordDeleted();
    referenced = [key(1)];
    await remover.removeUnused(body(key(1), key(2)));
    expect(deleted).toEqual([key(2)]);
  });

  test("外したメディアがなければ、参照の確認も削除もしない", async () => {
    const deleted = recordDeleted();
    await remover.removeUnused(body(key(1)), body(key(1)));
    expect(lookups).toEqual([]);
    expect(deleted).toEqual([]);
  });

  test("複数のメディアを並列に削除する", async () => {
    let started = 0;
    const { promise: allStarted, resolve } = Promise.withResolvers<void>();
    // NOTE: すべての削除が始まるまで終わらない。直列に削除すると終わらずタイムアウトになる
    deleteKey = async () => {
      started += 1;
      if (started === 3) resolve();
      await allStarted;
    };
    await remover.removeUnused(body(key(1), key(2), key(3)));
    expect(started).toBe(3);
  });

  test("一部の削除に失敗しても例外を投げず、残りを削除する", async () => {
    const deleted: string[] = [];
    deleteKey = async (k) => {
      if (k === key(1)) throw new Error("delete failed");
      deleted.push(k);
    };
    await remover.removeUnused(body(key(1), key(2)));
    expect(deleted).toEqual([key(2)]);
  });

  test("参照を確認できなければ、例外を投げず何も削除しない", async () => {
    const deleted = recordDeleted();
    const references: IMediaReferenceRepository = {
      findReferencedKeys: () => Promise.reject(new Error("query failed")),
    };
    const storage = { delete: (k: string) => deleteKey(k) } as unknown as IStorage;
    await new UnusedMediaRemover(references, storage).removeUnused(body(key(1)));
    expect(deleted).toEqual([]);
  });
});

describe("removeAllUnused", () => {
  const NOW = new Date("2026-12-27T18:00:00Z");
  const DAY = 24 * 60 * 60 * 1000;
  const file = (k: string, days: number): StoredFile => ({
    key: k,
    uploadedAt: new Date(NOW.getTime() - days * DAY),
  });
  const setup = (files: StoredFile[], find: IMediaReferenceRepository["findReferencedKeys"]) =>
    new UnusedMediaRemover({ findReferencedKeys: find }, {
      list: async (prefix: string) => files.filter((f) => f.key.startsWith(prefix)),
      delete: (k: string) => deleteKey(k),
    } as unknown as IStorage);

  test("7 日以上経ち、どの本文からも参照されていないものだけを削除する", async () => {
    const deleted = recordDeleted();
    const productKey = key(5).replace("blogs/", "products/");
    const files = [
      file(key(1), 7),
      file(key(2), 6.9),
      file(key(3), 30),
      file(productKey, 30),
      // 本文のメディアの形式でないファイルには触れない
      file("blogs/manual.png", 30),
      file(key(4).replace("blogs/", "careers/"), 30),
    ];
    const result = await setup(files, async () => [key(3)]).removeAllUnused(NOW);
    expect(deleted.sort()).toEqual([key(1), productKey]);
    expect(result).toEqual({ ok: true, data: { deleted: 2, failed: 0 } });
  });

  test("件数が多くても、すべてのキーの参照を確かめる", async () => {
    const deleted = recordDeleted();
    const files = Array.from({ length: 250 }, (_, i) => file(key(i), 30));
    const sizes: number[] = [];
    const remover = setup(files, async (keys) => {
      sizes.push(keys.length);
      return keys.filter((k) => k === key(0) || k === key(249));
    });
    await remover.removeAllUnused(NOW);
    expect(sizes).toEqual([100, 100, 50]);
    expect(deleted).toHaveLength(248);
    expect(deleted).not.toContain(key(0));
    expect(deleted).not.toContain(key(249));
  });

  test("途中で参照を確認できなくなったら、例外を投げて何も削除しない", async () => {
    const deleted = recordDeleted();
    const files = Array.from({ length: 150 }, (_, i) => file(key(i), 30));
    let calls = 0;
    const remover = setup(files, async () => {
      if (++calls === 2) throw new Error("query failed");
      return [];
    });
    await expect(remover.removeAllUnused(NOW)).rejects.toThrow("query failed");
    expect(deleted).toEqual([]);
  });

  test("一部の削除に失敗しても残りを削除し、件数を返す", async () => {
    deleteKey = async (k) => {
      if (k === key(1)) throw new Error("delete failed");
    };
    const files = [file(key(1), 30), file(key(2), 30)];
    expect(await setup(files, async () => []).removeAllUnused(NOW)).toEqual({
      ok: true,
      data: { deleted: 1, failed: 1 },
    });
  });
});
