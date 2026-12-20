import { ok, parseInput, type Result, tagInputSchema } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { Tag } from "../../domain/tag/tag";
import type { ITagRepository } from "../../domain/tag/tagRepository";

// ---- Input / Output (Controller から参照する) ----

/** 管理画面のフォームの入力 */
export type TagFormInput = {
  name: string;
};

/** タグの出力 (ページ・API から JSON で返せるプレーンなオブジェクト) */
export type TagOutput = {
  id: string;
  name: string;
  /** タグが付いているブログの件数 (下書きを含む) */
  blogCount: number;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
};

export interface ITagInteractor {
  /** タグの一覧 (タグ名の順) とブログの件数 */
  list(): Promise<Result<TagOutput[]>>;
  /** タグの詳細と、いまのブログの件数 (削除の確認に使う) */
  get(id: string): Promise<Result<TagOutput>>;
  /** タグを作成する。タグ名が重複したら CONFLICT */
  create(input: TagFormInput): Promise<Result<TagOutput>>;
  /** タグ名を変更する。ほかのタグと重複したら CONFLICT */
  update(id: string, input: TagFormInput): Promise<Result<TagOutput>>;
  /** タグを物理削除する (ブログとの紐づけも消える) */
  delete(id: string): Promise<Result<null>>;
}

@injectable()
export class TagInteractor implements ITagInteractor {
  constructor(@inject(TOKENS.TAG_REPOSITORY) private readonly tags: ITagRepository) {}

  async list(): Promise<Result<TagOutput[]>> {
    const result = await this.tags.findAll();
    return result.ok ? ok(result.data.map(toOutput)) : result;
  }

  async get(id: string): Promise<Result<TagOutput>> {
    const result = await this.tags.findById(id);
    return result.ok ? ok(toOutput(result.data)) : result;
  }

  async create(input: TagFormInput): Promise<Result<TagOutput>> {
    // NOTE: 保存先でも同じスキーマで検証されるが、入力の誤りは保存先を呼ばずに返す
    const parsed = parseInput(tagInputSchema, input);
    if (!parsed.ok) return parsed;
    const created = await this.tags.create(parsed.data.name);
    return created.ok ? ok(toOutput(created.data)) : created;
  }

  async update(id: string, input: TagFormInput): Promise<Result<TagOutput>> {
    const parsed = parseInput(tagInputSchema, input);
    if (!parsed.ok) return parsed;
    const current = await this.tags.findById(id);
    if (!current.ok) return current;
    const tag = current.data;
    tag.name = parsed.data.name;
    const updated = await this.tags.update(tag);
    return updated.ok ? ok(toOutput(updated.data)) : updated;
  }

  async delete(id: string): Promise<Result<null>> {
    return this.tags.delete(id);
  }
}

const toOutput = (tag: Tag): TagOutput => ({
  id: tag.id,
  name: tag.name,
  blogCount: tag.blogCount,
  createdAt: tag.createdAt.toISOString(),
  updatedAt: tag.updatedAt.toISOString(),
});
