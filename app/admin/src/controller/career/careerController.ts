import { appError, err, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { CareerFormInput, CareerOutput, ICareerInteractor } from "../../usecase/career";
import { BaseController } from "../baseController";
import { mapOk } from "../response";
import type { CareerFormField, CareerReorderRequest, CareerResponse } from "./schema";

const text = (form: FormData, name: CareerFormField): string => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

/** フォーム (multipart/form-data。項目は CareerFormField) を Usecase の入力にする。ファイルが選ばれていなければ icon は null */
const toFormInput = async (form: FormData): Promise<CareerFormInput> => {
  const icon = form.get("icon");
  const hasIcon = typeof icon === "object" && icon !== null && icon.size > 0;
  return {
    organization: text(form, "organization"),
    department: text(form, "department"),
    summary: text(form, "summary"),
    startDate: text(form, "startDate"),
    endDate: text(form, "endDate"),
    icon: hasIcon ? { contentType: icon.type, data: await icon.arrayBuffer() } : null,
    removeIcon: text(form, "removeIcon") === "on",
  };
};

/** Usecase の出力を API のレスポンスにする */
const toResponse = (career: CareerOutput): CareerResponse => ({
  id: career.id,
  iconKey: career.iconKey,
  iconUrl: career.iconUrl,
  organization: career.organization,
  department: career.department,
  summary: career.summary,
  startDate: career.startDate,
  endDate: career.endDate,
  sortOrder: career.sortOrder,
  createdAt: career.createdAt,
  updatedAt: career.updatedAt,
});

const toResponses = (careers: CareerOutput[]): CareerResponse[] => careers.map(toResponse);

/** 経歴の管理画面の入り口。ページ (SSR) と API のルートから呼び出す */
@injectable()
export class CareerController extends BaseController {
  constructor(@inject(TOKENS.CAREER_INTERACTOR) private readonly interactor: ICareerInteractor) {
    super();
  }

  list(): Promise<Result<CareerResponse[]>> {
    return this.valid(async () => mapOk(await this.interactor.list(), toResponses));
  }

  create(form: FormData): Promise<Result<CareerResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.create(await toFormInput(form)), toResponse),
    );
  }

  update(id: string, form: FormData): Promise<Result<CareerResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.update(id, await toFormInput(form)), toResponse),
    );
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid(() => this.interactor.delete(id));
  }

  /** body: CareerReorderRequest */
  reorder(body: unknown): Promise<Result<CareerResponse[]>> {
    return this.valid(async () => {
      const ids = (body as Partial<Record<keyof CareerReorderRequest, unknown>> | null)?.ids;
      if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
        return err(appError("VALIDATION_ERROR", "並べ替える経歴の ID の一覧が正しくありません"));
      }
      return mapOk(await this.interactor.reorder(ids), toResponses);
    });
  }
}
