import {
  appError,
  err,
  generateId,
  isId,
  ok,
  parseInput,
  tagInputSchema,
  type Result,
  type TagInput,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import { DuplicateTagNameError, type Tag as TagEntity } from "../../domain/tag/tag";
import type { BlogCountScope, ITagRepository } from "../../domain/tag/tagRepository";

// ---- Input / Output (Controller から参照する) ----

/** タグの作成・編集の入力 */
export type TagContentInput = TagInput;

/** 一覧でブログの件数をどう数えるか */
export type TagListInput = BlogCountScope;

/** タグの出力 (RPC で返せるプレーンなオブジェクト) */
export type TagOutput = {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

/** タグと、そのタグが付いたブログの件数 */
export type TagWithBlogCountOutput = TagOutput & {
  blogCount: number;
};

export interface ITagInteractor {
  /**
   * タグの一覧 (タグ名の順) と、タグごとのブログの件数
   * 公開サイトは公開済みのブログだけを、admin は下書きを含めて数える
   */
  list(input: TagListInput): Promise<Result<TagWithBlogCountOutput[]>>;
  /** タグの詳細と、紐づくブログの件数 (下書きを含む)。削除の確認に使う */
  get(id: string): Promise<Result<TagWithBlogCountOutput>>;
  /** タグを作成する。タグ名が重複したら CONFLICT */
  create(input: TagContentInput): Promise<Result<TagOutput>>;
  /** タグ名を変更する。ほかのタグと重複したら CONFLICT */
  update(id: string, input: TagContentInput): Promise<Result<TagOutput>>;
  /** タグを物理削除する。ブログとの紐づけも消える (ブログは残る) */
  delete(id: string): Promise<Result<null>>;
}

const notFound = () => err(appError("NOT_FOUND", "タグが見つかりません"));
const duplicateName = (name: string) =>
  err(
    appError("CONFLICT", "同じ名前のタグがすでにあります", {
      name: [`「${name}」はすでに使われています`],
    }),
  );

/** 削除の確認で数えるブログ (下書きも含める) */
const ALL_BLOGS: BlogCountScope = { includeDrafts: true };

@injectable()
export class TagInteractor implements ITagInteractor {
  constructor(@inject(TOKENS.TAG_REPOSITORY) private readonly tags: ITagRepository) {}

  async list(input: TagListInput): Promise<Result<TagWithBlogCountOutput[]>> {
    const rows = await this.tags.findAllWithBlogCount({ includeDrafts: input.includeDrafts });
    return ok(rows.map(({ tag, blogCount }) => ({ ...this.toOutput(tag), blogCount })));
  }

  async get(id: string): Promise<Result<TagWithBlogCountOutput>> {
    const tag = isId(id) ? await this.tags.findById(id) : undefined;
    if (!tag) return notFound();
    const blogCount = await this.tags.countBlogs(tag.id, ALL_BLOGS);
    return ok({ ...this.toOutput(tag), blogCount });
  }

  async create(input: TagContentInput): Promise<Result<TagOutput>> {
    const parsed = parseInput(tagInputSchema, input);
    if (!parsed.ok) return parsed;
    const { name } = parsed.data;
    try {
      return ok(this.toOutput(await this.tags.create(generateId(), name)));
    } catch (e) {
      if (e instanceof DuplicateTagNameError) return duplicateName(name);
      throw e;
    }
  }

  async update(id: string, input: TagContentInput): Promise<Result<TagOutput>> {
    const parsed = parseInput(tagInputSchema, input);
    if (!parsed.ok) return parsed;
    const { name } = parsed.data;

    const current = isId(id) ? await this.tags.findById(id) : undefined;
    if (!current) return notFound();
    current.name = name;
    try {
      const tag = await this.tags.update(current);
      return tag ? ok(this.toOutput(tag)) : notFound();
    } catch (e) {
      if (e instanceof DuplicateTagNameError) return duplicateName(name);
      throw e;
    }
  }

  async delete(id: string): Promise<Result<null>> {
    const tag = isId(id) ? await this.tags.delete(id) : undefined;
    return tag ? ok(null) : notFound();
  }

  private toOutput(tag: TagEntity): TagOutput {
    return { id: tag.id, name: tag.name, createdAt: tag.createdAt, updatedAt: tag.updatedAt };
  }
}
