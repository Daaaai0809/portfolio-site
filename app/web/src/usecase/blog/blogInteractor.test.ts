import "reflect-metadata";
import { beforeEach, describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { IAiClient } from "../../domain/ai/aiClient";
import {
  Blog,
  type BlogProps,
  type BlogSummarySource,
  type NewBlog,
  UnknownTagError,
} from "../../domain/blog/blog";
import type {
  BlogFilter,
  BlogSearchCondition,
  IBlogRepository,
} from "../../domain/blog/blogRepository";
import type { IUnusedMediaRemover } from "../media";
import { BlogInteractor } from ".";

// NOTE: Infra (repository) はメモリ上のモックに置き換え、ビジネスロジックだけを確かめる
//       (検索の SQL は infra の repository のテストで確かめる)

const TAGS: Record<string, string> = {
  "0193b2c4-0000-7000-8000-0000000000a1": "TypeScript",
  "0193b2c4-0000-7000-8000-0000000000a2": "Go",
};
const [TS, GO] = Object.keys(TAGS) as [string, string];
const MISSING_ID = "0193b2c4-0000-7000-8000-000000000000";
const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/140.0.0.0 Safari/537.36";

class InMemoryBlogRepository implements IBlogRepository {
  records: BlogProps[] = [];
  conditions: BlogSearchCondition[] = [];

  async search(condition: BlogSearchCondition) {
    this.conditions.push(condition);
    const matched = this.records.filter((r) => !condition.status || r.status === condition.status);
    return {
      blogs: matched.slice(condition.offset, condition.offset + condition.limit).map(toEntity),
      total: matched.length,
    };
  }
  async findById(id: string, filter: BlogFilter = {}) {
    const record = this.find(id, filter);
    return record && toEntity(record);
  }
  async incrementViews(id: string, filter: BlogFilter = {}) {
    const record = this.find(id, filter);
    if (!record) return undefined;
    record.views += 1;
    return toEntity(record);
  }
  async create(id: string, blog: NewBlog) {
    const now = new Date();
    const record: BlogProps = {
      id,
      title: blog.title,
      body: blog.body,
      summary: null,
      status: blog.status,
      publishedAt: blog.publishedAt,
      views: 0,
      tags: this.tagsOf(blog.tagIds),
      createdAt: now,
      updatedAt: now,
    };
    this.records.push(record);
    return toEntity(record);
  }
  async update(blog: Blog) {
    const record = this.records.find((r) => r.id === blog.id);
    if (!record) return undefined;
    Object.assign(record, {
      title: blog.title,
      body: blog.body,
      summary: blog.summary,
      status: blog.status,
      publishedAt: blog.publishedAt,
      tags: this.tagsOf(blog.tagIds),
      updatedAt: new Date(),
    });
    return toEntity(record);
  }
  async saveSummary(id: string, summary: string, body: string) {
    const record = this.records.find((r) => r.id === id && r.body === body);
    if (record) record.summary = summary;
  }
  async delete(id: string) {
    const blog = await this.findById(id);
    this.records = this.records.filter((r) => r.id !== id);
    return blog;
  }

  private find(id: string, { status }: BlogFilter) {
    return this.records.find((r) => r.id === id && (!status || r.status === status));
  }
  private tagsOf(tagIds: string[]) {
    return tagIds.map((id) => {
      const name = TAGS[id];
      if (!name) throw new UnknownTagError();
      return { id, name };
    });
  }
}

const toEntity = (record: BlogProps) => new Blog({ ...record, tags: [...record.tags] });

/** 本文から外されたメディアの削除の呼び出しを記録する (削除の判断は UnusedMediaRemover のテストで確かめる) */
class RecordingUnusedMediaRemover implements IUnusedMediaRemover {
  calls: { before: string; after?: string }[] = [];

  async removeUnused(before: string, after?: string) {
    this.calls.push({ before, after });
  }
  async removeAllUnused() {
    return ok({ deleted: 0, failed: 0 });
  }
}

/** 要約の生成の呼び出しを記録し、「<タイトル>の要約」を返す */
class RecordingSummarizer implements IAiClient<BlogSummarySource> {
  calls: BlogSummarySource[] = [];
  /** 生成している間に行う処理 */
  during: () => Promise<unknown> = async () => {};

  async generate(source: BlogSummarySource) {
    this.calls.push(source);
    await this.during();
    return `${source.title}の要約`;
  }
}

let repository: InMemoryBlogRepository;
let unusedMedia: RecordingUnusedMediaRemover;
let summarizer: RecordingSummarizer;
let interactor: BlogInteractor;

const input = (overrides: Record<string, unknown> = {}) => ({
  title: "タイトル",
  body: "# 本文",
  status: "published",
  ...overrides,
});

const created = async (overrides: Record<string, unknown> = {}) => {
  const result = await interactor.create(input(overrides));
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.data;
};

beforeEach(() => {
  repository = new InMemoryBlogRepository();
  unusedMedia = new RecordingUnusedMediaRemover();
  summarizer = new RecordingSummarizer();
  interactor = new BlogInteractor(repository, unusedMedia, summarizer);
});

describe("generateSummary", () => {
  const summaryOf = async (id: string) => {
    const result = await interactor.get(id);
    return result.ok ? result.data.summary : undefined;
  };

  test("公開済みのブログの要約を生成して保存する。要約があれば生成し直さない", async () => {
    const { id } = await created();
    expect(await interactor.generateSummary(id)).toEqual(ok(null));
    expect(await summaryOf(id)).toBe("タイトルの要約");
    await interactor.generateSummary(id);
    expect(summarizer.calls).toEqual([{ title: "タイトル", body: "# 本文" }]);
  });

  test("下書きは生成せず、公開したら生成する", async () => {
    const { id } = await created({ status: "draft" });
    await interactor.generateSummary(id);
    expect(summarizer.calls).toEqual([]);
    await interactor.update(id, input());
    await interactor.generateSummary(id);
    expect(await summaryOf(id)).toBe("タイトルの要約");
  });

  test("本文を編集したら要約を消して生成し直す。本文が同じなら残す", async () => {
    const { id } = await created();
    await interactor.generateSummary(id);
    await interactor.update(id, input({ title: "変更後" }));
    expect(await summaryOf(id)).toBe("タイトルの要約");
    await interactor.update(id, input({ title: "変更後", body: "変更後の本文" }));
    expect(await summaryOf(id)).toBeNull();
    await interactor.generateSummary(id);
    expect(await summaryOf(id)).toBe("変更後の要約");
  });

  test("生成している間に本文が編集されたら、古い本文の要約を保存しない", async () => {
    const { id } = await created();
    summarizer.during = () => interactor.update(id, input({ body: "変更後の本文" }));
    await interactor.generateSummary(id);
    expect(await summaryOf(id)).toBeNull();
  });

  test("存在しないブログは NOT_FOUND", async () => {
    expect(await interactor.generateSummary(MISSING_ID)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});

describe("create", () => {
  test("UUID v7 の ID で作成し、公開状態なら投稿日を設定する。本文は Markdown のまま返す", async () => {
    const blog = await created({ title: "  タイトル  ", tagIds: [TS, TS] });
    expect(blog.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(blog).toMatchObject({
      title: "タイトル",
      body: "# 本文",
      status: "published",
      views: 0,
      tags: [{ id: TS, name: "TypeScript" }],
    });
    expect(blog.publishedAt).toBeInstanceOf(Date);
    expect(blog.ogImagePath).toBe(`/blog/${blog.id}/og.png?v=${blog.updatedAt.getTime()}`);
  });

  test("下書きなら投稿日は null。公開状態を省略したら下書きにする", async () => {
    expect(await created({ status: "draft" })).toMatchObject({ publishedAt: null });
    expect(await created({ status: undefined })).toMatchObject({
      status: "draft",
      publishedAt: null,
    });
  });

  test("タイトル・本文が無ければフィールドごとのエラーを返す", async () => {
    expect(await interactor.create(input({ title: " ", body: "\n" }))).toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        fieldErrors: { title: ["タイトルを入力してください"], body: ["本文を入力してください"] },
      },
    });
  });

  test("存在しないタグを指定したら tagIds のエラーを返す", async () => {
    expect(await interactor.create(input({ tagIds: [MISSING_ID] }))).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR", fieldErrors: { tagIds: ["タグを選び直してください"] } },
    });
  });
});

describe("update", () => {
  test("すべての項目とタグを置き換え、初めて公開したときに投稿日を設定する", async () => {
    const draft = await created({ status: "draft", tagIds: [TS] });
    const result = await interactor.update(draft.id, input({ title: "公開", tagIds: [GO] }));
    expect(result).toMatchObject({
      ok: true,
      data: { title: "公開", status: "published", tags: [{ id: GO, name: "Go" }] },
    });
    if (!result.ok) return;
    expect(result.data.publishedAt).toBeInstanceOf(Date);
  });

  test("公開後に下書きへ戻して公開し直しても投稿日は変えない", async () => {
    const blog = await created();
    await interactor.update(blog.id, input({ status: "draft" }));
    const republished = await interactor.update(blog.id, input({ status: "published" }));
    expect(republished).toMatchObject({ ok: true, data: { publishedAt: blog.publishedAt } });
  });

  test("存在しなければ NOT_FOUND、存在しないタグなら VALIDATION_ERROR", async () => {
    expect(await interactor.update(MISSING_ID, input())).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    const blog = await created();
    expect(await interactor.update(blog.id, input({ tagIds: [MISSING_ID] }))).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR" },
    });
  });
});

describe("get / getPublished / getPublishedSummary / getPublishedContent", () => {
  test("getPublished は公開済みだけを返し、閲覧数を 1 増やす", async () => {
    const blog = await created();
    expect(await interactor.getPublished(blog.id, { userAgent: BROWSER })).toMatchObject({
      ok: true,
      data: { views: 1 },
    });
    const draft = await created({ status: "draft" });
    expect(await interactor.getPublished(draft.id, { userAgent: BROWSER })).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(repository.records.find((r) => r.id === draft.id)?.views).toBe(0);
  });

  test("bot の User-Agent では閲覧数を増やさない", async () => {
    const blog = await created();
    expect(await interactor.getPublished(blog.id, { userAgent: "Twitterbot/1.0" })).toMatchObject({
      ok: true,
      data: { views: 0 },
    });
    expect(await interactor.getPublished(blog.id, {})).toMatchObject({
      ok: true,
      data: { views: 0 },
    });
  });

  test("getPublishedSummary は公開済みの概要だけを返し、閲覧数は増やさない", async () => {
    const blog = await created();
    const summary = await interactor.getPublishedSummary(blog.id);
    expect(summary).toMatchObject({ ok: true, data: { id: blog.id, views: 0 } });
    expect(summary.ok && "body" in summary.data).toBe(false);
    expect(repository.records.find((r) => r.id === blog.id)?.views).toBe(0);

    const draft = await created({ status: "draft" });
    for (const id of [draft.id, MISSING_ID, "not-an-id"]) {
      expect(await interactor.getPublishedSummary(id)).toMatchObject({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    }
  });

  test("getPublishedContent は公開済みの詳細だけを本文つきで返し、閲覧数は増やさない", async () => {
    const blog = await created();
    const content = await interactor.getPublishedContent(blog.id);
    expect(content).toMatchObject({ ok: true, data: { id: blog.id, body: blog.body, views: 0 } });
    expect(repository.records.find((r) => r.id === blog.id)?.views).toBe(0);

    const draft = await created({ status: "draft" });
    for (const id of [draft.id, "not-an-id"]) {
      expect(await interactor.getPublishedContent(id)).toMatchObject({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    }
  });

  test("get は下書きも返し、閲覧数は増やさない", async () => {
    const draft = await created({ status: "draft" });
    expect(await interactor.get(draft.id)).toMatchObject({ ok: true, data: { views: 0 } });
    expect(await interactor.get("not-an-id")).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});

describe("list", () => {
  test("公開サイトは公開済みだけを検索し、状態の絞り込みは無視する", async () => {
    await created();
    await created({ status: "draft" });
    const result = await interactor.list({ status: "draft" }, { includeDrafts: false });
    expect(result).toMatchObject({
      ok: true,
      data: { total: 1, page: 1, perPage: 20, totalPages: 1 },
    });
    expect(repository.conditions.at(-1)?.status).toBe("published");
  });

  test("admin は状態で絞り込め、未指定なら下書きを含めて検索する", async () => {
    await created();
    await created({ status: "draft" });
    expect(await interactor.list({}, { includeDrafts: true })).toMatchObject({
      ok: true,
      data: { total: 2 },
    });
    expect(await interactor.list({ status: "draft" }, { includeDrafts: true })).toMatchObject({
      ok: true,
      data: { total: 1 },
    });
  });

  test("検索条件を整えて渡す (不正な値は既定値、ページから offset を求める)", async () => {
    await interactor.list(
      { keyword: " 入門 ", tagIds: TS, page: "3", perPage: "50", sort: "views", order: "bad" },
      { includeDrafts: true },
    );
    expect(repository.conditions.at(-1)).toEqual({
      keyword: "入門",
      tagIds: [TS],
      status: undefined,
      sort: "views",
      order: "desc",
      offset: 100,
      limit: 50,
    });
  });

  test("一覧の項目は本文を含めず、タグと OGP 画像のパスを含める", async () => {
    await created({ tagIds: [TS] });
    const result = await interactor.list({}, { includeDrafts: false });
    if (!result.ok) throw new Error("failed");
    const [item] = result.data.items;
    expect(item).not.toHaveProperty("body");
    expect(item).toMatchObject({ tags: [{ name: "TypeScript" }] });
    expect(item?.ogImagePath).toStartWith("/blog/");
  });
});

describe("delete", () => {
  test("物理削除し、存在しなければ NOT_FOUND", async () => {
    const blog = await created();
    expect(await interactor.delete(blog.id)).toEqual({ ok: true, data: null });
    expect(await interactor.delete(blog.id)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});

describe("本文のメディアの削除", () => {
  test("編集では、保存した後に編集前と編集後の本文を渡す", async () => {
    const { id } = await created({ body: "編集前" });
    await interactor.update(id, input({ body: "編集後" }));
    expect(unusedMedia.calls).toEqual([{ before: "編集前", after: "編集後" }]);
  });

  test("削除では、削除した本文だけを渡す", async () => {
    const { id } = await created({ body: "削除する本文" });
    await interactor.delete(id);
    expect(unusedMedia.calls).toEqual([{ before: "削除する本文", after: undefined }]);
  });

  test("保存・削除できなければ何もしない", async () => {
    const { id } = await created();
    await interactor.update(id, input({ body: "" }));
    await interactor.update(id, input({ tagIds: [MISSING_ID] }));
    await interactor.update(MISSING_ID, input());
    await interactor.delete(MISSING_ID);
    expect(unusedMedia.calls).toEqual([]);
  });
});
