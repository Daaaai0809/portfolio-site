import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";
import type { WebBindings } from "../bindings";
import { DEFAULT_IMAGE_PATH } from "../lib/image-url";
import {
  createCareer,
  deleteCareer,
  getCareer,
  listCareers,
  reorderCareers,
  updateCareer,
} from "./career";
import { createServiceContext, type ServiceContext } from "./context";

// NOTE: wrangler の getPlatformProxy でローカルの D1 / R2 (保存しない) を立ち上げ、実際の SQL で確かめる
const MIGRATIONS_DIR = join(import.meta.dir, "../../../../pkg/db/migrations");

let proxy: Awaited<ReturnType<typeof getPlatformProxy<WebBindings>>>;
let ctx: ServiceContext;

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const iconKey = (n: number) => `careers/0193b2c4-0000-7000-8000-${String(n).padStart(12, "0")}.png`;
const putIcon = (key: string) => ctx.bucket.put(key, PNG);
const hasIcon = async (key: string) => (await ctx.bucket.head(key)) !== null;

const input = (overrides: Record<string, unknown> = {}) => ({
  organization: "組織",
  startDate: "2020-04-01",
  ...overrides,
});

const created = async (overrides: Record<string, unknown> = {}) => {
  const result = await createCareer(ctx, input(overrides));
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.data;
};

beforeAll(async () => {
  proxy = await getPlatformProxy<WebBindings>({
    configPath: join(import.meta.dir, "../../wrangler.jsonc"),
    persist: false,
  });
  const migrations = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of migrations) {
    const statements = readFileSync(join(MIGRATIONS_DIR, file), "utf8")
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter(Boolean);
    await proxy.env.DB.batch(statements.map((statement) => proxy.env.DB.prepare(statement)));
  }
  ctx = createServiceContext({ ...proxy.env, ASSETS_BASE_URL: "https://cdn.example.com" }, "admin");
}, 30_000);

afterAll(async () => {
  await proxy?.dispose();
});

beforeEach(async () => {
  await proxy.env.DB.exec("DELETE FROM careers");
});

describe("createCareer", () => {
  test("末尾の表示順を付け、空の任意項目は null にする", async () => {
    const first = await created({ department: "  ", summary: "", endDate: "" });
    const second = await created({ organization: "  次の組織  " });

    expect(first).toMatchObject({
      sortOrder: 0,
      department: null,
      summary: null,
      endDate: null,
      iconKey: null,
      iconUrl: DEFAULT_IMAGE_PATH,
    });
    expect(second).toMatchObject({ sortOrder: 1, organization: "次の組織" });
    expect(first.createdAt).toBeInstanceOf(Date);
  });

  test("組織名・開始日が無い、終了日が開始日より前ならフィールドごとのエラーを返す", async () => {
    const result = await createCareer(ctx, {
      organization: " ",
      startDate: "2020-04-01",
      endDate: "2020-03-31",
    });
    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        fieldErrors: {
          organization: ["組織名を入力してください"],
        },
      },
    });

    const range = await createCareer(ctx, input({ endDate: "2020-03-31" }));
    expect(range).toMatchObject({
      ok: false,
      error: { fieldErrors: { endDate: ["終了日は開始日以降の日付にしてください"] } },
    });

    const missing = await createCareer(ctx, { organization: "組織" });
    expect(missing).toMatchObject({
      ok: false,
      error: { fieldErrors: { startDate: [expect.any(String)] } },
    });
  });

  test("開始日と同じ終了日は受け付ける", async () => {
    expect((await createCareer(ctx, input({ endDate: "2020-04-01" }))).ok).toBe(true);
  });

  test("アップロード済みのアイコンは配信 URL を返し、R2 に無いキーは拒否する", async () => {
    await putIcon(iconKey(1));
    const career = await created({ iconKey: iconKey(1) });
    expect(career.iconUrl).toBe(`https://cdn.example.com/${iconKey(1)}`);

    const missing = await createCareer(ctx, input({ iconKey: iconKey(2) }));
    expect(missing).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR", fieldErrors: { iconKey: [expect.any(String)] } },
    });
  });
});

describe("listCareers / getCareer", () => {
  test("表示順に並べて返す", async () => {
    const a = await created({ organization: "A" });
    const b = await created({ organization: "B" });
    const list = await listCareers(ctx);
    expect(list.ok && list.data.map((career) => career.id)).toEqual([a.id, b.id]);
  });

  test("存在しない・形式が正しくない ID は NOT_FOUND", async () => {
    const career = await created();
    expect(await getCareer(ctx, career.id)).toMatchObject({ ok: true, data: { id: career.id } });
    for (const id of ["0193b2c4-0000-7000-8000-000000000000", "not-an-id"]) {
      expect(await getCareer(ctx, id)).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    }
  });
});

describe("updateCareer", () => {
  test("すべての項目を置き換え、表示順は変えない", async () => {
    await created();
    const career = await created({ department: "部署", summary: "概要" });
    const result = await updateCareer(ctx, career.id, {
      organization: "新しい組織",
      startDate: "2021-01-01",
      endDate: "2022-12-31",
    });
    expect(result).toMatchObject({
      ok: true,
      data: {
        organization: "新しい組織",
        department: null,
        summary: null,
        endDate: "2022-12-31",
        sortOrder: 1,
      },
    });
  });

  test("アイコンを差し替え・削除したら古い画像を R2 から削除する", async () => {
    await putIcon(iconKey(1));
    await putIcon(iconKey(2));
    const career = await created({ iconKey: iconKey(1) });

    expect((await updateCareer(ctx, career.id, input({ iconKey: iconKey(2) }))).ok).toBe(true);
    expect(await hasIcon(iconKey(1))).toBe(false);
    expect(await hasIcon(iconKey(2))).toBe(true);

    expect((await updateCareer(ctx, career.id, input({ iconKey: null }))).ok).toBe(true);
    expect(await hasIcon(iconKey(2))).toBe(false);
  });

  test("アイコンを変えなければ画像は残す", async () => {
    await putIcon(iconKey(1));
    const career = await created({ iconKey: iconKey(1) });
    expect((await updateCareer(ctx, career.id, input({ iconKey: iconKey(1) }))).ok).toBe(true);
    expect(await hasIcon(iconKey(1))).toBe(true);
  });

  test("存在しない経歴は NOT_FOUND", async () => {
    const result = await updateCareer(ctx, "0193b2c4-0000-7000-8000-000000000000", input());
    expect(result).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
  });
});

describe("deleteCareer", () => {
  test("物理削除し、アイコンも R2 から削除する", async () => {
    await putIcon(iconKey(1));
    const career = await created({ iconKey: iconKey(1) });
    expect(await deleteCareer(ctx, career.id)).toEqual({ ok: true, data: null });
    expect(await getCareer(ctx, career.id)).toMatchObject({ ok: false });
    expect(await hasIcon(iconKey(1))).toBe(false);
    expect(await deleteCareer(ctx, career.id)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});

describe("アイコンの共有", () => {
  test("ほかの経歴がまだ参照しているアイコンは削除しない", async () => {
    await putIcon(iconKey(1));
    const a = await created({ iconKey: iconKey(1) });
    const b = await created({ iconKey: iconKey(1) });

    expect((await updateCareer(ctx, a.id, input({ iconKey: null }))).ok).toBe(true);
    expect(await hasIcon(iconKey(1))).toBe(true);

    expect((await deleteCareer(ctx, b.id)).ok).toBe(true);
    expect(await hasIcon(iconKey(1))).toBe(false);
  });
});

describe("reorderCareers", () => {
  test("渡した順に sort_order を振り直す", async () => {
    const [a, b, c] = [await created(), await created(), await created()];
    const result = await reorderCareers(ctx, [c.id, a.id, b.id]);
    expect(result.ok && result.data.map((career) => [career.id, career.sortOrder])).toEqual([
      [c.id, 0],
      [a.id, 1],
      [b.id, 2],
    ]);
  });

  test("ID の集合が一致しなければ CONFLICT、重複は VALIDATION_ERROR", async () => {
    const [a, b] = [await created(), await created()];
    expect(await reorderCareers(ctx, [a.id])).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
    expect(await reorderCareers(ctx, [a.id, "0193b2c4-0000-7000-8000-000000000000"])).toMatchObject(
      { ok: false, error: { code: "CONFLICT" } },
    );
    expect(await reorderCareers(ctx, [a.id, a.id])).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR" },
    });
    // NOTE: 失敗したときは表示順を変えない
    const list = await listCareers(ctx);
    expect(list.ok && list.data.map((career) => career.id)).toEqual([a.id, b.id]);
  });

  test("確認のあとに経歴が追加・削除されたら CONFLICT を返し、表示順を変えない", async () => {
    const [a, b, c] = [await created(), await created(), await created()];
    // NOTE: ID の確認と batch の間に、別のリクエストが C を削除して D を作成した状況を再現する
    let d: Awaited<ReturnType<typeof created>> | undefined;
    const racing: ServiceContext = {
      ...ctx,
      db: Object.assign(Object.create(ctx.db), {
        batch: async (queries: Parameters<ServiceContext["db"]["batch"]>[0]) => {
          await deleteCareer(ctx, c.id);
          d = await created();
          return ctx.db.batch(queries);
        },
      }),
    };

    expect(await reorderCareers(racing, [c.id, b.id, a.id])).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
    const list = await listCareers(ctx);
    expect(list.ok && list.data.map((career) => [career.id, career.sortOrder])).toEqual([
      [a.id, 0],
      [b.id, 1],
      [d?.id, 2],
    ]);
  });

  test("経歴が無ければ空の配列で成功する", async () => {
    expect(await reorderCareers(ctx, [])).toEqual({ ok: true, data: [] });
  });
});
