import { ok, parseInput, type Result, tagInputSchema } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { ITagRepository } from "../../domain/tag/tagRepository";
import type { TagFormInput } from "./input";
import { type TagOutput, toOutput } from "./output";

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
