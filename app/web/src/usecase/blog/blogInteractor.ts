import {
  appError,
  blogInputSchema,
  blogListQuerySchema,
  err,
  generateId,
  isId,
  ok,
  type Paginated,
  parseInput,
  type Result,
  toOffset,
  toPaginated,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { IAiClient } from "../../domain/ai/aiClient";
import {
  type Blog,
  type BlogSummarySource,
  newBlog,
  UnknownTagError,
} from "../../domain/blog/blog";
import type { IBlogRepository } from "../../domain/blog/blogRepository";
import { isBot } from "../../domain/blog/bot";
import type { IUnusedMediaRemover } from "../media";
import type { BlogContentInput, BlogListQuery, BlogListScope, BlogViewInput } from "./input";
import { type BlogOutput, type BlogSummaryOutput, toOutput, toSummaryOutput } from "./output";

export interface IBlogInteractor {
  /**
   * ブログの一覧 (タイトルの部分一致・タグの AND・状態・ソート・ページネーション)
   * 公開サイトは公開済みだけを、admin は下書きを含めて扱う
   */
  list(query: BlogListQuery, scope: BlogListScope): Promise<Result<Paginated<BlogSummaryOutput>>>;
  /** 公開済みのブログの詳細。閲覧数を 1 増やす (bot は除く)。下書き・存在しないなら NOT_FOUND */
  getPublished(id: string, view: BlogViewInput): Promise<Result<BlogOutput>>;
  /** 公開済みのブログの概要 (本文を含まない)。閲覧数は増やさない (OGP 画像など、記事を読む以外の用途で引く) */
  getPublishedSummary(id: string): Promise<Result<BlogSummaryOutput>>;
  /** 公開済みのブログの詳細 (本文を含む)。閲覧数は増やさない (RSS のフィードなど、ページを表示する以外の用途で引く) */
  getPublishedContent(id: string): Promise<Result<BlogOutput>>;
  /** ブログの詳細 (下書きを含む)。閲覧数は増やさない */
  get(id: string): Promise<Result<BlogOutput>>;
  /** ブログを作成する。公開状態で作るなら、作成日時を投稿日にする */
  create(input: BlogContentInput): Promise<Result<BlogOutput>>;
  /**
   * ブログを編集する (すべての項目を置き換える)。初めて公開するときは、その日時を投稿日にする
   * 本文から外したメディアは、ほかの本文で使われていなければ削除する
   */
  update(id: string, input: BlogContentInput): Promise<Result<BlogOutput>>;
  /**
   * 公開済みで要約がまだないブログの要約を生成して保存する (下書き・要約があるブログには何もしない)
   * 時間がかかるため、ブログを保存した応答を返した後に呼び出す
   */
  generateSummary(id: string): Promise<Result<null>>;
  /** ブログを物理削除する (タグとの紐づけも消える)。本文のメディアも、ほかの本文で使われていなければ削除する */
  delete(id: string): Promise<Result<null>>;
}

const notFound = () => err(appError("NOT_FOUND", "ブログが見つかりません"));
const unknownTag = () =>
  err(
    appError("VALIDATION_ERROR", "存在しないタグが指定されています", {
      tagIds: ["タグを選び直してください"],
    }),
  );

@injectable()
export class BlogInteractor implements IBlogInteractor {
  constructor(
    @inject(TOKENS.BLOG_REPOSITORY) private readonly blogs: IBlogRepository,
    @inject(TOKENS.UNUSED_MEDIA_REMOVER) private readonly unusedMedia: IUnusedMediaRemover,
    @inject(TOKENS.BLOG_SUMMARIZER) private readonly summarizer: IAiClient<BlogSummarySource>,
  ) {}

  async list(
    query: BlogListQuery,
    scope: BlogListScope,
  ): Promise<Result<Paginated<BlogSummaryOutput>>> {
    const parsed = parseInput(blogListQuerySchema, query);
    if (!parsed.ok) return parsed;
    const { keyword, tagIds, status, sort, order, page, perPage } = parsed.data;
    const { blogs, total } = await this.blogs.search({
      keyword,
      tagIds,
      status: scope.includeDrafts ? status : "published",
      sort,
      order,
      offset: toOffset({ page, perPage }),
      limit: perPage,
    });
    return ok(toPaginated(blogs.map(toSummaryOutput), total, { page, perPage }));
  }

  async getPublished(id: string, view: BlogViewInput): Promise<Result<BlogOutput>> {
    if (!isId(id)) return notFound();
    const filter = { status: "published" } as const;
    const blog = isBot(view.userAgent)
      ? await this.blogs.findById(id, filter)
      : await this.blogs.incrementViews(id, filter);
    return blog ? ok(toOutput(blog)) : notFound();
  }

  async getPublishedSummary(id: string): Promise<Result<BlogSummaryOutput>> {
    const blog = isId(id) ? await this.blogs.findById(id, { status: "published" }) : undefined;
    return blog ? ok(toSummaryOutput(blog)) : notFound();
  }

  async getPublishedContent(id: string): Promise<Result<BlogOutput>> {
    const blog = isId(id) ? await this.blogs.findById(id, { status: "published" }) : undefined;
    return blog ? ok(toOutput(blog)) : notFound();
  }

  async get(id: string): Promise<Result<BlogOutput>> {
    const blog = isId(id) ? await this.blogs.findById(id) : undefined;
    return blog ? ok(toOutput(blog)) : notFound();
  }

  async create(input: BlogContentInput): Promise<Result<BlogOutput>> {
    const parsed = parseInput(blogInputSchema, input);
    if (!parsed.ok) return parsed;
    try {
      const blog = await this.blogs.create(generateId(), newBlog(parsed.data, new Date()));
      return ok(toOutput(blog));
    } catch (e) {
      if (e instanceof UnknownTagError) return unknownTag();
      throw e;
    }
  }

  async update(id: string, input: BlogContentInput): Promise<Result<BlogOutput>> {
    const parsed = parseInput(blogInputSchema, input);
    if (!parsed.ok) return parsed;

    const current = isId(id) ? await this.blogs.findById(id) : undefined;
    if (!current) return notFound();
    const previousBody = current.body;
    current.content = parsed.data;
    let blog: Blog | undefined;
    try {
      blog = await this.blogs.update(current);
    } catch (e) {
      if (e instanceof UnknownTagError) return unknownTag();
      throw e;
    }
    if (!blog) return notFound();
    await this.unusedMedia.removeUnused(previousBody, blog.body);
    return ok(toOutput(blog));
  }

  async generateSummary(id: string): Promise<Result<null>> {
    const blog = isId(id) ? await this.blogs.findById(id) : undefined;
    if (!blog) return notFound();
    if (!blog.isPublished || blog.summary !== null) return ok(null);
    const { title, body } = blog;
    const summary = await this.summarizer.generate({ title, body });
    await this.blogs.saveSummary(id, summary, body);
    return ok(null);
  }

  async delete(id: string): Promise<Result<null>> {
    const blog = isId(id) ? await this.blogs.delete(id) : undefined;
    if (!blog) return notFound();
    await this.unusedMedia.removeUnused(blog.body);
    return ok(null);
  }
}
