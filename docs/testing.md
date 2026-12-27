# テスト規約

## 検証コマンド

リポジトリルートで実行します。管理対象 worktree では `docker compose` を [Compose ラッパー](../.codex/skills/masusono-worktree/SKILL.md#docker-compose) に置き換えてください。起動前の新規環境では、先に `docker compose run --rm vite npm ci --no-audit --no-fund` で共有ボリュームに依存関係を入れます。

### ホストでの一括検証

[ホストのセットアップ](../README.md#docker-を使わない場合)後に実行します。

```bash
rbenv exec bin/ci
```

[config/ci.rb](../config/ci.rb) はセットアップ、RuboCop、bundler-audit、Brakeman、テストDB準備、
RSpec（カバレッジ付き）、ESLint、Prettier、カバレッジバッジのテスト、Vitest（カバレッジ付き）、本番 SSR バンドルのテストを順に実行します。
bundler-audit は既知の脆弱性を検出すると失敗し、現行設定に ignore はありません。
Brakeman は警告または解析エラーで失敗します。`npm audit` はこのチェックに含みません。

### バックエンドのLint/テスト

```bash
docker compose run --rm backend bundle exec rubocop
docker compose run --rm -e RAILS_ENV=test backend bin/rails db:prepare
docker compose run --rm -e RAILS_ENV=test backend bundle exec rspec
```

### フロントエンドのLint/Format/テスト

```bash
docker compose run --rm vite npm run lint
docker compose run --rm vite npm run format:check
docker compose run --rm vite npm test
docker compose run --rm vite npm run test:ssr
```

自動整形でファイルを書き換える場合は `docker compose run --rm vite npm run format` を使います。

Vitest の同時実行数はローカルで最大2、`CI` 環境で最大4です。Docker 上で
Rails・ブラウザとリソースを共有するため、CPU数だけで並列数を増やさず、同時に生成する jsdom 環境を抑えます。
フロントエンド全テストと Visual Regression は順番に実行してください。
他の worktree でも重い検証を同時に実行している場合は、終了を待つか、
`npm test -- --maxWorkers=1` でさらに並列数を減らせます。

[全画面比較](../test/visual/README.md) は `bin/ci` に含まれません。

## テストの書き方

- Request spec は対応する Controller と同じ名前空間・リソース名に置く（例：`Api::App::OpeningQuizController` → `spec/requests/api/app/opening_quiz_spec.rb`）。リソース内の特定の契約はファイル名に補足を付けてよい。複数 Controller を横断する共通契約は `spec/requests/contracts/`、認証から保護された操作までを検証する管理機能の横断シナリオは `spec/requests/admin/management_spec.rb` にまとめる。
- 外部 HTTP は既存の `Microcms::*` Service を再利用し、テストでは WebMock でネットワークを無効化する。実ネットワークに依存するテストを追加しない。
- `it` は日本語で、期待する振る舞いを具体的に書く（例：「存在しない記事に404を返す」）。匿名の `it` は使わず、`context` は「〜の場合」で条件を表す。
- Unit / Service / Usecase spec は対象メソッドを `describe ".call"`（インスタンスメソッドは `"#method"`）で表し、1つの処理の結果を検証するときは原則 `subject(:result) { described_class.call(...) }` を使う。複数メソッドを持つオブジェクトや複数回の呼び出しの検証では、意味のある subject 名や明示した呼び出しを使う。
- Request spec では、原則 example 内で `get` / `post` 等を実行する。ログインなど複数ステップの共通処理はヘルパーにしてよい。Rails のレスポンスは `response.parsed_body` と `have_http_status` を使う（生の Rack レスポンスなどにはその型の API を使う）。
- 共通 mock / stub は外側の `before` に置き、`context` では差分だけを `let` 等で上書きする。複数 example / context で共有・上書きする値は `let`、1つの example や `before` 内だけで使う値はローカル変数にする。
- 型が分かっているダブルは `instance_double` / `class_double` を用いる。戻り値・例外や観測できる結果を優先し、外部保存・通知など仕様上意味のある副作用は `have_received` 等で検証する。同じ振る舞いに対する冗長な interaction expectation を追加せず、`ordered` は処理順序自体が契約の場合に限る。
- 1 example では1つの振る舞いを検証する。関連する複数の `expect` はまとめてよい。数値だけを上げるための無意味なカバレッジ用テストは追加しない。

## 公開ページを追加・移動するとき

- [Rails ルート](../config/routes.rb)で直接アクセスと再読み込みを確認する。移動・削除なら旧 URL をリダイレクトするか 404 にするか決める。
- [SSR の対象](../config/initializers/inertia_rails.rb)に含めるか判断する。含める場合は JavaScript 無効の初回 HTML で本文・canonical を確認する（[SSR](ssr.md)）。
- 検索に載せる公開 URL か判断し、必要なら [sitemap の URL 一覧](../app/services/sitemap/entries_builder.rb)に反映する。
- [GA4 の公開パス判定](../app/frontend/shared/lib/analytics.js)に含めるか判断する。Inertia 遷移・戻る・進むで正しいパスの `page_view` が重複せず、計測対象外では送られないことを確認する（[GA4](ga4.md)）。
- サイト内リンクでの遷移とブラウザの戻る・進む、履歴がない場合の戻り先、404 からホームへの復帰を確認する。新ルート固有の挙動は既存テストに追加するか、専用テストを足す。

まず worktree のルートで `scripts/check-navigation-smoke.sh` を実行すると、固定データでトップの初回描画、hydration、戻る・進むと戻り先、404 からの復帰、GA4 の計測対象・除外を PC・スマホ設定で確認できます。画像の比較・更新は行いません。

初回は Docker のビルドと依存の導入に時間がかかります。このコマンドは同じ worktree の `backend`・`vite` を撮影用設定で再作成し、終了時に停止します。

このコマンドは調査中の早期確認用です。変更後は従来どおり `scripts/push.sh` を使い、必要な全画面比較を通してください。
