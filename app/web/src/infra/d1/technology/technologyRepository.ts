import { products, productTechnologies, technologies } from "../../../../db/schema";
import { and, asc, count, eq, type SQL } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import {
  DuplicateTechnologyNameError,
  Technology,
  type TechnologyContent,
  type TechnologyWithProductCount,
} from "../../../domain/technology/technology";
import type {
  ITechnologyRepository,
  ProductCountScope,
} from "../../../domain/technology/technologyRepository";
import type { Database } from "../db";

// NOTE: Infra の Input / Output (D1 の行の型)。Infra の外へは出さず、Domain の型に変換して返す
type TechnologyRecord = typeof technologies.$inferSelect;

const toTechnology = (record: TechnologyRecord): Technology =>
  new Technology({
    id: record.id,
    name: record.name,
    iconKey: record.iconKey,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });

/** 数える Product の条件 (products を JOIN する条件に足す) */
const productScope = ({ includeDrafts }: ProductCountScope): SQL | undefined =>
  includeDrafts ? undefined : eq(products.status, "published");

/** D1 のエラー (drizzle は cause に包む) を辿り、technologies.name の一意制約の違反か調べる */
const isDuplicateName = (e: unknown): boolean => {
  for (let error = e; error instanceof Error; error = error.cause) {
    if (/UNIQUE constraint failed: technologies\.name/.test(error.message)) return true;
  }
  return false;
};

/** D1 の technologies テーブル (Product の件数は product_technologies・products から数える) */
@injectable()
export class TechnologyRepository implements ITechnologyRepository {
  constructor(@inject(TOKENS.DATABASE) private readonly db: Database) {}

  async findAllWithProductCount(scope: ProductCountScope): Promise<TechnologyWithProductCount[]> {
    const rows = await this.db
      .select({ technology: technologies, productCount: count(products.id) })
      .from(technologies)
      .leftJoin(productTechnologies, eq(productTechnologies.technologyId, technologies.id))
      .leftJoin(products, and(eq(products.id, productTechnologies.productId), productScope(scope)))
      .groupBy(technologies.id)
      .orderBy(asc(technologies.name), asc(technologies.id))
      .all();
    return rows.map((row) => ({
      technology: toTechnology(row.technology),
      productCount: row.productCount,
    }));
  }

  async findById(id: string): Promise<Technology | undefined> {
    const record = await this.db.select().from(technologies).where(eq(technologies.id, id)).get();
    return record && toTechnology(record);
  }

  async countProducts(id: string, scope: ProductCountScope): Promise<number> {
    const row = await this.db
      .select({ productCount: count() })
      .from(productTechnologies)
      .innerJoin(products, eq(products.id, productTechnologies.productId))
      .where(and(eq(productTechnologies.technologyId, id), productScope(scope)))
      .get();
    return row?.productCount ?? 0;
  }

  async create(id: string, content: TechnologyContent): Promise<Technology> {
    try {
      const record = await this.db
        .insert(technologies)
        .values({ id, name: content.name, iconKey: content.iconKey })
        .returning()
        .get();
      return toTechnology(record);
    } catch (e) {
      if (isDuplicateName(e)) throw new DuplicateTechnologyNameError(content.name);
      throw e;
    }
  }

  async update(technology: Technology): Promise<Technology | undefined> {
    try {
      const record = await this.db
        .update(technologies)
        .set({ name: technology.name, iconKey: technology.iconKey })
        .where(eq(technologies.id, technology.id))
        .returning()
        .get();
      return record && toTechnology(record);
    } catch (e) {
      if (isDuplicateName(e)) throw new DuplicateTechnologyNameError(technology.name);
      throw e;
    }
  }

  async delete(id: string): Promise<Technology | undefined> {
    // NOTE: product_technologies の行は外部キーの ON DELETE CASCADE で消える (D1 は外部キーの制約が常に有効)
    const record = await this.db
      .delete(technologies)
      .where(eq(technologies.id, id))
      .returning()
      .get();
    return record && toTechnology(record);
  }

  async existsByIconKey(iconKey: string): Promise<boolean> {
    const record = await this.db
      .select({ id: technologies.id })
      .from(technologies)
      .where(eq(technologies.iconKey, iconKey))
      .get();
    return record !== undefined;
  }
}
