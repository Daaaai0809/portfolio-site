import { defineHandler } from "void";

export const GET = defineHandler(async (c) => {
  const result = await c.env.PORTFOLIO_WEB.ping();
  return c.json({ user: c.get("accessUser"), web: result });
});
