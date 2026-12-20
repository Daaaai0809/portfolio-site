import {
  blogInputSchema,
  type BlogListQueryInput,
  type LinkCards,
  mediaUploadInputSchema,
  ok,
  type Paginated,
  parseInput,
  type PublishStatus,
  type Result,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { Blog, BlogContent, BlogSummary, BlogTag } from "../../domain/blog/blog";
import type { IBlogRepository } from "../../domain/blog/blogRepository";
import type { ILinkCardRepository } from "../../domain/linkCard/linkCardRepository";
import type { IStorage } from "../../domain/storage/storage";

// ---- Input / Output (Controller から参照する) ----

/** 本文に挿入するメディア (画像・動画) のファイル。中身はストリームで受け取る */
export type BlogMediaInput = {
  contentType: string;
  /** 宣言したサイズ (Content-Length) */
  size: number;
  data: ReadableStream<Uint8Array>;
};

/** アップロードしたメディア */
export type BlogMediaOutput = {
  /** 配信 URL (本文に書く URL) */
  url: string;
};

/** 管理画面のエディタの入力 */
export type BlogFormInput = {
  title: string;
  /** 本文 (Markdown) */
  body: string;
  /** 公開 (published) / 下書き (draft) */
  status: string;
  tagIds: string[];
};

/** 一覧の検索条件 (URL クエリの値。不正な値は既定値に丸める) */
export type BlogListQuery = BlogListQueryInput;

/** 一覧の項目 (ページ・API から JSON で返せるプレーンなオブジェクト。本文を含まない) */
export type BlogSummaryOutput = {
  id: string;
  title: string;
  status: PublishStatus;
  /** 投稿日 (ISO 8601)。null = 一度も公開していない */
  publishedAt: string | null;
  views: number;
  /** 付いているタグ (タグ名の順) */
  tags: BlogTag[];
  /** ISO 8601 */
  createdAt: string;
  /** 編集日 (ISO 8601) */
  updatedAt: string;
};

/** ブログの詳細 */
export type BlogOutput = BlogSummaryOutput & {
  /** 本文 (Markdown) */
  body: string;
};

export interface IBlogInteractor {
  /** ブログの一覧 (下書きを含む) */
  list(query: BlogListQuery): Promise<Result<Paginated<BlogSummaryOutput>>>;
  get(id: string): Promise<Result<BlogOutput>>;
  /** ブログを作成する。公開で作るなら作成日時が投稿日になる */
  create(input: BlogFormInput): Promise<Result<BlogOutput>>;
  /** ブログを編集する (すべての項目とタグを置き換える) */
  update(id: string, input: BlogFormInput): Promise<Result<BlogOutput>>;
  /** ブログを物理削除する */
  delete(id: string): Promise<Result<null>>;
  /** 本文のプレビューに表示するリンクカードの OGP */
  linkCards(urls: string[]): Promise<Result<LinkCards>>;
  /** 本文に挿入するメディア (画像・動画) を保存する */
  uploadMedia(input: BlogMediaInput): Promise<Result<BlogMediaOutput>>;
}

@injectable()
export class BlogInteractor implements IBlogInteractor {
  constructor(
    @inject(TOKENS.BLOG_REPOSITORY) private readonly blogs: IBlogRepository,
    @inject(TOKENS.LINK_CARD_REPOSITORY) private readonly linkCardRepository: ILinkCardRepository,
    @inject(TOKENS.STORAGE) private readonly storage: IStorage,
  ) {}

  async list(query: BlogListQuery): Promise<Result<Paginated<BlogSummaryOutput>>> {
    const result = await this.blogs.search(query);
    return result.ok
      ? ok({ ...result.data, items: result.data.items.map(toSummaryOutput) })
      : result;
  }

  async get(id: string): Promise<Result<BlogOutput>> {
    const result = await this.blogs.findById(id);
    return result.ok ? ok(toOutput(result.data)) : result;
  }

  async create(input: BlogFormInput): Promise<Result<BlogOutput>> {
    // NOTE: 保存先でも同じスキーマで検証されるが、入力の誤りは保存先を呼ばずに返す
    const content = parseContent(input);
    if (!content.ok) return content;
    const created = await this.blogs.create(content.data);
    return created.ok ? ok(toOutput(created.data)) : created;
  }

  async update(id: string, input: BlogFormInput): Promise<Result<BlogOutput>> {
    const content = parseContent(input);
    if (!content.ok) return content;
    const current = await this.blogs.findById(id);
    if (!current.ok) return current;
    const blog = current.data;
    blog.content = content.data;
    const updated = await this.blogs.update(blog);
    return updated.ok ? ok(toOutput(updated.data)) : updated;
  }

  async delete(id: string): Promise<Result<null>> {
    return this.blogs.delete(id);
  }

  async linkCards(urls: string[]): Promise<Result<LinkCards>> {
    if (urls.length === 0) return ok({});
    return this.linkCardRepository.findByUrls(urls);
  }

  async uploadMedia(input: BlogMediaInput): Promise<Result<BlogMediaOutput>> {
    // NOTE: 形式・サイズの誤りは保存先を呼ばずに返す (大きなファイルを送らずに済む)。中身の検証は保存先で行う
    const parsed = parseInput(mediaUploadInputSchema, { kind: "blogs", ...input });
    if (!parsed.ok) {
      await input.data.cancel().catch(() => {});
      return parsed;
    }
    const saved = await this.storage.saveStream({ ...input, kind: "blogs" });
    return saved.ok ? ok({ url: saved.data.url }) : saved;
  }
}

const parseContent = (input: BlogFormInput): Result<BlogContent> =>
  parseInput(blogInputSchema, input);

const toSummaryOutput = (blog: BlogSummary): BlogSummaryOutput => ({
  id: blog.id,
  title: blog.title,
  status: blog.status,
  publishedAt: blog.publishedAt?.toISOString() ?? null,
  views: blog.views,
  tags: blog.tags.map(({ id, name }) => ({ id, name })),
  createdAt: blog.createdAt.toISOString(),
  updatedAt: blog.updatedAt.toISOString(),
});

const toOutput = (blog: Blog): BlogOutput => ({ ...toSummaryOutput(blog), body: blog.body });
