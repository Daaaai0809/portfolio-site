import * as schema from "../../../db/schema";
import { drizzle } from "drizzle-orm/d1";

/** D1 binding から Drizzle のクライアントを生成する */
export const createDb = (d1: D1Database) => drizzle(d1, { schema });

export type Database = ReturnType<typeof createDb>;
