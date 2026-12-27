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
| `setup.exe` | 普段から使う。管理者権限は要りません |
| `zip` | まず試したい、インストールしたくない。展開して exe を実行します |

- 署名をしていないため、初めて実行するときに「Windows によって PC が保護されました」と表示されることがあります。「詳細情報」から実行できます。
- 表示には [WebView2](https://developer.microsoft.com/ja-jp/microsoft-edge/webview2/) が必要です。Windows 11 には最初から入っています。入っていない PC では、`setup.exe` は自動で入れます。zip 版を使う場合は、先に入れてください。
- 設定と自動保存の内容は、zip 版でもフォルダーの中ではなく、次の場所に保存します。`setup.exe` で入れたものと共有し、フォルダーを消しても残ります。
  - 設定: `%APPDATA%\hirosof\CodeBasedWireframeCreateTool\settings.json`
  - 自動保存の内容など: `%LOCALAPPDATA%\hirosof\CodeBasedWireframeCreateTool\data`

### 書き方の例

「新規」から「サンプルを開く」で、画面全体の例を6つの中から選べます。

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

使える部品と属性は、アプリ内の「リファレンス」で確かめられます。コード欄で F1 キーを押すと、カーソル位置の要素の説明が開きます。

## できること

- 入力中のプレビュー、候補の表示、エラーの表示、コードの整形
- 複数の画面と共通部品を、1つのプロジェクトにまとめる
- ダイアログの有無や種類の違いを、1つの画面に書いて切り替える
- PNG への書き出し（表示中の1枚、またはすべての画面を ZIP で）
- 自動保存、ダークモード

書いた内容を外部に送信することはありません。

| 拡張子 | 内容 |
|---|---|
| `.wfdata` | 1画面 |
| `.wfproj` | 複数の画面と共通部品をまとめたプロジェクト |

どちらも XML 形式のテキストファイルです。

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
npm run licenses     # ライブラリのライセンス一覧を作り直す（Rust が必要）
```

設計と決定事項は、[要件定義書](docs/requirements.md)にまとめています。

## ライセンス

[MIT License](LICENSE)

使っているライブラリのライセンスは、[third-party-licenses.txt](App/public/third-party-licenses.txt) にまとめています。
