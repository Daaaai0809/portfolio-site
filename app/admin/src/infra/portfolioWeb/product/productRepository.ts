import { ok, type Paginated, type ProductListQueryInput, type Result } from "@portfolio/schema";
import type {
  Product as ProductOutput,
  ProductSummary as ProductSummaryOutput,
} from "@portfolio/web/rpc";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import { Product, type ProductContent, type ProductSummary } from "../../../domain/product/product";
import type { IProductRepository } from "../../../domain/product/productRepository";
import { type AdminServiceStub, callAdminService } from "../adminService";

// NOTE: Infra の Input / Output (AdminService の入出力)。Infra の外へは出さず、Domain の型に変換して返す
type ProductSummaryRecord = ProductSummaryOutput;
type ProductRecord = ProductOutput;
type ProductRecordInput = ProductContent;

/** RPC では Date のまま届くが、文字列 (JSON を経由した値) でも受け付ける */
const toDate = (value: Date | string): Date => new Date(value);

const toSummary = (record: ProductSummaryRecord): ProductSummary => ({
  id: record.id,
  title: record.title,
  thumbnailKey: record.thumbnailKey,
  thumbnailUrl: record.thumbnailUrl,
  status: record.status,
  publishedAt: record.publishedAt === null ? null : toDate(record.publishedAt),
  views: record.views,
  technologies: record.technologies.map(({ id, name, iconUrl }) => ({ id, name, iconUrl })),
  createdAt: toDate(record.createdAt),
  updatedAt: toDate(record.updatedAt),
});

const toProduct = (record: ProductRecord): Product =>
  new Product({
    ...toSummary(record),
    technologies: record.technologies.map(({ id, name, iconUrl }) => ({ id, name, iconUrl })),
    summary: record.summary,
  });

const toRecordInput = (content: ProductContent): ProductRecordInput => ({
  title: content.title,
  summary: content.summary,
  thumbnailKey: content.thumbnailKey,
  status: content.status,
  technologyIds: content.technologyIds,
  newTechnologyNames: content.newTechnologyNames,
});

const mapResult = <T, U>(result: Result<T>, fn: (data: T) => U): Result<U> =>
  result.ok ? ok(fn(result.data)) : result;

/** web Worker の AdminService (RPC) を通して保存する Product */
@injectable()
export class ProductRepository implements IProductRepository {
  constructor(@inject(TOKENS.PORTFOLIO_WEB) private readonly web: AdminServiceStub) {}

  async search(query: ProductListQueryInput): Promise<Result<Paginated<ProductSummary>>> {
    const result = await callAdminService(() => this.web.listProducts(query));
    return mapResult(result, (page) => ({ ...page, items: page.items.map(toSummary) }));
  }

  async findById(id: string): Promise<Result<Product>> {
    return mapResult(await callAdminService(() => this.web.getProduct(id)), toProduct);
  }

  async create(content: ProductContent): Promise<Result<Product>> {
    return mapResult(
      await callAdminService(() => this.web.createProduct(toRecordInput(content))),
      toProduct,
    );
  }

  async update(product: Product): Promise<Result<Product>> {
    return mapResult(
      await callAdminService(() =>
        this.web.updateProduct(product.id, toRecordInput(product.content)),
      ),
      toProduct,
    );
  }

  async delete(id: string): Promise<Result<null>> {
    return callAdminService(() => this.web.deleteProduct(id));
  }
}
