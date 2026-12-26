import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { createDb } from "../db";
import { MediaReferenceRepository } from "./mediaReferenceRepository";

// NOTE: miniflare でローカルの D1 (メモリ上で保存しない) を立ち上げ、実際の SQL で確かめる
const MIGRATIONS_DIR = join(import.meta.dir, "../../../../db/migrations");

let mf: Miniflare;
let db: D1Database;
let repository: MediaReferenceRepository;

const key = (n: number) => `blogs/0193b2c4-0000-7000-8000-${String(n).padStart(12, "0")}.png`;
const body = (k: string) => `本文\n\n![画像](https://cdn.example.com/${k})\n`;

beforeAll(async () => {
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default { fetch: () => new Response(null) }",
      compatibilityDate: "2026-12-01",
      d1Databases: ["DB"],
    }),
  );
  db = (await mf.getD1Database("DB")) as unknown as D1Database;
  const migrations = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of migrations) {
    const statements = readFileSync(join(MIGRATIONS_DIR, file), "utf8")
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter(Boolean);
    await db.batch(statements.map((statement) => db.prepare(statement)));
  }
  repository = new MediaReferenceRepository(createDb(db));
}, 30_000);

afterAll(async () => {
  await mf?.dispose();
});

beforeEach(async () => {
  await db.batch([db.prepare("DELETE FROM blogs"), db.prepare("DELETE FROM products")]);
});

test("ブログの本文・Product の概要 (下書きを含む) から参照されているキーだけを返す", async () => {
  await db.batch([
    db
      .prepare("INSERT INTO blogs (id, title, body, status) VALUES ('b1', 'ブログ', ?, 'draft')")
      .bind(body(key(1))),
    db
      .prepare(
        "INSERT INTO products (id, title, summary, status) VALUES ('p1', 'Product', ?, 'published')",
      )
      .bind(body(key(2))),
  ]);
  const referenced = await repository.findReferencedKeys([key(1), key(2), key(3)]);
  expect(referenced.sort()).toEqual([key(1), key(2)]);
});

test("複数の本文から参照されていても 1 回だけ返す", async () => {
  const insert = db.prepare(
    "INSERT INTO blogs (id, title, body, status) VALUES (?, 'ブログ', ?, 'published')",
  );
  await db.batch([insert.bind("b1", body(key(1))), insert.bind("b2", body(key(1)))]);
  expect(await repository.findReferencedKeys([key(1)])).toEqual([key(1)]);
});

test("参照がない・キーが空なら空を返す", async () => {
  expect(await repository.findReferencedKeys([key(1)])).toEqual([]);
  expect(await repository.findReferencedKeys([])).toEqual([]);
});
