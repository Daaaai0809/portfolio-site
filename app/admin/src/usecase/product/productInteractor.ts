import {
  type AppError,
  appError,
  err,
  type FieldErrors,
  generateId,
  type LinkCards,
  MAX_PRODUCT_THUMBNAILS,
  mediaUploadInputSchema,
  ok,
  type Paginated,
  parseInput,
  PRODUCT_THUMBNAILS_CHANGED,
  productInputSchema,
  type Result,
  TOO_MANY_PRODUCT_THUMBNAILS,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { ILinkCardRepository } from "../../domain/linkCard/linkCardRepository";
import type { ProductContent, ProductThumbnail } from "../../domain/product/product";
import type { IProductRepository } from "../../domain/product/productRepository";
import type { IStorage } from "../../domain/storage/storage";
import type {
  ProductFormInput,
  ProductListQuery,
  ProductMediaInput,
  ProductThumbnailInput,
} from "./input";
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
   * サムネイルは渡した順に並べ替え、新しく選んだ画像を加える。登録済みのものは外せない (deleteThumbnail で削除する)
   */
  update(id: string, input: ProductFormInput): Promise<Result<ProductOutput>>;
  /** Product を物理削除する */
  delete(id: string): Promise<Result<null>>;
  /** 登録済みのサムネイルを 1 枚削除する (ほかの項目の保存を待たず、すぐに画像も削除する) */
  deleteThumbnail(id: string, thumbnailId: string): Promise<Result<null>>;
  /** 概要のプレビューに表示するリンクカードの OGP */
  linkCards(urls: string[]): Promise<Result<LinkCards>>;
  /** 概要に挿入するメディア (画像・動画) を保存する */
  uploadMedia(input: ProductMediaInput): Promise<Result<ProductMediaOutput>>;
}

/** フォームの「サムネイル」欄の name */
const THUMBNAIL_FIELD = "thumbnails";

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

/** 画像の保存のエラーを、何枚目の画像かが分かる「サムネイル」欄のエラーにする */
const toThumbnailUploadError = (error: AppError, index: number): AppError => {
  const { fieldErrors, ...rest } = toThumbnailFieldErrors(error, [
    "productId",
    "contentType",
    "data",
  ]);
  const messages = fieldErrors?.[THUMBNAIL_FIELD];
  if (!messages) return error;
  return appError(rest.code, rest.message, {
    [THUMBNAIL_FIELD]: messages.map((message) => `${index + 1} 枚目: ${message}`),
  });
};

const thumbnailError = (message: string) =>
  err(appError("VALIDATION_ERROR", message, { [THUMBNAIL_FIELD]: [message] }));

/** サムネイル以外の項目を検証する (保存先でも同じスキーマで検証される) */
const parseContent = (input: ProductFormInput): Result<Omit<ProductContent, "thumbnailKeys">> => {
  const parsed = parseInput(productInputSchema, {
    title: input.title,
    summary: input.summary,
    status: input.status as ProductContent["status"],
    thumbnailKeys: [],
    technologyIds: input.technologyIds,
    newTechnologyNames: input.newTechnologyNames,
  });
  if (!parsed.ok) return parsed;
  const { thumbnailKeys: _, ...content } = parsed.data;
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

    // NOTE: サムネイルのキーに Product の ID が入るため、画像を保存する前に ID を決める
    const id = generateId();
    const thumbnails = await this.saveThumbnails(id, input.thumbnails, []);
    if (!thumbnails.ok) return thumbnails;

    const { keys, added } = thumbnails.data;
    const created = await this.products.create(id, { ...content.data, thumbnailKeys: keys });
    if (!created.ok) {
      await this.discardThumbnails(added);
      return err(toThumbnailFieldErrors(created.error, ["thumbnailKeys"]));
    }
    return ok(toOutput(created.data));
  }

  async update(id: string, input: ProductFormInput): Promise<Result<ProductOutput>> {
    const content = parseContent(input);
    if (!content.ok) return content;

    const current = await this.products.findById(id);
    if (!current.ok) return current;

    const product = current.data;
    const thumbnails = await this.saveThumbnails(id, input.thumbnails, product.thumbnails);
    if (!thumbnails.ok) return thumbnails;

    const { keys, added } = thumbnails.data;
    product.content = { ...content.data, thumbnailKeys: keys };
    const updated = await this.products.update(product);
    if (!updated.ok) {
      await this.discardThumbnails(added);
      return err(toThumbnailFieldErrors(updated.error, ["thumbnailKeys"]));
    }
    return ok(toOutput(updated.data));
  }

  async delete(id: string): Promise<Result<null>> {
    return this.products.delete(id);
  }

  async deleteThumbnail(id: string, thumbnailId: string): Promise<Result<null>> {
    return this.products.deleteThumbnail(id, thumbnailId);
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

  /**
   * 新しく選んだサムネイルの画像を保存し、表示順に並べたキー (keys) と、そのうち新しく保存したもの (added) を返す
   * エラーはフォームの「サムネイル」欄に出す。途中で失敗したら、それまでに保存した画像は削除する
   */
  private async saveThumbnails(
    productId: string,
    inputs: ProductThumbnailInput[],
    registered: readonly ProductThumbnail[],
  ): Promise<Result<{ keys: string[]; added: string[] }>> {
    if (inputs.length > MAX_PRODUCT_THUMBNAILS) return thumbnailError(TOO_MANY_PRODUCT_THUMBNAILS);
    // NOTE: 編集中に別の画面で追加・削除されていると、保存で意図せず画像が消えるため、登録済みのものが揃っているか確かめる
    //       (この後の画像の保存中に変わった場合は、products.update がエラーを返す)
    const ids = new Set(inputs.flatMap((input) => ("id" in input ? [input.id] : [])));
    if (ids.size !== registered.length || registered.some(({ id }) => !ids.has(id))) {
      return thumbnailError(PRODUCT_THUMBNAILS_CHANGED);
    }

    const keys: string[] = [];
    const added: string[] = [];
    for (const [index, input] of inputs.entries()) {
      if ("id" in input) {
        const thumbnail = registered.find(({ id }) => id === input.id);
        if (thumbnail && !keys.includes(thumbnail.key)) keys.push(thumbnail.key);
        continue;
      }
      const saved = await this.products.saveThumbnail(productId, input);
      if (!saved.ok) {
        await this.discardThumbnails(added);
        return err(toThumbnailUploadError(saved.error, index));
      }
      keys.push(saved.data.key);
      added.push(saved.data.key);
    }
    return ok({ keys, added });
  }

  /** 保存したが使われなかったサムネイルを削除する。失敗しても画像が残るだけなので、結果は返さない */
  private async discardThumbnails(keys: string[]): Promise<void> {
    for (const key of keys) {
      const deleted = await this.storage.delete(key);
      if (!deleted.ok) {
        console.warn("使われなかったサムネイルの削除に失敗しました", key, deleted.error);
      }
    }
  }
}
