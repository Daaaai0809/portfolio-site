import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  ITagInteractor,
  TagContentInput,
  TagOutput,
  TagWithBlogCountOutput,
} from "../../usecase/tag/tagInteractor";
import { type Audience, BaseController, type Permissions } from "../baseController";

type TagMethod = "list" | "get" | "create" | "update" | "delete";

/** 公開サイトは一覧の取得のみ。それ以外は admin (AdminService) からのみ呼び出せる */
const PERMISSIONS: Permissions<TagMethod> = {
  list: ["public", "admin"],
  get: ["admin"],
  create: ["admin"],
  update: ["admin"],
  delete: ["admin"],
};

/** タグの入り口。公開サイトのルートと AdminService (RPC) から呼び出す */
@injectable()
export class TagController extends BaseController<TagMethod> {
  constructor(
    @inject(TOKENS.TAG_INTERACTOR) private readonly interactor: ITagInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  /** タグの一覧とブログの件数。公開サイトは公開済みのブログだけを、admin は下書きを含めて数える */
  list(): Promise<Result<TagWithBlogCountOutput[]>> {
    return this.valid("list", () =>
      this.interactor.list({ includeDrafts: this.audience === "admin" }),
    );
  }

  get(id: string): Promise<Result<TagWithBlogCountOutput>> {
    return this.valid("get", () => this.interactor.get(id));
  }

  create(input: TagContentInput): Promise<Result<TagOutput>> {
    return this.valid("create", () => this.interactor.create(input));
  }

  update(id: string, input: TagContentInput): Promise<Result<TagOutput>> {
    return this.valid("update", () => this.interactor.update(id, input));
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid("delete", () => this.interactor.delete(id));
  }
}
