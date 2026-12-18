import type { WebBindings } from "../bindings";
import { createDb, type Database } from "../lib/db";

/**
 * サービスの利用者
 * - public: 公開サイト (SSR)。公開済みのみを扱い、閲覧数を加算する
 * - admin: AdminService (RPC)。下書きを含めて扱い、閲覧数は加算しない
 */
export type Audience = "public" | "admin";

/** サービス層の各関数が受け取る依存 */
export type ServiceContext = {
  db: Database;
  bucket: R2Bucket;
  /** R2 のカスタムドメイン (CDN) のベース URL */
  assetsBaseUrl: string;
  audience: Audience;
};

export const createServiceContext = (env: WebBindings, audience: Audience): ServiceContext => ({
  db: createDb(env.DB),
  bucket: env.BUCKET,
  assetsBaseUrl: env.ASSETS_BASE_URL,
  audience,
});

/** 下書きを含めて取得するか (admin のみ) */
export const includesDrafts = (ctx: ServiceContext): boolean => ctx.audience === "admin";

/** 閲覧数を加算するか (public のみ) */
export const countsViews = (ctx: ServiceContext): boolean => ctx.audience === "public";
