import { blogs, blogTags, tags } from "../../../../db/schema";
import { and, asc, count, desc, eq, inArray, type SQL, sql } from "void/db";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import { Blog, type BlogTag, type NewBlog, UnknownTagError } from "../../../domain/blog/blog";
import type {
  BlogFilter,
  BlogSearchCondition,
  BlogSearchResult,
  IBlogRepository,
} from "../../../domain/blog/blogRepository";
import type { Database } from "../db";

// NOTE: Infra の Input / Output (D1 の行の型)。Infra の外へは出さず、Domain の型に変換して返す
type BlogRecord = typeof blogs.$inferSelect;

const toBlog = (record: BlogRecord, tagsOfBlog: BlogTag[]): Blog =>
  new Blog({
    id: record.id,
    title: record.title,
    body: record.body,
    summary: record.summary,
    status: record.status,
    publishedAt: record.publishedAt,
    views: record.views,
    tags: tagsOfBlog,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });

const SORT_COLUMNS = {
  publishedAt: blogs.publishedAt,
  updatedAt: blogs.updatedAt,
  views: blogs.views,
} as const;

/** LIKE の特殊文字 (% _ \) をエスケープする (ESCAPE '\' と組で使う) */
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, (c) => `\\${c}`);

const filterConditions = ({ status }: BlogFilter): SQL[] =>
  status ? [eq(blogs.status, status)] : [];

/** D1 のエラー (drizzle は cause に包む) を辿り、外部キーの制約の違反か調べる */
const isForeignKeyViolation = (e: unknown): boolean => {
  for (let error = e; error instanceof Error; error = error.cause) {
    if (/FOREIGN KEY constraint failed/.test(error.message)) return true;
  }
  return false;
};

/** D1 の blogs テーブル (タグは blog_tags・tags) */
@injectable()
export class BlogRepository implements IBlogRepository {
  constructor(@inject(TOKENS.DATABASE) private readonly db: Database) {}

  async search(condition: BlogSearchCondition): Promise<BlogSearchResult> {
    const { keyword, tagIds, sort, order, offset, limit } = condition;
    const conditions = filterConditions(condition);
    if (keyword) {
      conditions.push(sql`${blogs.title} like ${`%${escapeLike(keyword)}%`} escape '\\'`);
    }
    if (tagIds.length > 0) {
      // NOTE: 指定したタグをすべて持つブログ (AND)。(blog_id, tag_id) は主キーのため、件数がタグの数と一致すればすべて持つ
      const blogsWithAllTags = this.db
        .select({ blogId: blogTags.blogId })
        .from(blogTags)
        .where(inArray(blogTags.tagId, tagIds))
        .groupBy(blogTags.blogId)
        .having(sql`count(*) = ${tagIds.length}`);
      conditions.push(inArray(blogs.id, blogsWithAllTags));
    }
    const where = and(...conditions);

    const direction = order === "asc" ? asc : desc;
    const [records, [total]] = await Promise.all([
      this.db
        .select()
        .from(blogs)
        .where(where)
        // NOTE: 投稿日が無い (一度も公開していない) ブログは、昇順・降順のどちらでも末尾に置く
        //       同じ値のブログは ID (UUID v7 = 作成順) で並べ、ページをまたいでも順序が揺れないようにする
        .orderBy(
          sql`${blogs.publishedAt} is null`,
          direction(SORT_COLUMNS[sort]),
          direction(blogs.id),
        )
        .limit(limit)
        .offset(offset)
        .all(),
      this.db.select({ total: count() }).from(blogs).where(where).all(),
    ]);
    const tagsByBlog = await this.findTags(records.map((record) => record.id));
    return {
      blogs: records.map((record) => toBlog(record, tagsByBlog.get(record.id) ?? [])),
      total: total?.total ?? 0,
    };
  }

  async findById(id: string, filter: BlogFilter = {}): Promise<Blog | undefined> {
    const record = await this.db
      .select()
      .from(blogs)
      .where(and(eq(blogs.id, id), ...filterConditions(filter)))
      .get();
    return record && this.withTags(record);
  }

  async incrementViews(id: string, filter: BlogFilter = {}): Promise<Blog | undefined> {
    const record = await this.db
      .update(blogs)
      // NOTE: updated_at は $onUpdate で更新日時になるため、閲覧数だけを変えるときは今の値のままにする
      .set({ views: sql`${blogs.views} + 1`, updatedAt: sql`${blogs.updatedAt}` })
      .where(and(eq(blogs.id, id), ...filterConditions(filter)))
      .returning()
      .get();
    return record && this.withTags(record);
  }

  async create(id: string, blog: NewBlog): Promise<Blog> {
    const insert = this.db
      .insert(blogs)
      .values({
        id,
        title: blog.title,
        body: blog.body,
        status: blog.status,
        publishedAt: blog.publishedAt,
      })
      .returning();
    // NOTE: D1 の batch は 1 つのトランザクションとして実行される (タグの紐づけに失敗したらブログの作成も取り消される)
    const [records] = await this.batchWithTags(insert, id, blog.tagIds, false);
    const record = records[0];
    if (!record) throw new Error("ブログを作成できませんでした");
    return this.withTags(record);
  }

  async update(blog: Blog): Promise<Blog | undefined> {
    const update = this.db
      .update(blogs)
      .set({
        title: blog.title,
        body: blog.body,
        summary: blog.summary,
        status: blog.status,
        publishedAt: blog.publishedAt,
      })
      .where(eq(blogs.id, blog.id))
      .returning();
    const [records] = await this.batchWithTags(update, blog.id, blog.tagIds, true);
    const record = records[0];
    return record && this.withTags(record);
  }

  async saveSummary(id: string, summary: string, body: string): Promise<void> {
    await this.db
      .update(blogs)
      // NOTE: updated_at は $onUpdate で更新日時になるため、要約だけを変えるときは今の値のままにする
      .set({ summary, updatedAt: sql`${blogs.updatedAt}` })
      .where(and(eq(blogs.id, id), eq(blogs.body, body)))
      .run();
  }

  async delete(id: string): Promise<Blog | undefined> {
    const blog = await this.findById(id);
    if (!blog) return undefined;
    // NOTE: blog_tags の行は外部キーの ON DELETE CASCADE で消える
    const record = await this.db.delete(blogs).where(eq(blogs.id, id)).returning().get();
    return record && blog;
  }

  /**
   * ブログの保存とタグの付け替えを 1 つの batch (トランザクション) で行う
   * 存在しないタグを指定すると外部キーの制約で batch 全体が取り消されるため、UnknownTagError にする
   */
  private async batchWithTags<T extends Parameters<Database["batch"]>[0][number]>(
    save: T,
    blogId: string,
    tagIds: string[],
    replace: boolean,
  ) {
    const tagIdsJson = JSON.stringify(tagIds);
    // NOTE: ブログが無いときは紐づけを入れない (存在しないブログへの紐づけを外部キーの違反にしないため。
    //       外部キーの違反は、存在しないタグを指定したときだけ起こる)
    const link = this.db.insert(blogTags).select(
      this.db
        .select({
          blogId: sql<string>`${blogId}`.as("blog_id"),
          tagId: sql<string>`value`.as("tag_id"),
        })
        .from(sql`json_each(${tagIdsJson})`)
        .where(sql`exists (select 1 from ${blogs} where ${blogs.id} = ${blogId})`),
    );
    const unlink = this.db.delete(blogTags).where(eq(blogTags.blogId, blogId));
    try {
      return replace
        ? await this.db.batch([save, unlink, link])
        : await this.db.batch([save, link]);
    } catch (e) {
      if (isForeignKeyViolation(e)) throw new UnknownTagError();
      throw e;
    }
  }

  private async withTags(record: BlogRecord): Promise<Blog> {
    const tagsByBlog = await this.findTags([record.id]);
    return toBlog(record, tagsByBlog.get(record.id) ?? []);
  }

  /** ブログごとのタグ (タグ名の順) */
  private async findTags(blogIds: string[]): Promise<Map<string, BlogTag[]>> {
    const tagsByBlog = new Map<string, BlogTag[]>();
    if (blogIds.length === 0) return tagsByBlog;
    const rows = await this.db
      .select({ blogId: blogTags.blogId, id: tags.id, name: tags.name })
      .from(blogTags)
      .innerJoin(tags, eq(tags.id, blogTags.tagId))
      .where(inArray(blogTags.blogId, blogIds))
      .orderBy(asc(tags.name), asc(tags.id))
      .all();
    for (const { blogId, id, name } of rows) {
      tagsByBlog.set(blogId, [...(tagsByBlog.get(blogId) ?? []), { id, name }]);
    }
    return tagsByBlog;
  }
}
