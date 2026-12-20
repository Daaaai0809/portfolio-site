import { products, productTechnologies, technologies } from "../../../../db/schema";
import { and, asc, count, desc, eq, inArray, type SQL, sql } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import {
  type NewProduct,
  Product,
  type ProductTechnology,
  type TechnologyToRegister,
  UnknownTechnologyError,
} from "../../../domain/product/product";
import type {
  IProductRepository,
  ProductFilter,
  ProductSearchCondition,
  ProductSearchResult,
} from "../../../domain/product/productRepository";
import type { Database } from "../db";

// NOTE: Infra の Input / Output (D1 の行の型)。Infra の外へは出さず、Domain の型に変換して返す
type ProductRecord = typeof products.$inferSelect;

const toProduct = (record: ProductRecord, technologiesOfProduct: ProductTechnology[]): Product =>
  new Product({
    id: record.id,
    title: record.title,
    summary: record.summary,
    thumbnailKey: record.thumbnailKey,
    status: record.status,
    publishedAt: record.publishedAt,
    views: record.views,
    technologies: technologiesOfProduct,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });

const SORT_COLUMNS = {
  publishedAt: products.publishedAt,
  updatedAt: products.updatedAt,
  views: products.views,
} as const;

/** LIKE の特殊文字 (% _ \) をエスケープする (ESCAPE '\' と組で使う) */
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, (c) => `\\${c}`);

const filterConditions = ({ status }: ProductFilter): SQL[] =>
  status ? [eq(products.status, status)] : [];

/** D1 のエラー (drizzle は cause に包む) を辿り、外部キーの制約の違反か調べる */
const isForeignKeyViolation = (e: unknown): boolean => {
  for (let error = e; error instanceof Error; error = error.cause) {
    if (/FOREIGN KEY constraint failed/.test(error.message)) return true;
  }
  return false;
};

/** D1 の products テーブル (使用技術は product_technologies・technologies) */
@injectable()
export class ProductRepository implements IProductRepository {
  constructor(@inject(TOKENS.DATABASE) private readonly db: Database) {}

  async search(condition: ProductSearchCondition): Promise<ProductSearchResult> {
    const { keyword, technologyIds, sort, order, offset, limit } = condition;
    const conditions = filterConditions(condition);
    if (keyword) {
      conditions.push(sql`${products.title} like ${`%${escapeLike(keyword)}%`} escape '\\'`);
    }
    if (technologyIds.length > 0) {
      // NOTE: 指定した使用技術をすべて使う Product (AND)。(product_id, technology_id) は主キーのため、件数が指定の数と一致すればすべて使う
      const productsWithAllTechnologies = this.db
        .select({ productId: productTechnologies.productId })
        .from(productTechnologies)
        .where(inArray(productTechnologies.technologyId, technologyIds))
        .groupBy(productTechnologies.productId)
        .having(sql`count(*) = ${technologyIds.length}`);
      conditions.push(inArray(products.id, productsWithAllTechnologies));
    }
    const where = and(...conditions);

    const direction = order === "asc" ? asc : desc;
    const [records, [total]] = await Promise.all([
      this.db
        .select()
        .from(products)
        .where(where)
        // NOTE: 投稿日が無い (一度も公開していない) Product は、昇順・降順のどちらでも末尾に置く
        //       同じ値の Product は ID (UUID v7 = 作成順) で並べ、ページをまたいでも順序が揺れないようにする
        .orderBy(
          sql`${products.publishedAt} is null`,
          direction(SORT_COLUMNS[sort]),
          direction(products.id),
        )
        .limit(limit)
        .offset(offset)
        .all(),
      this.db.select({ total: count() }).from(products).where(where).all(),
    ]);
    const technologiesByProduct = await this.findTechnologies(records.map((record) => record.id));
    return {
      products: records.map((record) =>
        toProduct(record, technologiesByProduct.get(record.id) ?? []),
      ),
      total: total?.total ?? 0,
    };
  }

  async findById(id: string, filter: ProductFilter = {}): Promise<Product | undefined> {
    const record = await this.db
      .select()
      .from(products)
      .where(and(eq(products.id, id), ...filterConditions(filter)))
      .get();
    return record && this.withTechnologies(record);
  }

  async incrementViews(id: string, filter: ProductFilter = {}): Promise<Product | undefined> {
    const record = await this.db
      .update(products)
      // NOTE: updated_at は $onUpdate で更新日時になるため、閲覧数だけを変えるときは今の値のままにする
      .set({ views: sql`${products.views} + 1`, updatedAt: sql`${products.updatedAt}` })
      .where(and(eq(products.id, id), ...filterConditions(filter)))
      .returning()
      .get();
    return record && this.withTechnologies(record);
  }

  async create(
    id: string,
    product: NewProduct,
    technologiesToRegister: TechnologyToRegister[],
  ): Promise<Product> {
    const insert = this.db
      .insert(products)
      .values({
        id,
        title: product.title,
        summary: product.summary,
        thumbnailKey: product.thumbnailKey,
        status: product.status,
        publishedAt: product.publishedAt,
      })
      .returning();
    // NOTE: D1 の batch は 1 つのトランザクションとして実行される (使用技術の登録・紐づけに失敗したら Product の作成も取り消される)
    const [records] = await this.batchWithTechnologies(
      insert,
      id,
      product.technologyIds,
      technologiesToRegister,
      false,
    );
    const record = records[0];
    if (!record) throw new Error("Product を作成できませんでした");
    return this.withTechnologies(record);
  }

  async update(
    product: Product,
    technologiesToRegister: TechnologyToRegister[],
  ): Promise<Product | undefined> {
    const update = this.db
      .update(products)
      .set({
        title: product.title,
        summary: product.summary,
        thumbnailKey: product.thumbnailKey,
        status: product.status,
        publishedAt: product.publishedAt,
      })
      .where(eq(products.id, product.id))
      .returning();
    const [records] = await this.batchWithTechnologies(
      update,
      product.id,
      product.technologyIds,
      technologiesToRegister,
      true,
    );
    const record = records[0];
    return record && this.withTechnologies(record);
  }

  async delete(id: string): Promise<Product | undefined> {
    const product = await this.findById(id);
    if (!product) return undefined;
    // NOTE: product_technologies の行は外部キーの ON DELETE CASCADE で消える (使用技術は残る)
    const record = await this.db.delete(products).where(eq(products.id, id)).returning().get();
    return record && product;
  }

  async existsByThumbnailKey(thumbnailKey: string): Promise<boolean> {
    const record = await this.db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.thumbnailKey, thumbnailKey))
      .get();
    return record !== undefined;
  }

  /**
   * Product の保存・使用技術の登録・紐づけの付け替えを 1 つの batch (トランザクション) で行う
   * - 新しい技術名は、同じ名前の使用技術が無いときだけ登録し、名前で紐付ける
   * - 存在しない使用技術の ID を指定すると外部キーの制約で batch 全体が取り消されるため、UnknownTechnologyError にする
   */
  private async batchWithTechnologies<T extends Parameters<Database["batch"]>[0][number]>(
    save: T,
    productId: string,
    technologyIds: string[],
    technologiesToRegister: TechnologyToRegister[],
    replace: boolean,
  ) {
    // NOTE: Product が無いときは登録・紐づけをしない (存在しない Product への紐づけを外部キーの違反にしないため。
    //       外部キーの違反は、存在しない使用技術の ID を指定したときだけ起こる)
    const productExists = sql`exists (select 1 from ${products} where ${products.id} = ${productId})`;
    const registerJson = JSON.stringify(technologiesToRegister);
    const namesJson = JSON.stringify(technologiesToRegister.map((technology) => technology.name));

    // NOTE: INSERT ... SELECT に ON CONFLICT を付けるときは、SQLite の構文の曖昧さを避けるため SELECT に WHERE が必要
    //       drizzle の INSERT ... SELECT はテーブルのすべての列を定義の順に選ぶ必要があるため、既定値の列も書く
    const register = this.db
      .insert(technologies)
      .select(
        this.db
          .select({
            id: sql<string>`json_extract(value, '$.id')`.as("id"),
            name: sql<string>`json_extract(value, '$.name')`.as("name"),
            iconKey: sql<null>`null`.as("icon_key"),
            createdAt: sql<Date>`unixepoch()`.as("created_at"),
            updatedAt: sql<Date>`unixepoch()`.as("updated_at"),
          })
          .from(sql`json_each(${registerJson})`)
          .where(productExists),
      )
      .onConflictDoNothing({ target: technologies.name });
    const linkByIds = this.db.insert(productTechnologies).select(
      this.db
        .select({
          productId: sql<string>`${productId}`.as("product_id"),
          technologyId: sql<string>`value`.as("technology_id"),
        })
        .from(sql`json_each(${JSON.stringify(technologyIds)})`)
        .where(productExists),
    );
    // NOTE: ID でも名前でも指定された使用技術は、紐づけの重複 (主キーの衝突) を無視する
    const linkByNames = this.db
      .insert(productTechnologies)
      .select(
        this.db
          .select({
            productId: sql<string>`${productId}`.as("product_id"),
            technologyId: technologies.id,
          })
          .from(technologies)
          .where(
            and(
              inArray(technologies.name, sql`(select value from json_each(${namesJson}))`),
              productExists,
            ),
          ),
      )
      .onConflictDoNothing();
    const unlink = this.db
      .delete(productTechnologies)
      .where(eq(productTechnologies.productId, productId));
    try {
      return replace
        ? await this.db.batch([save, unlink, register, linkByIds, linkByNames])
        : await this.db.batch([save, register, linkByIds, linkByNames]);
    } catch (e) {
      if (isForeignKeyViolation(e)) throw new UnknownTechnologyError();
      throw e;
    }
  }

  private async withTechnologies(record: ProductRecord): Promise<Product> {
    const technologiesByProduct = await this.findTechnologies([record.id]);
    return toProduct(record, technologiesByProduct.get(record.id) ?? []);
  }

  /** Product ごとの使用技術 (技術名の順) */
  private async findTechnologies(productIds: string[]): Promise<Map<string, ProductTechnology[]>> {
    const technologiesByProduct = new Map<string, ProductTechnology[]>();
    if (productIds.length === 0) return technologiesByProduct;
    const rows = await this.db
      .select({
        productId: productTechnologies.productId,
        id: technologies.id,
        name: technologies.name,
        iconKey: technologies.iconKey,
      })
      .from(productTechnologies)
      .innerJoin(technologies, eq(technologies.id, productTechnologies.technologyId))
      .where(inArray(productTechnologies.productId, productIds))
      .orderBy(asc(technologies.name), asc(technologies.id))
      .all();
    for (const { productId, ...technology } of rows) {
      technologiesByProduct.set(productId, [
        ...(technologiesByProduct.get(productId) ?? []),
        technology,
      ]);
    }
    return technologiesByProduct;
  }
}
