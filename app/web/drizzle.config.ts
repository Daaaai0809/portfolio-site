import { defineConfig } from "drizzle-kit";

// NOTE: マイグレーションファイルの生成のみに使う。適用は void deploy / void db migrate で行う
export default defineConfig({
  dialect: "sqlite",
  schema: "./db/schema.ts",
  out: "./db/migrations",
});
