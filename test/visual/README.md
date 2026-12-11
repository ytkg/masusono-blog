# 公開ページのスクリーンショットテスト

Playwright が実際の Rails URL を開き、PC とスマートフォンの初期表示範囲、対象要素、スクロール先を比較します。撮影用ブラウザには日本語明朝フォントを導入し、縦書きの表示を固定します。撮影用サーバーでは `VISUAL_TEST=1` を指定し、`test/visual/fixtures.rb` の固定データを使います。この設定は開発環境の撮影用サーバーにだけ適用されます。外部の microCMS や管理者資格情報は不要です。

## worktree で実行

worktree のルートから実行します。初回は Playwright の Docker イメージを取得するため時間がかかります。

```bash
scripts/check-visual.sh
```

このコマンドは撮影用サーバーを再作成し、起動時にビルドした同じ成果物でPC・スマートフォンの全テストを比較します。SSR起動後の再ビルドで参照中のファイルが置き換わることを防ぎます。引数を受け付けないため、最終検証での `--grep`・`--project` による対象漏れや、基準画像の自動更新を防ぎます。調査中の絞り込みは Compose ラッパーから直接実行できますが、最終検証は全比較に戻してください。

終了時は成功・失敗・Ctrl+CやSIGTERMによる中断のいずれでも、その worktree の
`backend`・`vite` を停止します。起動途中で失敗した場合も停止を試みます。
コンテナ・ボリューム・worktreeは保持されます。テストの失敗コードは維持し、
テスト成功後に停止だけが失敗した場合もコマンドは失敗として終了します。
このコマンドは同じ worktree の起動済みサーバーも停止するため、検証後に開発を再開する場合は
Compose ラッパーで起動し直してください。

通常のリポジトリで実行する場合は、`docker compose -f compose.yml -f compose.visual.yml up --build -d backend vite`、続いて `docker compose -f compose.yml -f compose.visual.yml run --build --rm visual` を使います。

Compose ラッパーや通常の `docker compose` で直接実行した場合は自動停止しません。
検証後に同じ Compose 設定で `stop backend vite` を実行してください。

## push 前の検証

変更・基準画像の差分を確認してコミットしたら、worktree ルートで `scripts/push.sh` を実行します。全画面の最終比較はこの push 時の1回にまとめ、同じ内容でコミット前に `scripts/check-visual.sh` を重ねて実行する必要はありません。調査中の絞り込みは最終比較の代わりにはなりません。

`push.sh` は現在のブランチと `origin/main` の共通祖先からの差分を調べ、`app/`（フロントエンド・ビュー・ページのデータを返す処理を含む）・`config/`（ルート・Rails設定）・`public/`（公開ファイル）・`Gemfile` / `Gemfile.lock`（Ruby依存）・基準画像・撮影設定などに変更があれば `scripts/check-visual.sh` を実行します。全比較が失敗すると push を中止します。初回の push と追加修正の push の両方で同じ確認を行います。追跡ファイルに未コミット変更がある場合も中止します。

基準画像は自動更新しません。失敗した実画像・差分画像を確認し、意図した変更の画像だけを更新してコミットした後、再度 `scripts/push.sh` を実行してください。画像更新直後の全比較も push ラッパーで行い、手動で同じ全比較を追加しないでください。これにより、最初の比較で止まって撮影できなかった長文の詳細・本文展開なども含めて検証できます。

これは push 用のラッパーで、Git hook の自動インストールは行いません。通常の `git push` はこの確認を通らないため、エージェントの作業規約でも `scripts/push.sh` の使用を指定しています。GitHub の全画面比較も引き続き実行します。

ラッパーの失敗時の push 停止、追加 push、対象判定、引数拒否、成功・失敗・中断時のサーバー停止は `python3 scripts/test_visual_gate.py` で検証できます。ローカルの一時 Git リポジトリを使用し、Docker・ネットワークは不要です。このテストも `frontend-visual` CI で実行します。

撮影用 Rails イメージは `Dockerfile.visual-backend` で依存ライブラリだけを用意し、アプリは worktree からマウントします。CI ではフロントのビルドを Vite サービス起動時の1回にまとめ、比較ステップは `npx playwright test` で起動済みサービスが用意したビルドを使います。ローカルの `npm run test:visual` と基準画像更新コマンドは、起動後のソース変更にも対応できるよう引き続きビルドします。

GitHub Actions は desktop / mobile をそれぞれ `--shard=1/2`・`--shard=2/2` で2分割し、計4ジョブを別ランナーで実行します。`fullyParallel: true` によりファイル内のテストも分配し、4ジョブすべての成功で全比較を確認します。失敗時の artifact は `visual-test-results-desktop-1` / `visual-test-results-desktop-2` / `visual-test-results-mobile-1` / `visual-test-results-mobile-2` です。Docker のキャッシュも画面種別・分割番号ごとに分け、同時書き込みの競合を避けます。ローカルの全比較は分割せず実行します。

撮影用の Vite・依存初期化には Node.js 22 の slim イメージを使い、Vite の起動確認は Node.js の HTTP リクエストで行います。従来の `curl -f` と同じくリダイレクトは追わず、HTTP 400 以上と通信失敗を起動失敗とします。CI は npm のダウンロードを `tmp/npm-cache` に保存してロックファイルごとに再利用し、依存の導入自体は毎回 `npm ci` で行います。ローカルの Compose ラッパーでは、取得キャッシュを `.worktrees/.visual-npm-cache` に保存し、専用 worktree を片付けた後も再利用します。インストール先の `node_modules` は worktree ごとの専用ボリュームです。

テストはファイル内も含めて並列実行し、公開リポジトリの4コアCIでは4ワーカー、ローカルでは他の開発環境とリソースを共有するため1ワーカーを使います。各テストのブラウザコンテキストとモックは独立させ、共有する撮影用データは変更しません。全画面比較を2ワーカーで実行する場合は `VISUAL_WORKERS=2 scripts/check-visual.sh` を使います。`scripts/push.sh` にも同じ環境変数を渡せます。

コピー通知の自動終了・表示保持とRuby実行の警告は、Playwrightの仮想時計を進めて検証します。実時間で数秒待たずに、同じ時間経過後の振る舞いと基準画像を確認します。

## 基準画像の更新

画面変更が意図したものか確認したうえで、次を実行します。

```bash
.codex/skills/masusono-worktree/scripts/compose.sh -f compose.visual.yml run --build --rm visual npm run test:visual:update
```

基準画像は [public_pages.visual.js-snapshots](./public_pages.visual.js-snapshots) に保存し、テストコードと一緒に Git で管理します。差分が意図した変更なら、更新された画像を同じ PR でレビューしてください。CI は基準画像を自動更新しません。

画面の見た目を変更した場合は、対象画面が未登録なら比較テストを追加し、差分が意図した変更だった場合に限り基準画像を更新します。変更と基準画像を確認してコミットし、`scripts/push.sh` による全画面の通常比較を成功させてから PR を作成・更新してください。比較に失敗した変更は push されません。修正したらコミットして同じラッパーで再検証します。GitHub Actions の `frontend-visual` はステージングデプロイの有無にかかわらず全 PR で比較を実行します。失敗時は `visual-test-results` artifact で差分を確認してください。

失敗時の実画像・差分画像・トレースは `test-results/`、HTML レポートは `playwright-report/` に出力されます。CI では `visual-test-results` という成果物から確認できます。

Issue #220 の初期17状態に、設定画面の入力・保存・通知更新エラーの3状態を追加しています。以下の追加テストも全比較の対象であり、20状態・40画像は現在の全体件数ではありません。設定エラーは撮影用の API・ブラウザ機能のモックで再現し、操作対象との間隔が 8px であることも確認します。管理ミニアプリのログイン、ダッシュボード、メディア一覧、画像詳細も含みます。管理画面の認証 API と microCMS メディア一覧は撮影用サーバーで固定応答にし、画像はリポジトリ内のアイコンを表示します。

Issue #239 の状態表示も対象に含めます。コピー成功・失敗、ランキングの空状態・取得失敗、Ruby 実行の読み込み・警告・失敗をデスクトップと390px幅で再現し、14画像を比較します。コピー成功の自動終了、失敗の表示保持と明示的な閉じる操作も検証します。

## 記事本文のバリエーション（#322）

`article_content.visual.js` は既存の長い記事タイトルの比較に加えて、長い本文、見出し、順序あり・なしリスト、引用、リンク、ローカル画像、長いコード行、Ruby実行ボタンの初期状態を比較します。初期表示と本文・画像・コードの要素画像をPC・スマホ双方で撮影します。コード実行の成否はこのテストの対象ではありません。

`contentFixtures.js` のデータを `helpers.js` で対象ページのInertia propsだけに適用します。Railsのレスポンスと実際のReact描画を使い、共有するサーバーfixtureや本番データは変更しません。画像のdecodeと遅延ロードされるコード描画の完了を待ちます。

著者の長いプロフィール・画像、記事の長いタイトル、一覧の本文展開、Ruby実行状態も
`mockPageProps` で対象のフィールドだけを変更します。レスポンス全体の文字列置換は使わず、
初回HTML内のInertiaデータと画面遷移時のJSONを同じコールバックで処理します。
差し替えたpropsと元のSSR HTMLは一致しないため、helperはモック対象の初回描画を
クライアントでマウントします。実際のSSR・hydrationはpropsを差し替えないテストで検証します。

## スクロール先の比較（#323）

`below_fold.visual.js` は長い記事の末尾、8件の記事一覧の末尾、数字ページ下部をPC・スマホで撮影します。実際のスクロール可能なコンテンツを用意し、最下部へのスクロール完了と末尾が固定ナビゲーションに隠れていないことを確認します。fullPageや高さだけを増やすCSSには依存しません。

グラフ単体は既存の `numbers trend`、記事アクションは既存の記事メニュー・コピー状態の比較でカバーします。記事詳細には末尾のアクションがないため、今回の比較は現行の本文末尾とナビゲーションを対象にします。

## 公開画面・ミニアプリの空表示とエラー（#324）

`public_empty.visual.js` は著者の記事0件（プロフィールと件数を維持）、数字データなし（グラフなし）の4画像を追加します。対象ページのInertia propsをテスト単位で置き換え、共有データや本番コードを変更しません。

以下は `public_pages.visual.js` の既存テストを再利用し、重複する基準画像は追加しません。すべてPC・スマホ双方が全比較の対象です。

| 状態 | テスト |
| --- | --- |
| 検索0件 | `public empty status` |
| ランキング0件 | `rankings empty` |
| ランキング取得失敗 | `rankings error` |

ランキングは固定fetch応答で空配列・HTTP 500を再現します。実際の外部障害には依存しません。

## 管理画面の状態（#325）

`adminFixtures.js` は4公開状態（公開中・下書き・公開中かつ下書きあり・公開終了）、長いタイトル、タイトルなしを含む記事を固定API応答で返します。検索語に応じて結果を返すため、入力して検索0件になる画面を撮影できます。サーバー側のmicroCMS通信には依存しません。

`admin_states.visual.js` は記事一覧、記事検索0件、メディア0件、資格情報不一致によるHTTP 401のログイン失敗をPC・スマホで8枚比較します。認証は撮影用サーバーの既存の固定認証を使います。

既存の `admin feedback articles`・`admin feedback media`・`admin feedback session`・`admin feedback login` は取得失敗・認証確認失敗・ログイン通信失敗の比較として再利用します。再試行のある状態では、ボタンが表示されていることも確認します。通常の記事一覧、検索・フィルター、記事0件も既存テストを維持し、機能の振る舞いはVitest・RSpecと分担します。


## SSR操作の待機と履歴の診断

`waitForClientReady(page)` は React の初回描画後に付く `#app[data-client-ready="true"]` を待ちます。
SSRのHTMLやページのload完了だけでは操作イベントの準備完了を保証しないため、
初回表示・再読み込み後に操作するテストで使います。`openPage` もこの待機を含みます。
関連記事リンクは通常のページ読み込みで新しいdocumentを作るため、移動先のURL確認後にもこの待機が必要です。
`ssr.visual.js` はレイアウトJavaScriptを保留して、初期化前に待機が完了しないことと、
移動先の記事の履歴が保存されてからホームへ進み、戻る操作で記事を復元できることを確認します。

`analytics.visual.js` が失敗すると、レポートに `navigation-history` JSON を添付します。
最大200件の `pushState` / `replaceState` の呼び出し元スタック、変更前後のURL、
履歴内のページURL、`popstate` / `inertia:navigate` を記録します。
Cookie・認証情報・ページpropsは記録しません。履歴操作の失敗は再試行で隠さず、このログとトレースを照合します。

## 文書のみの変更

ローカルの `scripts/push.sh` とCIの `frontend-visual` は、共通の `scripts/visual-docs-only.sh` で変更ファイルを判定します。ルートの `README.md`・`AGENTS.md`、`docs/` 配下のMarkdown、`app/frontend/README.md`、`test/visual/README.md`、`.codex/skills/` 配下の `SKILL.md` だけの変更では、全画面比較と撮影環境の起動を省きます。CIのpushゲートテストは引き続き実行します。

既存の検証対象となるコード・基準画像・設定が混在する変更は省略しません。上記以外のMarkdownも実行用の素材やfixtureになり得るため文書扱いにはしません。追加・削除・名前変更も判定し、コードから文書への移動によってコードの削除が隠れないようにします。CIの比較元が取得できない場合は失敗として止め、初回pushなどで比較元がない場合は全比較を実行します。
