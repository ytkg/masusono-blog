# バックエンドの責務

Controller・Usecase・Service・Model・Concern、API を変更するときに参照する。

- アプリの Controller は1アクションにつき専用 Usecase を1つ呼ぶ。URL の別名は同じ入口を使い、薄い Usecase も許す。Rails のヘルスチェックとルートのリダイレクトは対象外。
- Usecase は対応する Controller と同じ名前空間に置き、Controller 名（Controller を除く）＋アクション名＋Usecase にする。例：`Api::App::OpeningQuizController#show` → `Api::App::OpeningQuizShowUsecase`（`app/usecases/api/app/opening_quiz_show_usecase.rb`）。Usecase spec も同じ階層・ファイル名に揃える。
- microCMS のリソース別 Service は `Microcms::Articles`・`Microcms::Authors`・`Microcms::Media`・`Microcms::WebPush` などに分け、名前空間が表すリソース名をクラス名で繰り返さない（例：`Microcms::Articles::FetchService`）。複数リソースに共通の接続・取得・作成処理は `Microcms` 直下に置き、Service spec も同じ階層に揃える。
- Usecase は Controller からのみ呼び、Usecase 同士・Job・Batch からは呼ばない。共通処理は Service / Model に置く。
- Service の主要な呼び出し口は Usecase と同じく `call` に揃える。単一ページ取得の `page` や更新・削除を表す `upsert` / `delete_by_endpoint` など、明確に異なる操作はその操作の名前を使う。
- Controller は HTTP 入出力・認証・CSRF・セッション・HTTP ステータス・render / redirect、Usecase は処理手順と最終 props / JSON 等のデータ整形を担う。
- Service は利用する画面ではなく、共通する処理の責務・対象ドメインで名前空間を分ける（例：`Articles::CharacterCounter` は記事表示と集計で共用、`Rss::XmlBuilder` は RSS 生成）。API 専用の Service は対応する API 名前空間、外部サービス連携は連携先の名前空間に置く。複数ドメインで共通する小さな検証処理まで無理に分けない。Service spec も同じ階層・ファイル名に揃える。
- Concern は独立した小さい補助メソッドに留め、アクションの処理手順を隠さない。層をまたぐ共通 Concern は `app/services/concerns/` に置く。
- API 変更時は [レスポンス契約](api-response-contract.md) と request spec を更新する。共通エラー・no-store・request ID と upstream 障害の扱いを維持する。

Serializer は現在導入しない。レスポンス契約の変更点は Usecase と request spec の差分として追跡する。

## API 変更手順

1. [レスポンス契約](api-response-contract.md) を更新する。
2. Usecase の整形ロジックを実装・更新する。
3. request spec でキー・型・件数・代表値を固定する。

## microCMS の取得上限

[FetchContentsService](../app/services/microcms/fetch_contents_service.rb) の全件取得（`call`）では、`MICROCMS_MAX_PAGES`（既定100ページ）と `MICROCMS_MAX_TOTAL_COUNT`（既定10,000件）で取得量を制限する。未設定・空文字・正の整数以外は既定値を使う。

上限による打ち切りや不正なページ情報（`limit <= 0` など）を検出した場合、通常は警告を記録して取得済みの範囲を返す。`require_complete: true` ではページごとに件数や取得位置も検証し、不完全な結果は `FetchError`（502）とする。

[記事一覧](api-response-contract.md#get-apiapparticlesoffset0) は `page` で指定の1ページだけを取得する。応答の `limit`・`offset` が要求と一致しない場合も `FetchError`（502）とする。
