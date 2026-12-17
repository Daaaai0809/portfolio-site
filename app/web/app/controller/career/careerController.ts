import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import { runService } from "../../services/result";
import type {
  CareerContentInput,
  CareerOutput,
  CareerReorderIdsInput,
  ICareerInteractor,
} from "../../usecase/career/careerInteractor";

/**
 * 経歴の入り口。公開サイト (SSR のルート) と AdminService (RPC) から呼び出す
 * 想定外の例外は INTERNAL_ERROR の Result に変換する (RPC では Error の独自プロパティが落ちるため)
 */
@injectable()
export class CareerController {
  constructor(@inject(TOKENS.CAREER_INTERACTOR) private readonly interactor: ICareerInteractor) {}

  list(): Promise<Result<CareerOutput[]>> {
    return runService(() => this.interactor.list());
  }

  get(id: string): Promise<Result<CareerOutput>> {
    return runService(() => this.interactor.get(id));
  }

  create(input: CareerContentInput): Promise<Result<CareerOutput>> {
    return runService(() => this.interactor.create(input));
  }

  update(id: string, input: CareerContentInput): Promise<Result<CareerOutput>> {
    return runService(() => this.interactor.update(id, input));
  }

  delete(id: string): Promise<Result<null>> {
    return runService(() => this.interactor.delete(id));
  }

  reorder(ids: CareerReorderIdsInput): Promise<Result<CareerOutput[]>> {
    return runService(() => this.interactor.reorder(ids));
  }
}
