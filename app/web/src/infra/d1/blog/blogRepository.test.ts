import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import type { WebBindings } from "../../../bindings";
import type { BlogController } from "../../../controller/blog/blogController";
import { createContainer } from "../../../di/container";
import { TOKENS } from "../../../di/tokens";
import { type BlogContent, newBlog, UnknownTagError } from "../../../domain/blog/blog";
import type { BlogSearchCondition } from "../../../domain/blog/blogRepository";
import { createDb } from "../db";
import { BlogRepository } from "./blogRepository";

// NOTE: miniflare でローカルの D1 (メモリ上で保存しない) を立ち上げ、実際の SQL で確かめる
const MIGRATIONS_DIR = join(import.meta.dir, "../../../../db/migrations");

let mf: Miniflare;
let env: Pick<WebBindings, "DB" | "BUCKET">;
let repository: BlogRepository;

let seq = 0;
const newId = () => `0193b2c4-0000-7000-8000-${String(++seq).padStart(12, "0")}`;

const addTag = async (name: string) => {
  const id = newId();
  await env.DB.prepare("INSERT INTO tags (id, name) VALUES (?, ?)").bind(id, name).run();
  return id;
};

const content = (overrides: Partial<BlogContent> = {}): BlogContent => ({
  title: "タイトル",
  body: "本文",
  status: "published",
  tagIds: [],
  ...overrides,
});

const NOW = new Date("2026-06-01T00:00:00Z");
const create = (overrides: Partial<BlogContent> = {}, now = NOW) =>
  repository.create(newId(), newBlog(content(overrides), now));

/** 投稿日・編集日・閲覧数を直接書き換える (並び順の確認用) */
const setColumns = (
  id: string,
  columns: { publishedAt?: number; updatedAt?: number; views?: number },
) =>
  env.DB.prepare(
    "UPDATE blogs SET published_at = coalesce(?, published_at), updated_at = coalesce(?, updated_at), views = coalesce(?, views) WHERE id = ?",
  )
    .bind(columns.publishedAt ?? null, columns.updatedAt ?? null, columns.views ?? null, id)
    .run();

const search = (condition: Partial<BlogSearchCondition> = {}) =>
  repository.search({
    tagIds: [],
    sort: "publishedAt",
    order: "desc",
    offset: 0,
    limit: 20,
    ...condition,
  });
const titles = async (condition: Partial<BlogSearchCondition> = {}) =>
  (await search(condition)).blogs.map((blog) => blog.title);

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
  repository = new BlogRepository(createDb(env.DB));
}, 30_000);

afterAll(async () => {
  await mf?.dispose();
});

beforeEach(async () => {
  await env.DB.batch([env.DB.prepare("DELETE FROM blogs"), env.DB.prepare("DELETE FROM tags")]);
});

describe("saveSummary", () => {
  test("要約だけを保存し、編集日は変えない", async () => {
    const { id } = await create();
    await setColumns(id, { updatedAt: 1000 });
    await repository.saveSummary(id, "要約", "本文");
    const blog = await repository.findById(id);
    expect(blog?.summary).toBe("要約");
    expect(blog?.updatedAt).toEqual(new Date(1000 * 1000));
  });

  test("要約の元の本文が保存済みの本文と違えば保存しない", async () => {
    const { id } = await create();
    await repository.saveSummary(id, "要約", "編集前の本文");
    expect((await repository.findById(id))?.summary).toBeNull();
  });

  test("本文を編集して保存すると要約が消える", async () => {
    const { id } = await create();
    await repository.saveSummary(id, "要約", "本文");
    const blog = await repository.findById(id);
    if (!blog) throw new Error("ブログがありません");
    blog.body = "変更後の本文";
    expect((await repository.update(blog))?.summary).toBeNull();
  });
});

describe("create / findById", () => {
  test("ブログとタグの紐づけを保存し、タグはタグ名の順に返す", async () => {
    const ts = await addTag("TypeScript");
    const go = await addTag("Go");
    const blog = await create({ tagIds: [ts, go] });

    expect(blog.publishedAt).toEqual(NOW);
    expect(blog.views).toBe(0);
    expect(blog.tags.map((tag) => tag.name)).toEqual(["Go", "TypeScript"]);
    expect((await repository.findById(blog.id))?.tagIds).toEqual([go, ts]);
  });

  test("存在しないタグを指定したら UnknownTagError を投げ、ブログも作らない", async () => {
    await expect(create({ title: "失敗", tagIds: [newId()] })).rejects.toBeInstanceOf(
      UnknownTagError,
    );
    expect(await titles()).toEqual([]);
  });

  test("findById は状態で絞り込める", async () => {
    const draft = await create({ status: "draft" });
    expect(await repository.findById(draft.id, { status: "published" })).toBeUndefined();
    expect((await repository.findById(draft.id, { status: "draft" }))?.id).toBe(draft.id);
  });
});

describe("update / delete", () => {
  test("内容とタグを置き換え、編集日を更新する", async () => {
    const ts = await addTag("TypeScript");
    const go = await addTag("Go");
    const blog = await create({ tagIds: [ts] });
    await setColumns(blog.id, { updatedAt: 1_000 });

    const current = await repository.findById(blog.id);
    if (!current) throw new Error("not found");
    current.content = content({ title: "新しいタイトル", tagIds: [go] });
    const updated = await repository.update(current);

    expect(updated?.title).toBe("新しいタイトル");
    expect(updated?.tags.map((tag) => tag.name)).toEqual(["Go"]);
    expect(updated?.updatedAt.getTime()).toBeGreaterThan(1_000_000);
  });

  test("存在しないタグを指定したら UnknownTagError を投げ、内容もタグも変えない", async () => {
    const ts = await addTag("TypeScript");
    const blog = await create({ tagIds: [ts] });
    const current = await repository.findById(blog.id);
    if (!current) throw new Error("not found");
    current.content = content({ title: "変えない", tagIds: [newId()] });

    await expect(repository.update(current)).rejects.toBeInstanceOf(UnknownTagError);
    const saved = await repository.findById(blog.id);
    expect(saved?.title).toBe("タイトル");
    expect(saved?.tagIds).toEqual([ts]);
  });

  test("存在しないブログの update は undefined を返す (タグの指定はエラーにしない)", async () => {
    const ts = await addTag("TypeScript");
    const blog = await create({ tagIds: [ts] });
    const current = await repository.findById(blog.id);
    if (!current) throw new Error("not found");
    await repository.delete(blog.id);

    expect(await repository.update(current)).toBeUndefined();
  });

  test("delete はタグとの紐づけも消し、タグは残す", async () => {
    const ts = await addTag("TypeScript");
    const blog = await create({ tagIds: [ts] });

    expect((await repository.delete(blog.id))?.id).toBe(blog.id);
    expect(await repository.delete(blog.id)).toBeUndefined();
    const links = await env.DB.prepare("SELECT count(*) AS n FROM blog_tags").first<{
      n: number;
    }>();
    expect(links?.n).toBe(0);
    const tag = await env.DB.prepare("SELECT id FROM tags WHERE id = ?").bind(ts).first();
    expect(tag).not.toBeNull();
  });
});

describe("incrementViews", () => {
  test("閲覧数を 1 増やし、編集日は変えない。条件に合わなければ増やさない", async () => {
    const blog = await create();
    const draft = await create({ status: "draft" });
    await setColumns(blog.id, { updatedAt: 1_000 });

    const viewed = await repository.incrementViews(blog.id, { status: "published" });
    expect(viewed?.views).toBe(1);
    expect(viewed?.updatedAt).toEqual(new Date(1_000_000));

    expect(await repository.incrementViews(draft.id, { status: "published" })).toBeUndefined();
    expect((await repository.findById(draft.id))?.views).toBe(0);
  });
});

describe("search", () => {
  test("タイトルの部分一致で絞り込む。% や _ は文字として扱う", async () => {
    await create({ title: "TypeScript 入門" });
    await create({ title: "Go 入門" });
    await create({ title: "100% の_理解" });

    expect(await titles({ keyword: "入門" })).toHaveLength(2);
    expect(await titles({ keyword: "typescript" })).toEqual(["TypeScript 入門"]);
    expect(await titles({ keyword: "%" })).toEqual(["100% の_理解"]);
    expect(await titles({ keyword: "の_" })).toEqual(["100% の_理解"]);
    expect(await titles({ keyword: "_" })).toEqual(["100% の_理解"]);
  });

  test("指定したタグをすべて持つブログだけを返す (AND)", async () => {
    const ts = await addTag("TypeScript");
    const go = await addTag("Go");
    await create({ title: "両方", tagIds: [ts, go] });
    await create({ title: "TS だけ", tagIds: [ts] });
    await create({ title: "なし" });

    expect((await titles({ tagIds: [ts] })).sort()).toEqual(["TS だけ", "両方"].sort());
    expect(await titles({ tagIds: [ts, go] })).toEqual(["両方"]);
    expect(await titles({ tagIds: [ts, newId()] })).toEqual([]);
    expect(await titles({ tagIds: [ts], keyword: "だけ" })).toEqual(["TS だけ"]);
  });

  test("状態で絞り込み、各項目にタグを含める", async () => {
    const ts = await addTag("TypeScript");
    await create({ title: "公開", tagIds: [ts] });
    await create({ title: "下書き", status: "draft" });

    expect(await titles({ status: "published" })).toEqual(["公開"]);
    expect(await titles({ status: "draft" })).toEqual(["下書き"]);
    const [published] = (await search({ status: "published" })).blogs;
    expect(published?.tags.map((tag) => tag.name)).toEqual(["TypeScript"]);
  });

  test("投稿日・編集日・閲覧数で並べ、投稿日の無いブログは常に末尾に置く", async () => {
    const a = await create({ title: "A" });
    const b = await create({ title: "B" });
    const c = await create({ title: "C" });
    await create({ title: "下書き", status: "draft" });
    await setColumns(a.id, { publishedAt: 3, updatedAt: 1, views: 2 });
    await setColumns(b.id, { publishedAt: 1, updatedAt: 3, views: 3 });
    await setColumns(c.id, { publishedAt: 2, updatedAt: 2, views: 1 });

    expect(await titles({ sort: "publishedAt", order: "desc" })).toEqual(["A", "C", "B", "下書き"]);
    expect(await titles({ sort: "publishedAt", order: "asc" })).toEqual(["B", "C", "A", "下書き"]);
    expect((await titles({ sort: "views", order: "desc" })).slice(0, 3)).toEqual(["B", "A", "C"]);
  });

  test("offset / limit でページを切り出し、総件数は条件に合うすべての件数を返す", async () => {
    for (let i = 0; i < 5; i++) await create({ title: `記事 ${i}` });
    const page = await search({ offset: 2, limit: 2, sort: "views", order: "asc" });
    expect(page.blogs).toHaveLength(2);
    expect(page.total).toBe(5);
    expect((await search({ keyword: "該当なし" })).total).toBe(0);
  });
});

describe("DI コンテナ", () => {
  test("Controller から D1 まで組み立てて呼び出せる", async () => {
    const controller = (audience: "public" | "admin") =>
      createContainer(
        { ...env, ASSETS_BASE_URL: "https://cdn.example.com" },
        audience,
      ).get<BlogController>(TOKENS.BLOG_CONTROLLER);
    const admin = controller("admin");
    const ts = await addTag("TypeScript");

    const created = await admin.create({
      title: "記事",
      body: "本文",
      status: "draft",
      tagIds: [ts],
    });
    expect(created).toMatchObject({ ok: true, data: { status: "draft", publishedAt: null } });
    if (!created.ok) return;

    expect(
      await controller("public").get(created.data.id, { userAgent: "Mozilla/5.0" }),
    ).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(await admin.list({ tagIds: [ts] })).toMatchObject({ ok: true, data: { total: 1 } });
    expect(await controller("public").list()).toMatchObject({ ok: true, data: { total: 0 } });
  });
});
