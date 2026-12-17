import { defineHandler } from "void";

export const GET = defineHandler(async (c) => {
  const row = await c.env.DB.prepare("select 1 as ok").first();
  return c.json({ ok: row?.ok === 1 });
});
