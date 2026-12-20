import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  ITechnologyInteractor,
  TechnologyContentInput,
  TechnologyOutput,
  TechnologyWithProductCountOutput,
} from "../../usecase/technology";
import { type Audience, BaseController, type Permissions } from "../baseController";

type TechnologyMethod = "list" | "get" | "create" | "update" | "delete";

/** 公開サイトは一覧の取得のみ。それ以外は admin (AdminService) からのみ呼び出せる */
const PERMISSIONS: Permissions<TechnologyMethod> = {
  list: ["public", "admin"],
  get: ["admin"],
  create: ["admin"],
  update: ["admin"],
  delete: ["admin"],
};

/** 使用技術の入り口。公開サイトのルートと AdminService (RPC) から呼び出す */
@injectable()
export class TechnologyController extends BaseController<TechnologyMethod> {
  constructor(
    @inject(TOKENS.TECHNOLOGY_INTERACTOR) private readonly interactor: ITechnologyInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  /** 使用技術の一覧と Product の件数。公開サイトは公開済みの Product だけを、admin は下書きを含めて数える */
  list(): Promise<Result<TechnologyWithProductCountOutput[]>> {
    return this.valid("list", () =>
      this.interactor.list({ includeDrafts: this.audience === "admin" }),
    );
  }

  get(id: string): Promise<Result<TechnologyWithProductCountOutput>> {
    return this.valid("get", () => this.interactor.get(id));
  }

  create(input: TechnologyContentInput): Promise<Result<TechnologyOutput>> {
    return this.valid("create", () => this.interactor.create(input));
  }

  update(id: string, input: TechnologyContentInput): Promise<Result<TechnologyOutput>> {
    return this.valid("update", () => this.interactor.update(id, input));
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid("delete", () => this.interactor.delete(id));
  }
}
