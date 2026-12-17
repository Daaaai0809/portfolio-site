import {
  appError,
  careerInputSchema,
  careerReorderInputSchema,
  err,
  generateId,
  isId,
  ok,
  parseInput,
  type CareerInput,
  type CareerReorderInput,
  type Result,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { Career as CareerEntity } from "../../domain/career/career";
import type { ICareerRepository } from "../../domain/career/careerRepository";
import type { IStorage } from "../../domain/storage/storage";
import { DEFAULT_IMAGE_PATH } from "../../lib/image-url";

// ---- Input / Output (Controller から参照する) ----

/** 経歴の作成・編集の入力。編集はすべての項目を置き換える */
export type CareerContentInput = CareerInput;
/** 並べ替えの入力。表示順に並べたすべての経歴の ID */
export type CareerReorderIdsInput = CareerReorderInput;

/** 経歴の出力 (RPC で返せるプレーンなオブジェクト) */
export type CareerOutput = {
  id: string;
  /** アイコンの画像のキー。未設定は null */
  iconKey: string | null;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
  organization: string;
  department: string | null;
  summary: string | null;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD。null = 現在所属中 */
  endDate: string | null;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

export interface ICareerInteractor {
  /** 経歴の一覧 (表示順)。公開サイト (Home) と admin の一覧で使う */
  list(): Promise<Result<CareerOutput[]>>;
  get(id: string): Promise<Result<CareerOutput>>;
  /**
   * 経歴を作成する。表示順は末尾にする
   * アイコンは先に画像のアップロード (種別 careers) で保存し、そのキーを iconKey に渡す
   */
  create(input: CareerContentInput): Promise<Result<CareerOutput>>;
  /** 経歴を編集する。アイコンを差し替え・削除したら、使われなくなった古い画像を削除する */
  update(id: string, input: CareerContentInput): Promise<Result<CareerOutput>>;
  /** 経歴を物理削除する。使われなくなったアイコンも削除する */
  delete(id: string): Promise<Result<null>>;
  /**
   * 経歴を並べ替える。表示順に並べたすべての経歴の ID を受け取る
   * 一覧を開いたあとに経歴が追加・削除されていたら CONFLICT を返す
   */
  reorder(ids: CareerReorderIdsInput): Promise<Result<CareerOutput[]>>;
}

const notFound = () => err(appError("NOT_FOUND", "経歴が見つかりません"));
const conflict = () =>
  err(appError("CONFLICT", "経歴の一覧が更新されています。再読み込みしてから並べ替えてください"));
const iconNotFound = () =>
  err(
    appError("VALIDATION_ERROR", "アイコンの画像が見つかりません", {
      iconKey: ["アイコンの画像をアップロードし直してください"],
    }),
  );

@injectable()
export class CareerInteractor implements ICareerInteractor {
  constructor(
    @inject(TOKENS.CAREER_REPOSITORY) private readonly careers: ICareerRepository,
    @inject(TOKENS.STORAGE) private readonly storage: IStorage,
  ) {}

  async list(): Promise<Result<CareerOutput[]>> {
    const careers = await this.careers.findAll();
    return ok(careers.map((career) => this.toOutput(career)));
  }

  async get(id: string): Promise<Result<CareerOutput>> {
    const career = isId(id) ? await this.careers.findById(id) : undefined;
    return career ? ok(this.toOutput(career)) : notFound();
  }

  async create(input: CareerContentInput): Promise<Result<CareerOutput>> {
    const parsed = parseInput(careerInputSchema, input);
    if (!parsed.ok) return parsed;
    const content = parsed.data;
    if (content.iconKey !== null && !(await this.storage.exists(content.iconKey))) {
      return iconNotFound();
    }

    const career = await this.careers.append(generateId(), content);
    return ok(this.toOutput(career));
  }

  async update(id: string, input: CareerContentInput): Promise<Result<CareerOutput>> {
    const parsed = parseInput(careerInputSchema, input);
    if (!parsed.ok) return parsed;
    const content = parsed.data;

    const current = isId(id) ? await this.careers.findById(id) : undefined;
    if (!current) return notFound();
    const previousIconKey = current.iconKey;
    const iconChanged = content.iconKey !== previousIconKey;
    if (iconChanged && content.iconKey !== null && !(await this.storage.exists(content.iconKey))) {
      return iconNotFound();
    }

    current.content = content;
    const career = await this.careers.update(current);
    if (!career) return notFound();
    if (iconChanged) await this.deleteUnusedIcon(previousIconKey);
    return ok(this.toOutput(career));
  }

  async delete(id: string): Promise<Result<null>> {
    const career = isId(id) ? await this.careers.delete(id) : undefined;
    if (!career) return notFound();
    await this.deleteUnusedIcon(career.iconKey);
    return ok(null);
  }

  async reorder(ids: CareerReorderIdsInput): Promise<Result<CareerOutput[]>> {
    const parsed = parseInput(careerReorderInputSchema, ids);
    if (!parsed.ok) return parsed;
    if (!(await this.careers.reorder(parsed.data))) return conflict();
    return this.list();
  }

  private toOutput(career: CareerEntity): CareerOutput {
    return {
      id: career.id,
      iconKey: career.iconKey,
      iconUrl: this.iconUrl(career.iconKey),
      organization: career.organization,
      department: career.department,
      summary: career.summary,
      startDate: career.startDate,
      endDate: career.endDate,
      sortOrder: career.sortOrder,
      createdAt: career.createdAt,
      updatedAt: career.updatedAt,
    };
  }

  /** アイコンの配信 URL。未設定ならデフォルトアイコン */
  private iconUrl(iconKey: string | null): string {
    return iconKey === null ? DEFAULT_IMAGE_PATH : this.storage.getUrl(iconKey);
  }

  /**
   * どの経歴からも参照されなくなったアイコンを削除する
   * NOTE: 経歴の更新・削除はすでに済んでいるため、削除に失敗しても操作自体は成功として扱う (画像が残るだけ)
   */
  private async deleteUnusedIcon(iconKey: string | null): Promise<void> {
    if (iconKey === null) return;
    try {
      if (await this.careers.existsByIconKey(iconKey)) return;
      await this.storage.delete(iconKey);
    } catch (e) {
      console.warn("経歴のアイコンの削除に失敗しました", iconKey, e);
    }
  }
}
