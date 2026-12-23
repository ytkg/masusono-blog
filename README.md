# masusono-blog

[![ruby coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fytkg%2Fmasusono-blog%2Fcoverage-badges%2Fruby.json)](https://github.com/ytkg/masusono-blog/actions/workflows/backend-rspec.yml)
[![frontend coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fytkg%2Fmasusono-blog%2Fcoverage-badges%2Ffrontend.json)](https://github.com/ytkg/masusono-blog/actions/workflows/frontend-vitest.yml)

masusono-blog の Rails アプリケーションです。公開ページは Inertia + React/Vite で提供し、一部の機能を JSON API、RSS、サイトマップとして提供します。

[目的別の目次](docs/README.md) · [変更作業のルール](AGENTS.md) · [テスト規約](docs/testing.md) · [API レスポンス契約](docs/api-response-contract.md)

## ローカル開発

コマンドはリポジトリルートで実行します。記事の取得には Rails credentials の `microcms.api_key` が必要です。起動する環境で `config/credentials.yml.enc` を復号できるようにしてください。新しい worktree には Git 管理外の `config/master.key` は引き継がれません。鍵や環境ファイルはコミットしないでください。

### 変更作業用の worktree

メインの作業ディレクトリで [専用 worktree](.codex/skills/masusono-worktree/SKILL.md) を作成します。`example-task` は作業名に置き換えてください。

```bash
.codex/skills/masusono-worktree/scripts/create-worktree.sh example-task
cd .worktrees/example-task
.codex/skills/masusono-worktree/scripts/compose.sh up --build -d
```

作成時に表示された **Backend** の URL を開きます。ポートは `.env.worktree` の `BACKEND_PORT` と `VITE_PORT` で確認できます。以降の手順でも `docker compose` は上記の `compose.sh` に置き換えてください。

### 通常の Docker Compose

```bash
docker compose up --build
```

既定では Rails は http://localhost:3000、Vite は http://localhost:3036 で起動します。初回は Vite の依存関係のインストールを待ってから Rails が起動します。DB の準備が必要な場合は `docker compose run --rm backend bin/rails db:prepare` を実行してください。

### Docker を使わない場合

Ruby は [.ruby-version](.ruby-version) に合わせ、Node.js は Compose と同じ 22 系を使います。初回は Ruby と JavaScript の依存関係をそれぞれ準備します。

```bash
rbenv exec bin/setup --skip-server
npm ci
```

`bin/dev` は Rails のみを起動します。別々のターミナルで `rbenv exec bin/dev` と `npm run dev` を実行してください。

## 検証と PR

ホストで依存関係を準備したら、`rbenv exec bin/ci` で主要なチェックをまとめて実行できます。
[個別の検証コマンド](docs/testing.md#検証コマンド)と[カバレッジ](docs/coverage.md)も参照してください。

変更をコミットしたら `scripts/push.sh` で push します。画面変更時は [Visual Regression](test/visual/README.md) の全画面比較が実行されます。

## 主な参照先

- 画面の実装は [フロントエンドの構成](app/frontend/README.md) と [SSR・記事一覧のページング](docs/ssr.md)
- API の変更は [バックエンドの責務と変更手順](docs/architecture.md) と [レスポンス契約](docs/api-response-contract.md)
- 記事の管理は [管理ミニアプリ](docs/management.md) と [記事バックアップ・タグ更新](docs/article-backup.md)
- デプロイは [Cloud Run](docs/deployment.md) と [PR ステージング](docs/staging-deployment.md)

## 旧 backend ディレクトリからの移行

Rails アプリケーションはリポジトリ直下に配置しています。`app/frontend/` を含め、コマンドはリポジトリルートで実行します。

既存 checkout の `backend/` にある Git 管理外のファイルは、Git の更新では移動されません。旧 `backend/` は Git・Docker・Cloud Run の除外対象として残し、秘密情報や古い DB の誤取り込みを防ぎます。必要な `config/master.key`・環境ファイル・`storage/` のローカル DB は、起動前に新しい配置先に同名ファイルがないことを確認して個別に移してください。不要なログやビルド出力は再生成できます。管理対象 worktree の再生成可能なデータは、通常の片付け手順に従います。
