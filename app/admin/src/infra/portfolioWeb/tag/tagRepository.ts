import { ok, type Result } from "@portfolio/schema";
import type { Tag as TagOutput, TagWithBlogCount } from "@portfolio/web/rpc";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import { Tag } from "../../../domain/tag/tag";
import type { ITagRepository } from "../../../domain/tag/tagRepository";
import { type AdminServiceStub, callAdminService } from "../adminService";

// NOTE: Infra の Input / Output (AdminService の入出力)。Infra の外へは出さず、Domain の型に変換して返す
type TagRecord = TagOutput;
type TagWithBlogCountRecord = TagWithBlogCount;

const toTag = (record: TagRecord, blogCount: number): Tag =>
  new Tag({
    id: record.id,
    name: record.name,
    blogCount,
    createdAt: new Date(record.createdAt),
    updatedAt: new Date(record.updatedAt),
  });

const toTagWithCount = (record: TagWithBlogCountRecord): Tag => toTag(record, record.blogCount);

const mapResult = <T, U>(result: Result<T>, fn: (data: T) => U): Result<U> =>
  result.ok ? ok(fn(result.data)) : result;

/** web Worker の AdminService (RPC) を通して保存するタグ */
@injectable()
export class TagRepository implements ITagRepository {
  constructor(@inject(TOKENS.PORTFOLIO_WEB) private readonly web: AdminServiceStub) {}

  async findAll(): Promise<Result<Tag[]>> {
    const result = await callAdminService(() => this.web.listTags());
    return mapResult(result, (records) => records.map(toTagWithCount));
  }

  async findById(id: string): Promise<Result<Tag>> {
    return mapResult(await callAdminService(() => this.web.getTag(id)), toTagWithCount);
  }

  async create(name: string): Promise<Result<Tag>> {
    // NOTE: 作ったばかりのタグはどのブログにも付いていない
    const result = await callAdminService(() => this.web.createTag({ name }));
    return mapResult(result, (record) => toTag(record, 0));
  }

  async update(tag: Tag): Promise<Result<Tag>> {
    // NOTE: タグ名を変えてもブログの件数は変わらないため、保存前の件数を引き継ぐ
    const result = await callAdminService(() => this.web.updateTag(tag.id, { name: tag.name }));
    return mapResult(result, (record) => toTag(record, tag.blogCount));
  }

  async delete(id: string): Promise<Result<null>> {
    return callAdminService(() => this.web.deleteTag(id));
  }
}
