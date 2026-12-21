import {
  type AppError,
  appError,
  err,
  type FieldErrors,
  type LinkCards,
  mediaUploadInputSchema,
  ok,
  type Paginated,
  parseInput,
  productInputSchema,
  type Result,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { ILinkCardRepository } from "../../domain/linkCard/linkCardRepository";
import type { ProductContent } from "../../domain/product/product";
import type { IProductRepository } from "../../domain/product/productRepository";
import type { IStorage } from "../../domain/storage/storage";
import type { ProductFormInput, ProductListQuery, ProductMediaInput } from "./input";
import {
  type ProductMediaOutput,
  type ProductOutput,
  type ProductSummaryOutput,
  toOutput,
  toSummaryOutput,
} from "./output";

export interface IProductInteractor {
  /** Product の一覧 (下書きを含む) */
  list(query: ProductListQuery): Promise<Result<Paginated<ProductSummaryOutput>>>;
  get(id: string): Promise<Result<ProductOutput>>;
  /**
   * Product を作成する。公開で作るなら作成日時が投稿日になる
   * サムネイルを選んでいれば先に保存する。新しい技術名は保存と同時に使用技術として登録される
   */
  create(input: ProductFormInput): Promise<Result<ProductOutput>>;
  /**
   * Product を編集する (すべての項目と使用技術を置き換える)
   * サムネイルを選んでいれば差し替え、removeThumbnail なら外す
   */
  update(id: string, input: ProductFormInput): Promise<Result<ProductOutput>>;
  /** Product を物理削除する */
  delete(id: string): Promise<Result<null>>;
  /** 概要のプレビューに表示するリンクカードの OGP */
  linkCards(urls: string[]): Promise<Result<LinkCards>>;
  /** 概要に挿入するメディア (画像・動画) を保存する */
  uploadMedia(input: ProductMediaInput): Promise<Result<ProductMediaOutput>>;
}

/** フォームの「サムネイル」欄の name */
const THUMBNAIL_FIELD = "thumbnail";

/** 保存先が返した、サムネイルについてのエラーをフォームの「サムネイル」欄のエラーにする */
const toThumbnailFieldErrors = (error: AppError, keys: string[]): AppError => {
  if (!error.fieldErrors) return error;
  const fieldErrors: FieldErrors = {};
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const target = keys.includes(key) ? THUMBNAIL_FIELD : key;
    fieldErrors[target] = [...(fieldErrors[target] ?? []), ...messages];
  }
  return appError(error.code, error.message, fieldErrors);
};

/** サムネイル以外の項目を検証する (保存先でも同じスキーマで検証される) */
const parseContent = (input: ProductFormInput): Result<Omit<ProductContent, "thumbnailKey">> => {
  const parsed = parseInput(productInputSchema, {
    title: input.title,
    summary: input.summary,
    status: input.status as ProductContent["status"],
    thumbnailKey: null,
    technologyIds: input.technologyIds,
    newTechnologyNames: input.newTechnologyNames,
  });
  if (!parsed.ok) return parsed;
  const { thumbnailKey: _, ...content } = parsed.data;
  return ok(content);
};

@injectable()
export class ProductInteractor implements IProductInteractor {
  constructor(
    @inject(TOKENS.PRODUCT_REPOSITORY) private readonly products: IProductRepository,
    @inject(TOKENS.LINK_CARD_REPOSITORY) private readonly linkCardRepository: ILinkCardRepository,
    @inject(TOKENS.STORAGE) private readonly storage: IStorage,
  ) {}

  async list(query: ProductListQuery): Promise<Result<Paginated<ProductSummaryOutput>>> {
    const result = await this.products.search(query);
    return result.ok
      ? ok({ ...result.data, items: result.data.items.map(toSummaryOutput) })
      : result;
  }

  async get(id: string): Promise<Result<ProductOutput>> {
    const result = await this.products.findById(id);
    return result.ok ? ok(toOutput(result.data)) : result;
  }

  async create(input: ProductFormInput): Promise<Result<ProductOutput>> {
    // NOTE: 入力の誤りで画像だけが残らないよう、画像を保存する前に検証する
    const content = parseContent(input);
    if (!content.ok) return content;

    const thumbnail = input.thumbnail ? await this.saveThumbnail(input.thumbnail) : ok(null);
    if (!thumbnail.ok) return thumbnail;

    const created = await this.products.create({ ...content.data, thumbnailKey: thumbnail.data });
    if (!created.ok) {
      await this.discardThumbnail(thumbnail.data);
      return err(toThumbnailFieldErrors(created.error, ["thumbnailKey"]));
    }
    return ok(toOutput(created.data));
  }

  async update(id: string, input: ProductFormInput): Promise<Result<ProductOutput>> {
    const content = parseContent(input);
    if (!content.ok) return content;

    const current = await this.products.findById(id);
    if (!current.ok) return current;

    const thumbnail = input.thumbnail ? await this.saveThumbnail(input.thumbnail) : ok(null);
    if (!thumbnail.ok) return thumbnail;

    const product = current.data;
    product.content = {
      ...content.data,
      thumbnailKey: thumbnail.data ?? (input.removeThumbnail ? null : product.thumbnailKey),
    };
    // NOTE: 使われなくなった古いサムネイルは web (AdminService) が削除する
    const updated = await this.products.update(product);
    if (!updated.ok) {
      await this.discardThumbnail(thumbnail.data);
      return err(toThumbnailFieldErrors(updated.error, ["thumbnailKey"]));
    }
    return ok(toOutput(updated.data));
  }

  async delete(id: string): Promise<Result<null>> {
    return this.products.delete(id);
  }

  async linkCards(urls: string[]): Promise<Result<LinkCards>> {
    if (urls.length === 0) return ok({});
    return this.linkCardRepository.findByUrls(urls);
  }

  async uploadMedia(input: ProductMediaInput): Promise<Result<ProductMediaOutput>> {
    // NOTE: 形式・サイズの誤りは保存先を呼ばずに返す (大きなファイルを送らずに済む)。中身の検証は保存先で行う
    const parsed = parseInput(mediaUploadInputSchema, { kind: "products", ...input });
    if (!parsed.ok) {
      await input.data.cancel().catch(() => {});
      return parsed;
    }
    const saved = await this.storage.saveStream({ ...input, kind: "products" });
    return saved.ok ? ok({ url: saved.data.url }) : saved;
  }

  /** サムネイルの画像を保存してキーを返す。エラーはフォームの「サムネイル」欄に出す */
  private async saveThumbnail(
    thumbnail: NonNullable<ProductFormInput["thumbnail"]>,
  ): Promise<Result<string>> {
    const saved = await this.storage.save({ kind: "products", ...thumbnail });
    if (saved.ok) return ok(saved.data.key);
    return err(toThumbnailFieldErrors(saved.error, ["kind", "contentType", "data"]));
  }

  /** 保存したが使われなかったサムネイルを削除する。失敗しても画像が残るだけなので、結果は返さない */
  private async discardThumbnail(key: string | null): Promise<void> {
    if (key === null) return;
    const deleted = await this.storage.delete(key);
    if (!deleted.ok) {
      console.warn("使われなかったサムネイルの削除に失敗しました", key, deleted.error);
    }
  }
}
