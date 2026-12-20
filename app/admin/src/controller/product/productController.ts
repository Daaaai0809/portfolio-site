import type { LinkCards, Paginated, Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  IProductInteractor,
  ProductFormInput,
  ProductMediaOutput,
  ProductOutput,
  ProductSummaryOutput,
} from "../../usecase/product";
import { BaseController } from "../baseController";
import { type MediaUploadRequest, toMediaUploadFile } from "../mediaUpload";
import { mapOk } from "../response";
import { toListQuery } from "./productParams";
import type {
  ProductFormField,
  ProductLinkCardsRequest,
  ProductMediaResponse,
  ProductResponse,
  ProductSummaryResponse,
} from "./schema";

const text = (form: FormData, name: ProductFormField): string => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

const texts = (form: FormData, name: ProductFormField): string[] =>
  form.getAll(name).filter((value): value is string => typeof value === "string");

/** フォーム (multipart/form-data。項目は ProductFormField) を Usecase の入力にする。ファイルが選ばれていなければ thumbnail は null */
const toFormInput = async (form: FormData): Promise<ProductFormInput> => {
  const thumbnail = form.get("thumbnail");
  const hasThumbnail = typeof thumbnail === "object" && thumbnail !== null && thumbnail.size > 0;
  return {
    title: text(form, "title"),
    summary: text(form, "summary"),
    status: text(form, "status"),
    technologyIds: texts(form, "technologyIds"),
    newTechnologyNames: texts(form, "newTechnologyNames"),
    thumbnail: hasThumbnail
      ? { contentType: thumbnail.type, data: await thumbnail.arrayBuffer() }
      : null,
    removeThumbnail: text(form, "removeThumbnail") === "on",
  };
};

const urls = (body: unknown): string[] => {
  const value =
    typeof body === "object" && body !== null
      ? (body as Partial<Record<keyof ProductLinkCardsRequest, unknown>>).urls
      : undefined;
  return Array.isArray(value) ? value.filter((url): url is string => typeof url === "string") : [];
};

/** Usecase の出力を API のレスポンスにする */
const toSummaryResponse = (product: ProductSummaryOutput): ProductSummaryResponse => ({
  id: product.id,
  title: product.title,
  thumbnailKey: product.thumbnailKey,
  thumbnailUrl: product.thumbnailUrl,
  status: product.status,
  publishedAt: product.publishedAt,
  views: product.views,
  technologies: product.technologies.map(({ id, name, iconUrl }) => ({ id, name, iconUrl })),
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
});

const toResponse = (product: ProductOutput): ProductResponse => ({
  ...toSummaryResponse(product),
  summary: product.summary,
});

const toMediaResponse = (media: ProductMediaOutput): ProductMediaResponse => ({ url: media.url });

/** Product の管理画面の入り口。ページ (SSR) と API のルートから呼び出す */
@injectable()
export class ProductController extends BaseController {
  constructor(@inject(TOKENS.PRODUCT_INTERACTOR) private readonly interactor: IProductInteractor) {
    super();
  }

  /** params: 一覧のページの URL クエリ */
  list(params: URLSearchParams): Promise<Result<Paginated<ProductSummaryResponse>>> {
    return this.valid(async () =>
      mapOk(await this.interactor.list(toListQuery(params)), (page) => ({
        ...page,
        items: page.items.map(toSummaryResponse),
      })),
    );
  }

  get(id: string): Promise<Result<ProductResponse>> {
    return this.valid(async () => mapOk(await this.interactor.get(id), toResponse));
  }

  create(form: FormData): Promise<Result<ProductResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.create(await toFormInput(form)), toResponse),
    );
  }

  update(id: string, form: FormData): Promise<Result<ProductResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.update(id, await toFormInput(form)), toResponse),
    );
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid(() => this.interactor.delete(id));
  }

  /** body: ProductLinkCardsRequest */
  linkCards(body: unknown): Promise<Result<LinkCards>> {
    return this.valid(() => this.interactor.linkCards(urls(body)));
  }

  /** 概要に挿入するメディア (画像・動画) をアップロードする */
  uploadMedia(request: MediaUploadRequest): Promise<Result<ProductMediaResponse>> {
    return this.valid(async () => {
      const file = await toMediaUploadFile(request);
      if (!file.ok) return file;
      return mapOk(await this.interactor.uploadMedia(file.data), toMediaResponse);
    });
  }
}
