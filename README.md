# CodeBasedWireframeCreateTool

コードベースワイヤーフレーム作成ツール

XML を書くと、その場でワイヤーフレームが描かれるツールです。ドラッグで配置する代わりに、部品の並びや入れ子をコードで書きます。

![左のコード欄に XML を書き、右にワイヤーフレームが表示されている画面](docs/images/screenshot.png)

> このツールは、AI（Claude Code）を使って開発しています。ツール自体に AI の機能はありません。

## 使い方

### ブラウザ版

インストールせずに使えます。

**<https://hirosof.github.io/CodeBasedWireframeCreateTool/>**

Chrome か Edge がおすすめです。Firefox と Safari では、開いたファイルに上書きできないため、保存のたびにダウンロードします。

PC での利用を前提にしていますが、スマートフォンでも、コードとプレビューを切り替えて使えます。Safari は、iPhone で表示と基本的な操作を確かめています。

### Windows 版

[Releases](https://github.com/hirosof/CodeBasedWireframeCreateTool/releases) からダウンロードします。

| ファイル | 向いている人 |
|---|---|
| `setup.exe` | 普段から使う。管理者権限は要りません。`.wfdata` と `.wfproj` を、ダブルクリックで開けるようになります |
| `x64.zip` | まず試したい、インストールしたくない。展開して exe を実行します |

- 署名をしていないため、初めて実行するときに「Windows によって PC が保護されました」と表示されることがあります。「詳細情報」から実行できます。
- 表示には [WebView2](https://developer.microsoft.com/ja-jp/microsoft-edge/webview2/) が必要です。Windows 11 には最初から入っています。入っていない PC では、`setup.exe` は自動で入れます。`x64.zip` を使う場合は、先に入れてください。
- 設定と自動保存の内容は、zip 版でもフォルダーの中ではなく、次の場所に保存します。`setup.exe` で入れたものと共有し、フォルダーを消しても残ります。
  - 設定: `%APPDATA%\hirosof\CodeBasedWireframeCreateTool\settings.json`
  - 自動保存の内容など: `%LOCALAPPDATA%\hirosof\CodeBasedWireframeCreateTool\data`

### 書き方の例

「新規」の「サンプル」のタブで、画面全体の例を選べます。

```xml
<screen version="1" name="ログイン" width="400" height="300">
  <column padding="24" gap="16" width="fill">
    <heading>ログイン</heading>
    <input label="メールアドレス" width="fill" />
    <input label="パスワード" width="fill" />
    <button variant="primary">ログイン</button>
  </column>
</screen>
```

使える部品と属性は、アプリ内の「ヘルプ」の「書き方」で確かめられます。コード欄で F1 キーを押すと、カーソル位置の要素の説明が開きます。気づきにくい操作とショートカットは、同じ「ヘルプ」の「使い方」にあります。

### AI に書かせる

ChatGPT や Claude などの AI に、このツールで開けるコードを書かせるための説明を用意しています。中身は同じで、使う AI に合わせて選びます。アプリの「ヘルプ」の「AI への頼み方」からも、アプリと同じバージョンのものを保存できます。

| AI | 渡すもの | 渡し方 |
|---|---|---|
| スキルをアップロードできる AI のアプリ（Claude、ChatGPT、Gemini で確認） | [Releases](https://github.com/hirosof/CodeBasedWireframeCreateTool/releases) の `ai-skill.zip` | 展開せずに、AI のアプリの、スキルを追加する画面からアップロードする（チャットに添付するのではない）。アプリによっては、プラグインとして追加する。追加する画面の場所は、使用している AI のマニュアルを参照する。一度入れれば、頼むたびに渡さなくてよい |
| Claude Code など、スキルを読む AI | Releases の `ai-skill.zip` | 展開してできる `codebased-wireframe` フォルダーを、使うプロジェクトにおけるスキルの配置場所に置く。例えば、Claude Code の場合は `.claude/skills/` に配置する。それ以外の場合は、使用している AI のマニュアルを参照する |
| そのほかの AI | Releases の `ai-guide.md` | ファイルを添付する。URL を読める AI には、[公開ページの説明](https://hirosof.github.io/CodeBasedWireframeCreateTool/ai-guide.md)の URL を渡してもよい |

あとは「ログイン画面のワイヤーフレームを作って」のように頼みます。AI がファイルを作った場合は「開く」で、コードを返した場合は「新規」の「コードを貼り付け」で開きます。ファイルを作れる AI でも、「ファイルを作らず、コードブロックで返して」と頼めば、貼り付けて開けます。

- 使っているアプリと同じバージョンの説明を渡してください。公開ページの説明は、常に最新のブラウザ版に合わせています。
- アップロードしたものは、自動では更新されません。アプリを更新したら、新しい `ai-skill.zip` を入れ直してください。
- 誤りがあると、アプリに行番号と理由が表示されます。その文を AI に伝えて、直してもらってください。

> [!WARNING]
> Claude では、アップロードと `.claude/skills/` は、どちらか1つにしてください。両方に入れると2つ並び、どちらが使われるか決まらないため、古いほうの説明で書かれることがあります。
>
> 新しい書き方が使われたり使われなかったりするときは、両方に入っていないかを確かめてください。`/` を打って `codebased-wireframe` が2つ出たら、両方に入っています。その場合は、次のどれかで対応します。
>
> - どちらかを削除する（お勧め）
> - 頼むときに毎回、使うほうを `/` で指定する
> - 使うほうの名前を `CLAUDE.md` に書いておく（Claude Code の場合）
>
> 名前は、`.claude/skills/` のほうが `codebased-wireframe`、プラグインとしてアップロードしたほうが `codebased-wireframe:codebased-wireframe` です。

> [!WARNING]
> ChatGPT では、「プロジェクト限定メモリ」にしたプロジェクトの中で、追加したスキルを使えないことがあります。入力欄の `@` で候補に出ていても、AI がスキルを読み込めない場合があります。共有したプロジェクトは、自動でこの設定になります。
>
> その場合は、次のどちらかで対応します。
>
> - プロジェクトの外のチャットか、「デフォルトメモリ」のプロジェクトで使う
> - 使っているアプリと同じバージョンの `ai-guide.md` を、Releases から入手して添付する

書いたワイヤーフレームを元に、HTML を作らせることもできます。同じ説明と一緒に `.wfdata` か `.wfproj` を渡して、「HTML 化をお願いします」のように頼みます。

### Web サーバーに置いて使う

Releases の `web.zip` に、ブラウザ版のファイル一式が入っています。置き方と注意は、中の `README.txt` にあります。

## できること

- 入力中のプレビュー、候補の表示、エラーの表示、コードの整形
- 複数のファイルをタブで開き、切り替えながら編集する
- 複数の画面と共通部品を、1つのプロジェクトにまとめ、一覧でフォルダーに分ける
- 共通部品に値や中身を渡して内容だけを変えたり、同じ部品をくり返し並べたりする
- アプリ名のように多くの画面に出る文字を、1か所で決める
- 月のカレンダーと、時刻で並べる予定表を描く
- AI などが書いたコードを貼り付けて、新しいファイルとして開いたり、プロジェクトに加えたりする
- ほかのファイルから、画面と共通部品を選んで取り込む
- プレビューを、幅に合わせて縮める
- 部品の実際の大きさを調べ、押した部品のコードへ移動する
- ダイアログの有無や種類の違いを、1つの画面に書いて切り替える
- PNG への書き出し（表示中の1枚、または選んだ画面と共通部品を ZIP で）。スライドなどに貼れるよう、背景を透明にもできる
- ファイルをウィンドウに落として開く
- 書き方と使い方を、アプリの中のヘルプで調べる
- 自動保存、ダークモード

書いた内容を外部に送信することはありません。

| 拡張子 | 内容 |
|---|---|
| `.wfdata` | 1画面 |
| `.wfproj` | 複数の画面と共通部品をまとめたプロジェクト |

どちらも XML 形式のテキストファイルです。拡張子が `.xml` のファイルも、中身がこのツールのコードなら開けます。保存するときは、`.wfdata` か `.wfproj` になります。

## 開発

[Node.js](https://nodejs.org/) が必要です。Windows 版をビルドするには、[Tauri の開発環境](https://v2.tauri.app/start/prerequisites/)（Rust など）も必要です。

```sh
cd App
npm install
npm run dev          # ブラウザ版を開発用に起動
npm test             # テスト
npm run build        # ブラウザ版をビルド
npm run tauri dev    # Windows 版を開発用に起動
npm run tauri build  # Windows 版をビルド
npm run e2e          # 画面の動きを、ビルドした画面で確かめる（Microsoft Edge が必要）
npm run ai-guide     # AI 用の説明を作り直す（ビルドでも最初に実行する）
npm run licenses     # ライブラリのライセンス一覧を作り直す（Rust が必要）
```

設計と決定事項は、[要件定義書](docs/requirements.md)にまとめています。

## ライセンス

[MIT License](LICENSE)

使っているライブラリのライセンスは、[third-party-licenses.txt](App/public/third-party-licenses.txt) にまとめています。
