# portfolio-site

Daaaai0809 のポートフォリオサイト (Blog / Product)。Cloudflare Workers 上で動く monorepo。

## 構成

```
app/
  web/     @portfolio/web    公開サイト (Void + React) + Admin 向け RPC (AdminService)。D1 / R2 を持つ唯一の Worker
  admin/   @portfolio/admin  管理画面 (Void + React)。Cloudflare Zero Trust (Access + GitHub) で保護する
pkg/
  schema/   @portfolio/schema    web / admin で共有する入出力の型・バリデーション (zod)
  markdown/ @portfolio/markdown  Markdown (GFM + 拡張記法) の変換
  ui/       @portfolio/ui        デザイントークン・リセット CSS (vanilla-extract)・UI コンポーネント・Storybook
  void-config/ @portfolio/void-config  Void のアプリに共通の Vite プラグイン・tsconfig
```

```
Browser ──> portfolio-web  (Void SSR)  ──> D1 (portfolio) / R2 (portfolio-assets)
                 ▲
                 │ Service Binding: PORTFOLIO_WEB -> AdminService (RPC)
                 │
Browser ──> Cloudflare Access (GitHub IdP) ──> portfolio-admin (Void)
```

- admin は DB / R2 の binding を持たず、必ず web の `AdminService` (`app/web/src/rpc/admin-service.ts`) を経由して操作する
- admin は Access の JWT (`Cf-Access-Jwt-Assertion`) を検証し、ログインしたのが `ALLOWED_GITHUB_LOGIN` (Daaaai0809) かどうかも確認する
  - JWT には GitHub のログイン名が含まれないため、Access の get-identity で取った GitHub の数値 ID を GitHub API でログイン名に変換する。未認証の GitHub API は IP ごとに 60 回 / 時の制限があり、Workers の共有 IP ではすぐ上限に達して 403 になるため、secret `GITHUB_TOKEN` を付けて呼ぶ
- admin は Access を経由しない経路を作らないため、`workers_dev` / `preview_urls` を無効にしている
- web の dev 環境 (`portfolio-web-dev`) も Access (admin と同じ GitHub IdP・ポリシー) で保護し、`dev-web.kabos-dev.com` だけで配信する (`workers_dev` / `preview_urls` は無効)。Worker 側では JWT を検証しない (production は公開サイトのため)

## 技術スタック

| 用途            | 技術                                            |
| --------------- | ----------------------------------------------- |
| Runtime / Infra | Cloudflare Workers, D1, R2, Zero Trust (Access) |
| FE / BE         | Void (Hono, Vite) + React                       |
| スタイル        | vanilla-extract                                 |
| ORM             | Drizzle (`void/db`)                             |
| Package manager | bun (workspaces)                                |
| Task runner     | wireit                                          |
| Lint / Format   | bun lint / bun fmt (設定は `bunfig.toml`)       |
| UI カタログ     | Storybook (react-vite)                          |

## スタイル・デザイントークン・UI コンポーネント

スタイルはすべて vanilla-extract (`*.css.ts`) で書く。Tailwind CSS は使わない。

- トークンは `pkg/ui/src/styles/vars.css.ts` (契約) と `theme.css.ts` (値) に定義し、`:root` に CSS 変数として出力する
  - ベースカラー `#210033` の明度スケール (`primary[50]`〜`primary[950]`)、セマンティックカラー (`success` / `info` / `caution` / `danger`)、用途ごとの色 (`background` / `foreground` / `border` / `ring` / `link` など)、フォント・文字サイズ・太さ・行の高さ・余白・角丸・影
  - スタイルからは `import { space, vars } from "@portfolio/ui/vars"` で参照する (例: `vars.color.primary[500]` → `var(--color-primary-500)`、`space(4)` → `calc(var(--spacing) * 4)`)
- 文字は Noto Sans JP (Google Fonts)。`font.sans` の先頭に指定し、読み込む `<link>` は `@portfolio/ui/fonts` (`fontLinks`) から各アプリの `void.config.ts` の `head.link` に渡す (Storybook は `.storybook/main.ts` の `previewHead` で `fontLinksHtml()` を足す)。読み込めないときは OS のフォントで表示する
- ダークモード: 用途ごとの色だけがライト / ダークで切り替わる。既定は OS の設定に従い、`<html data-theme="light" | "dark">` で上書きできる。カラースケール・セマンティックカラーはテーマによらず固定
- リセット CSS (`pkg/ui/src/styles/reset.css.ts`) は `@layer reset` に入れているため、レイヤー外のスタイルより常に優先度が低い
- Void はページから import した CSS を配信する。各ページ (`pages/*.tsx`) で `@portfolio/ui/styles` (Markdown を表示するページは `@portfolio/markdown/styles` も) を import する
- アプリのスタイルは `src/styles/*.css.ts` に置く
- UI コンポーネントは `pkg/ui/src/components/<名前>/` に置き、`@portfolio/ui/components` から export する (例: `Button`)。バリエーションは vanilla-extract の recipe (`@vanilla-extract/recipes`) で定義する。コンポーネントのスタイル (`*.css.ts`、story 用の `*.stories.css.ts` を除く) は `@portfolio/ui/styles` に含まれるため、アプリ側で追加の設定は不要
- Markdown の「URL だけの行」はリンクカード (`LinkCard`) になる。表示する前に `extractLinkCardUrls` (`@portfolio/markdown`) で URL を取り出し、web の `LinkCardController.getLinkCards` (admin は `AdminService.getLinkCards`) で OGP を取得して `<Markdown linkCards>` に渡す。OGP は Cache API に保存する (成功: 7 日 / 失敗: 1 時間)
- Markdown のメディア: 画像の記法 `![説明](URL)` の URL が動画のファイル (`.mp4` / `.webm`) なら `<video>`、`![説明](URL){ラベル}` と書くと、画像・動画の下にラベルを表示する (`{ラベル}` がない・`{}` の中が空ならラベルなし。`pkg/markdown/src/media-label.ts`)。YouTube の動画の「URL だけの行」は youtube-nocookie.com の埋め込み (iframe) になる (`pkg/markdown/src/media.ts`)。画像は押すと拡大表示する (`<dialog>` を Invoker Commands (`commandfor` / `command`) で開閉するため、JavaScript を使わない)。本文の HTML に書いた `<video>` / `<iframe>` は sanitize で落とす
- ブログの本文の画像・動画は、admin の `POST /api/blogs/media` (本文はファイルの中身そのもの) から web の `AdminService.uploadMedia` を通して R2 (`blogs/<UUID v7>.<拡張子>`) に保存する。画像は 5MB、動画 (MP4 / WebM) は 50MB まで。Workers RPC の 1 回の上限 (32 MiB) を超える動画も送れるよう、中身は ReadableStream のまま渡し、web は先頭のバイト列で形式を確かめてから `FixedLengthStream` で R2 に流し込む。web の画像・メディアの保存は、中身の検証のルールとキーを Domain (`domain/media/mediaContent.ts`)、保存を `IStorage` (Infra は `infra/r2/storage/objectStorage.ts`)、流れを `MediaInteractor` (`usecase/media/`) に置き、`MediaController` から呼ぶ
- Product のサムネイル (5 枚まで) は `product_thumbnails` テーブルに表示順で持ち、画像は R2 の `product/thumbnail/<Product の ID>/<UUID v7>.<拡張子>` に置く (概要に挿入する画像・動画は `products/<UUID v7>.<拡張子>`)。キーに Product の ID が入るため、作成のときは admin が ID を決めて `AdminService.uploadProductThumbnail` で画像を保存し、同じ ID を `createProduct` に渡す。一覧・Home では先頭の 1 枚を使う
- ブログ記事・Product 詳細の OGP 画像 (1200×630 の PNG) は、表示時に web の Worker がタイトルから生成し、Cache API に保存する (`app/web/src/usecase/ogImage/ogImageInteractor.ts`。生成は `src/infra/og/`、保存は `src/infra/cache/`)。URL は `src/domain/ogImage/ogImage.ts` の `blogOgImagePath` (`/blog/:id/og.png?v=<編集日>`) / `productOgImagePath` (`/products/:id/og.png?v=<編集日>`) で組み立てる。生成には @cf-wasm/og (satori + wasm のラスタライザ) を使い、日本語のフォント (Noto Sans JP) は Google Fonts から画像に描く文字だけを取得する。wasm は Worker のモジュールとしてアップロードする (Void の Vite プラグインが `.wasm` の import をそのまま扱うため、追加の設定は不要)。Vite の dev サーバーでは `/dev/og` で画像を確認できる (`routes/dev/*.dev.ts`)
- Home / Blog 一覧 / Product 一覧の OGP は固定で、文言は `app/web/src/lib/page-ogp.ts`、画像は `app/web/public/images/og/*.png` に置く。画像のデザインや文言を変えたら、`/dev/og` の先頭の 3 枚を保存して差し替え、`FIXED_OG_IMAGE_VERSION` を上げる
- RSS (2.0): Blog を、一覧 (`/blog/feed.xml`。公開中の最新 20 件、本文なし。要約があれば載せる) と記事ごと (`/blog/:id/feed.xml`。本文の全文つき) に配信する。組み立ては `app/web/src/lib/feed.ts` (XML は `rss.ts`、パスは `feed-path.ts`)。全文の HTML は `markdownToFeedHtml` (`@portfolio/markdown`) で変換し、CSS・JavaScript のないリーダーで読めるよう、数式は TeX の表記、リンクカード・動画は通常のリンクにして、URL を絶対 URL にする。取得では閲覧数を増やさず、`Cache-Control` は 10 分にしている (公開・編集・非公開の反映に最大 10 分かかる)
- ブログの要約: 公開中のブログを保存すると、応答を返した後に Workers AI (`@cf/deepseek-ai/deepseek-v4.1-flash-1214`) で生成して D1 (`blogs.summary`) に保存する。要約がないとき (初めての公開・本文の編集・前回の生成の失敗) だけ生成する。使用量を可視化するため AI Gateway を介して呼び出す。Gateway は環境ごとに分け (dev・ローカル: `portfolio-web-dev` / production: `portfolio-web`)、deploy の前にダッシュボードで作成しておく。モデルの利用には Workers Paid プランか AI Gateway のクレジットが要る
- ブラウザ上の状態を持つコンポーネント (例: `ImageField` のプレビュー) は、web (island のページ) では island (`with { island: "load" }`) から使う。island 以外の部分は初期表示のまま動かない
- コンポーネントは React で書く (props は React の命名に合わせる: `className`・`htmlFor`・`onChange` など)。Storybook は `@storybook/react-vite` で描画する。トークンの一覧は Storybook の `Tokens` で確認する (ツールバーの Theme でライト / ダークを切り替えられる)

## セットアップ

必要なランタイム: Bun 1.5.0 以上 (`packageManager` は `bun@1.5.0`)。deploy などリモートを操作する Void の CLI は Node.js で動かすため、Node.js 24.22 以上 / 26.12 以上も必要。

```sh
bun install
```

## Void への移行 (Epic #78)

公開サイト・管理画面を HonoX から [Void](https://void.cloud) に移行している。PoC の結果は #72 (ブランチ `poc/#72-void-migration` の `docs/poc-void-migration.md`)。

- `void` / `@void/react` / `react` などのバージョンは、ルートの `package.json` の `workspaces.catalog` で固定する。アプリでは `"void": "catalog:"` のように指定する (Void はリリースが頻繁で、破壊的な変更を含むため)
- ローカルの Void の CLI は Bun のランタイムで動かす: `bun --bun void <command>` (例: `bun --bun void prepare`)
- deploy などリモートを操作するコマンド (`void-env.ts` が起動する) と `void db generate` は Node で動かす (`bun void <command>`)。Bun の `spawnSync` は fd 3 の出力を受け取れず、Drizzle スキーマの読み込み (子プロセスが fd 3 に結果を書く) が必ず失敗するため
- Vite は Node で動かす (`bun --bun vite` だと miniflare に接続できず dev サーバーが起動しない)
- Hono: Void のアプリでは `hono` を直接の依存にせず、Void が依存する Hono を使う (Void の `defineHandler` などの型と揃えるため)。(HonoX と hono 5 は削除済み)
- `public/.assetsignore` で `.vite/` を除外しない (Void は本番で `/.vite/manifest.json` を ASSETS から読み、CSS / JS のタグを出力する。除外するとビルドしたページに CSS と island のスクリプトが付かない)
- `.void/` / `.cloudflare/` / `.void-wrangler.jsonc` は自動生成されるため Git に含めない。`void.lock.json` (Cloudflare のリソース ID などの記録) は環境ごとに `void.lock.<env>.json` としてコミットする ([デプロイ](#デプロイ) を参照)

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

### web (`app/web`)

- ページは `pages/` (React。データは同名の `.server.ts` の `loader`)、API は `routes/`。island は `with { island: "load" }` で import する。Clean Architecture の各層 (`domain/`・`usecase/`・`infra/`・`controller/`)・AdminService などの共有コードは `src/` に置く (CLAUDE.md の「API のアーキテクチャ」)
- 設定は `void.config.ts`。Void は wrangler の名前付き環境に対応していないため、`PORTFOLIO_ENV` (`local` (既定) / `dev` / `production`) で Worker 名・D1・R2・`ASSETS_BASE_URL` を切り替える
- D1: スキーマ (Drizzle) は `db/schema/` にテーブルごとに置き、`db/schema.ts` (Void の規約の barrel) で re-export する。`drizzle-orm` / `drizzle-kit` には直接依存せず、テーブル定義は `void/schema-d1`、クエリは `void/db` から import する (Void が Drizzle を re-export している)。マイグレーションは `db/migrations` に `void db generate` (`bun run db:generate`) で生成する。Void は `db/migrations` しか読まない (D1 binding の `migrations_dir` も `./db/migrations` 以外は deploy で拒否される)
- D1 のクライアントは `src/infra/d1/db.ts` の `createDb` で作り、DI コンテナから渡す (`void/db` の `db` は使わない)。D1 のレプリカを有効にしても admin で保存した内容がすぐに読めるよう、最初のクエリはプライマリに送る (`session: "first-primary"`)
- DB スキーマは web だけが使う (admin は D1 を持たず AdminService を呼ぶ・入出力の型は `pkg/schema` で共有する) ため、共通パッケージにしていない。web 以外の Worker が D1 を直接読むようになったら切り出す
- binding 名は `DB` / `BUCKET` (`inference.bindings`)。`worker.vars` (`ASSETS_BASE_URL`) は `c.env` に型が付かないため `src/env.d.ts` で宣言する
- ローカルの R2 の画像は dev サーバーの `routes/assets/[...key].dev.ts` (`.dev` は dev サーバーだけで有効) が配信する
- dev registry: wireit の dev / preview で `CLOUDFLARE_DEV_REGISTRY_PATH` をリポジトリの `.wrangler/dev-registry` にしている (worktree ごとに分かれるため、他の worktree の dev サーバーと混ざらない。admin も同じ場所を使う)
- 定期実行は `crons/` に置く (時刻は UTC)。`remove-unused-media.ts` は毎日 3:00 (日本時間) に、R2 の `blogs/`・`products/` のうち、アップロードから 7 日以上経ち、どのブログの本文・Product の概要 (下書きを含む) からも使われていないメディアを削除する。ローカルでは自動で実行されないため、dev サーバーの起動時に表示される `curl` のコマンドで実行する
- web 特有のコンポーネント (例: Home の `CareerTimeline`) は `src/components/<ドメイン>/<名前>/` に置き、スタイルは `src/styles/*.css.ts` に置く (CLAUDE.md の「コンポーネントの置き場所」)。props の型はコンポーネント側で定義し、Usecase を import しない
- web 特有のコンポーネントの story は web の Storybook (`.storybook/`、`bun run storybook:web`、http://localhost:6007) で確認する。Void のプラグインを含む `vite.config.ts` は読まず、`.storybook/vite.config.ts` を使う (vanilla-extract は `main.ts` の `viteFinal` で足す)。`public/` は Storybook でも同じパスで配信する (デフォルトのアイコン `/images/default-icon.svg` など)

### admin (`app/admin`)

- ページは `pages/` (React。データは同名の `.server.ts` の `loader`)、Access の middleware は `middleware/01.access.ts`、共有コードは `src/`
- DB / R2 の binding は持たず、web の `AdminService` を Service Binding (`PORTFOLIO_WEB`) で呼ぶ (`void.config.ts` の `cloudflare.services`)。`void.config.ts` からは `Fetcher` の型しか付かないため、RPC の型と `worker.vars` (`CF_ACCESS_TEAM_DOMAIN` など) の型は `src/env.d.ts` で `CloudBindings` に宣言する。呼び出しは Infra (`src/infra/portfolioWeb/`) の repository で行い、RPC の失敗は `callAdminService` で `INTERNAL_ERROR` にする
- Access: Void の `cloudflareAccess()` は使わない (Better Auth のために D1 が必要になり、GitHub のログイン名を確認できないため)。`middleware/01.access.ts` で JWT を検証し (`AuthController` → `AuthInteractor` → `src/infra/cloudflareAccess/auth/`。GitHub のログイン名は `src/infra/github/` で取得する)、dev サーバーではスキップ、ビルドした Worker (preview / deploy) では必ず検証する。Void の内部エンドポイント (`/__void`) は Void の `basicAuth()` と同じく対象外にする
- 401 / 403 は `HttpError` (`src/lib/http-error.ts`) を投げて `pages/_error.tsx` で表示する (Void は `status` と `getResponse()` を持つ例外で `_error` を描画する。`hono` に直接依存しないため `HTTPException` の代わりに使う)
- Void は静的アセットも Worker を通す (`run_worker_first`) ため、Vite のビルド成果物 (`/assets/*`) と `/favicon.ico` は middleware の検証から外している (401 / 403 の画面の CSS を読めるようにするため。データは含まず、本番ではエッジの Access も保護している)
- `PORTFOLIO_ENV` で Worker 名・Service Binding の接続先・Access の設定を切り替える。`workers_dev` / `preview_urls` は無効にしている
- 管理画面はダッシュボードとして状態を持つため、island ではなく通常のページ (全体をハイドレーションし、Void Router で遷移する) にする。全ページ共通のサイドバーは `pages/layout.tsx` (ログイン中のアカウントは Access の middleware が `shared` に入れる)
- ブラウザからの保存は `routes/api/` の API ルート (`src/repositories/` の api client から呼ぶ) で受ける。状態を変えるリクエストは `routes/api/_middleware.ts` で同じオリジンからのものか確かめる (CSRF 対策。`hono/csrf` の代わり)
- admin 特有のコンポーネント (`src/components/`) の Storybook は `bun run --cwd app/admin storybook` (http://localhost:6008)

## スクリプト

ルートで実行する。依存するスクリプトは wireit が解決する。

| コマンド                          | 内容                                                                                                                                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run start`                   | web (http://localhost:5173) / admin (http://localhost:5174) を Vite で起動する。admin の Service Binding (AdminService) は web の dev サーバーにつながる                               |
| `bun run start:web`               | web のみを Vite で起動する                                                                                                                                                             |
| `bun run start:admin`             | admin を起動する (Service Binding の接続先・画像の配信元として web の dev サーバーも起動する)                                                                                          |
| `bun run storybook`               | pkg/ui の Storybook (http://localhost:6006) を起動する                                                                                                                                 |
| `bun run build:storybook`         | pkg/ui の Storybook を静的ビルドする (`pkg/ui/storybook-static`)                                                                                                                       |
| `bun run storybook:web`           | app/web の Storybook (http://localhost:6007) を起動する                                                                                                                                |
| `bun run build:storybook:web`     | app/web の Storybook を静的ビルドする (`app/web/storybook-static`)                                                                                                                     |
| `bun run build`                   | web / admin をビルドする                                                                                                                                                               |
| `bun run typecheck`               | 全パッケージを型チェックする (bun check)                                                                                                                                               |
| `bun run test`                    | テストを実行する (bun test)                                                                                                                                                            |
| `bun run lint` / `lint:fix`       | bun lint (Bun 組み込みの linter)                                                                                                                                                       |
| `bun run format` / `format:check` | bun fmt (Bun 組み込みの formatter)                                                                                                                                                     |
| `bun run db:generate`             | `app/web/db/schema` からマイグレーションを生成する。既存のマイグレーションとの差分だけを `<日時>_<自動の名前>.sql` で生成する (差分がなければ何も生成しない)。ファイル名は指定できない |
| `bun run db:migrate:local`        | ローカルの D1 にマイグレーションを適用する (`void db migrate`)                                                                                                                         |

ビルド済みの Worker を動かす場合は `bun run --cwd app/admin preview` (`vite preview`。web: 8800 / admin: 8801)。admin は Access の JWT を検証するため、Access の設定がないローカルでは 500 になる。ローカルでアップロードした画像は web の dev サーバー (`http://localhost:5173/assets`) から配信するため、preview では表示されない。

> bun は wireit が公式に対応するパッケージマネージャーではないため、実行時に `Wireit could not identify the npm user agent` という警告が出るが、動作に問題はない。

> `db:generate` は wireit を通さず `void db generate` を直接実行する。wireit は `output` に指定したファイルを実行前に削除するため、既存のマイグレーションが消えてしまうことが理由。

## CI (GitHub Actions)

すべての PR で、次のワークフローを実行する (deploy は [自動 deploy](#自動-deploy-github-actions) を参照)。

| ワークフロー                  | 実行するコマンド                                              |
| ----------------------------- | ------------------------------------------------------------- |
| `.github/workflows/test.yml`  | `bun run test`                                                |
| `.github/workflows/check.yml` | `bun run lint` / `bun run format:check` / `bun run typecheck` |

- Bun・Node.js の用意と依存のインストールは、共通の `.github/actions/setup` で行う。Bun のバージョンは `package.json` の `packageManager` に従う
- wireit のキャッシュは CI では使わない (各チェックが数秒で終わるため)

## 環境

| 環境                                    | Worker                                  | D1                | R2                       | ドメイン                                                                                          |
| --------------------------------------- | --------------------------------------- | ----------------- | ------------------------ | ------------------------------------------------------------------------------------------------- |
| local                                   | portfolio-web / portfolio-admin         | portfolio (local) | portfolio-assets (local) | localhost:5173 / localhost:5174                                                                   |
| dev (`PORTFOLIO_ENV=dev`)               | portfolio-web-dev / portfolio-admin-dev | portfolio-dev     | portfolio-assets-dev     | web: dev-web.kabos-dev.com (Access) / admin: dev-admin.kabos-dev.com / CDN: dev-cdn.kabos-dev.com |
| production (`PORTFOLIO_ENV=production`) | portfolio-web / portfolio-admin         | portfolio         | portfolio-assets         | web: kabos-dev.com / admin: admin.kabos-dev.com / CDN: cdn.kabos-dev.com                          |

## デプロイ

各アプリのディレクトリで実行する。web の AdminService を admin が Service Binding で呼ぶため、web → admin の順に deploy する。

```sh
cd app/web && bun run deploy:dev     # production は deploy:prod
cd app/admin && bun run deploy:dev
```

- `void deploy` はビルド・D1 のマイグレーション (`db/migrations`) の適用・Worker のアップロード・起動の確認 (readiness)・ルートの更新を行う
- 初回はブラウザで Cloudflare にサインインする (`bun void cloudflare login`)。deploy 先のアカウントは `void.config.ts` の `account_id` で固定している
- Void は wrangler の名前付き環境に対応しておらず、リソース ID などの記録 (`void.lock.json`) をアプリのディレクトリに 1 つしか持てない。dev と production の記録が混ざらないよう、`deploy:dev` / `deploy:prod` は `pkg/void-config/src/void-env.ts` を通して実行する
  - 環境ごとの記録 `void.lock.<env>.json` を実行中だけ `void.lock.json` として置き、終わったら (失敗しても) 戻す。`void.lock.<env>.json` が作られたらコミットする
  - 前回の実行が途中で止まって `void.lock.json` が残っていると実行しない。どの環境の記録かを確認して `void.lock.<env>.json` に移す
  - D1 の ID などは `void.config.ts` に書いているため、現状では Void が記録するものはなく、`void.lock.<env>.json` は作られない
  - `void secret put` などリモートを操作するほかのコマンドも同じ理由で `bun run void:dev <引数>` / `bun run void:prod <引数>` から実行する
- admin と web の dev は workers.dev / Preview URL を無効にしているため、readiness の確認も Access を通る。Access の Service Token (`portfolio-deploy`。admin と web の dev の Access Application に Service Auth のポリシーで許可している) を環境変数で渡す (web の dev は `CF_ACCESS_READINESS_ORIGIN=https://dev-web.kabos-dev.com`)

  ```sh
  cd app/admin && read -rs CF_ACCESS_CLIENT_ID && read -rs CF_ACCESS_CLIENT_SECRET && export CF_ACCESS_CLIENT_ID CF_ACCESS_CLIENT_SECRET CF_ACCESS_READINESS_ORIGIN=https://dev-admin.kabos-dev.com && bun run deploy:dev
  ```

- workers.dev を無効にした Worker を初めてカスタムドメインで配信するとき (新しい環境を作るとき・既存の Worker の workers.dev を無効にするとき) は、deploy の前にカスタムドメインを Worker に付けておく
  - Void はカスタムドメインを readiness の確認が通った後に付けるため、まだカスタムドメインがないと DNS を引けず、readiness が `fetch failed` で失敗する (失敗したバージョンは有効にならず、前のバージョンに戻る)
  - 手順
    1. Zero Trust に Access Application を作成する (公開されないよう、カスタムドメインを付ける前に作る)
    2. Cloudflare ダッシュボードの Workers & Pages → 対象の Worker → ドメイン → 「ドメインを追加」で、カスタムドメインを追加する (`void domain add` は Void のホスティング用のため使えない)
    3. deploy する (CI なら失敗した実行を再実行する)
  - 2 回目以降はカスタムドメインがあるため不要

### 自動 deploy (GitHub Actions)

`.github/workflows/deploy.yml` が push に応じて deploy する。

| ブランチ  | 環境       |
| --------- | ---------- |
| `develop` | dev        |
| `main`    | production |

- `main` への deploy は、`develop` → `main` の PR のマージ (`main` への push) で実行される

- 変更されたファイルから deploy するアプリを判定する (`pkg/void-config/src/deploy-targets.ts`)。両方のときは web → admin の順に deploy する (admin が web の新しい RPC を呼ぶ変更のため)
  - web: `app/web/`・`pkg/schema/`・`pkg/ui/`・`pkg/markdown/`・`pkg/void-config/`
  - admin: `app/admin/`・`pkg/schema/`・`pkg/ui/`・`pkg/void-config/` (web の `AdminService` は型しか使わないため `app/web/` は見ない)
  - 両方: `package.json`・`bun.lock`・`.github/workflows/deploy.yml`
  - Storybook (`*.stories.tsx`・`.storybook/`)・テスト (`*.test.ts`)・ドキュメント (`*.md`・`*.mdx`) だけの変更では deploy しない
  - 差分は、そのブランチで最後に成功した deploy のコミットから取る。`concurrency` で待機中の実行が新しい push に置き換えられても、置き換えられた push の変更を取りこぼさないため
  - 最後に完了した deploy が失敗・中止のとき (web だけ deploy されて admin が失敗した等、一部だけ deploy された可能性がある)・完了した deploy がまだないとき・差分を取れないとき (force push)・手動実行 (`workflow_dispatch`) は両方を deploy する
  - ファイルの移動は、移動元と移動先の両方を変更として扱う (`git diff --no-renames`)
- void deploy は Node で動かすため、`actions/setup-node` で Node 26 (最新) を入れる
- web の production の deploy には `CLOUDFLARE_WORKERS_SUBDOMAIN` (workers.dev のアカウントのサブドメイン) を渡す。void deploy はアップロードしたバージョンの起動を workers.dev の URL で確認し、プレビュー用 URL がないときはサブドメインから URL を組み立てるが、サブドメインはローカルにしか保存されないため (admin と web の dev は `workers_dev: false` のため不要。代わりに Access の Service Token と `CF_ACCESS_READINESS_ORIGIN` を渡す)
- secret は GitHub の Environment (`dev` / `production`) ごとに登録する

  | secret                                            | 内容                                                                                                                      |
  | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
  | `CLOUDFLARE_API_TOKEN`                            | Workers Scripts (初回の作成は Admin、以降は Edit)・Workers Routes (kabos-dev.com のゾーン)・D1・R2 の権限を持つ API Token |
  | `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET` | admin と web (dev) の readiness の確認に使う Access の Service Token (`portfolio-deploy`)                                 |

### 作成済みの Cloudflare のリソース

- D1: `portfolio-dev` / `portfolio` (ID は `app/web/void.config.ts`)
- R2: `portfolio-assets-dev` (dev-cdn.kabos-dev.com) / `portfolio-assets` (cdn.kabos-dev.com)
- Zero Trust: GitHub の IdP、Access Application `portfolio-admin-dev` (dev-admin.kabos-dev.com) / `portfolio-admin` (admin.kabos-dev.com)、Service Token `portfolio-deploy`
  - どちらの Application もポリシー `portfolio-admin-owner` (メールアドレス + GitHub のログイン) / `portfolio-deploy` (Service Auth) を使う
  - `accessTeamDomain` / `accessAud` (AUD タグ) は `app/admin/void.config.ts` に環境ごとに設定している
- 秘密情報は `env.ts` で宣言し、`bun run void:dev secret put <NAME>` で登録する。リポジトリには含めない (ローカルでは `.env` を使う。`.env` は git 管理外)

  | アプリ | secret         | 内容                                                                                                                                                                                                          |
  | ------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | admin  | `GITHUB_TOKEN` | ログイン名の取得 (`GET /user/{id}`) に付ける GitHub のトークン。公開情報の取得のみのため、権限なし (Public repositories (read-only)) の fine-grained PAT でよい。ローカル開発は Access の検証をしないため不要 |

  ```sh
  cd app/admin && bun run void:dev secret put GITHUB_TOKEN   # production は void:prod
  ```

  - `void secret` は保存されたデプロイ先 (`.void/project.json`。git 管理外) で送り先を決める。保存されていないと Void のプラットフォーム向けとみなし、「Not logged in. Run void account login first.」で止まる (`deploy:dev` / `deploy:prod` は `--platform cloudflare` を付けているため保存がなくても動く)。各アプリのディレクトリで一度だけ `bun --bun void connect --platform cloudflare` を実行し、デプロイ先を Cloudflare として保存しておく
    - `void connect` は local の設定で `void.lock.json` を作るため、実行後に削除する (残っていると `void:dev` / `void:prod` が止まる。dev / production の記録ではない)

  - 未設定のまま deploy すると、admin のすべてのページが 500 になる (未認証では呼ばない)。deploy の前に登録する
