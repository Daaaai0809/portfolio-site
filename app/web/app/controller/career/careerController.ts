import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  CareerContentInput,
  CareerOutput,
  CareerReorderIdsInput,
  ICareerInteractor,
} from "../../usecase/career/careerInteractor";
import { type Audience, BaseController, type Permissions } from "../baseController";

type CareerMethod = "list" | "get" | "create" | "update" | "delete" | "reorder";

/** 公開サイトは一覧の取得のみ。それ以外は admin (AdminService) からのみ呼び出せる */
const PERMISSIONS: Permissions<CareerMethod> = {
  list: ["public", "admin"],
  get: ["admin"],
  create: ["admin"],
  update: ["admin"],
  delete: ["admin"],
  reorder: ["admin"],
};

/** 経歴の入り口。公開サイト (HonoX のルート) と AdminService (RPC) から呼び出す */
@injectable()
export class CareerController extends BaseController<CareerMethod> {
  constructor(
    @inject(TOKENS.CAREER_INTERACTOR) private readonly interactor: ICareerInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  list(): Promise<Result<CareerOutput[]>> {
    return this.valid("list", () => this.interactor.list());
  }

  get(id: string): Promise<Result<CareerOutput>> {
    return this.valid("get", () => this.interactor.get(id));
  }

  create(input: CareerContentInput): Promise<Result<CareerOutput>> {
    return this.valid("create", () => this.interactor.create(input));
  }

  update(id: string, input: CareerContentInput): Promise<Result<CareerOutput>> {
    return this.valid("update", () => this.interactor.update(id, input));
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid("delete", () => this.interactor.delete(id));
  }

  reorder(ids: CareerReorderIdsInput): Promise<Result<CareerOutput[]>> {
    return this.valid("reorder", () => this.interactor.reorder(ids));
  }
}
