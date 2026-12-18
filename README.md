# portfolio-site

Daaaai0809 のポートフォリオサイト (Blog / Product)。Cloudflare Workers 上で動く monorepo。

## 構成

```
app/
  web/     @portfolio/web    公開サイト (HonoX) + Admin 向け RPC (AdminService)。D1 / R2 を持つ唯一の Worker
  admin/   @portfolio/admin  管理画面 (HonoX)。Cloudflare Zero Trust (Access + GitHub) で保護する
pkg/
  db/       @portfolio/db        Drizzle のスキーマ定義・マイグレーション
  schema/   @portfolio/schema    web / admin で共有する入出力の型・バリデーション (zod)
  markdown/ @portfolio/markdown  Markdown (GFM + 拡張記法) の変換
  ui/       @portfolio/ui        デザイントークン・リセット CSS (vanilla-extract)・UI コンポーネント・Storybook
  void-config/ @portfolio/void-config  Void のアプリに共通の Vite プラグイン・tsconfig
```

```
Browser ──> portfolio-web  (HonoX SSR) ──> D1 (portfolio) / R2 (portfolio-assets)
                 ▲
                 │ Service Binding: PORTFOLIO_WEB -> AdminService (RPC)
                 │
Browser ──> Cloudflare Access (GitHub IdP) ──> portfolio-admin (HonoX)
```

- admin は DB / R2 の binding を持たず、必ず web の `AdminService` (`app/web/app/rpc/admin-service.ts`) を経由して操作する
- admin は Access の JWT (`Cf-Access-Jwt-Assertion`) を検証し、ログインしたのが `ALLOWED_GITHUB_LOGIN` (Daaaai0809) かどうかも確認する
- admin は Access を経由しない経路を作らないため、`workers_dev` / `preview_urls` を無効にしている

## 技術スタック

| 用途            | 技術                                                            |
| --------------- | --------------------------------------------------------------- |
| Runtime / Infra | Cloudflare Workers, D1, R2, Zero Trust (Access)                 |
| FE / BE         | HonoX (Hono, hono/jsx), Vite → Void + React に移行中 (Epic #78) |
| スタイル        | vanilla-extract                                                 |
| ORM             | Drizzle                                                         |
| Package manager | bun (workspaces)                                                |
| Task runner     | wireit                                                          |
| Lint / Format   | oxlint / oxfmt                                                  |
| UI カタログ     | Storybook (react-vite)                                          |

## スタイル・デザイントークン・UI コンポーネント

スタイルはすべて vanilla-extract (`*.css.ts`) で書く。Tailwind CSS は使わない。

- トークンは `pkg/ui/src/styles/vars.css.ts` (契約) と `theme.css.ts` (値) に定義し、`:root` に CSS 変数として出力する
  - ベースカラー `#210033` の明度スケール (`primary[50]`〜`primary[950]`)、セマンティックカラー (`success` / `info` / `caution` / `danger`)、用途ごとの色 (`background` / `foreground` / `border` / `ring` / `link` など)、フォント・文字サイズ・太さ・行の高さ・余白・角丸・影
  - スタイルからは `import { space, vars } from "@portfolio/ui/vars"` で参照する (例: `vars.color.primary[500]` → `var(--color-primary-500)`、`space(4)` → `calc(var(--spacing) * 4)`)
- ダークモード: 用途ごとの色だけがライト / ダークで切り替わる。既定は OS の設定に従い、`<html data-theme="light" | "dark">` で上書きできる。カラースケール・セマンティックカラーはテーマによらず固定
- リセット CSS (`pkg/ui/src/styles/reset.css.ts`) は `@layer reset` に入れているため、レイヤー外のスタイルより常に優先度が低い
- HonoX は Server Component が import した CSS を配信しないため、各アプリの `app/style.ts` (client の input) で `@portfolio/ui/styles`・`@portfolio/markdown/styles`・app 配下の `*.css.ts` をまとめて import し、`_renderer.tsx` の `<Stylesheet entry="/app/style.ts" />` (`@portfolio/ui/stylesheet`) で読み込む (Stylesheet は hono/jsx のため `@portfolio/ui/stylesheet` に分けている。admin を Void に移す #76 で削除する)
- アプリのスタイルは `app/styles/*.css.ts` に置く (`routes/` 配下の `.ts` はルート、`islands/` 配下はアイランドとして扱われるため)
- UI コンポーネントは `pkg/ui/src/components/<名前>/` に置き、`@portfolio/ui/components` から export する (例: `Button`)。バリエーションは vanilla-extract の recipe (`@vanilla-extract/recipes`) で定義する。コンポーネントのスタイル (`*.css.ts`、story 用の `*.stories.css.ts` を除く) は `@portfolio/ui/styles` に含まれるため、アプリ側で追加の設定は不要
- Markdown の「URL だけの行」はリンクカード (`LinkCard`) になる。表示する前に `extractLinkCardUrls` (`@portfolio/markdown`) で URL を取り出し、web のサービス層 `getLinkCards` (admin は `AdminService.getLinkCards`) で OGP を取得して `<Markdown linkCards>` に渡す。OGP は Cache API に保存する (成功: 7 日 / 失敗: 1 時間)
- ブラウザ上の状態を持つコンポーネント (例: `ImageField` のプレビュー) は、アプリでは island (`app/islands/`) から使う。Server Component から直接使うと、初期表示のまま動かない
- コンポーネントは React で書く (props は React の命名に合わせる: `className`・`htmlFor`・`onChange` など)。Storybook は `@storybook/react-vite` で描画する。トークンの一覧は Storybook の `Tokens` で確認する (ツールバーの Theme でライト / ダークを切り替えられる)

## セットアップ

必要なランタイム: Bun 1.4.0 以上 (`packageManager` は `bun@1.4.5`)。Void の CLI を Node.js で動かす場合は Node.js 24.22 以上 / 26.12 以上。

```sh
bun install
```

## Void への移行 (Epic #78)

公開サイト・管理画面を HonoX から [Void](https://void.cloud) に移行している。PoC の結果は #72 (ブランチ `poc/#72-void-migration` の `docs/poc-void-migration.md`)。

- `void` / `@void/react` / `react` などのバージョンは、ルートの `package.json` の `workspaces.catalog` で固定する。アプリでは `"void": "catalog:"` のように指定する (Void はリリースが頻繁で、破壊的な変更を含むため)
- Void の CLI は Bun のランタイムで動かす: `bun --bun void <command>` (例: `bun --bun void prepare`)
- Vite は Node で動かす (`bun --bun vite` だと miniflare に接続できず dev サーバーが起動しない)
- Hono: Void のアプリでは `hono` を直接の依存にせず、Void が依存する Hono を使う (Void の `defineHandler` などの型と揃えるため)。移行が終わったら hono 5 と HonoX を削除する
- `.void/` / `.cloudflare/` / `.void-wrangler.jsonc` は自動生成されるため Git に含めない。`void.lock.json` (Cloudflare のリソース ID などの記録) はコミットする

### `@portfolio/void-config`

Void のアプリでは、vite.config.ts と tsconfig.json で次のように使う。

```ts
// vite.config.ts
import { exportFromWorkerEntry, voidApp } from "@portfolio/void-config/vite";

export default defineConfig({
  plugins: [
    voidApp(),
    // NOTE: web のみ。admin が Service Binding で呼ぶ WorkerEntrypoint を export する
    exportFromWorkerEntry([{ from: "/src/rpc/admin-service.ts", names: ["AdminService"] }]),
    voidPlugin(),
    voidReact(),
  ],
});
```

```jsonc
// tsconfig.json (.void/tsconfig.json は `bun --bun void prepare` か dev / build で生成される)
{
  "extends": ["@portfolio/void-config/tsconfig.json", "./.void/tsconfig.json"],
}
```

- `voidApp()`: bun の isolated install で、island の `react` と `react-dom/server` が別のインスタンスになり SSR で `Invalid hook call` になるのを防ぐ
- `exportFromWorkerEntry()`: Void のネイティブアプリは Worker のエントリ (`.void/entry.ts`) を自動生成し、独自の named export を足す設定がないため、生成されたエントリに export 文を追記する。Void の内部の仕組みに依存するため、Void を更新したらビルド成果物 (`.cloudflare/output/v1/workers/default/bundle/index.js`) に export が残っているかを確認する
- dev サーバーの起動直後は、依存の事前バンドルが終わるまで最初のリクエストが失敗することがある (Vite がリロードすれば直る)

## スクリプト

ルートで実行する。依存するスクリプトは wireit が解決する。

| コマンド                          | 内容                                                                                                                                                                   |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run start`                   | web (http://localhost:5173) / admin (http://localhost:5174) を Vite で起動する。admin の Service Binding 用に web を wrangler dev (http://localhost:8800) でも起動する |
| `bun run start:web`               | web のみを Vite で起動する                                                                                                                                             |
| `bun run start:admin`             | admin を起動する (Service Binding 用の web の wrangler dev と、画像配信用の web の Vite も起動する)                                                                    |
| `bun run storybook`               | pkg/ui の Storybook (http://localhost:6006) を起動する                                                                                                                 |
| `bun run build:storybook`         | pkg/ui の Storybook を静的ビルドする (`pkg/ui/storybook-static`)                                                                                                       |
| `bun run build`                   | web / admin をビルドする                                                                                                                                               |
| `bun run typecheck`               | 全パッケージを型チェックする                                                                                                                                           |
| `bun run test`                    | テストを実行する (bun test)                                                                                                                                            |
| `bun run lint` / `lint:fix`       | oxlint                                                                                                                                                                 |
| `bun run format` / `format:check` | oxfmt                                                                                                                                                                  |
| `bun run db:generate`             | `pkg/db/src/schema` からマイグレーションを生成する                                                                                                                     |
| `bun run db:migrate:local`        | ローカルの D1 にマイグレーションを適用する                                                                                                                             |

ビルド済みの Worker を wrangler dev で動かす場合は `bun run --cwd app/admin preview` (web: 8800 / admin: 8801)。ローカルでアップロードした画像は web の Vite の dev サーバー (`http://localhost:5173/assets`) から配信するため、preview では表示されない。

> bun は wireit が公式に対応するパッケージマネージャーではないため、実行時に `Wireit could not identify the npm user agent` という警告が出るが、動作に問題はない。

## 環境

| 環境                            | Worker                                  | D1                | R2                       |
| ------------------------------- | --------------------------------------- | ----------------- | ------------------------ |
| local                           | portfolio-web / portfolio-admin         | portfolio (local) | portfolio-assets (local) |
| dev (`--env dev`)               | portfolio-web-dev / portfolio-admin-dev | portfolio-dev     | portfolio-assets-dev     |
| production (`--env production`) | portfolio-web / portfolio-admin         | portfolio         | portfolio-assets         |

## デプロイ前に必要な作業

- `wrangler d1 create portfolio-dev` / `wrangler d1 create portfolio` を実行し、`app/web/wrangler.jsonc` の `database_id` を置き換える
- `wrangler r2 bucket create portfolio-assets-dev` / `wrangler r2 bucket create portfolio-assets` を実行する
- R2 バケットにカスタムドメインを設定し、そのベース URL を `app/web/wrangler.jsonc` の `ASSETS_BASE_URL` (env.dev / env.production) に設定する (画像は CDN から配信する。ローカルは web の Vite の dev サーバーの `/assets` から配信する)
- Zero Trust で GitHub を IdP に登録し、admin のドメインに Access Application を作成したうえで、`app/admin/wrangler.jsonc` の `CF_ACCESS_TEAM_DOMAIN` / `CF_ACCESS_AUD` を設定する
- 秘密情報は `wrangler secret put` で登録し、リポジトリには含めない (ローカルでは `.dev.vars` を使う。`.dev.vars` は git 管理外)
