import {
  appError,
  err,
  generateId,
  isId,
  ok,
  parseInput,
  technologyInputSchema,
  type Result,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { IStorage } from "../../domain/storage/storage";
import {
  DEFAULT_ICON_PATH,
  DuplicateTechnologyNameError,
  type Technology,
} from "../../domain/technology/technology";
import type {
  ITechnologyRepository,
  ProductCountScope,
} from "../../domain/technology/technologyRepository";
import type { TechnologyContentInput, TechnologyListInput } from "./input";
import { type TechnologyOutput, type TechnologyWithProductCountOutput, toOutput } from "./output";

export interface ITechnologyInteractor {
  /**
   * 使用技術の一覧 (技術名の順) と、技術ごとの Product の件数
   * 公開サイトは公開済みの Product だけを、admin は下書きを含めて数える
   */
  list(input: TechnologyListInput): Promise<Result<TechnologyWithProductCountOutput[]>>;
  /** 使用技術の詳細と、紐づく Product の件数 (下書きを含む)。削除の確認に使う */
  get(id: string): Promise<Result<TechnologyWithProductCountOutput>>;
  /**
   * 使用技術を作成する。技術名が重複したら CONFLICT
   * アイコンは先に画像のアップロード (種別 technologies) で保存し、そのキーを iconKey に渡す
   */
  create(input: TechnologyContentInput): Promise<Result<TechnologyOutput>>;
  /**
   * 使用技術を編集する (すべての項目を置き換える)。ほかの使用技術と技術名が重複したら CONFLICT
   * アイコンを差し替え・削除したら、使われなくなった古い画像を削除する
   */
  update(id: string, input: TechnologyContentInput): Promise<Result<TechnologyOutput>>;
  /** 使用技術を物理削除する。Product との紐づけも消える (Product は残る)。使われなくなったアイコンも削除する */
  delete(id: string): Promise<Result<null>>;
}

const notFound = () => err(appError("NOT_FOUND", "使用技術が見つかりません"));
const duplicateName = (name: string) =>
  err(
    appError("CONFLICT", "同じ名前の使用技術がすでにあります", {
      name: [`「${name}」はすでに使われています`],
    }),
  );
const iconNotFound = () =>
  err(
    appError("VALIDATION_ERROR", "アイコンの画像が見つかりません", {
      iconKey: ["アイコンの画像をアップロードし直してください"],
    }),
  );

/** 削除の確認で数える Product (下書きも含める) */
const ALL_PRODUCTS: ProductCountScope = { includeDrafts: true };

@injectable()
export class TechnologyInteractor implements ITechnologyInteractor {
  constructor(
    @inject(TOKENS.TECHNOLOGY_REPOSITORY) private readonly technologies: ITechnologyRepository,
    @inject(TOKENS.STORAGE) private readonly storage: IStorage,
  ) {}

  async list(input: TechnologyListInput): Promise<Result<TechnologyWithProductCountOutput[]>> {
    const rows = await this.technologies.findAllWithProductCount({
      includeDrafts: input.includeDrafts,
    });
    return ok(
      rows.map(({ technology, productCount }) => ({ ...this.toOutput(technology), productCount })),
    );
  }

  async get(id: string): Promise<Result<TechnologyWithProductCountOutput>> {
    const technology = isId(id) ? await this.technologies.findById(id) : undefined;
    if (!technology) return notFound();
    const productCount = await this.technologies.countProducts(technology.id, ALL_PRODUCTS);
    return ok({ ...this.toOutput(technology), productCount });
  }

  async create(input: TechnologyContentInput): Promise<Result<TechnologyOutput>> {
    const parsed = parseInput(technologyInputSchema, input);
    if (!parsed.ok) return parsed;
    const content = parsed.data;
    if (content.iconKey !== null && !(await this.storage.exists(content.iconKey))) {
      return iconNotFound();
    }

    try {
      return ok(this.toOutput(await this.technologies.create(generateId(), content)));
    } catch (e) {
      if (e instanceof DuplicateTechnologyNameError) return duplicateName(content.name);
      throw e;
    }
  }

  async update(id: string, input: TechnologyContentInput): Promise<Result<TechnologyOutput>> {
    const parsed = parseInput(technologyInputSchema, input);
    if (!parsed.ok) return parsed;
    const content = parsed.data;

    const current = isId(id) ? await this.technologies.findById(id) : undefined;
    if (!current) return notFound();
    const previousIconKey = current.iconKey;
    const iconChanged = content.iconKey !== previousIconKey;
    if (iconChanged && content.iconKey !== null && !(await this.storage.exists(content.iconKey))) {
      return iconNotFound();
    }

    current.content = content;
    let technology: Technology | undefined;
    try {
      technology = await this.technologies.update(current);
    } catch (e) {
      if (e instanceof DuplicateTechnologyNameError) return duplicateName(content.name);
      throw e;
    }
    if (!technology) return notFound();
    if (iconChanged) await this.deleteUnusedIcon(previousIconKey);
    return ok(this.toOutput(technology));
  }

  async delete(id: string): Promise<Result<null>> {
    const technology = isId(id) ? await this.technologies.delete(id) : undefined;
    if (!technology) return notFound();
    await this.deleteUnusedIcon(technology.iconKey);
    return ok(null);
  }

  private toOutput(technology: Technology): TechnologyOutput {
    return toOutput(technology, this.iconUrl(technology.iconKey));
  }

  /** アイコンの配信 URL。未設定ならデフォルトアイコン */
  private iconUrl(iconKey: string | null): string {
    return iconKey === null ? DEFAULT_ICON_PATH : this.storage.getUrl(iconKey);
  }

  /**
   * どの使用技術からも参照されなくなったアイコンを削除する
   * NOTE: 使用技術の更新・削除はすでに済んでいるため、削除に失敗しても操作自体は成功として扱う (画像が残るだけ)
   */
  private async deleteUnusedIcon(iconKey: string | null): Promise<void> {
    if (iconKey === null) return;
    try {
      if (await this.technologies.existsByIconKey(iconKey)) return;
      await this.storage.delete(iconKey);
    } catch (e) {
      console.warn("使用技術のアイコンの削除に失敗しました", iconKey, e);
    }
  }
}
