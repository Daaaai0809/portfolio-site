import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import type { WebBindings } from "../../../bindings";
import type { CareerController } from "../../../controller/career/careerController";
import { createContainer } from "../../../di/container";
import { TOKENS } from "../../../di/tokens";
import { Career, type CareerContent } from "../../../domain/career/career";
import { createDb } from "../../../lib/db";
import { CareerRepository } from "./careerRepository";

// NOTE: miniflare でローカルの D1 / R2 (メモリ上で保存しない) を立ち上げ、実際の SQL で確かめる
//       (Void の構成では wrangler の設定ファイルがないため、getPlatformProxy ではなく miniflare を直接使う)
const MIGRATIONS_DIR = join(import.meta.dir, "../../../../db/migrations");

let mf: Miniflare;
let env: Pick<WebBindings, "DB" | "BUCKET">;
let repository: CareerRepository;

const content = (overrides: Partial<CareerContent> = {}): CareerContent => ({
  iconKey: null,
  organization: "組織",
  department: null,
  summary: null,
  startDate: "2020-04-01",
  endDate: null,
  ...overrides,
});
let seq = 0;
const newId = () => `0193b2c4-0000-7000-8000-${String(++seq).padStart(12, "0")}`;

beforeAll(async () => {
  // NOTE: 変換した設定は dev registry を使わないため、起動中の dev サーバーなどとはつながらない
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default { fetch: () => new Response(null) }",
      compatibilityDate: "2026-12-01",
      d1Databases: ["DB"],
      r2Buckets: ["BUCKET"],
    }),
  );
  env = {
    DB: (await mf.getD1Database("DB")) as unknown as D1Database,
    BUCKET: (await mf.getR2Bucket("BUCKET")) as unknown as R2Bucket,
  };
  const migrations = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of migrations) {
    const statements = readFileSync(join(MIGRATIONS_DIR, file), "utf8")
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter(Boolean);
    await env.DB.batch(statements.map((statement) => env.DB.prepare(statement)));
  }
  repository = new CareerRepository(createDb(env.DB));
}, 30_000);

afterAll(async () => {
  await mf?.dispose();
});

beforeEach(async () => {
  await env.DB.exec("DELETE FROM careers");
});

describe("CareerRepository", () => {
  test("append は末尾の表示順を付け、findAll は表示順に返す", async () => {
    const a = await repository.append(newId(), content({ organization: "A" }));
    const b = await repository.append(newId(), content({ organization: "B" }));
    expect([a.sortOrder, b.sortOrder]).toEqual([0, 1]);
    expect(a.createdAt).toBeInstanceOf(Date);
    expect((await repository.findAll()).map((career) => career.id)).toEqual([a.id, b.id]);
  });

  test("update は内容を置き換え、delete は削除した経歴を返す", async () => {
    const career = await repository.append(newId(), content({ summary: "概要" }));
    career.content = content({ organization: "X" });
    const updated = await repository.update(career);
    expect(updated).toBeInstanceOf(Career);
    expect(updated?.content).toEqual(content({ organization: "X" }));
    expect(updated?.sortOrder).toBe(0);
    expect(
      await repository.update(
        new Career({
          ...content(),
          id: newId(),
          sortOrder: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ),
    ).toBeUndefined();
    expect((await repository.delete(career.id))?.id).toBe(career.id);
    expect(await repository.findById(career.id)).toBeUndefined();
    expect(await repository.delete(career.id)).toBeUndefined();
  });

  test("existsByIconKey は参照している経歴があるかを返す", async () => {
    const key = "careers/0193b2c4-0000-7000-8000-000000000001.png";
    expect(await repository.existsByIconKey(key)).toBe(false);
    await repository.append(newId(), content({ iconKey: key }));
    expect(await repository.existsByIconKey(key)).toBe(true);
  });

  describe("reorder", () => {
    test("渡した順に表示順を 0 から振り直す", async () => {
      const [a, b, c] = [
        await repository.append(newId(), content()),
        await repository.append(newId(), content()),
        await repository.append(newId(), content()),
      ];
      expect(await repository.reorder([c.id, a.id, b.id])).toBe(true);
      expect((await repository.findAll()).map((career) => career.id)).toEqual([c.id, a.id, b.id]);
    });

    test("ID の集合が一致しなければ false を返し、表示順を変えない", async () => {
      const a = await repository.append(newId(), content());
      const b = await repository.append(newId(), content());
      expect(await repository.reorder([b.id])).toBe(false);
      expect(await repository.reorder([b.id, newId()])).toBe(false);
      expect((await repository.findAll()).map((career) => career.id)).toEqual([a.id, b.id]);
    });

    test("確認の後に経歴が増減しても、batch の中で検出して表示順を変えない", async () => {
      const [a, b, c] = [
        await repository.append(newId(), content()),
        await repository.append(newId(), content()),
        await repository.append(newId(), content()),
      ];
      // NOTE: batch の直前に、別のリクエストが C を削除して D を作成した状況を再現する
      const db = createDb(env.DB);
      let d: { id: string } | undefined;
      const racing = new CareerRepository(
        Object.assign(Object.create(db), {
          batch: async (queries: Parameters<typeof db.batch>[0]) => {
            await repository.delete(c.id);
            d = await repository.append(newId(), content());
            return db.batch(queries);
          },
        }),
      );

      expect(await racing.reorder([c.id, b.id, a.id])).toBe(false);
      expect((await repository.findAll()).map((career) => [career.id, career.sortOrder])).toEqual([
        [a.id, 0],
        [b.id, 1],
        [d?.id, 2],
      ]);
    });

    test("確認の後にすべての経歴が削除されたら false を返す", async () => {
      const a = await repository.append(newId(), content());
      const b = await repository.append(newId(), content());
      const db = createDb(env.DB);
      const racing = new CareerRepository(
        Object.assign(Object.create(db), {
          batch: async (queries: Parameters<typeof db.batch>[0]) => {
            await repository.delete(a.id);
            await repository.delete(b.id);
            return db.batch(queries);
          },
        }),
      );
      expect(await racing.reorder([b.id, a.id])).toBe(false);
      expect(await repository.findAll()).toEqual([]);
    });

    test("経歴が無ければ空の配列で成功する", async () => {
      expect(await repository.reorder([])).toBe(true);
    });
  });
});

describe("DI コンテナ", () => {
  test("Controller から D1 / R2 まで組み立てて呼び出せる", async () => {
    const controller = createContainer(
      { ...env, ASSETS_BASE_URL: "https://cdn.example.com" },
      "admin",
    ).get<CareerController>(TOKENS.CAREER_CONTROLLER);

    const key = "careers/0193b2c4-0000-7000-8000-000000000001.png";
    await env.BUCKET.put(key, new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
    const created = await controller.create({
      organization: "組織",
      startDate: "2020-04-01",
      iconKey: key,
    });
    expect(created).toMatchObject({
      ok: true,
      data: { iconUrl: `https://cdn.example.com/${key}`, sortOrder: 0 },
    });
    if (!created.ok) return;

    expect(await controller.delete(created.data.id)).toEqual({ ok: true, data: null });
    expect(await env.BUCKET.head(key)).toBeNull();
  });
});
