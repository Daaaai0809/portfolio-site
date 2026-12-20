import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok, type Result } from "@portfolio/schema";
import { Blog, type BlogContent, type BlogSummary } from "../../domain/blog/blog";
import type { IBlogRepository } from "../../domain/blog/blogRepository";
import type { ILinkCardRepository } from "../../domain/linkCard/linkCardRepository";
import type { IStorage, StreamedFile } from "../../domain/storage/storage";
import { type BlogFormInput, BlogInteractor } from "./blogInteractor";

// NOTE: Infra (web の AdminService を呼ぶ repository) はメモリ上のモックにする

const ID = "0193b2c4-0000-7000-8000-000000000001";
const TAG_A = { id: "0193b2c4-0000-7000-8000-0000000000a1", name: "A" };
const TAG_B = { id: "0193b2c4-0000-7000-8000-0000000000b1", name: "B" };
const AT = new Date("2026-12-01T00:00:00.000Z");
const PUBLISHED = new Date("2026-12-02T00:00:00.000Z");

const blog = () =>
  new Blog({
    id: ID,
    title: "タイトル",
    body: "本文",
    status: "published",
    publishedAt: PUBLISHED,
    views: 10,
    tags: [TAG_A],
    createdAt: AT,
    updatedAt: AT,
  });

const form = (input: Partial<BlogFormInput> = {}): BlogFormInput => ({
  title: "タイトル",
  body: "本文",
  status: "draft",
  tagIds: [],
  ...input,
});

const setup = (
  overrides: Partial<IBlogRepository> = {},
  linkCards?: ILinkCardRepository,
  storageOverrides: Partial<IStorage> = {},
) => {
  const streamed: StreamedFile[] = [];
  const storage: IStorage = {
    save: async () => ok({ key: "", url: "" }),
    saveStream: async (file) => {
      streamed.push(file);
      return ok({ key: "blogs/x.mp4", url: "https://assets.example.com/blogs/x.mp4" });
    },
    delete: async () => ok(null),
    ...storageOverrides,
  };
  const created: BlogContent[] = [];
  const updated: BlogContent[] = [];
  const repository: IBlogRepository = {
    search: async () =>
      ok({ items: [blog() as BlogSummary], page: 1, perPage: 20, total: 1, totalPages: 1 }),
    findById: async (id) =>
      id === ID ? ok(blog()) : err(appError("NOT_FOUND", "ブログが見つかりません")),
    create: async (content) => {
      created.push(content);
      return ok(blog());
    },
    update: async (value) => {
      updated.push(value.content);
      return ok(value);
    },
    delete: async () => ok(null),
    ...overrides,
  };
  const cards: ILinkCardRepository = linkCards ?? {
    findByUrls: async (urls) => ok(Object.fromEntries(urls.map((url) => [url, { url }]))),
  };
  return { interactor: new BlogInteractor(repository, cards, storage), created, updated, streamed };
};

describe("BlogInteractor", () => {
  test("一覧・詳細は日時を ISO 8601 の文字列にしたプレーンなオブジェクトで返す", async () => {
    const { interactor } = setup();
    const list = await interactor.list({});
    expect(list.ok && list.data.items[0]).toEqual({
      id: ID,
      title: "タイトル",
      status: "published",
      publishedAt: PUBLISHED.toISOString(),
      views: 10,
      tags: [TAG_A],
      createdAt: AT.toISOString(),
      updatedAt: AT.toISOString(),
    });
    expect(list.ok && list.data.total).toBe(1);
    const one = await interactor.get(ID);
    expect(one.ok && one.data.body).toBe("本文");
  });

  test("作成はタイトルの前後の空白を除き、重複したタグを除いて保存する", async () => {
    const { interactor, created } = setup();
    await interactor.create(form({ title: "  新しい記事  ", tagIds: [TAG_A.id, TAG_A.id] }));
    expect(created).toEqual([
      { title: "新しい記事", body: "本文", status: "draft", tagIds: [TAG_A.id] },
    ]);
  });

  test("タイトル・本文が空なら保存せず、フィールドごとのエラーを返す", async () => {
    const { interactor, created, updated } = setup();
    const result = await interactor.create(form({ title: " ", body: " " }));
    expect(!result.ok && result.error.code).toBe("VALIDATION_ERROR");
    expect(!result.ok && Object.keys(result.error.fieldErrors ?? {}).sort()).toEqual([
      "body",
      "title",
    ]);
    expect((await interactor.update(ID, form({ status: "unknown" }))).ok).toBe(false);
    expect(created).toEqual([]);
    expect(updated).toEqual([]);
  });

  test("編集は取得したブログの内容をすべて置き換えて保存する", async () => {
    const { interactor, updated } = setup();
    const result = await interactor.update(
      ID,
      form({ title: "更新", body: "新しい本文", status: "published", tagIds: [TAG_B.id] }),
    );
    expect(updated).toEqual([
      { title: "更新", body: "新しい本文", status: "published", tagIds: [TAG_B.id] },
    ]);
    // NOTE: 投稿日・閲覧数は保存先が決めるため、取得した値のまま
    expect(result.ok && result.data).toMatchObject({ title: "更新", views: 10 });
  });

  test("保存先のエラー (存在しない・存在しないタグ) はそのまま返す", async () => {
    const unknownTag: Result<Blog> = err(
      appError("VALIDATION_ERROR", "存在しないタグが指定されています", {
        tagIds: ["タグを選び直してください"],
      }),
    );
    const { interactor } = setup({ create: async () => unknownTag });
    expect(await interactor.create(form({ tagIds: [TAG_B.id] }))).toEqual(unknownTag);
    const missing = await interactor.update("unknown", form());
    expect(!missing.ok && missing.error.code).toBe("NOT_FOUND");
  });

  test("リンクカードは URL がなければ保存先を呼ばない", async () => {
    const calls: string[][] = [];
    const { interactor } = setup(
      {},
      {
        findByUrls: async (urls) => {
          calls.push(urls);
          return ok({});
        },
      },
    );
    expect(await interactor.linkCards([])).toEqual(ok({}));
    await interactor.linkCards(["https://example.com/"]);
    expect(calls).toEqual([["https://example.com/"]]);
  });

  test("メディアはブログの種別で保存先に流し、配信 URL を返す", async () => {
    const { interactor, streamed } = setup();
    const data = new ReadableStream<Uint8Array>();
    const result = await interactor.uploadMedia({ contentType: "video/mp4", size: 10, data });
    expect(result).toEqual(ok({ url: "https://assets.example.com/blogs/x.mp4" }));
    expect(streamed).toEqual([{ kind: "blogs", contentType: "video/mp4", size: 10, data }]);
  });

  test("形式・サイズの誤りは保存先を呼ばずに返し、受け取った中身は取り消す", async () => {
    const { interactor, streamed } = setup();
    let cancelled = 0;
    const data = () =>
      new ReadableStream<Uint8Array>({
        cancel() {
          cancelled += 1;
        },
      });
    const pdf = await interactor.uploadMedia({
      contentType: "application/pdf",
      size: 10,
      data: data(),
    });
    expect(!pdf.ok && pdf.error.code).toBe("VALIDATION_ERROR");
    const large = await interactor.uploadMedia({
      contentType: "image/png",
      size: 6 * 1024 * 1024,
      data: data(),
    });
    expect(!large.ok && large.error.fieldErrors?.data).toEqual([
      "ファイルサイズは 5MB 以下にしてください",
    ]);
    expect(streamed).toEqual([]);
    expect(cancelled).toBe(2);
  });
});
