import { blogs, blogTags, tags } from "../../../../db/schema";
import { and, asc, count, eq, type SQL } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import { DuplicateTagNameError, Tag, type TagWithBlogCount } from "../../../domain/tag/tag";
import type { BlogCountScope, ITagRepository } from "../../../domain/tag/tagRepository";
import type { Database } from "../../../lib/db";

// NOTE: Infra の Input / Output (D1 の行の型)。Infra の外へは出さず、Domain の型に変換して返す
type TagRecord = typeof tags.$inferSelect;

const toTag = (record: TagRecord): Tag =>
  new Tag({
    id: record.id,
    name: record.name,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });

/** 数えるブログの条件 (blogs を LEFT JOIN する条件に足す) */
const blogScope = ({ includeDrafts }: BlogCountScope): SQL | undefined =>
  includeDrafts ? undefined : eq(blogs.status, "published");

/** D1 のエラー (drizzle は cause に包む) を辿り、tags.name の一意制約の違反か調べる */
const isDuplicateName = (e: unknown): boolean => {
  for (let error = e; error instanceof Error; error = error.cause) {
    if (/UNIQUE constraint failed: tags\.name/.test(error.message)) return true;
  }
  return false;
};

/** D1 の tags テーブル (ブログの件数は blog_tags・blogs から数える) */
@injectable()
export class TagRepository implements ITagRepository {
  constructor(@inject(TOKENS.DATABASE) private readonly db: Database) {}

  async findAllWithBlogCount(scope: BlogCountScope): Promise<TagWithBlogCount[]> {
    const rows = await this.db
      .select({ tag: tags, blogCount: count(blogs.id) })
      .from(tags)
      .leftJoin(blogTags, eq(blogTags.tagId, tags.id))
      .leftJoin(blogs, and(eq(blogs.id, blogTags.blogId), blogScope(scope)))
      .groupBy(tags.id)
      .orderBy(asc(tags.name), asc(tags.id))
      .all();
    return rows.map((row) => ({ tag: toTag(row.tag), blogCount: row.blogCount }));
  }

  async findById(id: string): Promise<Tag | undefined> {
    const record = await this.db.select().from(tags).where(eq(tags.id, id)).get();
    return record && toTag(record);
  }

  async countBlogs(id: string, scope: BlogCountScope): Promise<number> {
    const row = await this.db
      .select({ blogCount: count() })
      .from(blogTags)
      .innerJoin(blogs, eq(blogs.id, blogTags.blogId))
      .where(and(eq(blogTags.tagId, id), blogScope(scope)))
      .get();
    return row?.blogCount ?? 0;
  }

  async create(id: string, name: string): Promise<Tag> {
    try {
      const record = await this.db.insert(tags).values({ id, name }).returning().get();
      return toTag(record);
    } catch (e) {
      if (isDuplicateName(e)) throw new DuplicateTagNameError(name);
      throw e;
    }
  }

  async update(tag: Tag): Promise<Tag | undefined> {
    try {
      const record = await this.db
        .update(tags)
        .set({ name: tag.name })
        .where(eq(tags.id, tag.id))
        .returning()
        .get();
      return record && toTag(record);
    } catch (e) {
      if (isDuplicateName(e)) throw new DuplicateTagNameError(tag.name);
      throw e;
    }
  }

  async delete(id: string): Promise<Tag | undefined> {
    // NOTE: blog_tags の行は外部キーの ON DELETE CASCADE で消える (D1 は外部キーの制約が常に有効)
    const record = await this.db.delete(tags).where(eq(tags.id, id)).returning().get();
    return record && toTag(record);
  }
}
