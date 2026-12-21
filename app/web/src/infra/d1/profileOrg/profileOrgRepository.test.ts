import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { ProfileOrg } from "../../../domain/profileOrg/profileOrg";
import { createDb } from "../db";
import { ProfileOrgRepository } from "./profileOrgRepository";

// NOTE: miniflare でローカルの D1 (メモリ上で保存しない) を立ち上げ、実際の SQL で確かめる
const MIGRATIONS_DIR = join(import.meta.dir, "../../../../db/migrations");

let mf: Miniflare;
let db: D1Database;
let repository: ProfileOrgRepository;

beforeAll(async () => {
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default { fetch: () => new Response(null) }",
      compatibilityDate: "2026-12-01",
      d1Databases: ["DB"],
    }),
  );
  db = (await mf.getD1Database("DB")) as unknown as D1Database;
  const migrations = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of migrations) {
    const statements = readFileSync(join(MIGRATIONS_DIR, file), "utf8")
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter(Boolean);
    await db.batch(statements.map((statement) => db.prepare(statement)));
  }
  repository = new ProfileOrgRepository(createDb(db));
}, 30_000);

afterAll(async () => {
  await mf?.dispose();
});

describe("ProfileOrgRepository", () => {
  test("マイグレーションで入れた初期値を返す", async () => {
    const profileOrg = await repository.find();
    expect(profileOrg).toBeInstanceOf(ProfileOrg);
    expect(profileOrg?.currentOrg).toBe("埼玉大学大学院 理工学研究科 数理電子情報専攻 M2");
    expect(profileOrg?.updatedAt).toBeInstanceOf(Date);
  });

  describe("未登録の状態から", () => {
    beforeEach(async () => {
      await db.exec("DELETE FROM admin_profile_org");
    });

    test("未登録なら undefined", async () => {
      expect(await repository.find()).toBeUndefined();
    });

    test("save は未登録なら作成し、登録済みなら置き換える (行は 1 行だけ)", async () => {
      expect((await repository.save("A")).currentOrg).toBe("A");
      expect((await repository.save("B")).currentOrg).toBe("B");
      expect((await repository.find())?.currentOrg).toBe("B");
      const count = await db
        .prepare("SELECT count(*) AS n FROM admin_profile_org")
        .first<{ n: number }>();
      expect(count?.n).toBe(1);
    });

    test("id が 1 以外の行は入れられない", async () => {
      await expect(
        db.prepare("INSERT INTO admin_profile_org (id, current_org) VALUES (2, 'x')").run(),
      ).rejects.toThrow();
    });
  });
});
