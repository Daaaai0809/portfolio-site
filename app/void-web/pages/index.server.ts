import { careers } from "@schema";
import { asc } from "drizzle-orm";
import { defineHandler, type InferProps } from "void";
import { db } from "void/db";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const rows = await db.select().from(careers).orderBy(asc(careers.sortOrder));
  // NOTE: R2 の binding が c.env から型付きで取れるか確認する
  const listed = await c.env.BUCKET.list({ limit: 5 });
  return { careers: rows, objects: listed.objects.map((o) => o.key) };
});
