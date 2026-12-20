import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { ITagInteractor, TagFormInput, TagOutput } from "../../usecase/tag/tagInteractor";
import { type Audience, BaseController, type Permissions } from "../baseController";

type TagMethod = "list" | "get" | "create" | "update" | "delete";

const PERMISSIONS: Permissions<TagMethod> = {
  list: ["admin"],
  get: ["admin"],
  create: ["admin"],
  update: ["admin"],
  delete: ["admin"],
};

/** 本文 (JSON: `{ "name": string }`) を Usecase の入力にする。文字列でなければ空にする (必須のエラーになる) */
const toFormInput = (body: unknown): TagFormInput => {
  const name = (body as { name?: unknown } | null)?.name;
  return { name: typeof name === "string" ? name : "" };
};

/** タグの管理画面の入り口。ページ (SSR) と API のルートから呼び出す */
@injectable()
export class TagController extends BaseController<TagMethod> {
  constructor(
    @inject(TOKENS.TAG_INTERACTOR) private readonly interactor: ITagInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  list(): Promise<Result<TagOutput[]>> {
    return this.valid("list", () => this.interactor.list());
  }

  get(id: string): Promise<Result<TagOutput>> {
    return this.valid("get", () => this.interactor.get(id));
  }

  /** body: `{ "name": string }` */
  create(body: unknown): Promise<Result<TagOutput>> {
    return this.valid("create", () => this.interactor.create(toFormInput(body)));
  }

  /** body: `{ "name": string }` */
  update(id: string, body: unknown): Promise<Result<TagOutput>> {
    return this.valid("update", () => this.interactor.update(id, toFormInput(body)));
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid("delete", () => this.interactor.delete(id));
  }
}
