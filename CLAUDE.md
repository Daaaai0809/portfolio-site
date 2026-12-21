# CLAUDE.md

プロジェクトの構成・スクリプト・環境は [README.md](README.md) を参照する。ここには作業の進め方を記す。

## 言語

- チャットの返答は必ず日本語で行う (選択式の質問・作業の要約・完了報告を含む)

## ブランチ運用 (Epic Issue 共通)

```
main
 └─ develop
     └─ feature/#<epic番号>-<epic の概要>            … Epic ごとのブランチ (develop から切る)
         └─ <作業内容>/#<issue番号>-<作業の概要>    … Issue ごとの作業ブランチ (feature から切る)
```

- Epic に着手するときは `develop` から Epic 用ブランチを切る
  - 命名: `feature/#<epic番号>-<概要>` (例: `feature/#1-foundation`)
- Epic の子 Issue は Epic 用ブランチから作業ブランチを切って作業する
  - 命名: `<簡単な作業内容の英語>/#<issue番号>-<概要>` (例: `schema/#6-common-schema`)
  - Issue 番号以降の文言は単語を `-` で接続する (英小文字)
- PR の向き先
  - 作業ブランチ → Epic 用ブランチ (`feature/#...`)
  - Epic の子 Issue がすべてマージされたら Epic 用ブランチ → `develop`
- 親 Epic がない Issue は `develop` から作業ブランチを切り、PR も `develop` に向ける
  - 命名は Epic の子 Issue と同じ (`<作業内容>/#<issue番号>-<概要>`)
  - develop へのマージで `Closes #<番号>` により Issue が自動で close される
- 依存する Issue (例: #7 は #6 に依存) は、依存先の作業ブランチが Epic 用ブランチにマージされた後に、最新の Epic 用ブランチから切って着手する
- PR のマージは人が行う。エージェントはマージしない

## Issue のクローズ

- 作業ブランチの PR は Epic 用ブランチ向けのため、`Closes #<番号>` では Issue が自動で close されない
- サブ Issue: 作業ブランチの PR が Epic 用ブランチにマージされたら、その都度 close する
  ```sh
  gh issue close <issue番号> --reason completed --comment "feature/#<epic番号>-... へのマージ (PR #<PR番号>) に伴い close します。"
  ```
- Epic Issue: Epic 用ブランチが `develop` にマージされたときに close する

## コンポーネントの置き場所

- `pkg/ui` には、admin と web のどちらでも使える汎用のコンポーネントだけを実装する (例: ボタン・フォーム・モーダル・カルーセル)
- 片方のアプリに特有のコンポーネント (例: web の Home の経歴タイムラインやプロフィール) は、そのアプリの workspace (`app/web` / `app/admin`) の中に実装する
- 特有のコンポーネントの story は、そのアプリの Storybook に置く

## API のアーキテクチャ (web / admin 共通)

一般的な Clean Architecture に従って実装する。

```
app/<web|admin>/src/
  domain/      … サービスドメインの定義 (エンティティ等) と、Infra の repository の抽象化 (interface)
  usecase/     … サービスロジック (<domain>Interactor.ts)
  infra/       … 外部サービスとの通信の実体 (d1/ r2/ github/ など連携するサービスごと)
  controller/  … Handler 等の入り口
  repositories/ … フロント側 (ブラウザで動く island 等) から API を呼ぶ api client
```

- 依存の向きは Infra → Controller → Usecase → Domain の順
  - ただし Infra の抽象化 (repository の interface) は Domain で行い、Usecase はその抽象を参照する (依存性逆転の原則 / DIP)。Usecase は Infra の実体に依存しない
- 各レイヤーは Void の規約のディレクトリ (`pages/` はページ、`routes/` は API などのルート、`middleware/`) と分け、`src/` 直下に置く。Void の `pages/*.server.ts` (loader / action)・`routes/` や AdminService (RPC) は、Controller の処理を呼び出す薄い入り口にする
- Domain
  - サービスドメインの定義と、Infra の repository の抽象化を置く
  - エンティティは class で定義し、フィールドを private にして get / set アクセサでカプセル化する (変更させないフィールドは get のみ)
    - Workers RPC などで外へ返すときは、Usecase の Output (プレーンなオブジェクト) に変換する (class のインスタンスはアクセサが失われるため)
  - repository の抽象化は、特定の外部サービスに特化させず一般化した形で行う。GitHub・Discord・D1・R2 など特定の外部サービス名を命名に含めない (例: `ICareerRepository` / `IStorage`)。ファイルの種類 (画像・動画など) にも特化させない
- Infra
  - 外部サービスとの通信の実体。連携するサービスごとにディレクトリを分ける (例: `infra/d1/` / `infra/r2/` / `infra/github/`)
  - 同一サービスのディレクトリ内では、ドメインに応じてディレクトリを分ける (例: `src/infra/d1/career/`)
  - Infra の Input / Output を定義する。これらは Infra の外へ出さない (Domain の型に変換して返す)
- Usecase
  - サービスロジック (ビジネスロジック) のみを実装する。Infra 相当のロジック (SQL・外部 API の呼び出しなど) を Usecase に書かない
  - ファイル名は `<domain>Interactor.ts` の camelCase (例: `careerInteractor.ts`)
  - Usecase の抽象化 (`I<Domain>Interactor`) と Input / Output は Usecase で定義する。Controller はこれらを参照する
  - Input / Output と変換関数は Interactor のファイルと分け、Interactor と同じ階層に置く (例: `usecase/blog/blogInteractor.ts`・`usecase/blog/input.ts`・`usecase/blog/output.ts`)
    - Input の型は `input.ts`、Output の型は `output.ts` に置く
    - `toXXX` 系の変換関数は、変換先・変換元に応じて `input.ts` か `output.ts` に置く (例: Domain → Output の `toOutput` / `toSummaryOutput` は `output.ts`)
  - 上位の層 (Controller・DI コンテナ・AdminService (RPC)・フロント側のコードなど) に公開するもの (Interactor・`I<Domain>Interactor`・Input / Output の型) は、同じ階層の `index.ts` からまとめて export する
    - 上位の層は `usecase/<domain>` (`index.ts`) から import し、`input.ts` / `output.ts` / Interactor のファイルを直接参照しない
  - Domain のエンティティ・repository の抽象を参照して実装する
  - テストは Infra (repository の抽象) をモックして行う
- Controller
  - Handler 等の入り口を実装する。入力を Usecase の Input にして Usecase を呼び出す
  - API (FE - BE 間) の request / response の型は、Controller と同じ階層の `schema.ts` に定義する (例: `controller/tag/schema.ts` の `TagRequest` / `TagResponse`)。現状は admin で適用している (web の Controller・AdminService (RPC) への適用は別途検討する)
    - ブラウザで動くコード (island・api client) からも参照するため、`schema.ts` には型だけを置き、サーバー側のコード (Usecase・Domain・Infra など) を import しない
    - Controller は request を Usecase の Input に、Usecase の Output を response に変換して返す。Usecase の Output をそのまま返さない
  - Controller は `BaseController` を継承する
  - 権限の対応表 (呼び出し元ごとの権限の確認) は web の Controller でのみ設定する。admin の Controller では設定しない
    - web: DI コンテナの作成時に呼び出し元 (`public`: 公開サイトのルート / `admin`: AdminService (RPC)) を渡し、Controller に注入する。メソッドごとに呼び出せる呼び出し元の対応表を、継承した Controller の constructor で `BaseController` に渡す。admin でのみ提供する機能は、対応表で `admin` だけに許可する
    - admin: アクセス制御は Cloudflare Access と `middleware/01.access.ts` (Access の JWT の検証) で行うため、Controller では権限を確認しない
  - 各メソッドの処理は `BaseController` の `protected valid` で包む
    - web: `valid(<メソッド名>, コールバック)`。権限の確認 (足りなければ `FORBIDDEN`) と想定外の例外の変換 (`INTERNAL_ERROR`) を共通で行う
    - admin: `valid(コールバック)`。想定外の例外の変換 (`INTERNAL_ERROR`) を共通で行う
- repositories (フロント側の api client)
  - ブラウザで動くコード (island・コンポーネント) から自アプリの API ルートを呼ぶ api client は、コンポーネント内に実装せず `repositories/` に置く
  - ドメインごとにディレクトリを分ける (例: `src/repositories/career/careerApiClient.ts`)。ドメインをまたぐ共通の処理 (fetch と応答の変換など) は `repositories/` 直下に置く
  - ファイル名は `<domain>ApiClient.ts` の camelCase。抽象化 (`I<Domain>ApiClient`) と実装 (`<Domain>ApiClient`) を定義する (サーバー側の Domain の `I<Domain>Repository` と名前を重ねない)
  - コンポーネントは api client の抽象を props 等で受け取れるようにし、Storybook やテストではモックを渡す
  - api client・コンポーネントなどフロント側のコードは、Controller 層の `schema.ts` の型だけを参照し、Usecase の Input / Output を参照しない
- DI コンテナには inversify を使う
  - トークン名は全大文字の snake case (例: `PRODUCT_REPOSITORY`)
- 抽象化の interface の名前は、1 文字目に大文字の `I` を付ける (例: `IProductInteractor`)

## 並列作業

- 依存関係のない Issue は、Issue ごとに別のセッション (worktree) を作成して並列に作業する
- 依存関係のある Issue は、依存先を担当したセッションで依存先のマージ後に続けて対応する
- 同じファイルを複数のセッションで同時に編集しない

## PR

- UI の実装 (デザイントークン・UI コンポーネント・画面など見た目に関わる変更) は、PR を作成する前に Storybook でユーザーに確認してもらう
  - 実装したら、コンポーネントを置いた workspace の Storybook (`pkg/ui` は `bun run storybook`) で確認できる状態にし、確認する story をユーザーに伝える
  - ユーザーの確認 (OK) が取れるまで PR を作成しない。修正の指摘があれば対応して再度確認してもらう
- 画面実装 (UI コンポーネント・画面など見た目に関わる変更) の PR には、Storybook / 画面のスクリーンショットを本文に付与する
  - リポジトリが private で gh から画像を直接アップロードできないため、画像は履歴を持たない画像専用のブランチ `pr-assets` の `pr-<PR番号>/` に push する
  - 本文からは `https://github.com/Daaaai0809/portfolio-site/blob/pr-assets/pr-<PR番号>/<ファイル名>.png?raw=true` で参照する
  - 作業ブランチには画像を入れない
- PR を作成したら、その PR に `@codex review` とコメントを送信する
  ```sh
  gh pr comment <PR番号> --body "@codex review"
  ```
- PR 本文には対応する Issue (`Closes #<番号>`) を記載する
- PR を作成したら、その PR を担当するセッションで Auto-fix をオンにする (CI 失敗・コンフリクト・レビューコメントで起こされるようにする)

### レビュー指摘への対応 (Auto-fix)

- 指摘をすべて機械的に修正しない。まず指摘が妥当かどうかをコードと仕様に照らして確認する
- 妥当と判断できるものだけを修正する
- 妥当でない・判断が難しい・仕様に関わる指摘は、修正する前に選択式の質問 (AskUserQuestion) でユーザーに確認し、その回答に従う
- 修正を push したら、再度 `@codex review` を PR にコメントする

## リリース

```
main
 └─ release/vX-Y-Z   … main から切り、develop のコミットをチェリーピックして main へ PR
```

- リリースブランチは `main` から切る
  - 命名: `release/vX-Y-Z` (例: `release/v1-0-0`)
- リリースする機能は `develop` にマージ済みのコミットからチェリーピックしてリリースブランチに取り込み、`main` に向けて PR を作成する
- PR の本文には次を記載する
  - リリースする機能と、対応する Issue・PR の番号の表 (Table 形式)
  - リリースする内容・変更領域・影響範囲
- PR のマージは人が行う。エージェントはマージしない
- PR のマージ後に Release Note を作成する
  - バージョンは `X.Y.Z` (`v` を付けない) とし、同じ名前のタグを `main` のマージコミットに切る
  - Release Note には、リリースした機能と関連する PR を記載する
  ```sh
  gh release create X.Y.Z --target main --title "X.Y.Z" --notes-file <Release Note のファイル>
  ```

## Cloudflare 側の操作

- Cloudflare ダッシュボード (Zero Trust / D1 / R2 / Workers の設定など) での操作は Claude in Chrome (ユーザーの Chrome のブラウザ) で行う
- 秘密情報 (トークン・シークレット) の入力はユーザーが行う

## 不明点の確認

- 不明点や仕様が固まっていない箇所は推測で作業せず、必ず選択式の質問 (AskUserQuestion) でユーザーに確認してから進める
