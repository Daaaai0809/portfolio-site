import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import type { WebBindings } from "../../../bindings";
import type { ProductController } from "../../../controller/product/productController";
import { createContainer } from "../../../di/container";
import { TOKENS } from "../../../di/tokens";
import {
  newProduct,
  type Product,
  type ProductContent,
  type TechnologyToRegister,
  ThumbnailsChangedError,
  UnknownTechnologyError,
} from "../../../domain/product/product";
import type { ProductSearchCondition } from "../../../domain/product/productRepository";
import { createDb } from "../db";
import { ProductRepository } from "./productRepository";

// NOTE: miniflare でローカルの D1 (メモリ上で保存しない) を立ち上げ、実際の SQL で確かめる
const MIGRATIONS_DIR = join(import.meta.dir, "../../../../db/migrations");

let mf: Miniflare;
let env: Pick<WebBindings, "DB" | "BUCKET">;
let repository: ProductRepository;

let seq = 0;
const newId = () => `0193b2c4-0000-7000-8000-${String(++seq).padStart(12, "0")}`;
const key = (productId: string, n: number) =>
  `product/thumbnail/${productId}/0193b2c4-0000-7000-8000-${String(n).padStart(12, "0")}.png`;
/** 登録するサムネイル (リポジトリは Product の ID とキーの対応を確かめないため、ID は固定でよい) */
const thumbnail = (n: number) => ({ id: newId(), key: key("p", n) });

const addTechnology = async (name: string) => {
  const id = newId();
  await env.DB.prepare("INSERT INTO technologies (id, name) VALUES (?, ?)").bind(id, name).run();
  return id;
};

const content = (overrides: Partial<ProductContent> = {}): ProductContent => ({
  title: "タイトル",
  summary: "概要",
  thumbnails: [],
  status: "published",
  technologyIds: [],
  ...overrides,
});

const create = (overrides: Partial<ProductContent> = {}, names: string[] = []) =>
  repository.create(
    newId(),
    newProduct(content(overrides), new Date()),
    names.map((name) => ({ id: newId(), name })),
  );

/** 登録済みのサムネイルを確認したうえで保存する */
const update = async (product: Product, technologies: TechnologyToRegister[]) => {
  const current = await repository.findById(product.id);
  return repository.update(product, technologies, current?.thumbnails.map((t) => t.key) ?? []);
};

const condition = (overrides: Partial<ProductSearchCondition> = {}): ProductSearchCondition => ({
  technologyIds: [],
  sort: "publishedAt",
  order: "desc",
  offset: 0,
  limit: 20,
  ...overrides,
});

const count = async (table: string) =>
  (await env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>())?.n;

beforeAll(async () => {
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default { fetch: () => new Response(null) }",
      compatibilityDate: "2026-12-01",
      d1Databases: ["DB"],
      r2Buckets: ["BUCKET"],
    }),
  );
  env = {
    DB: (await mf.getD1Database("DB")) as unknown as D1Database,
    BUCKET: (await mf.getR2Bucket("BUCKET")) as unknown as R2Bucket,
  };
  const migrations = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of migrations) {
    const statements = readFileSync(join(MIGRATIONS_DIR, file), "utf8")
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter(Boolean);
    await env.DB.batch(statements.map((statement) => env.DB.prepare(statement)));
  }
  repository = new ProductRepository(createDb(env.DB));
}, 30_000);

afterAll(async () => {
  await mf?.dispose();
});

beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM products"),
    env.DB.prepare("DELETE FROM technologies"),
  ]);
});

describe("ProductRepository の保存", () => {
  test("create は使用技術を紐付け、技術名の順に返す", async () => {
    const ts = await addTechnology("TypeScript");
    const go = await addTechnology("Go");
    const product = await create({ technologyIds: [ts, go] });
    expect(product.technologies.map((t) => t.name)).toEqual(["Go", "TypeScript"]);
    expect((await repository.findById(product.id))?.technologyIds).toEqual([go, ts]);
  });

  test("新しい技術名は登録して紐付け、同じ名前の使用技術があればそれに紐付ける", async () => {
    const ts = await addTechnology("TypeScript");
    const product = await create({ technologyIds: [ts] }, ["Rust", "TypeScript"]);
    expect(product.technologies.map((t) => t.name)).toEqual(["Rust", "TypeScript"]);
    expect(product.technologies.find((t) => t.name === "TypeScript")?.id).toBe(ts);
    expect(await count("technologies")).toBe(2);
    expect(await count("product_technologies")).toBe(2);
  });

  test("存在しない使用技術の ID なら UnknownTechnologyError を投げ、何も保存しない (新しい技術名も登録しない)", async () => {
    await expect(create({ technologyIds: [newId()] }, ["Rust"])).rejects.toBeInstanceOf(
      UnknownTechnologyError,
    );
    expect(await count("products")).toBe(0);
    expect(await count("technologies")).toBe(0);
  });

  test("update は内容と使用技術を置き換え、存在しなければ undefined (使用技術も登録しない)", async () => {
    const ts = await addTechnology("TypeScript");
    const go = await addTechnology("Go");
    const product = await create({ technologyIds: [ts] });
    product.content = content({ title: "新", status: "draft", technologyIds: [go] });
    const updated = await update(product, [{ id: newId(), name: "Rust" }]);
    expect(updated?.title).toBe("新");
    expect(updated?.technologies.map((t) => t.name)).toEqual(["Go", "Rust"]);

    await repository.delete(product.id);
    expect(await update(product, [{ id: newId(), name: "Zig" }])).toBeUndefined();
    expect(await count("technologies")).toBe(3);
  });

  test("update で存在しない使用技術を指定したら、何も変えずに UnknownTechnologyError を投げる", async () => {
    const ts = await addTechnology("TypeScript");
    const product = await create({ technologyIds: [ts] });
    product.content = content({ title: "新", technologyIds: [newId()] });
    await expect(update(product, [])).rejects.toBeInstanceOf(UnknownTechnologyError);
    const current = await repository.findById(product.id);
    expect(current?.title).toBe("タイトル");
    expect(current?.technologyIds).toEqual([ts]);
  });

  test("incrementViews は閲覧数だけを増やし、編集日は変えない。条件に合わなければ undefined", async () => {
    const product = await create();
    const draft = await create({ status: "draft" });
    const viewed = await repository.incrementViews(product.id, { status: "published" });
    expect(viewed?.views).toBe(1);
    expect(viewed?.updatedAt).toEqual(product.updatedAt);
    expect(await repository.incrementViews(draft.id, { status: "published" })).toBeUndefined();
  });

  test("delete は使用技術との紐づけを消し、使用技術は残す", async () => {
    const ts = await addTechnology("TypeScript");
    const thumbnails = [thumbnail(1), thumbnail(2)];
    const product = await create({ technologyIds: [ts], thumbnails });

    expect((await repository.delete(product.id))?.thumbnails).toEqual(thumbnails);
    expect(await repository.delete(product.id)).toBeUndefined();
    expect(await count("product_technologies")).toBe(0);
    expect(await count("technologies")).toBe(1);
    expect(await count("product_thumbnails")).toBe(0);
  });
});

describe("ProductRepository のサムネイル", () => {
  test("渡した順に保存して返す。一覧でも Product ごとに返す", async () => {
    const [a, b, c] = [thumbnail(1), thumbnail(2), thumbnail(3)];
    const product = await create({ title: "A", thumbnails: [c, a] });
    await create({ title: "B", thumbnails: [b] });
    await create({ title: "C" });
    expect(product.thumbnails).toEqual([c, a]);
    expect((await repository.findById(product.id))?.thumbnails).toEqual([c, a]);

    const { products } = await repository.search(condition());
    expect(Object.fromEntries(products.map((p) => [p.title, p.thumbnails]))).toEqual({
      A: [c, a],
      B: [b],
      C: [],
    });
  });

  test("update は外したものを消し、並べ替え・追加する。登録済みのものの ID は変えない", async () => {
    const [a, b, c, d] = [thumbnail(1), thumbnail(2), thumbnail(3), thumbnail(4)];
    const product = await create({ thumbnails: [a, b, c] });
    const other = await create({ thumbnails: [thumbnail(5)] });
    product.thumbnails = [d, c, { ...a, id: newId() }];
    expect((await update(product, []))?.thumbnails).toEqual([d, c, a]);
    expect((await repository.findById(other.id))?.thumbnails).toHaveLength(1);

    product.thumbnails = [];
    expect((await update(product, []))?.thumbnails).toEqual([]);
  });

  test("update に失敗したらサムネイルも変えない。Product が無ければ何も登録しない", async () => {
    const a = thumbnail(1);
    const product = await create({ thumbnails: [a] });
    product.content = content({ thumbnails: [thumbnail(2)], technologyIds: [newId()] });
    await expect(update(product, [])).rejects.toBeInstanceOf(UnknownTechnologyError);
    expect((await repository.findById(product.id))?.thumbnails).toEqual([a]);

    await repository.delete(product.id);
    product.content = content({ thumbnails: [a] });
    expect(await update(product, [])).toBeUndefined();
    expect(await count("product_thumbnails")).toBe(0);
  });

  test("update は登録済みのサムネイルが確認したものと異なれば ThumbnailsChangedError を投げ、何も変えない", async () => {
    const [a, b, c] = [thumbnail(1), thumbnail(2), thumbnail(3)];
    const product = await create({ thumbnails: [a, b] });
    product.content = content({ title: "新", thumbnails: [a, c] });
    for (const registered of [[], [a.key], [a.key, c.key], [a.key, b.key, c.key]]) {
      await expect(
        repository.update(product, [{ id: newId(), name: "Rust" }], registered),
      ).rejects.toBeInstanceOf(ThumbnailsChangedError);
    }
    const current = await repository.findById(product.id);
    expect(current?.title).toBe("タイトル");
    expect(current?.thumbnails).toEqual([a, b]);
    expect(await count("technologies")).toBe(0);

    // 順序は問わない
    const updated = await repository.update(product, [], [b.key, a.key]);
    expect(updated?.title).toBe("新");
    expect(updated?.thumbnails).toEqual([a, c]);
  });

  test("deleteThumbnail は 1 枚だけを消して返し、編集日は変えない。ほかの Product のものは消さない", async () => {
    const [a, b] = [thumbnail(1), thumbnail(2)];
    const product = await create({ thumbnails: [a, b] });
    const other = await create();
    expect(await repository.deleteThumbnail(other.id, a.id)).toBeUndefined();
    expect(await repository.deleteThumbnail(product.id, a.id)).toEqual(a);
    expect(await repository.deleteThumbnail(product.id, a.id)).toBeUndefined();
    const current = await repository.findById(product.id);
    expect(current?.thumbnails).toEqual([b]);
    expect(current?.updatedAt).toEqual(product.updatedAt);
  });
});

describe("ProductRepository の検索", () => {
  test("タイトルの部分一致 (LIKE の特殊文字はそのまま扱う)・状態で絞り込む", async () => {
    await create({ title: "Rust 入門" });
    await create({ title: "100% TypeScript" });
    await create({ title: "下書きの入門", status: "draft" });

    const titles = async (overrides: Partial<ProductSearchCondition>) =>
      (await repository.search(condition(overrides))).products.map((p) => p.title).sort();
    expect(await titles({ keyword: "入門" })).toEqual(["Rust 入門", "下書きの入門"]);
    expect(await titles({ keyword: "入門", status: "published" })).toEqual(["Rust 入門"]);
    expect(await titles({ keyword: "%" })).toEqual(["100% TypeScript"]);
  });

  test("使用技術はすべてを使う Product に絞り込む (AND)", async () => {
    const ts = await addTechnology("TypeScript");
    const go = await addTechnology("Go");
    await create({ title: "両方", technologyIds: [ts, go] });
    await create({ title: "TS だけ", technologyIds: [ts] });

    const titles = async (technologyIds: string[]) =>
      (await repository.search(condition({ technologyIds }))).products.map((p) => p.title).sort();
    expect(await titles([ts])).toEqual(["TS だけ", "両方"]);
    expect(await titles([ts, go])).toEqual(["両方"]);
  });

  test("ソート・ページネーション。投稿日の無い Product は末尾に置き、総件数を返す", async () => {
    const a = await create({ title: "A" });
    const b = await create({ title: "B" });
    await create({ title: "下書き", status: "draft" });
    await env.DB.prepare("UPDATE products SET views = ? WHERE id = ?").bind(5, a.id).run();
    await env.DB.prepare("UPDATE products SET views = ? WHERE id = ?").bind(1, b.id).run();

    const result = await repository.search(condition({ sort: "views", order: "asc", limit: 2 }));
    expect(result.total).toBe(3);
    expect(result.products.map((p) => p.title)).toEqual(["B", "A"]);
    const next = await repository.search(
      condition({ sort: "views", order: "asc", offset: 2, limit: 2 }),
    );
    expect(next.products.map((p) => p.title)).toEqual(["下書き"]);
  });
});

describe("DI コンテナ", () => {
  test("Controller から D1・R2 まで組み立てて呼び出せる", async () => {
    const controller = (audience: "public" | "admin") =>
      createContainer(
        { ...env, ASSETS_BASE_URL: "https://cdn.example.com" },
        audience,
      ).get<ProductController>(TOKENS.PRODUCT_CONTROLLER);
    const admin = controller("admin");

    const id = newId();
    const keys = [key(id, 2), key(id, 1)];
    for (const k of keys) await env.BUCKET.put(k, new Uint8Array([1]));
    const created = await admin.create({
      id,
      title: "Portfolio",
      summary: "# 概要",
      status: "published",
      thumbnailKeys: keys,
      newTechnologyNames: ["TypeScript"],
    });
    expect(created).toMatchObject({
      ok: true,
      data: {
        id,
        thumbnailUrl: `https://cdn.example.com/${keys[0]}`,
        thumbnails: keys.map((k) => ({ key: k, url: `https://cdn.example.com/${k}` })),
        technologies: [{ name: "TypeScript", iconUrl: "/images/default-icon.svg" }],
      },
    });
    if (!created.ok) return;
    await admin.create({ title: "下書き", summary: "概要", status: "draft" });

    expect(await admin.list()).toMatchObject({ ok: true, data: { total: 2 } });
    expect(await controller("public").list()).toMatchObject({ ok: true, data: { total: 1 } });
    expect(
      await controller("public").get(created.data.id, { userAgent: "Mozilla/5.0" }),
    ).toMatchObject({ ok: true, data: { views: 1, summary: "# 概要" } });

    const [first] = created.data.thumbnails;
    expect(await controller("public").deleteThumbnail(id, first?.id ?? "")).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
    expect(await admin.deleteThumbnail(id, first?.id ?? "")).toEqual({ ok: true, data: null });
    expect(await env.BUCKET.head(key(id, 2))).toBeNull();
    expect(await env.BUCKET.head(key(id, 1))).not.toBeNull();

    expect(await admin.delete(created.data.id)).toEqual({ ok: true, data: null });
    expect(await env.BUCKET.head(key(id, 1))).toBeNull();
    expect(await count("technologies")).toBe(1);
  });
});
