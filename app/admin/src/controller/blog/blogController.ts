import { appError, err, type LinkCards, type Paginated, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  BlogFormInput,
  BlogMediaOutput,
  BlogOutput,
  BlogSummaryOutput,
  IBlogInteractor,
} from "../../usecase/blog/blogInteractor";
import { type Audience, BaseController, type Permissions } from "../baseController";
import { toListQuery } from "./blogParams";

type BlogMethod = "list" | "get" | "create" | "update" | "delete" | "linkCards" | "uploadMedia";

const PERMISSIONS: Permissions<BlogMethod> = {
  list: ["admin"],
  get: ["admin"],
  create: ["admin"],
  update: ["admin"],
  delete: ["admin"],
  linkCards: ["admin"],
  uploadMedia: ["admin"],
};

const field = (body: unknown, name: string): unknown =>
  typeof body === "object" && body !== null ? (body as Record<string, unknown>)[name] : undefined;

const text = (value: unknown): string => (typeof value === "string" ? value : "");

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

/** 本文 (JSON) を Usecase の入力にする。型の合わない値は空にする (必須などのエラーになる) */
const toFormInput = (body: unknown): BlogFormInput => ({
  title: text(field(body, "title")),
  body: text(field(body, "body")),
  status: text(field(body, "status")),
  tagIds: strings(field(body, "tagIds")),
});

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
export class BlogController extends BaseController<BlogMethod> {
  constructor(
    @inject(TOKENS.BLOG_INTERACTOR) private readonly interactor: IBlogInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  /** params: 一覧のページの URL クエリ */
  list(params: URLSearchParams): Promise<Result<Paginated<BlogSummaryOutput>>> {
    return this.valid("list", () => this.interactor.list(toListQuery(params)));
  }

  get(id: string): Promise<Result<BlogOutput>> {
    return this.valid("get", () => this.interactor.get(id));
  }

  /** body: `{ title, body, status, tagIds }` */
  create(body: unknown): Promise<Result<BlogOutput>> {
    return this.valid("create", () => this.interactor.create(toFormInput(body)));
  }

  /** body: `{ title, body, status, tagIds }` */
  update(id: string, body: unknown): Promise<Result<BlogOutput>> {
    return this.valid("update", () => this.interactor.update(id, toFormInput(body)));
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid("delete", () => this.interactor.delete(id));
  }

  /** body: `{ "urls": string[] }` */
  linkCards(body: unknown): Promise<Result<LinkCards>> {
    return this.valid("linkCards", () => this.interactor.linkCards(strings(field(body, "urls"))));
  }

  /**
   * 本文に挿入するメディア (画像・動画) をアップロードする
   * NOTE: 動画は大きいため、本文 (ファイルの中身) を multipart にせずそのまま受け取り、読み込まずに保存先へ流す
   */
  uploadMedia(request: MediaUploadRequest): Promise<Result<BlogMediaOutput>> {
    return this.valid("uploadMedia", async () => {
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
      return this.interactor.uploadMedia({ contentType, size, data: request.body });
    });
  }
}
