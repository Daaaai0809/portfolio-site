import {
  type AppError,
  appError,
  careerInputSchema,
  err,
  type FieldErrors,
  ok,
  parseInput,
  type Result,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { Career, CareerContent } from "../../domain/career/career";
import type { ICareerRepository } from "../../domain/career/careerRepository";
import type { IStorage } from "../../domain/storage/storage";

// ---- Input / Output (Controller から参照する) ----

/** 管理画面のフォームの入力 */
export type CareerFormInput = {
  organization: string;
  department: string;
  summary: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD。空 = 現在所属中 */
  endDate: string;
  /** 新しく選んだアイコンの画像。選んでいなければ null */
  icon: { contentType: string; data: ArrayBuffer } | null;
  /** 登録済みのアイコンを外す (編集のみ。新しい画像を選んだときは無視する) */
  removeIcon: boolean;
};

/** 経歴の出力 (island に JSON で渡せるプレーンなオブジェクト) */
export type CareerOutput = {
  id: string;
  iconKey: string | null;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
  organization: string;
  department: string | null;
  summary: string | null;
  startDate: string;
  /** null = 現在所属中 */
  endDate: string | null;
  sortOrder: number;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
};

export interface ICareerInteractor {
  /** 経歴の一覧 (表示順) */
  list(): Promise<Result<CareerOutput[]>>;
  /** 経歴を作成する (表示順は末尾)。アイコンを選んでいれば先に保存する */
  create(input: CareerFormInput): Promise<Result<CareerOutput>>;
  /** 経歴を編集する。アイコンを選んでいれば差し替え、removeIcon なら外す */
  update(id: string, input: CareerFormInput): Promise<Result<CareerOutput>>;
  delete(id: string): Promise<Result<null>>;
  /** 表示順に並べたすべての経歴の ID で並べ替える */
  reorder(ids: string[]): Promise<Result<CareerOutput[]>>;
}

/** フォームの「アイコン」欄の name */
const ICON_FIELD = "icon";

/** 保存先が返した、アイコンについてのエラーをフォームの「アイコン」欄のエラーにする */
const toIconFieldErrors = (error: AppError, keys: string[]): AppError => {
  if (!error.fieldErrors) return error;
  const fieldErrors: FieldErrors = {};
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const target = keys.includes(key) ? ICON_FIELD : key;
    fieldErrors[target] = [...(fieldErrors[target] ?? []), ...messages];
  }
  return appError(error.code, error.message, fieldErrors);
};

@injectable()
export class CareerInteractor implements ICareerInteractor {
  constructor(
    @inject(TOKENS.CAREER_REPOSITORY) private readonly careers: ICareerRepository,
    @inject(TOKENS.STORAGE) private readonly storage: IStorage,
  ) {}

  async list(): Promise<Result<CareerOutput[]>> {
    const result = await this.careers.findAll();
    return result.ok ? ok(result.data.map(toOutput)) : result;
  }

  async create(input: CareerFormInput): Promise<Result<CareerOutput>> {
    // NOTE: 入力の誤りで画像だけが残らないよう、画像を保存する前に検証する
    const content = this.parseContent(input);
    if (!content.ok) return content;

    const icon = input.icon ? await this.saveIcon(input.icon) : ok(null);
    if (!icon.ok) return icon;

    const created = await this.careers.create({ ...content.data, iconKey: icon.data });
    if (!created.ok) {
      await this.discardIcon(icon.data);
      return err(toIconFieldErrors(created.error, ["iconKey"]));
    }
    return ok(toOutput(created.data));
  }

  async update(id: string, input: CareerFormInput): Promise<Result<CareerOutput>> {
    const content = this.parseContent(input);
    if (!content.ok) return content;

    const current = await this.careers.findById(id);
    if (!current.ok) return current;

    const icon = input.icon ? await this.saveIcon(input.icon) : ok(null);
    if (!icon.ok) return icon;

    const career = current.data;
    career.content = {
      ...content.data,
      iconKey: icon.data ?? (input.removeIcon ? null : career.iconKey),
    };
    // NOTE: 使われなくなった古いアイコンは web (AdminService) が削除する
    const updated = await this.careers.update(career);
    if (!updated.ok) {
      await this.discardIcon(icon.data);
      return err(toIconFieldErrors(updated.error, ["iconKey"]));
    }
    return ok(toOutput(updated.data));
  }

  async delete(id: string): Promise<Result<null>> {
    return this.careers.delete(id);
  }

  async reorder(ids: string[]): Promise<Result<CareerOutput[]>> {
    const result = await this.careers.reorder(ids);
    return result.ok ? ok(result.data.map(toOutput)) : result;
  }

  /** アイコン以外の項目を検証し、経歴の内容にする (保存先でも同じスキーマで検証される) */
  private parseContent(input: CareerFormInput): Result<Omit<CareerContent, "iconKey">> {
    const parsed = parseInput(careerInputSchema, {
      organization: input.organization,
      department: input.department,
      summary: input.summary,
      startDate: input.startDate,
      endDate: input.endDate,
      iconKey: null,
    });
    if (!parsed.ok) return parsed;
    const { iconKey: _, ...content } = parsed.data;
    return ok(content);
  }

  /** アイコンの画像を保存してキーを返す。エラーはフォームの「アイコン」欄に出す */
  private async saveIcon(icon: NonNullable<CareerFormInput["icon"]>): Promise<Result<string>> {
    const saved = await this.storage.save({ kind: "careers", ...icon });
    if (saved.ok) return ok(saved.data.key);
    return err(toIconFieldErrors(saved.error, ["kind", "contentType", "data"]));
  }

  /** 保存したが使われなかったアイコンを削除する。失敗しても画像が残るだけなので、結果は返さない */
  private async discardIcon(key: string | null): Promise<void> {
    if (key === null) return;
    const deleted = await this.storage.delete(key);
    if (!deleted.ok) console.warn("使われなかったアイコンの削除に失敗しました", key, deleted.error);
  }
}

const toOutput = (career: Career): CareerOutput => ({
  id: career.id,
  iconKey: career.iconKey,
  iconUrl: career.iconUrl,
  organization: career.organization,
  department: career.department,
  summary: career.summary,
  startDate: career.startDate,
  endDate: career.endDate,
  sortOrder: career.sortOrder,
  createdAt: career.createdAt.toISOString(),
  updatedAt: career.updatedAt.toISOString(),
});
