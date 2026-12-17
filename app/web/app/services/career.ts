import { careers, type Career as CareerRow } from "@portfolio/db";
import {
  appError,
  careerInputSchema,
  careerReorderInputSchema,
  err,
  generateId,
  isId,
  ok,
  type Id,
  type Result,
} from "@portfolio/schema";
import { asc, eq, sql } from "drizzle-orm";
import type { ServiceContext } from "./context";
import { deleteImage, getImageUrl } from "./image";
import { runService, withInput } from "./result";

export type Career = {
  id: Id;
  /** R2 のオブジェクトキー。未設定は null */
  iconKey: string | null;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
  organization: string;
  department: string | null;
  summary: string | null;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD。null = 現在所属中 */
  endDate: string | null;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

const toCareer = (ctx: ServiceContext, row: CareerRow): Career => ({
  ...row,
  iconUrl: getImageUrl(ctx, row.iconKey),
});

const notFound = () => err(appError("NOT_FOUND", "経歴が見つかりません"));

const findRow = async (ctx: ServiceContext, id: string): Promise<CareerRow | undefined> =>
  isId(id) ? ctx.db.select().from(careers).where(eq(careers.id, id)).get() : undefined;

/** アイコンが R2 にアップロード済みか (AdminService.uploadImage で保存したキーか) 確かめる */
const ensureIconExists = async (
  ctx: ServiceContext,
  iconKey: string | null,
): Promise<Result<null>> => {
  if (iconKey === null || (await ctx.bucket.head(iconKey))) return ok(null);
  return err(
    appError("VALIDATION_ERROR", "アイコンの画像が見つかりません", {
      iconKey: ["アイコンの画像をアップロードし直してください"],
    }),
  );
};

/**
 * 使われなくなったアイコンを R2 から削除する。ほかの経歴がまだ同じキーを参照していれば残す
 * NOTE: DB の更新はすでに済んでいるため、削除に失敗しても操作自体は成功として扱う (画像が R2 に残るだけ)
 */
const deleteUnusedIcon = async (ctx: ServiceContext, iconKey: string | null) => {
  if (iconKey === null) return;
  const referenced = await ctx.db
    .select({ id: careers.id })
    .from(careers)
    .where(eq(careers.iconKey, iconKey))
    .get();
  if (referenced) return;
  const deleted = await deleteImage(ctx, iconKey);
  if (!deleted.ok) console.warn("経歴のアイコンの削除に失敗しました", iconKey, deleted.error);
};

/** 経歴の一覧 (表示順)。公開サイト (Home) と admin の一覧で使う */
export const listCareers = (ctx: ServiceContext): Promise<Result<Career[]>> =>
  runService(async () => {
    const rows = await ctx.db
      .select()
      .from(careers)
      .orderBy(asc(careers.sortOrder), asc(careers.id))
      .all();
    return ok(rows.map((row) => toCareer(ctx, row)));
  });

/** 経歴の詳細 */
export const getCareer = (ctx: ServiceContext, id: string): Promise<Result<Career>> =>
  runService(async () => {
    const row = await findRow(ctx, id);
    return row ? ok(toCareer(ctx, row)) : notFound();
  });

/**
 * 経歴を作成する。表示順は末尾にする
 * アイコンは先に AdminService.uploadImage (種別 careers) で保存し、そのキーを iconKey に渡す
 */
export const createCareer = (ctx: ServiceContext, input: unknown): Promise<Result<Career>> =>
  withInput(careerInputSchema, input, async (values) => {
    const icon = await ensureIconExists(ctx, values.iconKey);
    if (!icon.ok) return icon;

    const row = await ctx.db
      .insert(careers)
      .values({
        ...values,
        id: generateId(),
        sortOrder: sql`(select coalesce(max(${careers.sortOrder}), -1) + 1 from ${careers})`,
      })
      .returning()
      .get();
    return ok(toCareer(ctx, row));
  });

/**
 * 経歴を編集する (すべての項目を置き換える)
 * アイコンを差し替え・削除したときは、DB を更新したあとで古い画像を R2 から削除する
 */
export const updateCareer = (
  ctx: ServiceContext,
  id: string,
  input: unknown,
): Promise<Result<Career>> =>
  withInput(careerInputSchema, input, async (values) => {
    const current = await findRow(ctx, id);
    if (!current) return notFound();
    if (values.iconKey !== current.iconKey) {
      const icon = await ensureIconExists(ctx, values.iconKey);
      if (!icon.ok) return icon;
    }

    const row = await ctx.db
      .update(careers)
      .set(values)
      .where(eq(careers.id, current.id))
      .returning()
      .get();
    if (!row) return notFound();
    if (current.iconKey !== row.iconKey) await deleteUnusedIcon(ctx, current.iconKey);
    return ok(toCareer(ctx, row));
  });

/** 経歴を物理削除する。アイコンも R2 から削除する */
export const deleteCareer = (ctx: ServiceContext, id: string): Promise<Result<null>> =>
  runService(async () => {
    if (!isId(id)) return notFound();
    const row = await ctx.db.delete(careers).where(eq(careers.id, id)).returning().get();
    if (!row) return notFound();
    await deleteUnusedIcon(ctx, row.iconKey);
    return ok(null);
  });

/** 渡した ID の集合が、いまの経歴の ID の集合と一致するか */
const hasSameIds = async (ctx: ServiceContext, ids: string[]): Promise<boolean> => {
  const existing = await ctx.db.select({ id: careers.id }).from(careers).all();
  const existingIds = new Set(existing.map((row) => row.id));
  return ids.length === existingIds.size && ids.every((id) => existingIds.has(id));
};

/**
 * 経歴を並べ替える。表示順に並べたすべての経歴の ID を受け取り、sort_order を 0 から振り直す
 * 一覧を開いたあとに経歴が追加・削除されていたら (ID の集合が一致しなければ) CONFLICT を返す
 */
export const reorderCareers = (ctx: ServiceContext, ids: unknown): Promise<Result<Career[]>> =>
  withInput(careerReorderInputSchema, ids, async (orderedIds) => {
    const conflict = () =>
      err(
        appError("CONFLICT", "経歴の一覧が更新されています。再読み込みしてから並べ替えてください"),
      );
    if (!(await hasSameIds(ctx, orderedIds))) return conflict();
    const [first, ...rest] = orderedIds.map((careerId, index) =>
      ctx.db.update(careers).set({ sortOrder: index }).where(eq(careers.id, careerId)),
    );
    if (!first) return ok([]);

    // NOTE: D1 の batch は 1 つのトランザクションとして実行される (途中で失敗したらすべて取り消される)
    // 確認から batch までの間に経歴が追加・削除されていたら、先頭の文で sort_order に NULL を入れて
    // NOT NULL 制約で失敗させ、表示順を何も変えずに取り消す
    const idsJson = JSON.stringify(orderedIds);
    const guard = ctx.db
      .update(careers)
      .set({ sortOrder: sql`null` })
      .where(
        sql`(select count(*) from ${careers}) <> ${orderedIds.length}
          or (select count(*) from ${careers} where ${careers.id} in (select value from json_each(${idsJson}))) <> ${orderedIds.length}`,
      );
    try {
      await ctx.db.batch([guard, first, ...rest]);
    } catch (e) {
      if (!(await hasSameIds(ctx, orderedIds))) return conflict();
      throw e;
    }
    return listCareers(ctx);
  });
