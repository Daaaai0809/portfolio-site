import { careers } from "../../../../db/schema";
import { asc, eq, sql } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import { Career, type CareerContent } from "../../../domain/career/career";
import type { ICareerRepository } from "../../../domain/career/careerRepository";
import type { Database } from "../../../lib/db";

// NOTE: Infra の Input / Output (D1 の行の型)。Infra の外へは出さず、Domain の型に変換して返す
type CareerRecord = typeof careers.$inferSelect;
type CareerRecordInput = typeof careers.$inferInsert;

const toCareer = (record: CareerRecord): Career =>
  new Career({
    id: record.id,
    iconKey: record.iconKey,
    organization: record.organization,
    department: record.department,
    summary: record.summary,
    startDate: record.startDate,
    endDate: record.endDate,
    sortOrder: record.sortOrder,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });

const toRecordInput = (content: CareerContent): Omit<CareerRecordInput, "id" | "sortOrder"> => ({
  iconKey: content.iconKey,
  organization: content.organization,
  department: content.department,
  summary: content.summary,
  startDate: content.startDate,
  endDate: content.endDate,
});

/** D1 の careers テーブル */
@injectable()
export class CareerRepository implements ICareerRepository {
  constructor(@inject(TOKENS.DATABASE) private readonly db: Database) {}

  async findAll(): Promise<Career[]> {
    const records = await this.db
      .select()
      .from(careers)
      .orderBy(asc(careers.sortOrder), asc(careers.id))
      .all();
    return records.map(toCareer);
  }

  async findById(id: string): Promise<Career | undefined> {
    const record = await this.db.select().from(careers).where(eq(careers.id, id)).get();
    return record && toCareer(record);
  }

  async append(id: string, content: CareerContent): Promise<Career> {
    const record = await this.db
      .insert(careers)
      .values({
        ...toRecordInput(content),
        id,
        // NOTE: 末尾の表示順は INSERT の中で求める (別のクエリで求めると、その間の追加と重なる)
        sortOrder: sql`(select coalesce(max(${careers.sortOrder}), -1) + 1 from ${careers})`,
      })
      .returning()
      .get();
    return toCareer(record);
  }

  async update(career: Career): Promise<Career | undefined> {
    const record = await this.db
      .update(careers)
      .set(toRecordInput(career.content))
      .where(eq(careers.id, career.id))
      .returning()
      .get();
    return record && toCareer(record);
  }

  async delete(id: string): Promise<Career | undefined> {
    const record = await this.db.delete(careers).where(eq(careers.id, id)).returning().get();
    return record && toCareer(record);
  }

  async existsByIconKey(iconKey: string): Promise<boolean> {
    const record = await this.db
      .select({ id: careers.id })
      .from(careers)
      .where(eq(careers.iconKey, iconKey))
      .get();
    return record !== undefined;
  }

  async reorder(ids: string[]): Promise<boolean> {
    const [first, ...rest] = ids.map((id, index) =>
      this.db
        .update(careers)
        .set({ sortOrder: index })
        .where(eq(careers.id, id))
        .returning({ id: careers.id }),
    );
    if (!first) return (await this.findAll()).length === 0;

    // NOTE: D1 の batch は 1 つのトランザクションとして実行される (途中で失敗したらすべて取り消される)
    // ID の集合がいまの経歴と一致しなければ、先頭の文で sort_order に NULL を入れて NOT NULL 制約で失敗させ、
    // 表示順を何も変えずに取り消す
    const idsJson = JSON.stringify(ids);
    const guard = this.db
      .update(careers)
      .set({ sortOrder: sql`null` })
      .where(
        sql`(select count(*) from ${careers}) <> ${ids.length}
          or (select count(*) from ${careers} where ${careers.id} in (select value from json_each(${idsJson}))) <> ${ids.length}`,
      );
    try {
      const [, ...updated] = await this.db.batch([guard, first, ...rest]);
      // NOTE: 経歴が 1 件も無いと先頭の文は 0 行の更新になり失敗しない。そのときは並べ替えの更新も 0 行になるため、
      // 更新できなかった ID があれば (何も変わっていないので) 食い違いとして扱う
      return updated.every((rows) => rows.length === 1);
    } catch (e) {
      if (!(await this.hasSameIds(ids))) return false;
      throw e;
    }
  }

  private async hasSameIds(ids: string[]): Promise<boolean> {
    const records = await this.db.select({ id: careers.id }).from(careers).all();
    const existing = new Set(records.map((record) => record.id));
    return ids.length === existing.size && ids.every((id) => existing.has(id));
  }
}
