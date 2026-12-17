# portfolio-site

Daaaai0809 のポートフォリオサイト (Blog / Product)。Cloudflare Workers 上で動く monorepo。

## 構成

```
app/
  web/     @portfolio/web    公開サイト (HonoX) + Admin 向け RPC (AdminService)。D1 / R2 を持つ唯一の Worker。web 固有のコンポーネントの Storybook
  admin/   @portfolio/admin  管理画面 (HonoX)。Cloudflare Zero Trust (Access + GitHub) で保護する
pkg/
  db/       @portfolio/db        Drizzle のスキーマ定義・マイグレーション
  schema/   @portfolio/schema    web / admin で共有する入出力の型・バリデーション (zod)
  markdown/ @portfolio/markdown  Markdown (GFM + 拡張記法) の変換
  ui/       @portfolio/ui        デザイントークン・リセット CSS (vanilla-extract)・UI コンポーネント・Storybook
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
| FE / BE         | HonoX (Hono, hono/jsx), Vite                    |
| スタイル        | vanilla-extract                                 |
| ORM             | Drizzle                                         |
| Package manager | bun (workspaces)                                |
| Task runner     | wireit                                          |
| Lint / Format   | oxlint / oxfmt                                  |
| UI カタログ     | Storybook (html-vite + hono/jsx/dom)            |

## スタイル・デザイントークン・UI コンポーネント

スタイルはすべて vanilla-extract (`*.css.ts`) で書く。Tailwind CSS は使わない。

- トークンは `pkg/ui/src/styles/vars.css.ts` (契約) と `theme.css.ts` (値) に定義し、`:root` に CSS 変数として出力する
  - ベースカラー `#210033` の明度スケール (`primary[50]`〜`primary[950]`)、セマンティックカラー (`success` / `info` / `caution` / `danger`)、用途ごとの色 (`background` / `foreground` / `border` / `ring` / `link` など)、フォント・文字サイズ・太さ・行の高さ・余白・角丸・影
  - スタイルからは `import { space, vars } from "@portfolio/ui/vars"` で参照する (例: `vars.color.primary[500]` → `var(--color-primary-500)`、`space(4)` → `calc(var(--spacing) * 4)`)
- 文字は Noto Sans JP (Google Fonts)。`font.sans` の先頭に指定し、各アプリの `_renderer.tsx` で `<FontLinks />` (`@portfolio/ui/components`) を読み込む (Storybook は `.storybook/preview-head.html`)。読み込めないときは OS のフォントで表示する
- ダークモード: 用途ごとの色だけがライト / ダークで切り替わる。既定は OS の設定に従い、`<html data-theme="light" | "dark">` で上書きできる。カラースケール・セマンティックカラーはテーマによらず固定
- リセット CSS (`pkg/ui/src/styles/reset.css.ts`) は `@layer reset` に入れているため、レイヤー外のスタイルより常に優先度が低い
- HonoX は Server Component が import した CSS を配信しないため、各アプリの `app/style.ts` (client の input) で `@portfolio/ui/styles`・`@portfolio/markdown/styles`・app 配下の `*.css.ts` をまとめて import し、`_renderer.tsx` の `<Stylesheet entry="/app/style.ts" />` (`@portfolio/ui/components`) で読み込む
- アプリのスタイルは `app/styles/*.css.ts` に置く (`routes/` 配下の `.ts` はルート、`islands/` 配下はアイランドとして扱われるため)
- UI コンポーネントは `pkg/ui/src/components/<名前>/` に置き、`@portfolio/ui/components` から export する (例: `Button`)。バリエーションは vanilla-extract の recipe (`@vanilla-extract/recipes`) で定義する。コンポーネントのスタイル (`*.css.ts`、story 用の `*.stories.css.ts` を除く) は `@portfolio/ui/styles` に含まれるため、アプリ側で追加の設定は不要
- Markdown の「URL だけの行」はリンクカード (`LinkCard`) になる。表示する前に `extractLinkCardUrls` (`@portfolio/markdown`) で URL を取り出し、web のサービス層 `getLinkCards` (admin は `AdminService.getLinkCards`) で OGP を取得して `<Markdown linkCards>` に渡す。OGP は Cache API に保存する (成功: 7 日 / 失敗: 1 時間)
- web / admin の片方だけで使うコンポーネント (例: web の Home の `CareerTimeline`) は、そのアプリの `app/components/<名前>/` に置く (HonoX が特別に扱う `routes/`・`islands/` は避ける)。スタイル (`*.css.ts`) は `app/style.ts` の glob で読み込まれる (story 用の `*.stories.css.ts` は除く)。トークンは `@portfolio/ui/vars`、共通のコンポーネントは `@portfolio/ui/components` から使う。story はそのアプリの Storybook (`app/web/.storybook`、`bun run storybook:web`) で確認する。Storybook はアプリの `vite.config.ts` (HonoX・Workers のビルド) を読み込まず、`.storybook/vite.config.ts` を使う
- ブラウザ上の状態を持つコンポーネント (例: `ImageField` のプレビュー) は、アプリでは island (`app/islands/`) から使う。Server Component から直接使うと、初期表示のまま動かない
- コンポーネントは hono/jsx で書き、Storybook (`@storybook/html-vite`) では `renderJsx` (`pkg/ui/src/render.ts`) で hono/jsx/dom を使って描画する。トークンの一覧は Storybook の `Tokens` で確認する (ツールバーの Theme でライト / ダークを切り替えられる)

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
| `bun run storybook:web`           | app/web の Storybook (http://localhost:6007) を起動する                                                                                                                |
| `bun run build:storybook:web`     | app/web の Storybook を静的ビルドする (`app/web/storybook-static`)                                                                                                     |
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
