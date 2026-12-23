# ドキュメント目次

作業に必要な項目だけを参照してください。コマンドはリポジトリルートで実行します。

## 開発と検証

| 作業 | 参照先 |
| --- | --- |
| ローカル環境を準備する | [起動手順](../README.md#ローカル開発)、[変更作業のルール](../AGENTS.md)、[worktree の作成と片付け](../.codex/skills/masusono-worktree/SKILL.md) |
| バックエンド・API を変更する | [責務・変更手順・microCMS の取得上限](architecture.md)、[レスポンス契約](api-response-contract.md) |
| 画面を追加・変更する | [フロントエンドの構成](../app/frontend/README.md)、[公開ページの確認項目](testing.md#公開ページを追加移動するとき)、[SSR と記事一覧のページング](ssr.md) |
| テストを書く・実行する | [検証コマンドとテスト規約](testing.md)、[全画面比較](../test/visual/README.md)、[カバレッジ](coverage.md) |
| テストの不足を調べる | [監査記録](testing-audit.md)、[監査時点のファイル一覧](testing-audit-inventory.md) |
| 改善候補を選ぶ | [改善バックログ](improvement-backlog.md) |

## 記事と機能

| 作業 | 参照先 |
| --- | --- |
| 記事や画像を管理する | [管理ミニアプリと必要な権限](management.md)、[記事バックアップとタグ更新](article-backup.md) |
| 記事の共有画像を確認する | [OGP 画像の生成とプレビュー](article-ogp.md) |
| 著者情報を更新する | [著者プロフィール更新手順](zukan-profile-update.md) |
| 限定ロゴを切り替える | [表示設定](display-settings.md) |
| 本棚の書誌・表紙を確認する | [本棚の設定と削除窓口](bookshelf.md) |
| ゲームの仕様を調べる | [増田スロット「増田の野望」](games/masuda-slot.md)、[Greed](games/greed.md) |
| 通知を設定・送信する | [Web Push](web-push.md) |

## デプロイと運用

| 作業 | 参照先 |
| --- | --- |
| デプロイ先と実行条件を確認する | [Cloud Run と CI の判定](deployment.md)、[PR ステージング](staging-deployment.md) |
| 本番環境の設定を調べる | [HTTPS と Host Authorization](production-https-host-authorization.md)、[ウォーム維持の方針](cloud-run-warmup-strategy.md) |
| 画面遷移の失敗を調べる | [復旧 UI と Cloud Logging](navigation-error-diagnostics.md) |
| PWA のキャッシュを更新する | [Service Worker 更新手順](service-worker-versioning.md) |
| アクセス解析を設定する | [GA4](ga4.md) |

## 更新ルール

- 共通ルールは [AGENTS.md](../AGENTS.md)、概要と起動方法は [README](../README.md)、個別の仕様・手順は各文書に置く。
- 新しい手順や設計判断は目的に合う行へ追加し、文書を移動したら参照元のリンクも更新する。
- API の契約変更時は [レスポンス契約](api-response-contract.md) と request spec を同時に更新する。
- 優先度や未完了項目が変わったら [改善バックログ](improvement-backlog.md) を更新する。
