import "reflect-metadata";
import { beforeEach, describe, expect, test } from "bun:test";
import { DuplicateTagNameError, Tag, type TagProps } from "../../domain/tag/tag";
import type { BlogCountScope, ITagRepository } from "../../domain/tag/tagRepository";
import { TagInteractor } from "./tagInteractor";

// NOTE: Infra (repository) はメモリ上のモックに置き換え、ビジネスロジックだけを確かめる

class InMemoryTagRepository implements ITagRepository {
  records: TagProps[] = [];
  /** タグ ID ごとのブログ (公開済みか) */
  blogs = new Map<string, { published: boolean }[]>();
  /** 受け取った件数の数え方 */
  scopes: BlogCountScope[] = [];

  async findAllWithBlogCount(scope: BlogCountScope) {
    this.scopes.push(scope);
    return [...this.records]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((record) => ({ tag: toEntity(record), blogCount: this.count(record.id, scope) }));
  }
  async findById(id: string) {
    const record = this.records.find((r) => r.id === id);
    return record && toEntity(record);
  }
  async countBlogs(id: string, scope: BlogCountScope) {
    this.scopes.push(scope);
    return this.count(id, scope);
  }
  async create(id: string, name: string) {
    if (this.records.some((r) => r.name === name)) throw new DuplicateTagNameError(name);
    const now = new Date();
    const record = { id, name, createdAt: now, updatedAt: now };
    this.records.push(record);
    return toEntity(record);
  }
  async update(tag: Tag) {
    if (this.records.some((r) => r.name === tag.name && r.id !== tag.id)) {
      throw new DuplicateTagNameError(tag.name);
    }
    const record = this.records.find((r) => r.id === tag.id);
    if (!record) return undefined;
    Object.assign(record, { name: tag.name, updatedAt: new Date() });
    return toEntity(record);
  }
  async delete(id: string) {
    const tag = await this.findById(id);
    this.records = this.records.filter((r) => r.id !== id);
    this.blogs.delete(id);
    return tag;
  }

  private count(id: string, { includeDrafts }: BlogCountScope) {
    return (this.blogs.get(id) ?? []).filter((blog) => includeDrafts || blog.published).length;
  }
}

const toEntity = (record: TagProps) => new Tag({ ...record });

const MISSING_ID = "0193b2c4-0000-7000-8000-000000000000";

let repository: InMemoryTagRepository;
let interactor: TagInteractor;

const created = async (name: string) => {
  const result = await interactor.create({ name });
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.data;
};

beforeEach(() => {
  repository = new InMemoryTagRepository();
  interactor = new TagInteractor(repository);
});

describe("create", () => {
  test("UUID v7 の ID で作成し、タグ名の前後の空白を除く", async () => {
    const tag = await created("  TypeScript  ");
    expect(tag.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(tag.name).toBe("TypeScript");
  });

  test("タグ名が空ならフィールドのエラーを返す", async () => {
    expect(await interactor.create({ name: "  " })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR", fieldErrors: { name: ["タグ名を入力してください"] } },
    });
    expect(repository.records).toEqual([]);
  });

  test("タグ名が重複したら CONFLICT を返す (フィールドのエラー付き)", async () => {
    await created("TypeScript");
    expect(await interactor.create({ name: "TypeScript" })).toMatchObject({
      ok: false,
      error: { code: "CONFLICT", fieldErrors: { name: ["「TypeScript」はすでに使われています"] } },
    });
  });
});

describe("list / get", () => {
  test("list は渡した数え方でブログの件数を数える", async () => {
    const tag = await created("TypeScript");
    repository.blogs.set(tag.id, [{ published: true }, { published: false }]);

    expect(await interactor.list({ includeDrafts: false })).toMatchObject({
      ok: true,
      data: [{ id: tag.id, name: "TypeScript", blogCount: 1 }],
    });
    expect(await interactor.list({ includeDrafts: true })).toMatchObject({
      ok: true,
      data: [{ blogCount: 2 }],
    });
  });

  test("get は下書きを含めてブログの件数を数える", async () => {
    const tag = await created("TypeScript");
    repository.blogs.set(tag.id, [{ published: true }, { published: false }]);

    expect(await interactor.get(tag.id)).toMatchObject({ ok: true, data: { blogCount: 2 } });
    expect(repository.scopes.at(-1)).toEqual({ includeDrafts: true });
  });

  test("存在しない・ID の形式でないなら NOT_FOUND", async () => {
    expect(await interactor.get(MISSING_ID)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(await interactor.get("not-an-id")).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});

describe("update", () => {
  test("タグ名を変える。自分と同じ名前のままでもよい", async () => {
    const tag = await created("TS");
    expect(await interactor.update(tag.id, { name: "TypeScript" })).toMatchObject({
      ok: true,
      data: { id: tag.id, name: "TypeScript" },
    });
    expect(await interactor.update(tag.id, { name: "TypeScript" })).toMatchObject({ ok: true });
  });

  test("ほかのタグと重複したら CONFLICT、存在しなければ NOT_FOUND", async () => {
    await created("TypeScript");
    const go = await created("Go");
    expect(await interactor.update(go.id, { name: "TypeScript" })).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
    expect(await interactor.update(MISSING_ID, { name: "Rust" })).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  test("入力が不正なら、タグを探す前に VALIDATION_ERROR を返す", async () => {
    expect(await interactor.update(MISSING_ID, { name: "" })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR" },
    });
  });
});

describe("delete", () => {
  test("物理削除し、存在しなければ NOT_FOUND", async () => {
    const tag = await created("TypeScript");
    expect(await interactor.delete(tag.id)).toEqual({ ok: true, data: null });
    expect(repository.records).toEqual([]);
    expect(await interactor.delete(tag.id)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});
