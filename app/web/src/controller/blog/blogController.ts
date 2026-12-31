import type { Paginated, Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  BlogContentInput,
  BlogListQuery,
  BlogOutput,
  BlogSummaryOutput,
  BlogViewInput,
  IBlogInteractor,
} from "../../usecase/blog";
import { type Audience, BaseController, type Permissions } from "../baseController";

type BlogMethod =
  | "list"
  | "get"
  | "getPublishedSummary"
  | "getPublishedContent"
  | "create"
  | "update"
  | "generateSummary"
  | "delete";

/**
 * 公開サイトは一覧と詳細の取得、公開済みの概要 (OGP 画像のルート)・全文 (RSS のルート) の取得のみ。
 * それ以外は admin (AdminService) からのみ呼び出せる
 */
const PERMISSIONS: Permissions<BlogMethod> = {
  list: ["public", "admin"],
  get: ["public", "admin"],
  getPublishedSummary: ["public"],
  getPublishedContent: ["public"],
  create: ["admin"],
  update: ["admin"],
  generateSummary: ["admin"],
  delete: ["admin"],
};

/** ブログの入り口。公開サイトのルートと AdminService (RPC) から呼び出す */
@injectable()
export class BlogController extends BaseController<BlogMethod> {
  constructor(
    @inject(TOKENS.BLOG_INTERACTOR) private readonly interactor: IBlogInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  /** ブログの一覧。公開サイトは公開済みだけを返し (状態の絞り込みは無視する)、admin は下書きを含める */
  list(query: BlogListQuery = {}): Promise<Result<Paginated<BlogSummaryOutput>>> {
    return this.valid("list", () =>
      this.interactor.list(query, { includeDrafts: this.audience === "admin" }),
    );
  }

  /**
   * ブログの詳細
   * 公開サイトは公開済みだけを返し、閲覧数を 1 増やす (bot は除く)。admin は下書きも返し、閲覧数は増やさない
   */
  get(id: string, view: BlogViewInput = {}): Promise<Result<BlogOutput>> {
    return this.valid("get", () =>
      this.audience === "admin" ? this.interactor.get(id) : this.interactor.getPublished(id, view),
    );
  }

  /** 公開済みのブログの概要。閲覧数は増やさない (/blog/:id/og.png のルートで、公開中の確認とタイトル・編集日の取得に使う) */
  getPublishedSummary(id: string): Promise<Result<BlogSummaryOutput>> {
    return this.valid("getPublishedSummary", () => this.interactor.getPublishedSummary(id));
  }

  /** 公開済みのブログの詳細 (本文を含む)。閲覧数は増やさない (/blog/:id/feed.xml のルートで使う) */
  getPublishedContent(id: string): Promise<Result<BlogOutput>> {
    return this.valid("getPublishedContent", () => this.interactor.getPublishedContent(id));
  }

  create(input: BlogContentInput): Promise<Result<BlogOutput>> {
    return this.valid("create", () => this.interactor.create(input));
  }

  update(id: string, input: BlogContentInput): Promise<Result<BlogOutput>> {
    return this.valid("update", () => this.interactor.update(id, input));
  }

  /** 公開済みで要約がまだないブログの要約を生成する。作成・編集の応答を返した後に呼び出す */
  generateSummary(id: string): Promise<Result<null>> {
    return this.valid("generateSummary", () => this.interactor.generateSummary(id));
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid("delete", () => this.interactor.delete(id));
  }
}
