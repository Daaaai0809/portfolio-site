import type { LinkCards, Paginated, Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  BlogFormInput,
  BlogOutput,
  BlogSummaryOutput,
  IBlogInteractor,
} from "../../usecase/blog/blogInteractor";
import { type Audience, BaseController, type Permissions } from "../baseController";
import { toListQuery } from "./blogParams";

type BlogMethod = "list" | "get" | "create" | "update" | "delete" | "linkCards";

const PERMISSIONS: Permissions<BlogMethod> = {
  list: ["admin"],
  get: ["admin"],
  create: ["admin"],
  update: ["admin"],
  delete: ["admin"],
  linkCards: ["admin"],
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
}
