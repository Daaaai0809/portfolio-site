import {
  products,
  productTechnologies,
  productThumbnails,
  technologies,
} from "../../../../db/schema";
import { and, asc, count, desc, eq, inArray, type SQL, sql } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import {
  type NewProduct,
  Product,
  type ProductTechnology,
  type TechnologyToRegister,
  ThumbnailsChangedError,
  UnknownTechnologyError,
} from "../../../domain/product/product";
import type {
  IProductRepository,
  ProductFilter,
  ProductSearchCondition,
  ProductSearchResult,
} from "../../../domain/product/productRepository";
import type { ProductThumbnail } from "../../../domain/product/thumbnail";
import type { Database } from "../db";

// NOTE: Infra の Input / Output (D1 の行の型)。Infra の外へは出さず、Domain の型に変換して返す
type ProductRecord = typeof products.$inferSelect;

/** Product に紐づく、ほかのテーブルの値 */
type ProductRelations = {
  thumbnails: ProductThumbnail[];
  technologies: ProductTechnology[];
};

const toProduct = (record: ProductRecord, relations: ProductRelations): Product =>
  new Product({
    id: record.id,
    title: record.title,
    summary: record.summary,
    thumbnails: relations.thumbnails,
    status: record.status,
    publishedAt: record.publishedAt,
    views: record.views,
    technologies: relations.technologies,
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

/** D1 のエラー (drizzle は cause に包む) を辿り、メッセージが一致するか調べる */
const hasErrorMessage = (e: unknown, pattern: RegExp): boolean => {
  for (let error = e; error instanceof Error; error = error.cause) {
    if (pattern.test(error.message)) return true;
  }
  return false;
};
const FOREIGN_KEY_VIOLATION = /FOREIGN KEY constraint failed/;
/** update で、登録済みのサムネイルが変わっていたときに起こす違反 */
const TITLE_NOT_NULL_VIOLATION = /NOT NULL constraint failed: products\.title/;

/** D1 の products テーブル (サムネイルは product_thumbnails、使用技術は product_technologies・technologies) */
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
    return {
      products: await this.withRelations(records),
      total: total?.total ?? 0,
    };
  }

  async findById(id: string, filter: ProductFilter = {}): Promise<Product | undefined> {
    const record = await this.db
      .select()
      .from(products)
      .where(and(eq(products.id, id), ...filterConditions(filter)))
      .get();
    return this.toEntity(record);
  }

  async incrementViews(id: string, filter: ProductFilter = {}): Promise<Product | undefined> {
    const record = await this.db
      .update(products)
      // NOTE: updated_at は $onUpdate で更新日時になるため、閲覧数だけを変えるときは今の値のままにする
      .set({ views: sql`${products.views} + 1`, updatedAt: sql`${products.updatedAt}` })
      .where(and(eq(products.id, id), ...filterConditions(filter)))
      .returning()
      .get();
    return this.toEntity(record);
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
        status: product.status,
        publishedAt: product.publishedAt,
      })
      .returning();
    // NOTE: D1 の batch は 1 つのトランザクションとして実行される (使用技術の登録・紐づけに失敗したら Product の作成も取り消される)
    const [records] = await this.batchWithRelations(
      insert,
      id,
      product.thumbnails,
      product.technologyIds,
      technologiesToRegister,
      false,
    );
    const record = records[0];
    if (!record) throw new Error("Product を作成できませんでした");
    const [created] = await this.withRelations([record]);
    if (!created) throw new Error("Product を作成できませんでした");
    return created;
  }

  async update(
    product: Product,
    technologiesToRegister: TechnologyToRegister[],
    registeredThumbnailKeys: string[],
  ): Promise<Product | undefined> {
    // NOTE: 確認してから保存するまでの間に変更されうるため、同じトランザクションの中で比べる
    //       D1 の batch は途中の結果で中断できないため、異なれば title を null にして NOT NULL の違反を起こし、batch 全体を取り消す
    const thumbnailsUnchanged = sql`(
      select count(*) = ${registeredThumbnailKeys.length}
        and count(*) = count(case when ${productThumbnails.imageKey} in (
          select value from json_each(${JSON.stringify(registeredThumbnailKeys)})
        ) then 1 end)
      from ${productThumbnails} where ${productThumbnails.productId} = ${product.id}
    )`;
    const update = this.db
      .update(products)
      .set({
        title: sql`case when ${thumbnailsUnchanged} then ${product.title} end`,
        summary: product.summary,
        status: product.status,
        publishedAt: product.publishedAt,
      })
      .where(eq(products.id, product.id))
      .returning();
    const [records] = await this.batchWithRelations(
      update,
      product.id,
      product.thumbnails,
      product.technologyIds,
      technologiesToRegister,
      true,
    );
    const record = records[0];
    return this.toEntity(record);
  }

  async delete(id: string): Promise<Product | undefined> {
    const product = await this.findById(id);
    if (!product) return undefined;
    // NOTE: product_thumbnails・product_technologies の行は外部キーの ON DELETE CASCADE で消える (使用技術は残る)
    const record = await this.db.delete(products).where(eq(products.id, id)).returning().get();
    return record && product;
  }

  async deleteThumbnail(
    productId: string,
    thumbnailId: string,
  ): Promise<ProductThumbnail | undefined> {
    return this.db
      .delete(productThumbnails)
      .where(and(eq(productThumbnails.id, thumbnailId), eq(productThumbnails.productId, productId)))
      .returning({ id: productThumbnails.id, key: productThumbnails.imageKey })
      .get();
  }

  /**
   * Product の保存・サムネイルの置き換え・使用技術の登録・紐づけの付け替えを 1 つの batch (トランザクション) で行う
   * - 新しい技術名は、同じ名前の使用技術が無いときだけ登録し、名前で紐付ける
   * - サムネイルは渡したものだけを残し、渡した順を表示順にする (登録済みのものは行を残したまま表示順だけを変える)
   * - 存在しない使用技術の ID を指定すると外部キーの制約で batch 全体が取り消されるため、UnknownTechnologyError にする
   */
  private async batchWithRelations<T extends Parameters<Database["batch"]>[0][number]>(
    save: T,
    productId: string,
    thumbnails: ProductThumbnail[],
    technologyIds: string[],
    technologiesToRegister: TechnologyToRegister[],
    replace: boolean,
  ) {
    // NOTE: Product が無いときは登録・紐づけをしない (存在しない Product への紐づけを外部キーの違反にしないため。
    //       外部キーの違反は、存在しない使用技術の ID を指定したときだけ起こる)
    const productExists = sql`exists (select 1 from ${products} where ${products.id} = ${productId})`;
    const thumbnailsJson = JSON.stringify(thumbnails);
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
    const removeThumbnails = this.db
      .delete(productThumbnails)
      .where(
        and(
          eq(productThumbnails.productId, productId),
          sql`${productThumbnails.imageKey} not in (select json_extract(value, '$.key') from json_each(${thumbnailsJson}))`,
        ),
      );
    const saveThumbnails = this.db
      .insert(productThumbnails)
      .select(
        this.db
          .select({
            id: sql<string>`json_extract(value, '$.id')`.as("id"),
            productId: sql<string>`${productId}`.as("product_id"),
            imageKey: sql<string>`json_extract(value, '$.key')`.as("image_key"),
            // NOTE: json_each の key は配列の添字
            sortOrder: sql<number>`key`.as("sort_order"),
            createdAt: sql<Date>`unixepoch()`.as("created_at"),
          })
          .from(sql`json_each(${thumbnailsJson})`)
          .where(productExists),
      )
      .onConflictDoUpdate({
        target: productThumbnails.imageKey,
        set: { sortOrder: sql`excluded.sort_order` },
      });
    const unlink = this.db
      .delete(productTechnologies)
      .where(eq(productTechnologies.productId, productId));
    try {
      return replace
        ? await this.db.batch([
            save,
            removeThumbnails,
            saveThumbnails,
            unlink,
            register,
            linkByIds,
            linkByNames,
          ])
        : await this.db.batch([save, saveThumbnails, register, linkByIds, linkByNames]);
    } catch (e) {
      if (hasErrorMessage(e, FOREIGN_KEY_VIOLATION)) throw new UnknownTechnologyError();
      if (hasErrorMessage(e, TITLE_NOT_NULL_VIOLATION)) throw new ThumbnailsChangedError();
      throw e;
    }
  }

  /** 行にサムネイルと使用技術を付けて Product にする (並びは変えない) */
  private async withRelations(records: ProductRecord[]): Promise<Product[]> {
    const ids = records.map((record) => record.id);
    const [thumbnailsByProduct, technologiesByProduct] = await Promise.all([
      this.findThumbnails(ids),
      this.findTechnologies(ids),
    ]);
    return records.map((record) =>
      toProduct(record, {
        thumbnails: thumbnailsByProduct.get(record.id) ?? [],
        technologies: technologiesByProduct.get(record.id) ?? [],
      }),
    );
  }

  private async toEntity(record: ProductRecord | undefined): Promise<Product | undefined> {
    return record && (await this.withRelations([record]))[0];
  }

  /** Product ごとのサムネイル (表示順) */
  private async findThumbnails(productIds: string[]): Promise<Map<string, ProductThumbnail[]>> {
    const thumbnailsByProduct = new Map<string, ProductThumbnail[]>();
    if (productIds.length === 0) return thumbnailsByProduct;
    const rows = await this.db
      .select({
        productId: productThumbnails.productId,
        id: productThumbnails.id,
        key: productThumbnails.imageKey,
      })
      .from(productThumbnails)
      .where(inArray(productThumbnails.productId, productIds))
      .orderBy(asc(productThumbnails.sortOrder), asc(productThumbnails.id))
      .all();
    for (const { productId, ...thumbnail } of rows) {
      thumbnailsByProduct.set(productId, [
        ...(thumbnailsByProduct.get(productId) ?? []),
        thumbnail,
      ]);
    }
    return thumbnailsByProduct;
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
