import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  ITechnologyInteractor,
  TechnologyFormInput,
  TechnologyOutput,
} from "../../usecase/technology";
import { BaseController } from "../baseController";
import { mapOk } from "../response";
import type { TechnologyFormField, TechnologyResponse } from "./schema";

const text = (form: FormData, name: TechnologyFormField): string => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

/** フォーム (multipart/form-data。項目は TechnologyFormField) を Usecase の入力にする。ファイルが選ばれていなければ icon は null */
const toFormInput = async (form: FormData): Promise<TechnologyFormInput> => {
  const icon = form.get("icon");
  const hasIcon = typeof icon === "object" && icon !== null && icon.size > 0;
  return {
    name: text(form, "name"),
    icon: hasIcon ? { contentType: icon.type, data: await icon.arrayBuffer() } : null,
    removeIcon: text(form, "removeIcon") === "on",
  };
};

/** Usecase の出力を API のレスポンスにする */
const toResponse = (technology: TechnologyOutput): TechnologyResponse => ({
  id: technology.id,
  name: technology.name,
  iconKey: technology.iconKey,
  iconUrl: technology.iconUrl,
  productCount: technology.productCount,
  createdAt: technology.createdAt,
  updatedAt: technology.updatedAt,
});

/** 使用技術の管理画面の入り口。ページ (SSR) と API のルートから呼び出す */
@injectable()
export class TechnologyController extends BaseController {
  constructor(
    @inject(TOKENS.TECHNOLOGY_INTERACTOR) private readonly interactor: ITechnologyInteractor,
  ) {
    super();
  }

  list(): Promise<Result<TechnologyResponse[]>> {
    return this.valid(async () =>
      mapOk(await this.interactor.list(), (technologies) => technologies.map(toResponse)),
    );
  }

  get(id: string): Promise<Result<TechnologyResponse>> {
    return this.valid(async () => mapOk(await this.interactor.get(id), toResponse));
  }

  create(form: FormData): Promise<Result<TechnologyResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.create(await toFormInput(form)), toResponse),
    );
  }

  update(id: string, form: FormData): Promise<Result<TechnologyResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.update(id, await toFormInput(form)), toResponse),
    );
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid(() => this.interactor.delete(id));
  }
}
