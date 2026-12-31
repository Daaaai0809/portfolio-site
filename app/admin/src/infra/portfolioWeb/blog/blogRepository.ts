import { ok, type BlogListQueryInput, type Paginated, type Result } from "@portfolio/schema";
import type { Blog as BlogOutput, BlogSummary as BlogSummaryOutput } from "@portfolio/web/rpc";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import { Blog, type BlogContent, type BlogSummary } from "../../../domain/blog/blog";
import type { IBlogRepository } from "../../../domain/blog/blogRepository";
import { type AdminServiceStub, callAdminService } from "../adminService";

// NOTE: Infra の Input / Output (AdminService の入出力)。Infra の外へは出さず、Domain の型に変換して返す
type BlogSummaryRecord = BlogSummaryOutput;
type BlogRecord = BlogOutput;

/** RPC では Date のまま届くが、文字列 (JSON を経由した値) でも受け付ける */
const toDate = (value: Date | string): Date => new Date(value);

const toSummary = (record: BlogSummaryRecord): BlogSummary => ({
  id: record.id,
  title: record.title,
  summary: record.summary,
  status: record.status,
  publishedAt: record.publishedAt === null ? null : toDate(record.publishedAt),
  views: record.views,
  tags: record.tags.map(({ id, name }) => ({ id, name })),
  createdAt: toDate(record.createdAt),
  updatedAt: toDate(record.updatedAt),
});

const toBlog = (record: BlogRecord): Blog =>
  new Blog({
    ...toSummary(record),
    tags: record.tags.map(({ id, name }) => ({ id, name })),
    body: record.body,
  });

const mapResult = <T, U>(result: Result<T>, fn: (data: T) => U): Result<U> =>
  result.ok ? ok(fn(result.data)) : result;

/** web Worker の AdminService (RPC) を通して保存するブログ */
@injectable()
export class BlogRepository implements IBlogRepository {
  constructor(@inject(TOKENS.PORTFOLIO_WEB) private readonly web: AdminServiceStub) {}

  async search(query: BlogListQueryInput): Promise<Result<Paginated<BlogSummary>>> {
    const result = await callAdminService(() => this.web.listBlogs(query));
    return mapResult(result, (page) => ({ ...page, items: page.items.map(toSummary) }));
  }

  async findById(id: string): Promise<Result<Blog>> {
    return mapResult(await callAdminService(() => this.web.getBlog(id)), toBlog);
  }

  async create(content: BlogContent): Promise<Result<Blog>> {
    return mapResult(await callAdminService(() => this.web.createBlog(content)), toBlog);
  }

  async update(blog: Blog): Promise<Result<Blog>> {
    return mapResult(
      await callAdminService(() => this.web.updateBlog(blog.id, blog.content)),
      toBlog,
    );
  }

  async delete(id: string): Promise<Result<null>> {
    return callAdminService(() => this.web.deleteBlog(id));
  }
}
