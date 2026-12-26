import { sql } from "void/db";
import { inject, injectable } from "inversify";
import { blogs, products } from "../../../../db/schema";
import { TOKENS } from "../../../di/tokens";
import type { IMediaReferenceRepository } from "../../../domain/media/mediaReferenceRepository";
import type { Database } from "../db";

/** D1 の blogs.body・products.summary からのメディアの参照 */
@injectable()
export class MediaReferenceRepository implements IMediaReferenceRepository {
  constructor(@inject(TOKENS.DATABASE) private readonly db: Database) {}

  async findReferencedKeys(keys: string[]): Promise<string[]> {
    if (keys.length === 0) return [];
    const rows = await this.db.all<{ key: string }>(sql`
      select media.value as key
      from json_each(${JSON.stringify(keys)}) as media
      where exists (select 1 from ${blogs} where instr(${blogs.body}, media.value) > 0)
        or exists (select 1 from ${products} where instr(${products.summary}, media.value) > 0)
    `);
    return rows.map(({ key }) => key);
  }
}
