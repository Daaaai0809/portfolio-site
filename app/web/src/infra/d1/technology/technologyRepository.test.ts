import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import type { WebBindings } from "../../../bindings";
import type { TechnologyController } from "../../../controller/technology/technologyController";
import { createContainer } from "../../../di/container";
import { TOKENS } from "../../../di/tokens";
import {
  DEFAULT_ICON_PATH,
  DuplicateTechnologyNameError,
} from "../../../domain/technology/technology";
import { createDb } from "../db";
import { TechnologyRepository } from "./technologyRepository";

// NOTE: miniflare でローカルの D1 (メモリ上で保存しない) を立ち上げ、実際の SQL で確かめる
const MIGRATIONS_DIR = join(import.meta.dir, "../../../../db/migrations");

let mf: Miniflare;
let env: Pick<WebBindings, "DB" | "BUCKET">;
let repository: TechnologyRepository;

let seq = 0;
const newId = () => `0193b2c4-0000-7000-8000-${String(++seq).padStart(12, "0")}`;
const iconKey = (n: number) =>
  `technologies/0193b2c4-0000-7000-8000-${String(n).padStart(12, "0")}.png`;

/** Product を追加し、使用技術を紐づける */
const addProduct = async (status: "draft" | "published", technologyIds: string[]) => {
  const id = newId();
  await env.DB.prepare("INSERT INTO products (id, title, summary, status) VALUES (?, ?, ?, ?)")
    .bind(id, "タイトル", "概要", status)
    .run();
  for (const technologyId of technologyIds) {
    await env.DB.prepare(
      "INSERT INTO product_technologies (product_id, technology_id) VALUES (?, ?)",
    )
      .bind(id, technologyId)
      .run();
  }
  return id;
};

const content = (name: string, icon: string | null = null) => ({ name, iconKey: icon });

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
  repository = new TechnologyRepository(createDb(env.DB));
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

describe("TechnologyRepository", () => {
  test("findAllWithProductCount は技術名の順に返し、下書きを数えるかを切り替える", async () => {
    const ts = await repository.create(newId(), content("TypeScript"));
    const go = await repository.create(newId(), content("Go"));
    const empty = await repository.create(newId(), content("Rust"));
    await addProduct("published", [ts.id, go.id]);
    await addProduct("draft", [ts.id]);

    const count = async (includeDrafts: boolean) =>
      (await repository.findAllWithProductCount({ includeDrafts })).map(
        ({ technology, productCount }) => [technology.name, productCount],
      );
    expect(await count(true)).toEqual([
      ["Go", 1],
      ["Rust", 0],
      ["TypeScript", 2],
    ]);
    expect(await count(false)).toEqual([
      ["Go", 1],
      ["Rust", 0],
      ["TypeScript", 1],
    ]);
    expect(await repository.countProducts(ts.id, { includeDrafts: true })).toBe(2);
    expect(await repository.countProducts(ts.id, { includeDrafts: false })).toBe(1);
    expect(await repository.countProducts(empty.id, { includeDrafts: true })).toBe(0);
  });

  test("技術名が重複したら create / update は DuplicateTechnologyNameError を投げる", async () => {
    await repository.create(newId(), content("TypeScript"));
    const go = await repository.create(newId(), content("Go"));

    await expect(repository.create(newId(), content("TypeScript"))).rejects.toBeInstanceOf(
      DuplicateTechnologyNameError,
    );
    go.name = "TypeScript";
    await expect(repository.update(go)).rejects.toBeInstanceOf(DuplicateTechnologyNameError);
  });

  test("update は技術名・アイコンを変え、存在しなければ undefined を返す", async () => {
    const technology = await repository.create(newId(), content("TS", iconKey(1)));
    technology.content = content("TypeScript", null);
    expect((await repository.update(technology))?.content).toEqual(content("TypeScript", null));

    await repository.delete(technology.id);
    expect(await repository.update(technology)).toBeUndefined();
  });

  test("existsByIconKey はアイコンを参照している使用技術があるか返す", async () => {
    await repository.create(newId(), content("TypeScript", iconKey(1)));
    expect(await repository.existsByIconKey(iconKey(1))).toBe(true);
    expect(await repository.existsByIconKey(iconKey(2))).toBe(false);
  });

  test("delete は Product との紐づけを消し、Product は残す", async () => {
    const technology = await repository.create(newId(), content("TypeScript"));
    const productId = await addProduct("published", [technology.id]);

    expect((await repository.delete(technology.id))?.id).toBe(technology.id);
    expect(await repository.findById(technology.id)).toBeUndefined();
    expect(await repository.delete(technology.id)).toBeUndefined();
    const links = await env.DB.prepare("SELECT count(*) AS n FROM product_technologies").first<{
      n: number;
    }>();
    expect(links?.n).toBe(0);
    const product = await env.DB.prepare("SELECT id FROM products WHERE id = ?")
      .bind(productId)
      .first();
    expect(product).not.toBeNull();
  });

  test("Product を削除しても使用技術は残る", async () => {
    const technology = await repository.create(newId(), content("TypeScript"));
    const productId = await addProduct("published", [technology.id]);

    await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(productId).run();
    expect(await repository.findById(technology.id)).toBeDefined();
    expect(await repository.countProducts(technology.id, { includeDrafts: true })).toBe(0);
  });
});

describe("DI コンテナ", () => {
  test("Controller から D1・R2 まで組み立てて呼び出せる", async () => {
    const container = (audience: "public" | "admin") =>
      createContainer(
        { ...env, ASSETS_BASE_URL: "https://cdn.example.com" },
        audience,
      ).get<TechnologyController>(TOKENS.TECHNOLOGY_CONTROLLER);
    const admin = container("admin");

    await env.BUCKET.put(iconKey(1), new Uint8Array([1]));
    const created = await admin.create({ name: " TypeScript ", iconKey: iconKey(1) });
    expect(created).toMatchObject({
      ok: true,
      data: { name: "TypeScript", iconUrl: `https://cdn.example.com/${iconKey(1)}` },
    });
    if (!created.ok) return;
    await addProduct("draft", [created.data.id]);

    expect(await admin.create({ name: "TypeScript" })).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
    expect(await admin.list()).toMatchObject({ ok: true, data: [{ productCount: 1 }] });
    expect(await container("public").list()).toMatchObject({
      ok: true,
      data: [{ productCount: 0 }],
    });

    expect(await admin.update(created.data.id, { name: "TypeScript" })).toMatchObject({
      ok: true,
      data: { iconKey: null, iconUrl: DEFAULT_ICON_PATH },
    });
    expect(await env.BUCKET.head(iconKey(1))).toBeNull();
  });
});
