import { careers } from "@schema";
import { defineHandler } from "void";
import { db } from "void/db";

// NOTE: PoC 用。dev サーバーでだけ有効 (.dev 接尾辞) なシード
export const POST = defineHandler(async (c) => {
  const id = crypto.randomUUID();
  await db.insert(careers).values({
    id,
    organization: "PoC 株式会社",
    startDate: "2024-04-01",
    sortOrder: 0,
  });
  await c.env.BUCKET.put(`poc/${id}.txt`, "hello from void");
  return c.json({ id });
});
