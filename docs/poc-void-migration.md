# Void 移行 PoC の結果 (#72)

- 検証日: 2026-12-17
- 対象: `void@1.17.1` / `@void/react@1.17.1` / Vite 8.4.2 / React 19
- PoC のコード: `app/void-web` (公開サイト相当) / `app/void-admin` (管理画面相当)。develop にはマージしない
- ローカルで動かして確認した。Cloudflare への `void deploy` は行っていない

## 結論

**移行は可能。** 使えない項目はなかったが、回避策が必要な項目が 5 つある。
最も大きいコストは、Void のページと island が hono/jsx に対応していないため、UI (`pkg/ui` のコンポーネント・Storybook・画面) を React に書き直すことにある。

## 検証結果

| #   | 項目                                                        | 判定           | 要点                                                                                                                                                                                                          |
| --- | ----------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | React の SSR と island                                      | そのまま使える | `pages/index.island.tsx` で SSR し、`with { island: "load" }` の island がブラウザで動く。bun の依存の配置のため React の重複を避ける Vite の設定が必要 (下記)                                                |
| 2   | vanilla-extract と `@portfolio/ui` のトークン               | そのまま使える | `@vanilla-extract/vite-plugin` を足すだけで動く。ページから `@portfolio/ui/styles` を import すれば CSS が配信される (HonoX の `app/style.ts` と `<Stylesheet>` の回避策は不要)                               |
| 3   | D1 (`pkg/db`) と R2                                         | 回避策が必要   | スキーマは `db/schema.ts` から `@portfolio/db` を re-export すれば使える。マイグレーションは下記の回避策が必要。R2 は `inference.bindings.storage` で binding 名を `BUCKET` にでき、`c.env.BUCKET` に型が付く |
| 4   | `AdminService` (WorkerEntrypoint) を Service Binding で呼ぶ | 回避策が必要   | 呼ぶ側 (`cloudflare.services`) はそのまま使える。export する側に公式の方法がない (下記)                                                                                                                       |
| 5   | admin の Cloudflare Access 保護                             | 回避策が必要   | `cloudflareAccess()` は使わず、既存の JWT 検証を Void の middleware に移す (下記)                                                                                                                             |
| 6   | bun workspaces の中での `void dev` / build                  | 回避策が必要   | ランタイムのバージョンと React の重複への対応が必要 (下記)                                                                                                                                                    |
| 7   | dev / production の環境分け                                 | 回避策が必要   | wrangler の名前付き環境 (`env.dev` など) に非対応。`void.config.ts` の中で環境変数を見て切り替える (下記)。`workers_dev` / `preview_urls` の無効化は設定どおりに出力される                                    |

### 3. D1 のマイグレーション

- `void db migrate` / `void db status` などのローカルの CLI は `db/migrations/` しか読まない
  - `app/void-web/db/migrations` を `pkg/db/migrations` へのシンボリックリンクにして回避した
  - deploy 時は D1 binding の `migrations_dir` を使う (Void のソースで確認)
- 既存の drizzle-kit のマイグレーション (`0000_create_careers.sql`) はそのまま適用できた
- **`void db generate` は失敗する。** スキーマの変更は検出してマイグレーションを書き出すが、その後のトリガーの読み込みで失敗し、書き出したファイルが元に戻される
  - スキーマを `db/schema.ts` に直接書いても同じで、原因は未特定 (ローカルの Node が 26.11 で要件の 26.12 を満たさないことが関係している可能性がある)
  - マイグレーションの生成は、今と同じく `pkg/db` の `drizzle-kit generate` を使い続ければよい
- Cloudflare 側の D1 はまだ作成していない (`database_id` は仮の値) ため、既存の適用履歴を Void に引き継ぐ作業は不要

### 4. AdminService の export

- Void のネイティブアプリでは、Worker のエントリ (`.void/entry.ts`) を Void が生成し、上書きする
  - `cloudflare.main` が効くのは React Router などのフレームワーク連携のときだけ
  - Void 自身が export できるのは Durable State と Workflows のクラスに限られる
- 回避策: Vite のプラグインで、生成されたエントリの末尾に `export { AdminService } from "/src/rpc/admin-service.ts"` を追記する (`app/void-web/vite.config.ts`)
  - 今の HonoX でも `@hono/vite-build` の `entryContentAfterHooks` で同じことをしている
  - ビルド成果物に `export { AdminService, ... as default }` が出力され、ローカルの dev サーバー同士で admin から `PORTFOLIO_WEB.ping()` を呼べた
  - リスク: `.void/entry.ts` は Void の内部の仕組みのため、Void の更新で動かなくなる可能性がある
- 呼ぶ側の型は `declare module "void" { interface CloudBindings { PORTFOLIO_WEB: Service<AdminService> } }` で付ける

### 5. Cloudflare Access

- Void の `cloudflareAccess()` は今の admin の代わりにならない
  - Better Auth のセッションを使うため、admin に D1 が必要になる。今は「admin は DB / R2 の binding を持たない」構成
  - 扱えるのはメールと名前だけで、今の「GitHub のログイン名が `ALLOWED_GITHUB_LOGIN` か」の確認ができない
- 回避策: 既存の `app/admin/app/lib/access.ts` をほぼそのまま使い、`middleware/01.access.ts` (`defineMiddleware`) から呼ぶ
  - dev サーバーでは今と同じく検証をスキップする
  - 本番ビルド (`vite preview`) では検証が必ず実行される。設定が空のときは 500 になることを確認した
- `worker.vars` の値は `c.env` に型が付かないため、`CloudBindings` に手で宣言する (`env.ts` で宣言する方法もある)

### 6. ランタイムと bun workspaces

- Void の CLI は **Node.js 24.22+ / 26.12+ または Bun 1.4.0+** が必要
  - この PoC では Bun を 1.4.5 に上げ、`bun --bun void ...` で動かした
  - CI のランタイムも合わせる必要がある
- `bun --bun vite` (Bun のランタイムで Vite を動かす) では、miniflare への接続が失敗して dev サーバーが起動しない
  - `bun --cwd <app> vite` (Node で動かす) なら起動する
- bun の isolated install では、island の `react` と `react-dom/server` が別のインスタンスになり、SSR で `Invalid hook call` になる
  - Vite の設定で回避した: `resolve.dedupe` と `environments.void_worker.optimizeDeps.include` に react を追加
- 型チェック: `.void/tsconfig.json` を extends し、`skipLibCheck` と `types: ["void/env", "vite/client"]` を設定すれば `tsc` が通る

### 7. 環境分け

- Void は wrangler の名前付き環境 (`env.dev` / `env.production`) に対応していない。ドキュメントでは「環境ごとに別の Void プロジェクトの設定を使う」とされている
- 回避策: `void.config.ts` は TypeScript なので、`PORTFOLIO_ENV` を見て Worker 名・D1・R2 を切り替える
  - `PORTFOLIO_ENV=dev` / `production` でビルドし、出力される Worker の設定が切り替わることを確認した
- 未検証: `void deploy` で、1 つのディレクトリから dev / production の両方に deploy したときの `void.lock.json` の扱い (リソース ID を記録するファイルが 1 つしかない)

## その他の注意点

- **Hono のバージョン:** Void は `hono@^4.13` に依存している。今のプロジェクトは `hono@^5`。Void の `defineHandler` の Context は Hono 4 の型になるため、hono 5 前提のコードをそのまま持ち込めない可能性がある
- **リリースの頻度:** 1.13 → 1.17 が 2 週間弱で出ており、リリースノートには破壊的な変更も含まれる。バージョンは固定する
- **Storybook:** `pkg/ui` は `@storybook/html-vite` + hono/jsx/dom で描画している。React に移すなら `@storybook/react-vite` に置き換える
- **#67 (Clean Architecture / inversify):** Void 上での inversify (decorator と `reflect-metadata`) の動作は未検証

## 本移行の Epic 案

`[Epic] Void への移行`

1. `[基盤] Void の導入と開発環境` — ランタイムの要件 (Bun 1.4+ / Node 26.12+)・wireit・CI・React の重複の回避・型チェックの設定
2. `[UI] pkg/ui を React に移行する` — コンポーネントを React で書き直し、Storybook を react-vite に置き換える
3. `[web] 公開サイトを Void に移行する` — pages / routes、サービス層、D1 / R2、`AdminService` の export (Vite プラグイン)、`pkg/db` のマイグレーションの扱い
4. `[admin] 管理画面を Void に移行する` — Access の middleware、Service Binding (`CloudBindings`)、画面
5. `[基盤] 環境分けとデプロイ` — `void.config.ts` での環境の切り替え、`void.lock.json`、`void deploy`、D1 のマイグレーションの適用 (dev 環境で実際に deploy して確認する)

依存関係: 1 → 2・3・4 (2・3・4 は並列に進められる。ただし 3・4 の画面は 2 のコンポーネントを使う) → 5

進行中の機能の Issue (#23 経歴の管理画面、#24 / #58 Home など) は、移行後に React / Void を前提として作り直す。
