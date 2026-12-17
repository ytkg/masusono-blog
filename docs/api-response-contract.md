# API Response Contract

この文書は現行 backend API のレスポンス契約の正本です。

- 対象: 公開記事一覧 API、本棚 API、Navigation failure API、Users API、管理ミニアプリ API、増田RUN Rankings API、Web Push API、`GET /sitemap.xml`、`GET /feed.xml`
- 目的: 内部実装変更時でも外部契約（キー/型/意味）を維持する

Usecase は各 Controller アクション専用の入口としてレスポンスデータを整形する。HTTP ステータス、認証・CSRF・セッション、render は Controller が担う。内部の Usecase 戻り値に HTTP ステータスを含めず、この文書の公開レスポンス・ステータスは維持する。

## GET /api/app/articles?offset=0

トップページの追加読み込み用。認証不要。`offset` は0以上の整数（省略時0）で、公開日時の降順に1回10記事まで取得する。不正なoffset（配列・オブジェクト等も含む）は取得前に400と共通エラー形式（`invalid_request`）で拒否する。microCMSから取得するのもこの1ページだけで、全件取得はしない。

Response: `{ "articles": Array<Article>, "pagination": { "nextOffset": Integer | null } }`

`articles` はトップページと同じ記事形式（本文・著者・文字数・読了時間を含む）。`nextOffset` は次回取得位置で、末尾では `null`。初回の `GET /` も同じデータをInertia propsとして返す。すべて `Cache-Control: no-store` を返し、upstreamエラーには共通のエラー形式を使う。microCMSのコンテンツ取得がHTTP成功でも、本文が不正JSON・オブジェクトでない・`contents` が配列でない・要素がオブジェクトでない場合は、正常0件に変換せず502 (`upstream_server_error`) を返す。この検証は全件取得とRUNの件数限定取得にも共通。`contents: []` は正常0件。全件取得とRUN限定取得はmetadataなしの旧形式も受け付けるが、ページ指定取得には要求と一致するmetadataが必要。

`characterCount` と `readingTimeMinutes` は、空白・不可視文字のみの書記素、script/style/template/noscript/iframeの本文、`hidden` 属性のある部分木を除いて計算する。`aria-hidden` だけでは視覚的な本文を除外しない。CSSによる表示判定は行わず、`content` のHTML自体は維持する。

検索、RSS、サイトマップは全記事、著者別ページはその著者の記事全件を対象とする（全件取得の上限は README の microCMS ページング保護を参照）。

## GET /api/app/sentence_articles

ホームの「書き出し」欄で全期間の記事を取得する。認証不要。Response: `{ "articles": Array<{ "id": String, "content": String }> }`。記事0件は空配列。全件取得の上限は既存の microCMS ページング保護と同じ。ブラウザは全記事から書き出しを抽出してシャッフルし、初期表示から全期間を候補にする。`Cache-Control: no-store` と upstream の共通エラー形式を維持する。

## GET /api/app/opening_quiz

「これって誰の書き出し？」の起動時に取得する。認証不要。公開著者の表示名と、公開取得できる全記事を対象とする。現行の公開著者と照合できない記事、タイトルが空の記事は省略する。書き出しの抽出と空文・名乗り・重複の除外はブラウザで行う。`Cache-Control: no-store` と upstream の共通エラー形式を維持する。

Response: `{ "authors": Array<{ "id": String, "name": String }>, "articles": Array<{ "id": String, "title": String, "authorId": String, "content": String }> }`

## GET /api/app/editorial_articles

日本時間の掲載期間に該当する週の特集を返す。掲載枠がない日は microCMS に問い合わせず、`theme` と `introduction` は空文字、`articles` は空配列を返す。ホームの「よりぬき」は同じデータを初回HTMLに含める。認証不要。内容が取得できた記事だけを設定順で返し、取得可能な記事がなければ `articles` は空配列。レスポンスは `Cache-Control: no-store` を返し、upstream 障害は共通エラー形式で返す。

Response: `{ "theme": String, "introduction": String, "articles": Array<Article> }`

## GET /api/app/calendar_articles

ホームの「こよみ」欄用。認証不要。全期間の記事を取得し、日本時間の公開日の月日でまとめる。全件取得の上限は既存の microCMS ページング保護と同じ。ホームの初回HTMLを表示した後、ブラウザで取得する。

Response: `{ "groups": Array<{ "monthDay": String, "articles": Array<Article> }> }`

`monthDay` は `MM/DD`。グループは1月1日から12月31日へ昇順、各グループ内の記事は公開日時の降順。記事形式はフィードと同じで年月日も維持する。公開日がない記事・暦に存在しない公開日の記事と記事がない月日は省略し、2月29日は記事があれば含める。記事0件は `groups: []`。`Cache-Control: no-store` と upstream の共通エラー形式を維持する。

## Users API

### GET /api/app/users/:user_id.json

| key | type | nullable | note |
| --- | --- | --- | --- |
| `userId` | `String` | No | リクエストしたユーザーID |
| `name` | `String` | Yes | 表示名。未登録の場合は `null` |

### POST /api/app/users.json

- Request: `{ "userId": "String", "name": "String" }`
- 両項目は空白だけの値を除く必須の文字列。文字列以外は文字列化せず `400 Bad Request` と共通エラー形式（`invalid_request`）で拒否する。
- Response (`201 Created`): `{ "id": "String", "userId": "String", "name": "String" }`

## GET /api/app/masuda_run/rankings.json

- Response: `Array<Ranking>`

### Ranking

| key | type | nullable | note |
| --- | --- | --- | --- |
| `userId` | `String` | No | ユーザーID |
| `name` | `String` | No | 表示名。未登録または空の場合は `userId`、`userId` も空の場合は `NO NAME` |
| `score` | `Numeric` | No | スコア |
| `rankedAt` | `String` | No | 形式: `YYYY/MM/DD` |
| `rank` | `Integer` | No | 順位 |

## POST /api/app/masuda_run/rankings.json

- Request: `{ "userId": "String", "score": Integer }`
- `userId` は空白だけの値を除く必須の文字列。文字列以外は `400 Bad Request` で拒否する。`score` は0以上の整数（整数として解釈できる文字列や `1.0` のような整数値も受け付ける）。端数のある数値は切り捨てずに拒否する。
- Response (`201 Created`): `{ "id": "String", "userId": "String", "score": Integer }`
- ランキング登録成功後、同じ `userId` にスコア全額をポイント付与する（0点は対象外）。付与失敗でもランキング登録は成功とし、失敗をログに記録する。付与 API に冪等性がないため自動再送しない。
- 不正な入力は `400 Bad Request` と共通エラー形式（`invalid_request`）。

## 管理ミニアプリ API

Rails セッションを使い、認証トークンはレスポンスに含めない。すべて `Cache-Control: no-store` を返し、エラーは下記の共通形式とする。

- `GET /api/app/management/session`: `{ "authenticated": Boolean, "csrf_token": String }`。未ログインでも取得できる。
- `POST /api/app/management/session`: `{ "username": String, "password": String }` と `X-CSRF-Token` を送る。成功時は GET と同じ形式を返す。
- `GET /api/app/management/media?page=1&q=...&token=...`: ログイン必須。`{ "media": Array, "total_count": Integer, "has_more": Boolean, "next_token": String | null, "page": Integer, "query": String }` を返す。`q` はファイル名検索、`page` は1始まりで1回に20件取得する。追加読み込みには前回の `next_token` を指定できる。各メディアには `id`、`url` と、存在する場合は `width`、`height`、`createdAt`、`updatedAt`、`alt`、`tags` を含む。
- `GET /api/app/management/articles?page=1&q=...&status=...`: ログイン必須。`{ "articles": Array, "total_count": Integer, "has_more": Boolean, "page": Integer, "query": String, "status": String }` を返す。`status` は `all`、`published`、`draft`、`published_and_draft`、`closed` のいずれかで、`q` と組み合わせられる。各記事には `id`、下書きがあればそのタイトルを優先した `title`、`status`（`PUBLISH`、`DRAFT`、`PUBLISH_AND_DRAFT`、`CLOSED`）、`updated_at` を含む。サーバー側で全件を結合・並べ替えるため、追加読み込み後も検索・絞り込み・更新日時降順が維持される。
- `GET /api/app/management/articles/:id`: ログイン必須。`{ "article": Object, "authors": Array<{ id, name }> }`。記事は `id`, `status`, `editable`, `content_editable`, `revision` と、編集対象なら `title`, 生の HTML `content`, `author_id`, `published_at` を返す。公開中・未公開のみ編集可能。公開中かつ下書きあり・公開終了は編集不可。下書きキーはサーバー内だけで使用する。`content_editable` はマネジメント API の API情報取得で新リッチエディタと確認できた場合のみ true。
- `PATCH /api/app/management/articles/:id`: ログインと `X-CSRF-Token` 必須。`{ "article": { title?, content?, author?, publishedAt? }, "revision": String }`。著者は登録済み著者IDまたは null、公開日時は現在以前の ISO 8601。変更した項目だけ更新し、タグ・公開ステータスには触れない。成功応答は GET と同じ。競合・編集対象外は `409`、入力・本文形式エラーは `422`、upstream エラーは `502` と共通エラー形式。API 間に原子的な更新保証はなく、保存直前の更新日時・状態で競合を検出する。送信タイムアウトは `save_uncertain` として再保存前の状態確認を求める。PATCH 成功後の再取得・保存内容の照合に失敗した場合は `article.save_uncertain: true`、`revision: null` を返し、入力を残して再読み込みを求める。
- `POST /api/app/management/media`: ログイン必須。CSRF トークンを `X-CSRF-Token`、画像1件を multipart/form-data の `file` で送る。画像以外と5MB超は `422`、microCMS への送信失敗は `502` を `{ "error": { "code": String, "message": String, "request_id": String } }` で返す。成功時は `201` と `{ "media": Object }` を返す。API キー・認証トークンはレスポンスに含めない。

## Web Push API

### GET /api/app/web_push/vapid_key.json

| key | type | nullable | note |
| --- | --- | --- | --- |
| `publicKey` | `String` | No | VAPID公開鍵。Push subscriptionの作成にだけ使用する |

### GET /api/app/web_push/subscription.json

- Query: `endpoint`（ブラウザのPush subscriptionのendpoint、必須）
- Response (`200 OK`): `{ "subscribed": Boolean }`
- サーバーの配信対象に登録されているかを返す。設定画面ではブラウザ側の購読が存在する場合に確認し、未登録なら通知OFFとして再登録できる。
- 取得失敗は共通のエラー形式で返し、未登録として扱わない。

### POST /api/app/web_push/subscription.json

- Request: `{ "subscription": { "endpoint": "String", "keys": { "p256dh": "String", "auth": "String" } } }`
- Response (`201 Created`): `{ "id": "String" }`
- endpointと鍵は空でない文字列のみ受け付け、他の型は文字列へ変換せず共通`400 invalid_request`で返す。前後の空白を除いた上限はendpoint 2,000文字、各鍵1,000文字。
- 作成成功応答に空でない文字列IDがなければ共通`502 upstream_server_error`で返す。書き込み済みの可能性があるため、サーバーで自動再送しない。

### DELETE /api/app/web_push/subscription.json

- Request: `{ "endpoint": "String" }`
- Response: `204 No Content`
- 取得一覧の全IDを検証してから削除を開始する。不正IDは共通502とし、この検証での部分削除を防ぐ。削除開始後のHTTP失敗をロールバックするものではない。

## GET /sitemap.xml

- Content-Type: `application/xml; charset=utf-8`
- Response: XML sitemap。記事・著者の各IDは最初の項目を採用し、同じURLを重複出力しない。
- `lastmod` は空でない改訂日時・更新日時・公開日時の順に選び、有効な日時だけを出力する。
- 日付の整形・集計には年月日のそろった値を使う。年や日付を欠く値に現在日時を補完しない。表示日付は元の値を保持し、日付による集計は対象から除く。
- RSSの `pubDate` とサイトマップの `lastmod` は、年月日を欠く値や存在しない閏日・月末を省略する。記事項目自体と `Cache-Control: no-store` は維持する。

## GET /feed.xml

- Content-Type: `application/rss+xml; charset=utf-8`
- Response: RSS 2.0 feed
- 対象: ブログ記事全件。同じ記事IDが重複した場合は最初の項目を採用する。

## Error contract

エラー時は次の JSON 形式を維持する。

```json
{
  "error": {
    "code": "upstream_timeout",
    "message": "Upstream service request timed out.",
    "request_id": "7c4f8b7e-6d38-4a17-b6a1-1db1f31c2a6e"
  }
}
```

| key | type | nullable | note |
| --- | --- | --- | --- |
| `error.code` | `String` | No | エラー種別 |
| `error.message` | `String` | No | 表示/記録用メッセージ |
| `error.request_id` | `String` | No | Rails の request id。ログ相関に使う |

## Cache contract

`ApiController` 配下のレスポンスは `Cache-Control: no-store` を返す。

- エラー時も `Cache-Control: no-store`

## README との整合性チェック

APIパスは次の2ファイルで一致させる。

- `README.md`
- `docs/api-response-contract.md`

確認コマンド（リポジトリルートで実行）:

```bash
git grep -nE "(/api/app/users/:user_id\\.json|/api/app/masuda_run/rankings\\.json)" -- README.md docs/api-response-contract.md
git grep -nE '(^|`)/app/(users|masuda_run/rankings)\.json' -- README.md docs/api-response-contract.md || true
```

## POST /api/app/navigation_failures

公開ページの画面遷移の異常を記録する診断用 API。認証・セッションを使わない。成功は `204 No Content`、不正な種別・必須オブジェクト欠落は `400` と共通エラー形式 (`invalid_request`)、2048 bytes 超は `413`、同一 IP の1分間20件超は `429` と共通エラー形式 (`rate_limited`)。すべて `Cache-Control: no-store`。レート制限はプロセス内で、Cloud Run インスタンス間では共有しない。

Request: `{ "failure": { ... } }`

- `kind`: 必須。`http_exception`、`network_error`、`navigation_stalled`、`navigation_slow`、`navigation_interrupted`、`module_load_error`。
- `path`, `source_path`: 公開ページのパスだけ。クエリ・フラグメント・外部 URL・非公開 API パスは記録しない。
- `status`: HTTP ステータス (100〜599)、通信失敗では省略。
- `response_request_id`: 失敗した応答の `X-Request-Id`。100 bytes 以下の英数字・`_`・`-`。
- `content_type`: MIME type のみ。100 bytes 以下。
- `prefetch`, `prefetch_in_flight`, `online`, `service_worker`: Boolean。
- `elapsed_ms`: 遷移開始を観測してから失敗までの経過時間 (0〜86,400,000)。前景は `before`、先読みは `start` を起点とし、開始を観測できない場合は省略する。従来のページ読み込み起点の記録とは意味が異なるため、過去ログと比較する際はリビジョンを区別する。

フッター遷移の診断では次の任意項目も受理する。従来のクライアントには必須項目を追加しない。

- `stage`: 最後に到達した段階。`release`、`tap`、`request`、`response`、`data_ready`、`module_start`、`module_end`、`commit`、`frame`。
- `release_ms`, `tap_ms`, `request_ms`, `response_ms`, `data_ready_ms`, `module_start_ms`, `module_end_ms`, `commit_ms`, `frame_ms`: 指離し（pointerup）、またはクリックを起点とする各段階の経過時間（整数、0〜86,400,000）。未到達・観測不能な段階は省略。背景にいた時間は除外し、この診断の `elapsed_ms` も同じ時計を使う。
- `data_source`: `cached`、`in_flight`、`network`。先読み済み・先読み中・通常通信を区別する。
- `standalone`, `backgrounded`, `recovered`: Boolean。PWA表示、遷移途中の背景化、保存記録の次回起動での再送を表す。
- `build_version`: ビルド日時（JST）の12桁数字。
- `controller_state`: Service Worker controller の `none`、`installing`、`installed`、`activating`、`activated`、`redundant`。
- `visibility`: `visible` または `hidden`。
- `since_resume_ms`: 直前の可視状態への復帰からタップまでの時間（整数、0〜86,400,000）。復帰を観測していなければ省略。

不正な任意項目と未知のキーは記録から除外する。本文・Cookie・トークン・検索語・例外メッセージは送信しない。標準のパラメータログでは `failure` 全体をフィルタし、検証済み項目だけを `navigation_failed` イベントに出す。

## GA4 計測可否

`GET /api/app/analytics.json` は現在の `user_id` Cookie のUUIDについて
`{ "allowed": true }` または `{ "allowed": false }` のみを返す。
IDなし・不正ID・除外対象は false。クエリでのID指定は受け付けない。
除外一覧やプロフィールは返さず、共通の `Cache-Control: no-store` を維持する。

## 本棚 API

- `GET /api/app/bookshelf`: `{ "books": Array<{ "isbn": String, "title": String, "author": String, "amazonUrl": String, "articles": Array<{ "id": String, "title": String, "publishedAt": String }> }>, "partial": Boolean }`。公開記事全件の本文リンクを検証済みISBN-13で集約する。公開日時が空・不正、または存在しない暦日の記事は除外し、翌月へ丸めない。初登場日時降順、同日時は基準記事ID昇順・本文リンク順。対応記事は公開日時降順・同日時はID昇順。openBDの同一ISBNの書名・著者がそろう本だけを返す。正常0件は空配列、一部取得失敗は取得できた本と `partial: true`、失敗により表示できない場合は共通upstreamエラー。
- `GET /api/app/bookshelf/:isbn/cover`: `{ "cover": { "imageUrl": String, "googleBooksUrl": String, "removalContactUrl": String } | null }`。Google BooksのISBN一致画像のみ返す。設定不足・画像なし・照合不可・通信障害はいずれも `null`。書誌・記事リンクの表示を妨げない。Googleの429は共通形式の503 (`upstream_rate_limited`) とし、クライアントはその起動中の追加表紙照会を止める。

どちらも認証不要・`Cache-Control: no-store`。認証情報を返さず、永続保存しない。運用条件と制限は [本棚](bookshelf.md) を参照。

## POST /api/app/masuda_tataki/points.json

- Request: `{ "userId": "String", "score": Integer }`。ユーザーIDは空白だけを除く1〜200文字、スコアは0以上の安全な整数（整数文字列も可）。
- Response (`201 Created`): `{ "userId": "String", "score": Integer }`。スコア全額をポイント付与する。0点は付与しない。
- 不正入力は400 (`invalid_request`)、付与失敗は502 (`upstream_error`) と共通エラー形式。すべて `Cache-Control: no-store`。
- ゲーム終了時に1回送信し、途中終了では送信しない。失敗しても結果表示と再プレイを維持する。冪等性がないため自動再送しない。

## GET /numbers

Inertia props の `metrics.distribution` は固定順の11区間。各要素は
`{ minChars: Integer, maxChars: Integer | null, articles: Integer }`。
0〜199字から200字刻みで、最後は2,000字以上（`maxChars: null`）。
0本の区間も返し、合計は全体の記事数と一致する。文字数定義・対象記事・1時間キャッシュは既存集計と共有。
正常0件は全区間0本、取得失敗は既存のエラー応答を維持し、0本へ変換しない。
