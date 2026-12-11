# テスト規約

実行コマンドは [バックエンド](../README.md#バックエンドのlintテスト)、[フロントエンド](../README.md#フロントエンドのlintformatテスト)、[Visual Regression](../test/visual/README.md) を参照する。管理対象 worktree では [Compose ラッパー](../.codex/skills/masusono-worktree/SKILL.md#docker-compose) を使う。

- Ruby は `.ruby-version` に合わせる。Docker Compose を優先し、ホストでは `rbenv exec` を使う。
- RSpec で DB 準備が必要なら、先に `RAILS_ENV=test bin/rails db:prepare` を実行する。
- 外部 HTTP は既存の `Microcms::*` Service を再利用し、テストでは WebMock でネットワークを無効化する。実ネットワークに依存するテストを追加しない。
- Usecase spec は原則 `subject(:result) { described_class.call }` を使う。
- 共通 mock / stub は外側の `before` に置き、`context` では差分だけを `let` 等で上書きする。
- 戻り値・例外の検証と同じ振る舞いに対する冗長な interaction expectation を追加しない。
- `before` 内だけで使う値はローカル変数にし、上書きするテストデータだけを `let` にする。
- フロントエンド全テストと Visual Regression は CPU・メモリ競合を避けるため順番に実行する。

## 公開ページを追加・移動するとき

- [Rails ルート](../config/routes.rb)で直接アクセスと再読み込みを確認する。移動・削除なら旧 URL をリダイレクトするか 404 にするか決める。
- [SSR の対象](../config/initializers/inertia_rails.rb)に含めるか判断する。含める場合は JavaScript 無効の初回 HTML で本文・canonical を確認する（[SSR](ssr.md)）。
- 検索に載せる公開 URL か判断し、必要なら [sitemap の URL 一覧](../app/services/sitemap_entries_builder.rb)に反映する。
- [GA4 の公開パス判定](../app/frontend/shared/lib/analytics.js)に含めるか判断する。Inertia 遷移・戻る・進むで正しいパスの `page_view` が重複せず、計測対象外では送られないことを確認する（[GA4](ga4.md)）。
- サイト内リンクでの遷移とブラウザの戻る・進む、履歴がない場合の戻り先、404 からホームへの復帰を確認する。新ルート固有の挙動は既存テストに追加するか、専用テストを足す。

まず worktree のルートで `scripts/check-navigation-smoke.sh` を実行すると、固定データでトップの初回描画、hydration、戻る・進むと戻り先、404 からの復帰、GA4 の計測対象・除外を PC・スマホ設定で確認できます。画像の比較・更新は行いません。

初回は Docker のビルドと依存の導入に時間がかかります。このコマンドは同じ worktree の `backend`・`vite` を撮影用設定で再作成し、終了時に停止します。

このコマンドは調査中の早期確認用です。変更後は従来どおり `scripts/push.sh` を使い、必要な全画面比較を通してください。
