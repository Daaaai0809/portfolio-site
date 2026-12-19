import { defineConfig } from "drizzle-kit";

// NOTE: マイグレーションファイルの生成のみに使う。適用は void deploy / void db migrate で行う (app/web/db/migrations がこのディレクトリへのシンボリックリンク)
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/schema/index.ts",
  out: "./migrations",
});
