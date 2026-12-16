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
  ui/       @portfolio/ui        デザイントークン (Tailwind v4 の @theme)・UI コンポーネント・Storybook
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

| 用途            | 技術                                            |
| --------------- | ----------------------------------------------- |
| Runtime / Infra | Cloudflare Workers, D1, R2, Zero Trust (Access) |
| FE / BE         | HonoX (Hono, hono/jsx), Vite, Tailwind CSS      |
| ORM             | Drizzle                                         |
| Package manager | bun (workspaces)                                |
| Task runner     | wireit                                          |
| Lint / Format   | oxlint / oxfmt                                  |
| UI カタログ     | Storybook (html-vite + hono/jsx/dom)            |

## デザイントークン・UI コンポーネント

- トークンは `pkg/ui/src/styles/theme.css` に Tailwind v4 の `@theme` で定義する。ベースカラー `#210033` の明度スケール (`primary-50`〜`primary-950`)、セマンティックカラー (`success` / `info` / `caution` / `danger`)、用途ごとの色 (`background` / `foreground` / `border` / `ring` など)、フォント・余白・角丸・影
- web / admin は `style.css` で `@import "@portfolio/ui/styles.css"` を読み込む。pkg/ui のコンポーネントが使うクラスもアプリの CSS に生成される
- ダークモード: 用途ごとの色 (`background` / `foreground` / `link` など) は `light-dark()` でライト / ダークの値を持つ。既定は OS の設定に従い、`<html data-theme="light" | "dark">` で上書きできる。Tailwind の `dark:` バリアントも同じ条件で効く。カラースケール・セマンティックカラーはテーマによらず固定
- vanilla-extract からは `import { vars } from "@portfolio/ui/vars"` で同じトークンを参照する (例: `vars.color.primary[500]` → `var(--color-primary-500)`)。値は `theme.css` にだけ定義し、`@theme static` で全トークンを CSS 変数として出力している
- コンポーネントは hono/jsx で書き、Storybook (`@storybook/html-vite`) では `renderJsx` (`pkg/ui/src/render.ts`) で hono/jsx/dom を使って描画する。トークンの一覧は Storybook の `Tokens` で確認する

## セットアップ

```sh
bun install
```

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
