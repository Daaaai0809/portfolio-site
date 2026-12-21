import {
  type AppError,
  appError,
  err,
  type FieldErrors,
  ok,
  parseInput,
  type Result,
  technologyInputSchema,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { IStorage } from "../../domain/storage/storage";
import type { ITechnologyRepository } from "../../domain/technology/technologyRepository";
import type { TechnologyFormInput } from "./input";
import { type TechnologyOutput, toOutput } from "./output";

export interface ITechnologyInteractor {
  /** 使用技術の一覧 (技術名の順) と Product の件数 (下書きを含む) */
  list(): Promise<Result<TechnologyOutput[]>>;
  /** 使用技術の詳細と、いまの Product の件数 (削除の確認に使う) */
  get(id: string): Promise<Result<TechnologyOutput>>;
  /** 使用技術を作成する。アイコンを選んでいれば先に保存する。技術名が重複したら CONFLICT */
  create(input: TechnologyFormInput): Promise<Result<TechnologyOutput>>;
  /** 使用技術を編集する。アイコンを選んでいれば差し替え、removeIcon なら外す。技術名が重複したら CONFLICT */
  update(id: string, input: TechnologyFormInput): Promise<Result<TechnologyOutput>>;
  /** 使用技術を物理削除する (Product との紐づけも消える) */
  delete(id: string): Promise<Result<null>>;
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
export class TechnologyInteractor implements ITechnologyInteractor {
  constructor(
    @inject(TOKENS.TECHNOLOGY_REPOSITORY) private readonly technologies: ITechnologyRepository,
    @inject(TOKENS.STORAGE) private readonly storage: IStorage,
  ) {}

  async list(): Promise<Result<TechnologyOutput[]>> {
    const result = await this.technologies.findAll();
    return result.ok ? ok(result.data.map(toOutput)) : result;
  }

  async get(id: string): Promise<Result<TechnologyOutput>> {
    const result = await this.technologies.findById(id);
    return result.ok ? ok(toOutput(result.data)) : result;
  }

  async create(input: TechnologyFormInput): Promise<Result<TechnologyOutput>> {
    // NOTE: 入力の誤りで画像だけが残らないよう、画像を保存する前に検証する
    const name = this.parseName(input);
    if (!name.ok) return name;

    const icon = input.icon ? await this.saveIcon(input.icon) : ok(null);
    if (!icon.ok) return icon;

    const created = await this.technologies.create({ name: name.data, iconKey: icon.data });
    if (!created.ok) {
      await this.discardIcon(icon.data);
      return err(toIconFieldErrors(created.error, ["iconKey"]));
    }
    return ok(toOutput(created.data));
  }

  async update(id: string, input: TechnologyFormInput): Promise<Result<TechnologyOutput>> {
    const name = this.parseName(input);
    if (!name.ok) return name;

    const current = await this.technologies.findById(id);
    if (!current.ok) return current;

    const icon = input.icon ? await this.saveIcon(input.icon) : ok(null);
    if (!icon.ok) return icon;

    const technology = current.data;
    technology.content = {
      name: name.data,
      iconKey: icon.data ?? (input.removeIcon ? null : technology.iconKey),
    };
    // NOTE: 使われなくなった古いアイコンは web (AdminService) が削除する
    const updated = await this.technologies.update(technology);
    if (!updated.ok) {
      await this.discardIcon(icon.data);
      return err(toIconFieldErrors(updated.error, ["iconKey"]));
    }
    return ok(toOutput(updated.data));
  }

  async delete(id: string): Promise<Result<null>> {
    return this.technologies.delete(id);
  }

  /** 技術名を検証する (保存先でも同じスキーマで検証される)。前後の空白は除く */
  private parseName(input: TechnologyFormInput): Result<string> {
    const parsed = parseInput(technologyInputSchema, { name: input.name, iconKey: null });
    return parsed.ok ? ok(parsed.data.name) : parsed;
  }

  /** アイコンの画像を保存してキーを返す。エラーはフォームの「アイコン」欄に出す */
  private async saveIcon(icon: NonNullable<TechnologyFormInput["icon"]>): Promise<Result<string>> {
    const saved = await this.storage.save({ kind: "technologies", ...icon });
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
