import { ADMIN_PROFILE_ORG_ID, adminProfileOrg } from "../../../../db/schema";
import { eq } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import { ProfileOrg } from "../../../domain/profileOrg/profileOrg";
import type { IProfileOrgRepository } from "../../../domain/profileOrg/profileOrgRepository";
import type { Database } from "../db";

// NOTE: Infra の Output (D1 の行の型)。Infra の外へは出さず、Domain の型に変換して返す
type ProfileOrgRecord = typeof adminProfileOrg.$inferSelect;

const toProfileOrg = (record: ProfileOrgRecord): ProfileOrg =>
  new ProfileOrg({ currentOrg: record.currentOrg, updatedAt: record.updatedAt });

/** D1 の admin_profile_org テーブル (行は常に 1 行だけ) */
@injectable()
export class ProfileOrgRepository implements IProfileOrgRepository {
  constructor(@inject(TOKENS.DATABASE) private readonly db: Database) {}

  async find(): Promise<ProfileOrg | undefined> {
    const record = await this.db
      .select()
      .from(adminProfileOrg)
      .where(eq(adminProfileOrg.id, ADMIN_PROFILE_ORG_ID))
      .get();
    return record && toProfileOrg(record);
  }

  async save(currentOrg: string): Promise<ProfileOrg> {
    // NOTE: 行がなければ作り、あれば置き換える (確認と保存を 1 つの文で行う)
    const record = await this.db
      .insert(adminProfileOrg)
      .values({ id: ADMIN_PROFILE_ORG_ID, currentOrg })
      .onConflictDoUpdate({
        target: adminProfileOrg.id,
        set: { currentOrg, updatedAt: new Date() },
      })
      .returning()
      .get();
    return toProfileOrg(record);
  }
}
