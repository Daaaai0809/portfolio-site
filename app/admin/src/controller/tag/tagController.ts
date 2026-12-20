import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { ITagInteractor, TagFormInput, TagOutput } from "../../usecase/tag/tagInteractor";
import { BaseController } from "../baseController";

/** 本文 (JSON: `{ "name": string }`) を Usecase の入力にする。文字列でなければ空にする (必須のエラーになる) */
const toFormInput = (body: unknown): TagFormInput => {
  const name = (body as { name?: unknown } | null)?.name;
  return { name: typeof name === "string" ? name : "" };
};

/** タグの管理画面の入り口。ページ (SSR) と API のルートから呼び出す */
@injectable()
export class TagController extends BaseController {
  constructor(
    @inject(TOKENS.TAG_INTERACTOR) private readonly interactor: ITagInteractor,
  ) {
    super();
  }

  list(): Promise<Result<TagOutput[]>> {
    return this.valid(() => this.interactor.list());
  }

  get(id: string): Promise<Result<TagOutput>> {
    return this.valid(() => this.interactor.get(id));
  }

  /** body: `{ "name": string }` */
  create(body: unknown): Promise<Result<TagOutput>> {
    return this.valid(() => this.interactor.create(toFormInput(body)));
  }

  /** body: `{ "name": string }` */
  update(id: string, body: unknown): Promise<Result<TagOutput>> {
    return this.valid(() => this.interactor.update(id, toFormInput(body)));
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid(() => this.interactor.delete(id));
  }
}
