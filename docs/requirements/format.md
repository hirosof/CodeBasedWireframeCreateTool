# 要件定義書 4〜6章：ファイル形式、部品、配置とサイズ

[要件定義書の目次](../requirements.md#目次)に戻る

## 4. ファイル形式

どちらも XML 形式のテキストファイルです。

| 拡張子 | 内容 | 最上位の要素 |
|---|---|---|
| `.wfdata` | 1画面 | `screen` |
| `.wfproj` | 複数の画面と共通部品をまとめたプロジェクト | `project` |

### 4.1 .wfdata

```xml
<screen version="1" name="ユーザー一覧" device="desktop">
  <row height="fill">
    <column width="200" padding="16">
      <menu selected="ユーザー">
        <item>ホーム</item>
        <item>ユーザー</item>
      </menu>
    </column>
    <column width="fill" padding="24" gap="16">
      <row justify="between">
        <heading>ユーザー一覧</heading>
        <button variant="primary">追加</button>
      </row>
      <table>
        <tr><th>名前</th><th>操作</th></tr>
        <tr><td>山田</td><td><link>編集</link></td></tr>
      </table>
    </column>
  </row>
</screen>
```

### 4.2 .wfproj

画面のファイルを参照するのではなく、**中身を取り込みます**。1ファイルだけで開け、共有もできます。

次の形は選びませんでした。

- **フォルダーにまとめる**：フォルダーを直接読み書きできるブラウザは、PC 版の Chrome・Edge 系に限られます。
- **ZIP にまとめる**：編集のたびに展開と圧縮が要り、Tauri 版との間で形式の変換も必要になります。
- **画面のファイルの場所を参照する**：参照先も開く必要があり、フォルダーと同じ問題が残ります。ファイルの移動や改名でも参照が切れます。

```xml
<project version="1" name="サンプルアプリ">
  <component name="app-header">
    <row padding="16">
      <heading>サンプルアプリ</heading>
    </row>
  </component>

  <screen name="ログイン" device="phone">
    <use component="app-header" />
    <column padding="16" gap="16">
      <input label="メールアドレス" />
      <input label="パスワード" />
      <button variant="primary">ログイン</button>
    </column>
  </screen>

  <screen name="ホーム" device="desktop">
    <use component="app-header" />
    <text>ようこそ</text>
  </screen>
</project>
```

- `project` の中には、`screen` と `component` を順番の決まりなく書けます。
- `project` の `name` はプロジェクトの名前です。初回保存のファイル名にも使います。
- ファイル名を `name` と別にしたいときは、`exportName` を書きます（[9.6](editor.md#ファイル名)）。

#### フォルダー分け

段階10で加えました。画面や共通部品が増えたときに、一覧の中で分類できます。

```xml
<project version="1" name="サンプルアプリ">
  <component name="検索バー" folder="汎用">
    <input placeholder="検索" />
  </component>

  <screen name="一覧" folder="スマホ" device="phone">
    <use component="検索バー" />
  </screen>
</project>
```

- `screen` と `component` の `folder` に、フォルダーの名前を書きます。`.wfproj` の中だけの分類で、ディスク上のフォルダーではありません。1ファイルで開ける決まりは変わりません。
- `folder` を書かなければ、今までどおり、分けずに並べます。
- 一覧での動きは [7.7](editor.md#フォルダーで分ける)、画像の書き出しでの分け方は [9.6](editor.md#ファイル名) にあります。

| 論点 | 決まり |
|---|---|
| 階層 | 1段だけ。名前に `/` があれば警告し、そのまま名前として表示する。多段にするときのために、`/` を空けておく |
| 画面と共通部品 | 別々に分ける。同じ名前のフォルダーがあっても、関係しない |
| 項目の名前の重複 | フォルダーが違っても、画面どうし、共通部品どうしで同じ名前は使えない。`use` は名前だけで呼び出すため |
| 空の値 | 書かなかったのと同じ |
| 空のフォルダー | 作れない。最後の1つを外に出すと、なくなる |
| `.wfdata` | 書き出すときに外す。書いてあっても使わず、警告もしない |

- 1段だけにしたのは、AI に作らせた共通部品25個のプロジェクトでも、「汎用_検索バー」のように、名前の頭で2つに分ければ足りていたためです。
- `<folder name="…">` で囲む形は選びませんでした。一覧とコードの形が一致し、空のフォルダーも作れますが、前の版ではエラーになって画面ごとに分けられず、読み込み、並べ替え、取り込みの作りも大きく変わるためです。
- 名前を `汎用/検索バー` にする形も選びませんでした。名前そのものが変わり、書き出すファイル名や `use` に影響するためです。

### 4.3 相互の変換

- **取り込み**：`.wfdata` の画面と、ほかの `.wfproj` の画面と共通部品を、`.wfproj` に取り込めます（[7.7](editor.md#ファイルから取り込む)）。取り込んだ後に元のファイルを変更しても、反映されません。
- **ライブラリとしての利用**：共通部品のある `.wfproj` は、どれも共通部品のライブラリとして使えます。専用の形式や印は設けません。専用の拡張子を作っても中身はほぼ同じで、保存や AI への説明の種類だけが増えるためです。外部のライブラリを参照する形も、1ファイルで開ける決まり（[4.2](#42-wfproj)）と合わないため設けません。画面は、共通部品の使用例として添えられます。
- **書き出し**：`.wfproj` の1画面を `.wfdata` として取り出せます。単独で表示できるよう、共通部品は中身を展開して書き出します。XML として壊れている画面と、共通部品のエラーがある画面は書き出せません。くり返しの `for`（[5.14](#514-くり返し)）は、中に `use` があるものと、共通部品の中に書いたものだけを展開し、ほかはそのまま残します。`folder`（[4.2](#フォルダー分け)）は、プロジェクトの中だけの分類なので外します。
- **プロジェクトへの変更**：`.wfdata` を開いているときに一覧で画面か共通部品を追加すると、確認した後、その画面を入れた新しいプロジェクトに変えます。元の `.wfdata` は残ります。

### 4.4 共通の規則

- `version` は最上位の要素に書きます。
- 先頭の XML 宣言（`<?xml … ?>`）は不要です。書いてあっても読み込み、消しません（画面をプロジェクトに入れるときは除きます）。文字コードは宣言によらず UTF-8 として扱います。
- `screen` と `component` の `name` は、プロジェクト内でそれぞれ重複できません。
- 本文中の `<` と `&` は、`&lt;` と `&amp;` と書きます。

## 5. 部品

見た目は白黒とグレーのみです。色や書体の指定は設けません。色の説明は、背景が白のときのものです（[7.3](editor.md#73-ダークモード)）。

| 分類 | 要素 | 用途 |
|---|---|---|
| 配置 | `row` | 横並び |
| | `column` | 縦並び。枠のない領域としても使える |
| | `header`・`footer` | 上部と下部。横並び（[5.7](#57-headerfootermain)） |
| | `main` | 主な内容の領域。縦並びで、残りを埋める（[5.7](#57-headerfootermain)） |
| | `sidebar` | 左右に置くメニューなどの領域。縦並び（[5.7](#57-headerfootermain)） |
| | `box` | 枠付きの領域。`title` で見出しを付ける。折りたたんだ形（[5.9](#59-box-の折りたたみ)）や、見出しを枠線に重ねた形（[5.13](#513-box-の見出しの位置)）にもできる |
| | `spacer` | 余白 |
| | `divider` | 区切り線 |
| 文字 | `heading` | 見出し。`level` は1〜3 |
| | `text` | 本文 |
| | `link` | リンク |
| 入力 | `input` | 1行入力 |
| | `textarea` | 複数行入力 |
| | `select` | 選択欄 |
| | `checkbox` | チェック |
| | `radio` | 単一選択 |
| | `switch` | オンとオフの切り替え |
| | `slider` | つまみで値を選ぶ欄 |
| | `button` | ボタン |
| 表示 | `image` | 画像の仮枠（×印と説明文） |
| | `badge` | 状態や件数を示す小さなラベル |
| | `progress` | 進み具合を示す横棒 |
| | `list` | 箇条書き。番号付きと入れ子にもできる（[5.8](#58-list-と-menu-の入れ子)） |
| | `table` | 表。`tr`・`th`・`td` で書く |
| | `menu` | メニュー。入れ子にもできる（[5.8](#58-list-と-menu-の入れ子)） |
| | `tabs` | タブの見出し |
| 重ね表示 | `dialog` | 画面の中央か端に重ねる。`screen` か `dialog` の直下のみ（[5.6](#56-dialog-の切り替えと重ね合わせ)） |

- `list`・`menu`・`tabs`・`select` の項目は `item` で書きます。
- `item`・`tr`・`th`・`td` は部品の一部、`project`・`screen`・`component`・`use` は構造用の要素なので、28種には数えません。`param`・`set`・`for` も同じです。
- `tabs` は見出しだけを描きます。選択中のタブの中身は、`tabs` の下に普通の部品として書きます。別のタブを選んだ状態は、別の画面として書きます。

### 5.1 文字の書き方

文字を持つ `heading`・`text`・`link`・`button`・`checkbox`・`radio`・`switch`・`badge`・`image`・`item` では、文字を要素の中にも、`text` 属性にも書けます。

```xml
<row gap="8">
  <button variant="primary">保存</button>
  <button variant="primary" text="保存" />
</row>
```

- 両方に書いた場合は、要素の中の文字を優先し、警告します。
- 空白のまとめ方は、どちらの書き方でも同じです。
- `th` と `td` は中に部品を置けるため、`text` 属性の対象外です。

### 5.2 選択中の項目

`tabs`・`select`・`menu` では、選択中の項目を親の `selected` 属性に**名前**で指定します。項目の名前は `name` 属性で付け、省略すると表示する文字がそのまま名前になります。

```xml
<column gap="16">
  <!-- 表示する文字で指定する -->
  <tabs selected="履歴">
    <item>基本情報</item>
    <item>履歴</item>
  </tabs>

  <!-- name で指定する -->
  <tabs selected="history">
    <item name="basic" text="基本情報" />
    <item name="history" text="変更履歴（過去1年分）" />
  </tabs>
</column>
```

| 書き方 | 表示 | 警告 |
|---|---|---|
| `selected` なし | `tabs`・`select` は最初の項目を選択中にする。`menu` は選択なし | なし |
| 一致する項目がある | その項目を選択中にする | なし |
| 一致する項目がない | `selected` なしと同じ | あり |
| 指定した名前の項目が複数ある | 最初に一致した項目を選択中にする | あり |

- 番号での指定は設けません。並べ替えで番号がずれても検出できず、文字が数字の項目とも区別できないためです。
- `item` 側に選択状態を書く方法は設けません。複数の項目を選択中にする書き間違いを防ぎ、共通部品の呼び出し側から選択中の項目を渡せるようにするためです（[5.5](#選択中の項目の指定)）。
- `list` では `selected` を使えません。
- 入れ子にした `menu` の `selected` は、その `menu` の直下の項目だけを指します（[5.8](#58-list-と-menu-の入れ子)）。

### 5.3 部品ごとの書き方

```xml
<column gap="16">
  <input label="氏名" placeholder="例：山田太郎" />
  <textarea label="備考" height="120" />
  <select label="権限" selected="一般">
    <item>管理者</item>
    <item>一般</item>
  </select>
  <checkbox checked="true">通知を受け取る</checkbox>
  <radio>メール</radio>
  <switch checked="true">自動で更新する</switch>
  <slider label="音量" value="70" />
  <badge>公開中</badge>
  <image width="200" height="120">商品写真</image>
  <list>
    <item>項目1</item>
    <item>項目2</item>
  </list>
  <menu direction="row" selected="ホーム">
    <item>ホーム</item>
    <item>設定</item>
  </menu>
</column>
```

| 部品 | 仕様 |
|---|---|
| `input`・`textarea` | `label` は欄の上に表示する。`value` は濃い文字、`placeholder` は薄い文字で、両方あれば `value` を表示する。`input` の文字は `textAlign` で寄せられる（[5.10](#510-文字と見出しの揃え)） |
| `select` | `label` は欄の上に表示する。選択中の項目と▼だけを表示し、候補の一覧は開かない。文字は `textAlign` で寄せられる（[5.10](#510-文字と見出しの揃え)） |
| `checkbox`・`radio` | 選択状態は `checked="true"` で書く。`radio` は1つずつ独立して扱い、複数を選択中にしても警告しない |
| `switch` | `checkbox` と同じ書き方。`checked="true"` でオンになる |
| `slider` | `label` は欄の上に表示する。`min`・`max` は左右の端の値で、省略すると0と100。`value` は選んでいる値で、`min` から `max` の間で書く。省略すると真ん中。どれも負の数と小数を使える。数値は画面に表示しない。`direction` は `row`（既定、横）か `column`（縦）。縦では下端が `min`、上端が `max` になる |
| `button` | `variant="primary"` で主要なボタンにする |
| `badge` | 小さめの文字を丸い枠で囲む。`variant="primary"` で濃い背景にする |
| `progress` | `label` は棒の上に表示する。`value` は進んだ量、`max` は全体の量で、省略すると0と100。0以上の数値で、小数も使える。割合や件数は表示しない |
| `image` | ×印の仮枠に説明文を重ねる |
| `menu` | `direction` は `column`（既定、縦）か `row`（横） |
| `table` | `th`・`td` には文字も部品も置ける。複数あれば、8px の間隔で横に並べる。列幅は `th`・`td` の `width` に数値で指定し、セルの左右の余白も含む。中身は上下中央に揃える。上に揃えるには、行のすべてのセルの中身を同じ `height` の `column` で囲む。これで足りるため、縦位置の属性は設けない |
| `list` | `marker` は `bullet`（既定、「•」）か `number`（「1.」） |
| `dialog` | 見出しは `title`。中は縦並び。置く場所は `position`（[5.6](#56-dialog-の切り替えと重ね合わせ)）。背景を薄いグレーで覆う。高さの扱いは [6.2](#62-画面サイズ) と [6.3](#63-中身が高さを超えた部品) |

### 5.4 既定の大きさと見た目

| 部品 | サイズを省略したとき |
|---|---|
| `input`・`textarea`・`select`・`slider`・`progress` | 縦並びの中では横いっぱい。それ以外では幅200 |
| `progress` の棒 | 高さは12。`height` を書くと、`label` を含めてその高さにする |
| 縦置きの `slider` | 線の部分の高さは120で、横並びの中では並びの高さまで伸びる。幅は `label` かつまみの欄（34）の広いほうに合わせ、縦並びの中でも横に広げない |
| `image` | 縦並びの中では横いっぱい。それ以外では幅160。高さは120 |
| `list`・`table`・`menu`・`tabs` | 縦並びの中では横いっぱい |
| `main` | 残りの領域を埋める（`width`・`height` とも `fill`） |
| `sidebar` | 幅200。高さは `column` と同じ |
| `badge` | 幅も高さも文字に合わせる。親の `align` が `stretch` でも広がらない。狭い所では折り返すが、数字や英単語の途中では折らない。空白のない長い英単語は、枠からはみ出すことがある（警告は出さない） |
| `button` | 文字の幅に合わせる。広げるときは `width="fill"` と書く |
| `dialog` | 中央では幅480、左右では幅320。画面の幅が足りなければ画面に合わせる。上下では横いっぱい |

- 縦並びでも、親の `align` が `stretch` 以外なら「それ以外」の扱いです。
- `primary` のボタンと `badge` は濃いグレーに白文字、通常のものは白地に枠線です。
- `badge` だけ、文字をどこでも折り返す設定を外しています［2026-12-31］。スマートフォンのカレンダーなどの狭いセルで、「12」が「1」と「2」に折れて縦長になったためです。折り返しを全部やめる案は、長い日本語の `badge` が枠からはみ出すため、選びませんでした。長い英単語がはみ出すのは、短い言葉に使う部品なので許しました。
- 選択中の `tabs` と横の `menu` は太字と下線、縦の `menu` は太字と背景色で示します。

### 5.5 共通部品

- `.wfproj` の `component` で定義し、`<use component="名前" />` で呼び出します。
- 共通部品の中で、別の共通部品も呼び出せます。
- `use` は、中身を入れた `column` と同じように配置します。`width`・`height`・`margin` を使えます。`selected` で、中の選択中の項目を変えられます（[下記](#選択中の項目の指定)）。
- `component` には、`screen` と同じ `gap`・`padding`・`align`・`justify` を書けます。
- `component` の `previewWidth`・`previewHeight` で、共通部品だけを表示するときの大きさを決められます（[下記](#共通部品だけを表示するときの大きさ)）。
- 呼び出すたびに、中の文字や値を変えられます（[下記](#値を渡す)）。
- 定義のない名前と、循環する呼び出しはエラーです。その `use` だけを表示せず、ほかの部分は描画します。
- 共通部品が XML として壊れている間は、直前の正常な内容を、呼び出している画面にも使います。

#### 共通部品だけを表示するときの大きさ

置いたときの大きさは `use` で決まるため、`component` に `width`・`height` はありません。代わりに、設計するときの大きさを書けます。

```xml
<project version="1" name="サンプルアプリ">
  <component name="カード" previewWidth="240" previewHeight="160">
    <box title="お知らせ" height="fill" padding="16">
      <text>本文</text>
    </box>
  </component>

  <screen name="ホーム">
    <row gap="16">
      <use component="カード" width="fill" />
      <use component="カード" width="fill" />
    </row>
  </screen>
</project>
```

| 属性 | 値 | 省略したとき |
|---|---|---|
| `previewWidth` | 数値 | 使っている最初の画面の幅。使う画面がなければ1280 |
| `previewHeight` | 数値か `auto` | `auto`（中身に合わせる） |

- 共通部品を選んでいるときのプレビューと、その画像の書き出しだけに使います。`use` で置いたときの大きさは変わりません。
- 中身が高さを超えたときは、画面と同じように下に伸ばし、破線で示します（[7.5](editor.md#75-プレビューのサイズ表示)）。
- ほかの要素の `width`・`height` は実際の大きさを決めるため、混同しないよう別の名前にしています。
- `.wfdata` に書き出すときは、展開した中身に残しません。

#### 選択中の項目の指定

共通のメニューやタブは、`use` の `selected` で、画面ごとに選択中の項目を変えられます。値は [5.2](#52-選択中の項目) と同じで、項目の文字か `name` です。

```xml
<project version="1" name="商品管理アプリ">
  <component name="メニュー" padding="16">
    <menu>
      <item>商品一覧</item>
      <item>設定</item>
    </menu>
  </component>

  <screen name="設定">
    <row height="fill">
      <use component="メニュー" selected="設定" width="200" />
      <divider />
      <main padding="24">
        <heading>設定</heading>
      </main>
    </row>
  </screen>
</project>
```

| 場面 | 決まり |
|---|---|
| 対象の部品 | 共通部品の中の `menu` と `tabs`。`select` は画面の移動ではなく入力欄なので、対象にしない |
| `menu` や `tabs` が複数ある | その名前の項目を持つ、最初の1つだけに効く。同じ名前の項目がほかにもあれば警告する |
| 入れ子の `menu` | 内側の項目も指せる。閉じた親（`open="false"`）の中の項目なら、見えるように親を開いて描く |
| 共通部品の側にも `selected` がある | `use` を優先する。効いた `menu` では、内側も含めて元の選択を消す |
| `use` に書かない | 共通部品に書いたとおり |
| 一致する項目がない、`menu` も `tabs` もない | `use` の場所に警告を出し、共通部品に書いたとおりに描く |
| 共通部品の中で、別の共通部品を呼んでいる | その中の `menu` と `tabs` にも効く。両方の `use` に書いたときは、画面に近い外側を優先する |
| `dialog` を入れた共通部品 | 使える。中の `tabs` を、画面ごとに切り替えて見せられる |

- 共通部品だけを表示するときは、共通部品に書いたとおりに描きます。
- `.wfdata` に書き出すときは、展開した `menu` や `tabs` に `selected` を書き、開いた親の `open="false"` は外します。
- 項目の文字を変えても、呼び出し側の `selected` は書き換えません。その画面に警告が出ます。
- 共通部品に `selected` を書くと、呼び出し側で「選択なし」にはできません。どれも選ばない画面があるときは、共通部品には書かずにおきます。

#### 値を渡す

文字や値だけが違う共通部品を、1つにまとめられます。

```xml
<project version="1" name="サンプルアプリ">
  <component name="リストカード" previewWidth="340">
    <param name="名前" default="買い物リスト" />
    <param name="状態" default="進行中" />
    <param name="種類" default="" description="完了なら primary" />
    <param name="済み" default="2" />
    <box padding="16" gap="12">
      <row gap="8" align="center">
        <heading level="2" width="fill">{名前}</heading>
        <badge variant="{種類}">{状態}</badge>
      </row>
      <text>チェック済み {済み} / 5</text>
      <progress value="{済み}" max="5" />
    </box>
  </component>

  <screen name="ホーム">
    <row gap="16">
      <use component="リストカード" width="fill" />
      <use component="リストカード" width="fill">
        <set name="名前" value="外出準備" />
        <set name="状態" value="完了" />
        <set name="種類" value="primary" />
        <set name="済み" value="5" />
      </use>
    </row>
  </screen>
</project>
```

- 共通部品の側では、`param` で名前を宣言し、使う所に `{名前}` と書きます。前後に文字を付けられ、1か所に複数書けます。
- 呼び出す側では、`use` の中の `set` で値を渡します。

| 場面 | 決まり |
|---|---|
| `param` を書ける場所 | `component` の直下だけ。部品としては数えないため、`dialog` を入れた共通部品でも使える |
| `param` の `default` | 渡さなかったときと、共通部品だけを表示するときの値。省略すると必須の値になり、渡さなければ `use` の場所に警告し、`{名前}` のまま表示する |
| `param` の `description` | 値の簡単な説明。`set` の `name` の補完に出す（[7.1](editor.md#71-コード欄)）。画面には表示せず、省略しても警告しない |
| 名前に使える文字 | 空白と `{`・`}` を除く文字 |
| `{名前}` を使える場所 | 部品の文字と、属性の値。`component` 自身では `gap`・`padding`・`align`・`justify` だけ |
| 置き換えない所 | `component` の `name`・`exportName`・`previewWidth`・`previewHeight`、`param` のすべての属性、`use` の `component`、`set` の `name`。呼び出す共通部品と渡す先は、固定の名前で書く |
| 置き換えた結果、属性の値が空になった | その属性を書かなかったのと同じ。上の例の「種類」のように、「指定なし」を渡せる |
| 値が決まらない `{名前}` を含む属性 | 文字の属性はそのまま表示する。数値や決まった値の属性と `selected` は、検査せずに省略と同じ扱いにする。宣言のない `{名前}` を含むときも同じ |
| 渡した値の中の `{ }` | もう一度は置き換えない |
| 共通部品の中で、別の共通部品を呼んでいる | 自動では伝わらない。`<set name="名前" value="{名前}" />` と書いて渡す |
| 宣言のない `{名前}` | そのまま表示する。`param` のある共通部品の中では警告する |
| `{ id: 1 }` のように、空白を含むもの | `{名前}` とはみなさず、そのまま表示する |
| `param` に `name` がないか、名前に使えない文字がある | 警告し、その `param` を使わない |
| `param` や `set` の名前が重複した | 警告し、最初のものを使う |
| `set` の名前が `param` にない、`name` か `value` がない | 警告し、その `set` を使わない |

- 渡した値のせいで中の属性が誤りになったときは、`use` の場所に警告します。共通部品の側には、`default` での誤りだけを出します。
- `param` がなければ何も置き換えないため、今までのファイルの表示は変わりません。
- `param` の名前を変えても、呼び出し側の `set` は書き換えません。呼び出し側に警告が出ます。
- `.wfdata` に書き出すときは、値を埋め込みます。
- `description` は `param` だけに設けます。名前と既定の値だけでは、使い道が分からないことがあるためです。コメントでは、補完に出せません。共通部品は名前で中身を表せることが多いため、`component` には設けません。
- 一部を隠すための専用の書き方は設けません。形が違うものは、別の共通部品にします。

呼び出し方は `set` だけにしました。決め手は次の2つです。

- 整形したときに、きれいな形になる。渡す値が多いときほど差が出る。
- 日本語などの全角文字が、属性名になるのを避けられる。変数などの名前は、英数字と `_` で付けるのが普通のため、属性名もそれに合わせる。`set` なら、渡す先の名前は属性の値になる。

選ばなかった案は次のとおりです。

- **`use` の属性で渡す**（`<use component="リストカード" 名前="外出準備" />`）：値が少なければ短く書けます。多くなると、整形で長い1行になります。日本語の名前を付けると、それが属性名になります。`use` 自身の属性とも見分けにくく、名前がぶつかるおそれもあります。
- **属性で渡し、整形で属性の間の改行を残す**：縦に並べられますが、すべての要素の整形の決まりが変わります。
- **両方を使えるようにする**：両方に書いたときの決まりが要り、補完と AI への説明も2通りになります。

共通部品の中の書き方は `{名前}` だけです。`:名前` のような属性の書き方は、文字の中で使えず、書き方が2通りになるため設けません。

`param` の名前には、日本語も使えます。英数字と `_` だけに限る案もありましたが、共通部品や項目の名前と同じく日本語で付けられ、何の値かを読み取りやすいほうを選びました。英数字で付けることもできます。`for` の番号の名前（[5.14](#番号)）も同じです。

#### dialog の使い回し

`dialog` を共通部品にすると、複数の画面で使い回せます。

```xml
<project version="1" name="サンプルアプリ">
  <component name="削除の確認">
    <dialog title="削除の確認" padding="16" gap="16">
      <text>削除しますか？</text>
    </dialog>
  </component>

  <screen name="ユーザー一覧">
    <text>背景の画面</text>
    <use component="削除の確認" />
  </screen>
</project>
```

- 呼び出した `dialog` は、その場所に直接書いた場合と同じように、切り替えや重ね合わせができます（[5.6](#56-dialog-の切り替えと重ね合わせ)）。
- `dialog` を入れた共通部品を呼び出せるのは、`dialog` と同じく `screen` か `dialog` の直下だけです。`width`・`height`・`margin` は使えません。
- 1つの共通部品に、`dialog` と普通の部品は混ぜられません。混ぜた場合は警告し、`dialog` を表示しません。

### 5.6 dialog の切り替えと重ね合わせ

背景が同じで `dialog` だけが違う状態は、画面を分けずに1つの `screen` に書けます。どれを表示するかは、プレビューで選びます（[7.6](editor.md#76-表示する-dialog-の選択)）。

```xml
<screen version="1" name="ユーザー一覧" width="640" height="400">
  <text>背景は1回だけ書く</text>
  <dialog name="編集" width="400">
    <input label="名前" />
    <dialog name="破棄の確認" width="300">
      <text>変更を破棄しますか？</text>
    </dialog>
  </dialog>
  <dialog name="削除の確認" width="300">
    <text>削除しますか？</text>
  </dialog>
</screen>
```

- 並べて書いた `dialog` は、どれか1つを表示します。
- `dialog` の直下に書いた `dialog` は、外側の `dialog` の上に重ねて表示します。
- 重ねた `dialog` の場所も、画面に対して決まります。外側の `dialog` の並びや大きさには影響しません。
- `name` はプレビューで選ぶときの名前で、画面には表示しません。省略すると `title` を使い、それもなければ「ダイアログ1」のように、書いた順の番号を付けます。
- 画面の高さは、表示している `dialog` だけで決めます。
- タブやエラー表示など、`dialog` 以外の違いを1つの画面に書く方法は設けません。別の画面として書きます。部品ごとに表示する状態を指定する仕組みは、仕様が大きくなり、コードも読みにくくなるためです。
- 背景を共通部品にして画面を分ける方法だけでは、`.wfproj` でしか使えず、画面の数も増えます。そのため、`dialog` は1つの画面の中で切り替えられるようにしました。

#### 置く場所

`position` で、画面の端から出る領域も描けます。Nuxt UI の Slideover や Drawer に当たるものです。

```xml
<screen version="1" name="商品一覧" device="desktop">
  <text>背景の画面</text>
  <dialog name="絞り込み" title="絞り込み" position="right" padding="16" gap="16">
    <checkbox>在庫あり</checkbox>
    <button variant="primary">適用</button>
  </dialog>
</screen>
```

| `position` | 幅 | 高さ |
|---|---|---|
| `center`（既定） | `width`。省略すると480 | `height`。省略すると中身に合わせる |
| `left`・`right` | `width`。省略すると320 | 画面の高さいっぱい |
| `top`・`bottom` | 画面の幅いっぱい | `height`。省略すると中身に合わせる |

- `left`・`right` の `height` と、`top`・`bottom` の `width` は使えず、書くと警告します。
- 「画面の高さいっぱい」と「下端」は、画面が伸びていても、伸びた分を除いた本来の高さで決めます。中央に置くときと同じです（[6.2](#62-画面サイズ)）。
- 切り替え、重ね合わせ、共通部品での使い回しは、場所によらず同じです。重ねた `dialog` は、それぞれ別の場所に置けます。

### 5.7 header・footer・main

画面の上部、下部、主な内容に名前を付けて、コードを読みやすくするための部品です。よく使う配置を既定にし、書く量も減らします。

| 要素 | 並び | 既定の配置 |
|---|---|---|
| `header`・`footer` | 横並び | 上下中央に揃える（`align="center"`） |
| `main` | 縦並び | 残りの領域を埋める（`width`・`height` とも `fill`） |

```xml
<screen version="1" name="ユーザー一覧" device="tablet">
  <header padding="16" justify="between">
    <heading>サンプルアプリ</heading>
    <button>ログアウト</button>
  </header>
  <divider />
  <main padding="24" gap="16">
    <text>本文</text>
  </main>
  <divider />
  <footer padding="16" justify="center">
    <text>フッター</text>
  </footer>
</screen>
```

- 既定の配置のほかは、`header`・`footer` は `row`、`main` は `column` と同じです。使える属性も同じで、既定の配置は属性で変えられます。
- `main` が残りの高さを埋めるため、中身が少なくても `footer` は画面の下端に付きます。`row` の中でメニューと並べると、残りの幅を埋めます。
- 書いた順に並べます。`header` を上端、`footer` を下端に自動で動かすことはしません。
- 枠や区切り線は付けません。必要なら `divider` を置きます。
- `row` や `column` と同じ場所に置け、数も制限しません。`dialog` のボタン欄を `footer` で書くこともできます。

#### sidebar

左右に置く領域です。`row` の中で `main` と並べます。

```xml
<screen version="1" name="ユーザー一覧" device="desktop">
  <row height="fill">
    <sidebar padding="16">
      <menu selected="ユーザー">
        <item>ホーム</item>
        <item>ユーザー</item>
      </menu>
    </sidebar>
    <divider />
    <main padding="24">
      <heading>ユーザー一覧</heading>
    </main>
  </row>
</screen>
```

- 幅を省略すると200になるほかは、`column` と同じです。
- 右に置くときは、`main` の後に書きます。左右を選ぶ属性は設けません。
- 枠や区切り線は付けません。必要なら `divider` を置きます。

### 5.8 list と menu の入れ子

`list` と `menu` は、`item` の中に同じ部品を書いて入れ子にできます。

```xml
<column gap="16">
  <list marker="number">
    <item>申し込む
      <list>
        <item>名前を入力する</item>
        <item>送信する</item>
      </list>
    </item>
    <item>確認メールを開く</item>
  </list>
  <menu>
    <item>ホーム</item>
    <item>設定
      <menu selected="ユーザー">
        <item>ユーザー</item>
        <item>権限</item>
      </menu>
    </item>
    <item open="false">履歴
      <menu>
        <item>操作の記録</item>
      </menu>
    </item>
  </menu>
</column>
```

- 内側は字下げして表示します。何段でも重ねられます。
- 1つの `item` に入れられるのは1つだけです。2つ目以降は警告し、表示しません。
- 内側の `list` と `menu` では、`width`・`height`・`margin` を使えません。書くと警告します。
- `tabs` と `select` の項目は入れ子にできません。

| 部品 | 決まり |
|---|---|
| `list` | `marker` は段ごとに決める。番号は段ごとに1から数え、「1.1」のようにはしない |
| `menu` | `selected` は、その `menu` の直下の項目だけを指す。親も選択中に見せるには、外側にも書く |

#### menu の開閉

入れ子を持つ項目には、右端に印を付けます。

| 書き方 | 表示 |
|---|---|
| `open` を省略、または `open="true"` | 「▾」と、その下に内側の項目 |
| `open="false"` | 「▸」だけ。内側の項目はコードに残るが、描かない |

- プレビューでの開閉の切り替えは設けません。親ごとの組み合わせで状態が増えすぎるためです。両方の状態が要るときは、画面を複製して描き分けます。
- 内側の `menu` がない `item` に `open` を書くと警告します。`list` の項目でも同じです。
- 横の `menu`（`direction="row"`）は入れ子にできません。警告し、内側を表示しません。
- 内側の `menu` に `direction="row"` を書くと警告し、縦に並べます。

### 5.9 box の折りたたみ

`title` のある `box` は、折りたためる領域として描けます。

```xml
<column gap="8">
  <box title="基本設定" open="true" padding="16">
    <input label="名前" />
  </box>
  <box title="詳細設定" open="false" padding="16">
    <input label="識別子" />
  </box>
</column>
```

| 書き方 | 表示 |
|---|---|
| `open` を省略 | 今までどおりの `box`。印は付けない |
| `open="true"` | 見出しに「▾」を付ける |
| `open="false"` | 見出しに「▸」を付け、中身を描かない |

- 印は、`menu` と同じく見出しの右端に付けます。
- 閉じているときは `height` を使わず、見出しだけの高さにします。横並びの中でも、並びの高さまで広げません。
- `title` がないときは警告し、普通の `box` として描きます。
- 閉じていて描かない部分も、誤りは検査します。`menu` でも同じです。

### 5.10 文字と見出しの揃え

入力欄と表の文字は `textAlign`、`dialog` と `box` の見出しは `titleAlign` で寄せます。

```xml
<column gap="16">
  <input label="金額" value="12,000" textAlign="end" />
  <table>
    <tr><th>品名</th><th textAlign="end">金額</th></tr>
    <tr><td>りんご</td><td>120</td></tr>
  </table>
  <box title="お知らせ" titleAlign="center" padding="16">
    <text>本文</text>
  </box>
</column>
```

| 属性 | 値 | 使える要素 |
|---|---|---|
| `textAlign` | `start`（既定）/ `center` / `end` | `input`・`select`・`th`・`td` |
| `titleAlign` | `start`（既定）/ `center` | `dialog`・`box` |

- `input` では、`value` と `placeholder` の両方に効きます。`label` は左のままです。
- `select` では、「▼」の手前までの範囲で寄せます。「▼」は右端のままです。
- 一番上の行の `th` に書いた `textAlign` は、その列の下のセルにも効きます。セルに書けば、そちらを優先します。
- セルの中身は、文字も部品も寄せます。中に置いた部品の文字の向きは変えません。
- `titleAlign="center"` は、見出しの帯の中央に置きます。折りたたむ `box` の印は、右端のままです。
- `title` がないのに `titleAlign` を書くと、警告します。
- `align` は並びの揃えに使っているため、別の名前にしています。
- `heading`・`text` の配置は `row` の `justify` で決められるため、`textAlign` は設けません。`textarea` と、画面の枠の題名も対象外です。

### 5.11 押せない、入力できない状態

`disabled="true"` で、押せないボタンや入力できない欄を描けます。

```xml
<column gap="16">
  <input label="利用者番号" value="1024" disabled="true" />
  <button variant="primary" disabled="true">登録</button>
</column>
```

| 部品 | 見た目 |
|---|---|
| `input`・`textarea`・`select` | 欄の背景を薄いグレーにし、文字と「▼」も薄くする |
| `button` | 全体を薄くする。`primary` は濃い背景のまま薄くする |
| `checkbox`・`radio`・`switch` | 印と文字を薄くする。オンとオフの区別は残す |
| `slider` | つまみと線を薄くする |

- 値は `true` か `false` で、省略すると `false` です。
- 入力欄の背景も変えるのは、未入力の `placeholder` と見分けるためです。
- 欄の上の `label` は薄くしません。
- 大きさは変えません。
- `link` と `item` は対象外です。読み取り専用（`readonly`）も設けません。普通の欄か `disabled` で描けるためです。

### 5.12 textarea の中の改行

`textarea` の `value` と `placeholder` では、`&#10;` と書いた所で改行します。

```xml
<textarea label="備考" value="1行目&#10;2行目" />
```

- 属性値の中に直接書いた改行とタブは、XML の決まりに合わせて空白として扱います。すべての要素の属性で同じです。
- 行が増えて収まらなければ、欄が下に伸びます。
- `input` や `text` では、`&#10;` を書いても改行しません。

### 5.13 box の見出しの位置

`titlePosition="border"` で、`box` の見出しを上の枠線に重ねます。WPF などの GroupBox や、HTML の `fieldset` にあたる形です。

```xml
<box title="出力設定" titlePosition="border" padding="8">
  <row gap="8">
    <button width="100">画像</button>
    <button width="100">文書</button>
  </row>
</box>
```

| 値 | 表示 |
|---|---|
| `inside`（既定） | 枠の内側の上に、帯として付ける |
| `border` | 上の枠線に重ねる。文字の所だけ線を切る |

- 線は背景で隠さず、文字の所には描きません。背景の色によらず同じ形になります。
- `titleAlign="center"` では、上の枠線の中央に置きます。
- `height` には、見出しの高さも含みます。
- 折りたたむ `box`（[5.9](#59-box-の折りたたみ)）に `border` を書くと警告し、帯のまま描きます。
- `title` がないのに `titlePosition` を書くと警告し、普通の `box` として描きます。
- `dialog` では使えません。
- GroupBox にあたる別の部品は設けません。`box` とほぼ同じ部品が2つになり、使い分けに迷うためです。

### 5.14 くり返し

`for` で、同じ形を並べて描けます。`.wfdata` でも使えます。

```xml
<column gap="16">
  <for columns="3" rows="2" lastColumns="2" gap="16" counter="n">
    <box title="商品{n}" padding="16">
      <text>説明</text>
    </box>
  </for>
  <list>
    <for count="3" counter="n">
      <item>お知らせ{n}</item>
    </for>
  </list>
</column>
```

#### 並べ方

| 書き方 | 動き |
|---|---|
| `count` | 数で並べる。中身をその回数だけ書いたのと同じで、向きと間隔は親に従う |
| `columns` と `rows` | 格子で並べる。その列数と段数を、すべて埋める |
| `columns` と `rows` に、`lastColumns` を足す | 最後の段だけ、`lastColumns` の数で止める。右側の余りは空け、列の幅は変えない |
| `count` と、`columns` か `rows` | 警告し、`count` だけを使う |
| `columns` か `rows` の片方だけ | 警告し、ない方を1として描く |
| `count` で並べるときの `gap`・`lastColumns`・`rowCounter`・`columnCounter` | 警告し、使わない |
| `count` も `columns` も `rows` もない | 警告し、1回だけ描く |

- 上の例の格子は、1段目に3つ、2段目に2つ並びます。
- `count` は0以上、`columns` と `rows` は1以上の整数です。誤りは警告し、書かなかったのと同じにします。`count` の誤りのように回数が決まらなければ、1回だけ描きます。`count="0"` は何も描きません。
- `lastColumns` は1から `columns` までの整数です。誤りは警告し、最後の段もすべて埋めます。`rows="1"` でも使えます。
- 格子は横いっぱいに広がり、列の幅は等分します。`gap` は、列と段の両方の間隔です。
- 格子では、1回分の中身を縦に並べます。同じ段の `box` の高さをそろえるには、`box` に `height="fill"` と書きます。
- 書けるのは、部品を並べられる場所と、`list`・`menu`・`tabs`・`select`・`table`・`tr` の中です。中身には、その場所に書けるものを書きます。格子にできるのは、部品を並べられる場所だけです。
- 中に `dialog` と、`dialog` を入れた共通部品は書けません。
- 1画面でのくり返しは、合計1000回までです。入れ子は掛け合わせて数え、格子で空けたマスも、描く手間は同じなので数えます。超えたら警告し、上限まで描きます。
- 共通部品の中の `for` は、呼び出した回数だけ、画面の回数に足します。足すと上限を超える共通部品は、警告して表示しません。
- 値を渡す `{名前}` は、`count` などの属性にも書けます。
- 回ごとに違う内容にしたいときは、`for` を使わず、値を渡せる共通部品（[5.5](#値を渡す)）を並べます。

#### 番号

番号の名前は、属性で宣言します。宣言しなければ、何も置き換えません。

| 属性 | 番号 |
|---|---|
| `counter` | 通し番号。左から右、次の段へ数える。`lastColumns` で空けた所は数えない |
| `start` | `counter` の最初の番号。0以上の整数で、省略すると1。`counter` がなければ警告する |
| `rowCounter`・`columnCounter` | 段と列の番号。常に1から数える。格子で並べるときだけ使える |

- `{n}` と書いた所を番号に置き換えます。名前に使える文字と置き換える場所は、値を渡すとき（[5.5](#値を渡す)）と同じです。
- 番号を宣言した `for` の中では、宣言のない `{名前}` を警告します。
- `for` は入れ子にでき、外側の番号は内側でも使えます。同じ名前なら内側を優先し、警告します。外側の `param` と同じ名前のときも同じです。
- 外側の番号は、呼び出した共通部品の中からは見えません。`<set name="番号" value="{n}" />` のように渡します。
- `{n+1}` のような計算はしません。
- 同じ場所の警告は1つにまとめます。一部の回だけで誤りになるときは、「4番目など、2回」のように、最初の番号と回数を添えます。

#### 決めた理由

- `repeat` ではなく `for` にしたのは、番号と開始番号が付き、プログラムのくり返しに近いためです。
- `count` と、`columns`・`rows` は、どちらか一方だけにしました。最初の案では、`columns="3" count="5"` のように総数で止められました。しかし、`count` の意味が相手によって回数と総数に変わり、割り算をしないと段数が分かりません。
- 最後の段を途中で止めるには、その段に置く数を `lastColumns` に書きます。空ける数を書く `emptyEnd` は、引き算が要るため選びませんでした。両方を使えるようにすると、同じことの書き方が2通りになり、毎回選ぶことになります。
- 番号の名前を固定しないのは、文字としての `{ }`、入れ子、`param` の名前との重なりを避けるためです。
- `count` に `{名前}` を書けるようにしたのは、属性の値ならどこにも書ける決まりにそろえるためです。

## 6. 配置とサイズ

配置は入れ子と自動計算で決まります。**座標の指定は設けません。**

| 属性 | 値 | 意味 | 使える要素 |
|---|---|---|---|
| `width` / `height` | `200` | 固定（px）。`height` は、中身が収まらなければ伸びる（[6.3](#63-中身が高さを超えた部品)） | 部品と `screen` |
| | `auto` | 内容に合わせる | 部品と、`screen` の `height` |
| | `fill` | 残り全部（`1fr` と同じ） | 部品 |
| | `2fr` など | 比率で分配 | 部品 |
| `gap` | 数値 | 子同士の間隔 | `row`・`column`・`header`・`footer`・`main`・`sidebar`・`box`・`screen`・`dialog` |
| `padding` | `8` / `8 16` / `8 16 24 16` | 内側の余白 | 同上 |
| `align` | `start` / `center` / `end` / `stretch` | 並びと直交する方向の揃え | 同上 |
| `justify` | `start` / `center` / `end` / `between` | 並び方向の揃え | 同上 |
| `margin` | `padding` と同じ | 外側の余白 | `dialog` を除く27種の部品 |

### 6.1 余白

普段の間隔は親の `gap` で揃え、一部の部品だけ離したいときに `margin` を使います。最初の案は `gap` と `padding` だけでしたが、.NET や CSS には `margin` があり、両方あるほうが自然なため加えました。

`margin` と `padding` の値は、CSS と同じ順で、空白で区切って書きます。XAML とは順番が異なります。`gap` や `justify` も CSS の用語のため、CSS に揃えました。

| 書き方 | 意味 |
|---|---|
| `margin="8"` | 上下左右すべて8 |
| `margin="8 16"` | 上下8、左右16 |
| `margin="8 16 24 16"` | 上8、右16、下24、左16 |

```xml
<column padding="16 24" gap="16">
  <heading>ユーザー一覧</heading>
  <text margin="8 0 0 0">見出しとの間隔は、gap の16と合わせて24になる</text>
</column>
```

- `gap` と `margin`、隣り合う `margin` どうしは足し合わせます。CSS の一部で起きる、大きいほうだけが残る動作はしません。
- `width` / `height` に `margin` は含みません。`width="200"` なら、部品自体の幅が200です。
- `fr` は、`margin` を引いた残りを比率で分けます。
- 負の値と `auto` は使えません。部品を寄せるには `justify` や `spacer` を使います。
- `dialog` の場所は画面に対して決まるため、`margin` を使えません。

### 6.2 画面サイズ

画面の種別は限定しません。`device` で定型サイズを選ぶか、`width` と `height` で指定します。

| `device` | 幅 × 高さ |
|---|---|
| `phone` | 390 × 844 |
| `tablet` | 820 × 1180 |
| `desktop` | 1280 × 800 |

- 大きさはすべて、枠の内側（クライアント領域）のものです。`frame` の枠は含みません（[6.4](#64-画面の枠)）。
- `width` / `height` の指定は `device` より優先します。
- `width` は数値だけです。幅が決まらないと、文字を折り返す位置も決まらないためです。
- 中身が高さを超えた場合は、画面を下に伸ばして全体を表示します。伸びたことは、プレビューのサイズ表示と破線で示します（[7.5](editor.md#75-プレビューのサイズ表示)）。
- 高さで切って中をスクロールする形は、全体を一度に見渡せず、PNG では下が欠けるため選びませんでした。画面ごとに属性で選ぶ形も、覚えることが増えるため設けません。`maxHeight`（[下記](#高さの下限と上限)）も、切らずに伸ばします。

`height="auto"` と書くと、画面の高さを中身に合わせます。

```xml
<screen version="1" name="無題" width="440" height="auto">
  <heading>高さは中身で決まる</heading>
</screen>
```

- `height` を省略した場合は `auto` ではなく、`device` の高さになります。`minHeight` か `maxHeight` を書いたときは `auto` になります（[下記](#高さの下限と上限)）。
- 余りの高さがないため、直下の `height="fill"` や、大きさを書かない `spacer` は縦に広がりません。
- 中身が空でも見えるよう、最低の高さを100とします。

`dialog` は、高さの指定があれば、伸びた分を除いた本来の高さの範囲で中央に置きます。`auto` では画面全体の中央です。端に置く `dialog` も、同じ範囲で場所を決めます。`dialog` のほうが高ければ、どちらも画面を伸ばします。

#### 高さの下限と上限

`screen` に `minHeight` か `maxHeight` を書くと、画面の高さを中身に合わせながら、下限と上限を決められます。

```xml
<screen version="1" name="設定" width="440" minHeight="300" maxHeight="800">
  <heading>設定</heading>
</screen>
```

| 属性 | 動き |
|---|---|
| `minHeight` | 中身が少なくても、この高さまでは確保する。超えて伸びても、破線は出さない |
| `maxHeight` | 超えても切らずに伸ばし、上限の位置に赤い破線を出す（[7.5](editor.md#75-プレビューのサイズ表示)） |

高さの決め方は、`height` か、`minHeight`・`maxHeight` の、どちらか一方で書きます。

| 書き方 | 動き |
|---|---|
| `minHeight` か `maxHeight` の片方、または両方 | 高さを中身に合わせる。`height="auto"` は書かなくてよい |
| `height="auto"` と一緒に書いた | 意味が同じなので、警告しない |
| 数値の `height` と一緒に書いた | 警告し、`height` だけを使う |
| `device` と一緒に書いた | 幅だけを `device` から取り、高さは中身に合わせる |
| `minHeight` が `maxHeight` より大きい | 警告し、`minHeight` だけを使う |

- 値は0以上の数値（px）です。`height` と同じく、枠（[6.4](#64-画面の枠)）は含みません。
- 直下の `height="fill"` と、大きさを書かない `spacer` は、`minHeight` まで広がります。
- `minHeight` がなければ、最低の高さは `height="auto"` と同じ100です。`maxHeight` が100より小さければ、その値にします。
- `dialog` の場所は、`height="auto"` と同じく、画面全体で決めます。
- 部品と `dialog`、共通部品だけを表示するときの大きさ（`previewHeight`）には、設けません。

決めた理由は、次のとおりです。

- 数値の `height` も、中身が超えれば伸びます。ただし、縦に長くて当然の画面でも破線が出ます。`height="auto"` には、下限も上限もありません。この2つを補うために加えました。
- `height="auto"` を必須にすると、毎回書く手間があり、忘れやすくなります。数値の `height` との併用は、基準の高さと上限の2か所に線が要り、分かりにくくなります。そのため、`for` の `count` と `columns`・`rows`（[5.14](#514-くり返し)）と同じく、排他にしました。
- `maxHeight` で切って中をスクロールする形は、PNG で下が欠けるため選びませんでした。CSS の `max-height` とは動きが違うため、リファレンスにも書いています。

### 6.3 中身が高さを超えた部品

`height` に数値を書いた部品も、中身が収まらなければ、画面と同じように下に伸ばします。続く部品はその分だけ下にずれ、重なりません。

```xml
<column gap="10">
  <box height="200">
    <row height="220">
      <text>箱は、枠線を含めて222に伸びる</text>
    </row>
  </box>
  <text>伸びた箱の下に続く</text>
</column>
```

- `height` に数値を書けるすべての部品と `dialog` が対象です。長い文章を入れた `text` なども伸びます。
- 内側の部品が伸びて外側にも収まらなくなれば、外側も伸びます。
- 伸びたことは、プレビューの破線で示します（[7.5](editor.md#75-プレビューのサイズ表示)）。
- 幅は伸ばしません。画面の幅が固定のため、中身の幅が親を超えた場合は、はみ出したまま表示します。

### 6.4 画面の枠

`frame` で、画面の外側にウィンドウやブラウザの枠を付けられます。

```xml
<screen version="1" name="ユーザー一覧" device="desktop" frame="browser" url="https://example.com/users">
  <heading>ユーザー一覧</heading>
</screen>
```

| `frame` | 枠 | 上の枠の高さ |
|---|---|---|
| 省略 | なし | |
| `window` | 題名と、最小化・最大化・閉じるの印 | 32 |
| `browser` | タブ、戻る・進む・再読み込みの印、アドレス欄 | 80 |

- `width`・`height`・`device` は、枠の内側（クライアント領域）の大きさです。枠はその外側に付くため、`frame` を付け外ししても中の配置は変わりません。リファレンスにも、この数え方を書きます。
- 題名とタブの文字は `title` で書きます。省略すると `name` を使います。
- `url` は `browser` のアドレス欄に表示します。省略すると空です。
- `frame` がないときの `title` と、`browser` 以外での `url` は警告します。
- 左右と下には1pxの枠線を付けます。画像の幅は2px、高さは上の枠と下の1pxの分だけ大きくなります。
- 題名、タブ、アドレス欄に収まらない文字は、折り返さずに「…」で省きます。
- 枠は白黒の簡単な絵で、特定の OS やブラウザには似せません。
- `dialog` で覆うのは枠の内側だけです。
- 共通部品だけのプレビューには、枠を付けません。
