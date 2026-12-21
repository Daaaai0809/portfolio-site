import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { ITagInteractor, TagFormInput, TagOutput } from "../../usecase/tag";
import { BaseController } from "../baseController";
import { mapOk } from "../response";
import type { TagRequest, TagResponse } from "./schema";

/** 本文 (JSON: TagRequest) を Usecase の入力にする。文字列でなければ空にする (必須のエラーになる) */
const toFormInput = (body: unknown): TagFormInput => {
  const name = (body as Partial<Record<keyof TagRequest, unknown>> | null)?.name;
  return { name: typeof name === "string" ? name : "" };
};

/** Usecase の出力を API のレスポンスにする */
const toResponse = (tag: TagOutput): TagResponse => ({
  id: tag.id,
  name: tag.name,
  blogCount: tag.blogCount,
  createdAt: tag.createdAt,
  updatedAt: tag.updatedAt,
});

/** タグの管理画面の入り口。ページ (SSR) と API のルートから呼び出す */
@injectable()
export class TagController extends BaseController {
  constructor(@inject(TOKENS.TAG_INTERACTOR) private readonly interactor: ITagInteractor) {
    super();
  }

  list(): Promise<Result<TagResponse[]>> {
    return this.valid(async () =>
      mapOk(await this.interactor.list(), (tags) => tags.map(toResponse)),
    );
  }

  get(id: string): Promise<Result<TagResponse>> {
    return this.valid(async () => mapOk(await this.interactor.get(id), toResponse));
  }

  /** body: TagRequest */
  create(body: unknown): Promise<Result<TagResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.create(toFormInput(body)), toResponse),
    );
  }

  /** body: TagRequest */
  update(id: string, body: unknown): Promise<Result<TagResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.update(id, toFormInput(body)), toResponse),
    );
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid(() => this.interactor.delete(id));
  }
}
