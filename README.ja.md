# Music Cue Pad

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-music-cue-pad/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-music-cue-pad/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-music-cue-pad/)

[English README](README.md)

BGMや効果音を追加すると、音声ファイルごとに番号付きの再生ボタンができます。音声はブラウザ内で処理し、外部へ送信しません。

## 🚀 Live demo

### [GitHub Pages で Music Cue Pad を開く](https://ttomohisa.github.io/htmlapps-music-cue-pad/)

GitHub Pages から最初のHTMLを読み込んだ後、音声の読み込み、再生区間設定、再生、端末保存、バックアップ、再生用HTML書き出しは端末内で処理します。選択した音声ファイルをこのアプリから外部へ送信しません。

[![Music Cue Pad スクリーンショット](assets/screenshot.png)](https://ttomohisa.github.io/htmlapps-music-cue-pad/)

## Features

- **曲を探す**：下部プレイヤーの虫眼鏡から、番号や曲名で再生ボタンに移動できます。再生中の曲も、「次を再生」で流れる曲も変わりません。
- **保存前に試聴する**：「原音を試聴」で位置を探し、「設定どおり試聴」で区間、音量、フェード、ループを確認できます。元の音源は変更しません。
- **本番で使う**：「再生専用表示」では編集操作を隠し、大きなボタンで曲を切り替えます。残り時間が表示されてもボタンの位置は変わりません。対応端末では全画面表示や画面の点灯維持も使えます。
- **次の曲を手動で再生する**：「次を再生」は未選択なら先頭、停止・終了後は次の曲を再生します。自動送りや先頭への折り返しはありません。再生できない曲も飛ばしません。書き出した再生用HTMLでも使えます。
- **ボードを持ち運ぶ**：音源と設定はこのブラウザに自動保存されます。別の端末で編集するなら `.bkcue`、再生だけなら単一のHTMLに書き出せます。
- **オフラインで使う**：保存したHTMLはネット接続もアカウント登録も不要です。日本語と英語を切り替えられます。

## Quick start

### Web版を使う

[デモを開く](https://ttomohisa.github.io/htmlapps-music-cue-pad/)だけで利用できます。インストールやアカウント登録は不要です。

### 単一HTMLを使う

1. [最新リリース](https://github.com/ttomohisa/htmlapps-music-cue-pad/releases/latest) から `htmlapps-music-cue-pad-v<バージョン>.html` をダウンロードするか、このリポジトリ直下の `music-cue-pad.html` を用意します。
2. 現行ブラウザで開きます。
3. 音声ファイルを追加して再生ボードを作ります。

### ローカルで単一HTMLを生成する

1. このリポジトリをダウンロードまたはcloneします。
2. Windowsで `build-standalone.bat` をダブルクリックします。
3. 生成された `dist/index.html` または `dist/index.self-extract.html` を必要な場所へコピーします。
4. Music Cue Padのインストールなしで、そのHTMLを直接開いて使えます。

通常ビルドでは追跡対象の `music-cue-pad.html` も更新します。`-OutputPath` を明示したビルドでは変更しません。配布ファイルを更新するときは、先にソースをコミットし、通常ビルドと `scripts/check-repository.ps1` を実行してから生成されたHTMLをコミットします。これでヘルプにビルド元のコミット ID が入ります。Git 履歴のないソースや未コミットの変更を含むソースから生成した場合、コミット ID は省略されます。

現在のアプリには第三者ランタイム依存はありません。通常利用にPython、Node.js、ローカルWebサーバーは不要です。

## Usage

右上の「？」を開くと、末尾の「アプリ情報」でバージョン、生成日時（UTC）、MITライセンスの全文を確認できます。PCではフッターからGitHubのリポジトリも開けます。

1. 「ファイルを選択」で音声を追加します。複数選択でき、PCではドラッグ＆ドロップも使えます。
2. 番号付きの再生ボタンを押すと再生します。同じボタンで一時停止・再開、別のボタンで曲を切り替えられます。
3. 曲を探すときは下部プレイヤーの虫眼鏡を押し、番号か曲名の一部を入力します。候補を選ぶとそのボタンに移動し、今の曲が終わっても表示位置は変わりません。音を鳴らすには、移動先の再生ボタンを押します。
4. 鉛筆のアイコンで「再生ボタンを編集」を開き、表示名、再生区間、音量、フェード、ループ、ショートカットを設定します。試聴してから「保存」を押します。
5. 並べ替えはカードのグリップをドラッグするか、Tabでグリップに移動して↑ / ↓キーを押します。削除は確認後も短時間なら「元に戻す」で取り消せます。
6. 一覧の上でマスター音量を調整します。下部プレイヤーでは再生位置を動かしたり、フェード停止や即時停止を選んだりできます。「停止」で曲の開始位置に戻ります。
7. 「再生専用表示」でも曲を検索できます。ループしていない曲は残り10秒で「まもなく終了」と表示されます。解除ボタンを長押しすると編集に戻ります。
8. 「端末保存」で自動保存の状態を確認できます。「すべて削除」は確認後に音源と設定を削除します。元に戻せないので、必要なら先にバックアップを保存してください。
9. 別端末で編集するなら「バックアップ」で `.bkcue` を保存します。読み込んで置き換えを確定すると、現在のボードが入れ替わります。
10. 再生だけなら「再生用HTML」でファイル名を入力し、「再生用HTMLを書き出す」を押します。どちらの形式も、読み込みが終わってから書き出してください。読み込めない曲がある場合は、その曲を削除する必要があります。

対応形式はブラウザとOSによって異なります。MP3 / WAV / M4A・AAC / OGG・Opus / WebM Audio / FLAC など、一般的なブラウザ音声形式を受け付けます。

### 再生区間と試聴

開始位置と終了位置は、バーのつまみを動かすか、`0:42.500` のように入力します。終了位置を空欄にすると曲の最後まで再生します。

- **原音を試聴**：試聴位置から元の音源を再生します。区間や曲ごとの音量、フェード、ループは反映しません。
- **設定どおり試聴**：編集中の開始位置から、設定した区間、音量、フェード、ループで再生します。音量、フェード、ループは試聴しながら調整できます。再生区間や試聴位置を変えると試聴は止まります。「保存」を押すまではボードに反映されません。

どちらもマスター音量が0%のときは音が出ません。試聴を始めると、ボードで再生中の曲は一時停止します。試聴後に自動で再開することはありません。

### 再生用HTML書き出し

再生用HTMLは、必要なUI、JavaScript、キュー設定、参照している音源を1つのHTMLへまとめます。

- 曲順、再生区間、音量、フェード、ループ、ショートカット、マスター音量を引き継ぎます。
- 書き出したHTMLは再生専用です。曲の検索、再生ボタンの編集、ボードの自動保存は本体でのみ使えます。
- 音源合計100 MiB超では、書き出し前に確認を表示します。
- 音源合計250 MiB超では単一HTML書き出しを止め、`.bkcue` の利用を案内します。

編集を続けるなら `.bkcue`、再生だけなら再生用HTMLを使います。**どちらにも再生区間の外を含む音源全体が入ります。**

### Keyboard shortcuts

| キー | 操作 |
| --- | --- |
| 割り当てた `0–9` / `A–Z` | 対応するキューを再生 |
| `Space` | 再生 / 一時停止 |
| `R` | 選択中の曲を開始位置から再生 |
| `F` | フェード停止 |
| `Esc` | ドラッグを取り消し、選択中のキューを即時停止 |
| 再生ボタン上の `←` / `→` / `↑` / `↓` | キューボタン間を移動 |
| 並べ替えグリップ上の `↑` / `↓` | そのキューを1つ前 / 後へ移動（編集画面のみ） |
| `Home` / `End` | 最初 / 最後のキューへ移動 |

`R` と `F` は共通操作用の予約キーで、キューへ割り当てられません。入力中、IME変換中、ダイアログを開いている間は再生ショートカットが無効です。再生ボタンにフォーカスがあるときは、Spaceでその曲を再生・一時停止します。

## Publish with GitHub Pages

GitHub Pages向けのビルド・デプロイWorkflowを同梱しています。

1. リポジトリを `htmlapps-music-cue-pad` としてGitHubへpushします。
2. **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選択します。
3. `main` へpushするか、ActionsからPages Workflowを手動実行します。
4. 成功すると `https://ttomohisa.github.io/htmlapps-music-cue-pad/` で利用できます。

GitHub Pages版でも、ユーザーが選択した音声の処理はブラウザ内で行います。

### マージ後のリリース

バージョンを変更するときは、PR内で `app.config.json` のバージョンを更新し、`CHANGELOG.md` に同じバージョンの変更履歴を記載します。

`main` への反映で `app.config.json` が変更された場合に、`release-on-merge.yml` が単一HTMLのビルドとテストを実行します。成功した場合だけ、反映されたコミットにそのバージョンのタグを付けてGitHub Releaseを作成し、通常HTML・自己展開HTML・ZIP・`SHA256SUMS.txt`を添付します。すでに公開済みなら再作成せず、タグだけがある場合は処理を停止します。PRの更新では公開されません。

## Development and build layout

リポジトリ検証には、依存ライブラリ不要の再生回帰テストを実行するためNode.js 22以降が必要です。通常利用と単体HTMLのビルドだけならNode.jsは不要です。


```text
.
├─ src/index.template.html       # 編集対象のアプリ本体
├─ app.config.json               # アプリ情報 / バージョン
├─ dependencies.json             # 内包依存の宣言
├─ assets/
│  ├─ favicon.svg                # favicon / 左上アイコンの正
│  ├─ screenshot.png
│  ├─ screenshot-en.png
│  └─ screenshot-mobile.png
├─ build-standalone.bat          # Windowsビルド入口
├─ build-standalone.ps1          # 単一HTMLビルド
├─ scripts/check-repository.ps1  # リポジトリ / リリース検証
├─ dist/index.html               # 生成される通常単一HTML
└─ dist/index.self-extract.html  # 生成されるgzip自己展開HTML
```

`dist/` の生成物を直接編集せず、`src/index.template.html` を変更して再ビルドします。

### Build

Windows:

```powershell
.\build-standalone.bat
```

リポジトリ全体の検証:

```powershell
.\scripts\check-repository.ps1
```

ビルド後は通常版 / Self-extract版を直接開き、ネットワークを切った状態でも主要操作が完結することを確認します。

## Privacy and runtime network protection

Music Cue Pad は完全ローカル処理を前提にしています。

- 選択した音声はブラウザ内で読み込み・再生します。
- 選択した音声をこのアプリからサーバーへアップロードしません。
- 実行時CSPは `connect-src 'none'` です。
- アカウント、Analytics、Telemetry、クラウド保存はありません。
- 音源と設定はサイトごとにブラウザのIndexedDBへ保存します。HTMLを直接開いた場合（`file://`）、ブラウザによっては保存や再読み込み後の復元ができません。保存状態を確認し、`.bkcue` にも保存してください。
- ブラウザのサイトデータを削除すると保存済みボードも削除される場合があります。
- 「保存を保護する」は削除を完全に防ぐ機能ではありません。重要なボードは `.bkcue` も保存してください。
- GitHub Pages版は最初のHTML取得時だけネットワークが必要です。`dist/index.html` を直接開けば、その初回通信も不要です。

## Limitations

- 再生可能な音声コーデックはブラウザとOSによって異なります。
- Screen Wake LockやFullscreenはブラウザ対応状況に依存し、Secure Contextやユーザー操作が必要になる場合があります。
- 画面ロックやOSによるタブ休止中のバックグラウンド再生はブラウザ / OSの挙動に依存します。
- 仕様上は1ファイル2 GiBまで受け付けますが、スマートフォンなどではメモリや保存容量によって実用上の上限が低くなります。
- 大きなボードはIndexedDB容量を多く使用し、復元やバックアップに時間がかかる場合があります。
- 再生用HTMLは音源を直接内包するため、元音源に応じてHTMLも大きくなります。音源合計250 MiB超では意図的に書き出しを停止します。
- サイトデータを削除すると、`.bkcue` バックアップがない限り編集可能なローカルボードは失われます。
- Music Cue Padはキュープレイヤーであり、DAWや音声編集ソフトではありません。元の音声ファイル自体は変更しません。

## Dependencies

Music Cue Pad は、第三者のランタイムライブラリを使用していません。再生、保存、ZIPバックアップ、再生区間UI、HTML書き出しはブラウザAPIと単一HTMLへ含まれるアプリコードで実装しています。

依存関係の表記は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) を参照してください。

## Contributing

不具合報告や機能提案はGitHub Issuesから受け付けます。開発手順は [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください。

## License

Copyright © 2026 ttomohisa

[MIT License](LICENSE) で公開します。

## バージョンとライセンス

ヘルプの「アプリ情報」で、バージョン、生成日時（UTC）、本体のライセンス全文とソースコードの入手先をオフラインでも確認できます。ビルド元のコミットが分かる場合は、そのソースに直接リンクします。「バージョン情報をコピー」には配布形式と取得できたコミット ID が入ります。入力内容やファイル名は含みません。
