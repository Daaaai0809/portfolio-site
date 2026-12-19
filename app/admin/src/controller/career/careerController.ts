import { appError, err, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  CareerFormInput,
  CareerOutput,
  ICareerInteractor,
} from "../../usecase/career/careerInteractor";
import { type Audience, BaseController, type Permissions } from "../baseController";

type CareerMethod = "list" | "create" | "update" | "delete" | "reorder";

const PERMISSIONS: Permissions<CareerMethod> = {
  list: ["admin"],
  create: ["admin"],
  update: ["admin"],
  delete: ["admin"],
  reorder: ["admin"],
};

const text = (form: FormData, name: string): string => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

/** フォーム (multipart/form-data) を Usecase の入力にする。ファイルが選ばれていなければ icon は null */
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

/** 経歴の管理画面の入り口。ページ (SSR) と API のルートから呼び出す */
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

  create(form: FormData): Promise<Result<CareerOutput>> {
    return this.valid("create", async () => this.interactor.create(await toFormInput(form)));
  }

  update(id: string, form: FormData): Promise<Result<CareerOutput>> {
    return this.valid("update", async () => this.interactor.update(id, await toFormInput(form)));
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid("delete", () => this.interactor.delete(id));
  }

  /** body: `{ "ids": string[] }` */
  reorder(body: unknown): Promise<Result<CareerOutput[]>> {
    return this.valid("reorder", async () => {
      const ids = (body as { ids?: unknown } | null)?.ids;
      if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
        return err(appError("VALIDATION_ERROR", "並べ替える経歴の ID の一覧が正しくありません"));
      }
      return this.interactor.reorder(ids);
    });
  }
}
