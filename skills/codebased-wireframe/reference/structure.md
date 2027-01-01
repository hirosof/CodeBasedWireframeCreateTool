# 画面と項目

## screen

1つの画面。最上位に書く。

- 書ける場所：最上位・`<project>`
- 中に書けるもの：すべての部品・`<dialog>`・`<for>`・`<use>`
- 中の部品は縦に並びます。
- 中身が高さを超えると、画面を下に伸ばして全体を表示します。プレビューには、本来の高さに破線を出します。
- 大きさは、枠の内側（クライアント領域）のものです。`frame` の枠はその外側に付くため、付け外ししても中の配置は変わりません。画像には枠も含まれ、その分だけ大きくなります。
- `exportName` を書くと、書き出すファイル名だけを変えられます。例えば `exportName="user-list"` なら `user-list.png` になり、`<dialog>` を重ねた画像は `user-list_edit.png` のように、それぞれの名前をつなぎます。
- `height="auto"` では余りの高さがないため、直下の `height="fill"` や、大きさを書かない `<spacer>` は縦に広がりません。`minHeight` を書くと、その高さまで広がります。
- `maxHeight` は、CSS の `max-height` と違い、超えた分を切りません。画面を伸ばして、全体を表示します。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `version` | ファイル形式の版 | `1` | `1` |
| `name` | 画面の名前。ファイル名にも使う | 文字 | 名前なし |
| `folder` | 一覧で入れるフォルダーの名前。`.wfproj` の中で使う | 文字 | フォルダーに入れない |
| `exportName` | ファイル名に、`name` の代わりに使う名前 | 文字 | `name` を使う |
| `device` | 定型の画面サイズ。`phone` は390×844、`tablet` は820×1180、`desktop` は1280×800 | `phone` / `tablet` / `desktop` | `desktop` |
| `minHeight` | 高さの下限。画面の高さを中身に合わせ、少なくてもこの高さを確保する。数値の `height` とは一緒に使えない | 数値（px） | 100。`maxHeight` のほうが小さければ、その値 |
| `maxHeight` | 高さの上限。画面の高さを中身に合わせ、超えたらプレビューに赤い破線を出す。数値の `height` とは一緒に使えない | 数値（px） | 上限なし |
| `frame` | 画面の外側に付ける枠。`window` はウィンドウ、`browser` はブラウザ | `none` / `window` / `browser` | `none`（枠なし） |
| `title` | 枠の題名か、タブに出す文字。`frame` で枠を付けたときだけ使える | 文字 | `name` を使う |
| `url` | アドレス欄に出す文字。`frame="browser"` でだけ使える | 文字 | 空 |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |
| `width` | 画面の幅。`device` より優先。枠は含まない | 数値（px） | `device` の幅 |
| `height` | 画面の高さ。`device` より優先。`auto` は中身に合わせる。枠は含まない | 数値（px） / `auto` | `device` の高さ。`minHeight` か `maxHeight` があれば `auto` |

```xml
<screen version="1" name="ログイン" width="320" height="200" padding="16" gap="16">
    <heading>ログイン</heading>
    <input label="メールアドレス" />
    <button variant="primary">次へ</button>
</screen>
```

```xml
<screen version="1" name="お知らせ" width="320" height="auto" padding="16">
    <text>高さは中身に合わせる</text>
</screen>
```

```xml
<screen version="1" name="完了" width="320" minHeight="160" padding="16">
    <text>中身が少なくても、160の高さを確保する</text>
    <spacer />
    <button variant="primary">閉じる</button>
</screen>
```

```xml
<screen version="1" name="設定" width="320" height="100" padding="16" frame="window">
    <switch checked="true">自動で更新する</switch>
</screen>
```

```xml
<screen version="1" name="ユーザー一覧" width="320" height="100" padding="16" frame="browser" url="https://example.com/users">
    <heading level="2">ユーザー一覧</heading>
</screen>
```

## item

項目。

- 書ける場所：`<select>`・`<list>`・`<menu>`・`<tabs>`・`<for>`
- 中に書けるもの：文字・`<list>`・`<menu>`・`<br>`
- 表示する文字が長いときや、同じ文字の項目があるときは、`name` を付けると選びやすくなります。
- `<list>` の項目には `<list>` を、`<menu>` の項目には `<menu>` を1つ書けます。`<tabs>` と `<select>` の項目には、文字と `<br />` だけを書けます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `name` | `selected` で指定するときの名前 | 文字 | 表示する文字が名前になる |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `open` | 内側の `<menu>` を開いた形で描くか。内側に `<menu>` がある項目だけで使える | `true` / `false` | `true`（開いた形） |

```xml
<tabs selected="history">
    <item name="basic">基本情報</item>
    <item name="history" text="変更履歴（過去1年分）" />
</tabs>
```

## tabItem

中身のあるタブ。

- 書ける場所：`<tabs>`・`<for>`
- 中に書けるもの：すべての部品・`<for>`・`<use>`・`<slot>`
- `<tabs>` の中に書きます。中の部品は縦に並びます。
- 見出しと中身の間は `padding` で空けます。
- 中身は省けます。`<tabItem title="履歴" />` と書いたタブを選択中にすると、見出しだけを表示します。`height` を書いた `variant="box"` では、空の枠も表示します。
- 表示していないタブの中身も、誤りがあれば知らせます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `title` | タブの見出し。必ず書く | 文字 | 見出しが空になり、警告する |
| `name` | `selected` で指定するときの名前 | 文字 | `title` が名前になる |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |

```xml
<tabs>
    <tabItem title="基本情報" padding="16 0" gap="12">
        <input label="氏名" value="山田太郎" />
        <input label="部署" value="開発部" />
    </tabItem>
    <tabItem title="履歴" />
</tabs>
```

## tr

表の行。

- 書ける場所：`<table>`・`<for>`
- 中に書けるもの：`<th>`・`<td>`・`<for>`

```xml
<table>
    <tr><th>名前</th><th>所属</th></tr>
    <tr><td>山田</td><td>開発部</td></tr>
</table>
```

## th

表の見出しのセル。

- 書ける場所：`<for>`・`<tr>`
- 中に書けるもの：文字・すべての部品・`<for>`・`<br>`・`<use>`・`<slot>`
- 文字も部品も置けます。複数あれば、8px の間隔で横に並びます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `textAlign` | 中身を寄せる向き。一番上の行に書くと、その列の下のセルにも効く | `start` / `center` / `end` | `start`（左） |
| `width` | 列の幅。セルの左右の余白も含む | 数値（px） | 内容から自動で決まる |

```xml
<table>
    <tr><th width="80">番号</th><th>名前</th></tr>
    <tr><td>1</td><td>山田</td></tr>
</table>
```

```xml
<table>
    <tr><th>品名</th><th width="100" textAlign="end">金額</th></tr>
    <tr><td>りんご</td><td>120</td></tr>
    <tr><td>みかん</td><td>1,200</td></tr>
</table>
```

## td

表のセル。

- 書ける場所：`<for>`・`<tr>`
- 中に書けるもの：文字・すべての部品・`<for>`・`<br>`・`<use>`・`<slot>`
- 文字も部品も置けます。複数あれば、8px の間隔で横に並びます。
- 入力欄などに `width="fill"` を書くと、セルの幅いっぱいに広がります。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `textAlign` | 中身を寄せる向き | `start` / `center` / `end` | 一番上の行の `<th>` と同じ。そこにもなければ `start`（左） |
| `width` | 列の幅。セルの左右の余白も含む | 数値（px） | 内容から自動で決まる |

```xml
<table>
    <tr><th>名前</th><th>操作</th></tr>
    <tr><td>山田</td><td><button>編集</button><button>削除</button></td></tr>
</table>
```

## day

カレンダーと時間割の、1日の中身。

- 書ける場所：`<calendar>`・`<timetable>`・`<for>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<event>`・`<for>`・`<use>`・`<slot>`
- `<calendar>` か、`date` のある `<timetable>` の中に、中身のある日だけを書きます。
- 予定は `<event>` で書きます。`<calendar>` では、勤怠の時刻や印など、ほかの部品も書けます。書いた順に縦に並びます。
- `<timetable>` で決まった日の予定を書くなら `date`、毎週同じ形の予定なら `dateOffset` が向いています。`dateOffset` なら、`<timetable>` の `date` を変えても中身がずれません。
- 同じ日を2回書くと、警告し、最初のものを使います。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `date` | 日。月は `<calendar>` か `<timetable>` に書く | 日（1〜31） | `<timetable>` では `dateOffset` を使う。どちらもなければ警告し、表示しない |
| `dateOffset` | 最初の列を0として数えた位置。`<timetable>` でだけ使える | 整数（0以上） | `date` を使う |

```xml
<calendar month="2027-04" cellHeight="60">
    <day date="1"><text>9:00〜18:00</text></day>
    <day date="2">
        <event>面談</event>
    </day>
</calendar>
```

## lane

時間割の、日付ではない1列。

- 書ける場所：`<timetable>`・`<for>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：`<event>`・`<for>`
- `<timetable>` の中に、列の数だけ書きます。中には `<event>` だけを書けます。
- 日付の列には `<day>` を使います。見出しと曜日を書かずに済みます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `title` | 列の見出し。会議室、担当者など | 文字 | 空にする。どの列にもなければ、見出しの行を描かない |

```xml
<timetable start="9:00" end="12:00">
    <lane title="会議室A">
        <event start="9:00" end="10:30">営業部</event>
    </lane>
    <lane title="会議室B" />
</timetable>
```

## event

カレンダーと時間割の予定。

- 書ける場所：`<for>`・`<day>`・`<lane>`
- 中に書けるもの：文字・`<br>`
- `<calendar>` の中と、終日の予定では、1行に収まらない文字を「…」で省きます。
- 時刻を書いた予定では、文字を折り返します。高さは時刻で決まり、収まらない文字は切れます。切らないようにするには、`<timetable>` の `hourHeight` を大きくするか、`auto` にします。
- 何日も続く予定は、始まりの日の `<day>` に1回だけ書き、`to` か `toOffset` で終わりの日を決めます。続く日の上に、1本の帯で描きます。
- 帯は日付のすぐ下に置き、ほかの予定はその下に並べます。週の変わり目では切って、次の週に続けます。
- `<timetable>` で時刻と一緒に書くと、次の日からの列に続けて描きます。夜勤は `start="22:00" end="6:00" toOffset="1"` です。表示する時間を、`<timetable>` の `start` と `end` で広げておきます。
- ふだんは `end` を使います。`endOffset` は、共通部品で始まりの時刻を値として受け取り、長さを変えたくないときに使います。24:00を過ぎれば、次の日に続きます。
- 月末や最後の列より先に続く予定は、`toOffset` で書きます。見えている所までを描きます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `start` | 始まる時刻。`<timetable>` でだけ使う | 時刻（例: `9:00`） | 終わる時刻も省略すると、終日の予定になる |
| `end` | 終わる時刻。`<timetable>` でだけ使う | 時刻（例: `9:00`） | `start` も省略すると、終日の予定になる |
| `endOffset` | `end` の代わりに、`start` からの長さを書く。`1:30` なら1時間30分 | 長さ（例: `1:30`） | `end` を使う |
| `to` | 続く予定の、終わりの日。その日も含む。`<day>` の予定でだけ使う | 日（1〜31） | 1日の予定になる |
| `toOffset` | `to` の代わりに、`<day>` の日から何日後まで続くか。`2` なら3日間 | 整数（0以上） | 1日の予定になる |
| `variant` | `primary` で濃い背景にする | `default` / `primary` | `default`（薄い背景） |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |

```xml
<timetable start="9:00" end="12:00">
    <lane title="山田">
        <event>出張</event>
        <event start="9:00" end="10:00">朝会</event>
        <event start="10:00" end="11:30" variant="primary">設計の相談<br />会議室A</event>
    </lane>
</timetable>
```

```xml
<calendar month="2027-04" cellHeight="80">
    <day date="12"><event to="14" variant="primary">出張</event></day>
    <day date="13"><event>週次会議</event></day>
    <day date="22"><event toOffset="5">研修</event></day>
</calendar>
```

```xml
<timetable date="2027-04-12" days="3" start="0:00" end="24:00" hourHeight="24">
    <day date="12"><event start="22:00" end="6:00" toOffset="1">夜勤</event></day>
    <day date="13"><event start="13:00" endOffset="1:30">面談</event></day>
</timetable>
```
