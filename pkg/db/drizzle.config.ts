import { defineConfig } from "drizzle-kit";

// NOTE: マイグレーションファイルの生成のみに使う。適用は wrangler d1 migrations apply で行う (app/web の migrations_dir がこのディレクトリを指す)
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/schema/index.ts",
  out: "./migrations",
});
