import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import type { WebBindings } from "../../../bindings";
import type { TagController } from "../../../controller/tag/tagController";
import { createContainer } from "../../../di/container";
import { TOKENS } from "../../../di/tokens";
import { DuplicateTagNameError } from "../../../domain/tag/tag";
import { createDb } from "../../../lib/db";
import { TagRepository } from "./tagRepository";

// NOTE: miniflare でローカルの D1 (メモリ上で保存しない) を立ち上げ、実際の SQL で確かめる
const MIGRATIONS_DIR = join(import.meta.dir, "../../../../db/migrations");

let mf: Miniflare;
let env: Pick<WebBindings, "DB" | "BUCKET">;
let repository: TagRepository;

let seq = 0;
const newId = () => `0193b2c4-0000-7000-8000-${String(++seq).padStart(12, "0")}`;

/** ブログを追加し、タグを付ける */
const addBlog = async (status: "draft" | "published", tagIds: string[]) => {
  const id = newId();
  await env.DB.prepare("INSERT INTO blogs (id, title, body, status) VALUES (?, ?, ?, ?)")
    .bind(id, "タイトル", "本文", status)
    .run();
  for (const tagId of tagIds) {
    await env.DB.prepare("INSERT INTO blog_tags (blog_id, tag_id) VALUES (?, ?)")
      .bind(id, tagId)
      .run();
  }
  return id;
};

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
  repository = new TagRepository(createDb(env.DB));
}, 30_000);

afterAll(async () => {
  await mf?.dispose();
});

beforeEach(async () => {
  await env.DB.batch([env.DB.prepare("DELETE FROM blogs"), env.DB.prepare("DELETE FROM tags")]);
});

describe("TagRepository", () => {
  test("findAllWithBlogCount はタグ名の順に返し、下書きを数えるかを切り替える", async () => {
    const ts = await repository.create(newId(), "TypeScript");
    const go = await repository.create(newId(), "Go");
    const empty = await repository.create(newId(), "Rust");
    await addBlog("published", [ts.id, go.id]);
    await addBlog("draft", [ts.id]);

    const count = async (includeDrafts: boolean) =>
      (await repository.findAllWithBlogCount({ includeDrafts })).map(({ tag, blogCount }) => [
        tag.name,
        blogCount,
      ]);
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
    expect(await repository.countBlogs(ts.id, { includeDrafts: true })).toBe(2);
    expect(await repository.countBlogs(ts.id, { includeDrafts: false })).toBe(1);
    expect(await repository.countBlogs(empty.id, { includeDrafts: true })).toBe(0);
  });

  test("タグ名が重複したら create / update は DuplicateTagNameError を投げる", async () => {
    await repository.create(newId(), "TypeScript");
    const go = await repository.create(newId(), "Go");

    await expect(repository.create(newId(), "TypeScript")).rejects.toBeInstanceOf(
      DuplicateTagNameError,
    );
    go.name = "TypeScript";
    await expect(repository.update(go)).rejects.toBeInstanceOf(DuplicateTagNameError);
  });

  test("update はタグ名を変え、存在しなければ undefined を返す", async () => {
    const tag = await repository.create(newId(), "TS");
    tag.name = "TypeScript";
    expect((await repository.update(tag))?.name).toBe("TypeScript");

    await repository.delete(tag.id);
    expect(await repository.update(tag)).toBeUndefined();
  });

  test("delete はブログとの紐づけを消し、ブログは残す", async () => {
    const tag = await repository.create(newId(), "TypeScript");
    const blogId = await addBlog("published", [tag.id]);

    expect((await repository.delete(tag.id))?.id).toBe(tag.id);
    expect(await repository.findById(tag.id)).toBeUndefined();
    expect(await repository.delete(tag.id)).toBeUndefined();
    const links = await env.DB.prepare("SELECT count(*) AS n FROM blog_tags").first<{
      n: number;
    }>();
    expect(links?.n).toBe(0);
    const blog = await env.DB.prepare("SELECT id FROM blogs WHERE id = ?").bind(blogId).first();
    expect(blog).not.toBeNull();
  });
});

describe("DI コンテナ", () => {
  test("Controller から D1 まで組み立てて呼び出せる", async () => {
    const container = (audience: "public" | "admin") =>
      createContainer(
        { ...env, ASSETS_BASE_URL: "https://cdn.example.com" },
        audience,
      ).get<TagController>(TOKENS.TAG_CONTROLLER);
    const admin = container("admin");

    const created = await admin.create({ name: " TypeScript " });
    expect(created).toMatchObject({ ok: true, data: { name: "TypeScript" } });
    if (!created.ok) return;
    await addBlog("draft", [created.data.id]);

    expect(await admin.create({ name: "TypeScript" })).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
    expect(await admin.list()).toMatchObject({ ok: true, data: [{ blogCount: 1 }] });
    expect(await container("public").list()).toMatchObject({ ok: true, data: [{ blogCount: 0 }] });
  });
});
