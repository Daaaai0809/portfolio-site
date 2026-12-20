import { appError, err, type LinkCards, type Paginated, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  BlogFormInput,
  BlogMediaOutput,
  BlogOutput,
  BlogSummaryOutput,
  IBlogInteractor,
} from "../../usecase/blog";
import { BaseController } from "../baseController";
import { mapOk } from "../response";
import { toListQuery } from "./blogParams";
import type {
  BlogLinkCardsRequest,
  BlogMediaResponse,
  BlogRequest,
  BlogResponse,
  BlogSummaryResponse,
} from "./schema";

const field = (body: unknown, name: keyof BlogRequest | keyof BlogLinkCardsRequest): unknown =>
  typeof body === "object" && body !== null ? (body as Record<string, unknown>)[name] : undefined;

const text = (value: unknown): string => (typeof value === "string" ? value : "");

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

/** 本文 (JSON: BlogRequest) を Usecase の入力にする。型の合わない値は空にする (必須などのエラーになる) */
const toFormInput = (body: unknown): BlogFormInput => ({
  title: text(field(body, "title")),
  body: text(field(body, "body")),
  status: text(field(body, "status")),
  tagIds: strings(field(body, "tagIds")),
});

/** Usecase の出力を API のレスポンスにする */
const toSummaryResponse = (blog: BlogSummaryOutput): BlogSummaryResponse => ({
  id: blog.id,
  title: blog.title,
  status: blog.status,
  publishedAt: blog.publishedAt,
  views: blog.views,
  tags: blog.tags.map(({ id, name }) => ({ id, name })),
  createdAt: blog.createdAt,
  updatedAt: blog.updatedAt,
});

const toResponse = (blog: BlogOutput): BlogResponse => ({
  ...toSummaryResponse(blog),
  body: blog.body,
});

const toMediaResponse = (media: BlogMediaOutput): BlogMediaResponse => ({ url: media.url });

/** アップロードのリクエスト (本文はファイルの中身そのもの) */
export type MediaUploadRequest = {
  /** Content-Type ヘッダー (ファイルの形式) */
  contentType: string | null;
  /** Content-Length ヘッダー */
  contentLength: string | null;
  body: ReadableStream<Uint8Array> | null;
};

/** ブログの管理画面の入り口。ページ (SSR) と API のルートから呼び出す */
@injectable()
export class BlogController extends BaseController {
  constructor(@inject(TOKENS.BLOG_INTERACTOR) private readonly interactor: IBlogInteractor) {
    super();
  }

  /** params: 一覧のページの URL クエリ */
  list(params: URLSearchParams): Promise<Result<Paginated<BlogSummaryResponse>>> {
    return this.valid(async () =>
      mapOk(await this.interactor.list(toListQuery(params)), (page) => ({
        ...page,
        items: page.items.map(toSummaryResponse),
      })),
    );
  }

  get(id: string): Promise<Result<BlogResponse>> {
    return this.valid(async () => mapOk(await this.interactor.get(id), toResponse));
  }

  /** body: BlogRequest */
  create(body: unknown): Promise<Result<BlogResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.create(toFormInput(body)), toResponse),
    );
  }

  /** body: BlogRequest */
  update(id: string, body: unknown): Promise<Result<BlogResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.update(id, toFormInput(body)), toResponse),
    );
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid(() => this.interactor.delete(id));
  }

  /** body: BlogLinkCardsRequest */
  linkCards(body: unknown): Promise<Result<LinkCards>> {
    return this.valid(() => this.interactor.linkCards(strings(field(body, "urls"))));
  }

  /**
   * 本文に挿入するメディア (画像・動画) をアップロードする
   * NOTE: 動画は大きいため、本文 (ファイルの中身) を multipart にせずそのまま受け取り、読み込まずに保存先へ流す
   */
  uploadMedia(request: MediaUploadRequest): Promise<Result<BlogMediaResponse>> {
    return this.valid(async () => {
      const size = Number(request.contentLength);
      if (!request.body || !request.contentLength || !Number.isSafeInteger(size)) {
        await request.body?.cancel().catch(() => {});
        return err(
          appError("VALIDATION_ERROR", "ファイルを選び直してください", {
            data: ["ファイルのサイズが分かりません"],
          }),
        );
      }
      // NOTE: Content-Type のパラメーター (; charset=... など) は除く
      const contentType = (request.contentType ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
      return mapOk(
        await this.interactor.uploadMedia({ contentType, size, data: request.body }),
        toMediaResponse,
      );
    });
  }
}
