import { ok, type Result } from "@portfolio/schema";
import { sql } from "drizzle-orm";
import type { ServiceContext } from "./context";
import { runService } from "./result";

export type HealthStatus = {
  message: "pong";
  /** D1 へのクエリが成功したか */
  db: boolean;
  /** 応答した日時 (ISO 8601) */
  at: string;
};

/** 疎通確認。D1 に `select 1` を投げて応答する */
export const checkHealth = (ctx: ServiceContext): Promise<Result<HealthStatus>> =>
  runService(async () => {
    await ctx.db.run(sql`select 1`);
    return ok({ message: "pong", db: true, at: new Date().toISOString() });
  });
