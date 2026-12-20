import {
  appError,
  blogInputSchema,
  blogListQuerySchema,
  err,
  generateId,
  isId,
  ok,
  type BlogInput,
  type BlogListQueryInput,
  type Paginated,
  parseInput,
  type PublishStatus,
  type Result,
  toOffset,
  toPaginated,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import {
  type Blog as BlogEntity,
  type BlogTag,
  newBlog,
  UnknownTagError,
} from "../../domain/blog/blog";
import type { IBlogRepository } from "../../domain/blog/blogRepository";
import { isBot } from "../../domain/blog/bot";
import { blogOgImagePath } from "../../domain/ogImage/ogImage";

// ---- Input / Output (Controller から参照する) ----

/** ブログの作成・編集の入力。編集はすべての項目を置き換える */
export type BlogContentInput = BlogInput;
/** ブログの一覧の検索条件 (URL クエリの文字列も受け付ける) */
export type BlogListQuery = BlogListQueryInput;

/** 一覧で扱うブログの範囲 */
export type BlogListScope = {
  /** 下書きを含めるか。false なら公開済みだけを返し、状態の絞り込みは無視する */
  includeDrafts: boolean;
};

/** 公開サイトでの閲覧の情報 */
export type BlogViewInput = {
  /** 閲覧した User-Agent。bot なら閲覧数を加算しない */
  userAgent?: string | null;
};

/** ブログの一覧の項目 (本文を含まない。RPC で返せるプレーンなオブジェクト) */
export type BlogSummaryOutput = {
  id: string;
  title: string;
  status: PublishStatus;
  /** 投稿日 (初回の公開日時)。null = 一度も公開していない */
  publishedAt: Date | null;
  views: number;
  /** 付いているタグ (タグ名の順) */
  tags: BlogTag[];
  createdAt: Date;
  /** 編集日 */
  updatedAt: Date;
  /** OGP 画像のパス (`/blog/:id/og.png?v=<編集日>`) */
  ogImagePath: string;
};

/** ブログの詳細 */
export type BlogOutput = BlogSummaryOutput & {
  /** 本文 (Markdown)。HTML への変換は表示側 (@portfolio/markdown の Markdown) で行う */
  body: string;
};

export interface IBlogInteractor {
  /**
   * ブログの一覧 (タイトルの部分一致・タグの AND・状態・ソート・ページネーション)
   * 公開サイトは公開済みだけを、admin は下書きを含めて扱う
   */
  list(query: BlogListQuery, scope: BlogListScope): Promise<Result<Paginated<BlogSummaryOutput>>>;
  /** 公開済みのブログの詳細。閲覧数を 1 増やす (bot は除く)。下書き・存在しないなら NOT_FOUND */
  getPublished(id: string, view: BlogViewInput): Promise<Result<BlogOutput>>;
  /** ブログの詳細 (下書きを含む)。閲覧数は増やさない */
  get(id: string): Promise<Result<BlogOutput>>;
  /** ブログを作成する。公開状態で作るなら、作成日時を投稿日にする */
  create(input: BlogContentInput): Promise<Result<BlogOutput>>;
  /** ブログを編集する (すべての項目を置き換える)。初めて公開するときは、その日時を投稿日にする */
  update(id: string, input: BlogContentInput): Promise<Result<BlogOutput>>;
  /** ブログを物理削除する (タグとの紐づけも消える) */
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
  constructor(@inject(TOKENS.BLOG_REPOSITORY) private readonly blogs: IBlogRepository) {}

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
    return ok(
      toPaginated(
        blogs.map((blog) => this.toSummary(blog)),
        total,
        { page, perPage },
      ),
    );
  }

  async getPublished(id: string, view: BlogViewInput): Promise<Result<BlogOutput>> {
    if (!isId(id)) return notFound();
    const filter = { status: "published" } as const;
    const blog = isBot(view.userAgent)
      ? await this.blogs.findById(id, filter)
      : await this.blogs.incrementViews(id, filter);
    return blog ? ok(this.toOutput(blog)) : notFound();
  }

  async get(id: string): Promise<Result<BlogOutput>> {
    const blog = isId(id) ? await this.blogs.findById(id) : undefined;
    return blog ? ok(this.toOutput(blog)) : notFound();
  }

  async create(input: BlogContentInput): Promise<Result<BlogOutput>> {
    const parsed = parseInput(blogInputSchema, input);
    if (!parsed.ok) return parsed;
    try {
      const blog = await this.blogs.create(generateId(), newBlog(parsed.data, new Date()));
      return ok(this.toOutput(blog));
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
    current.content = parsed.data;
    try {
      const blog = await this.blogs.update(current);
      return blog ? ok(this.toOutput(blog)) : notFound();
    } catch (e) {
      if (e instanceof UnknownTagError) return unknownTag();
      throw e;
    }
  }

  async delete(id: string): Promise<Result<null>> {
    const blog = isId(id) ? await this.blogs.delete(id) : undefined;
    return blog ? ok(null) : notFound();
  }

  private toSummary(blog: BlogEntity): BlogSummaryOutput {
    return {
      id: blog.id,
      title: blog.title,
      status: blog.status,
      publishedAt: blog.publishedAt,
      views: blog.views,
      tags: blog.tags.map((tag) => ({ ...tag })),
      createdAt: blog.createdAt,
      updatedAt: blog.updatedAt,
      ogImagePath: blogOgImagePath(blog.id, blog.updatedAt),
    };
  }

  private toOutput(blog: BlogEntity): BlogOutput {
    return { ...this.toSummary(blog), body: blog.body };
  }
}
