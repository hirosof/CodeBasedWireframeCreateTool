# 表示

## image

画像の仮枠。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：文字・`<br>`
- ×印の枠に説明文を重ねます。実際の画像は表示できません。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 縦並びの中では横いっぱい。それ以外では160px |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 120px。横並びの中では、並びが120pxより高ければその高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<image width="200" height="120">商品写真</image>
```

## badge

状態や件数を示す小さなラベル。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：文字・`<br>`
- 縦並びの中でも、横いっぱいには広がりません。`<row>` で囲む必要はありません。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `variant` | `primary` で濃い背景にする | `default` / `primary` | `default`（枠線のみ） |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 文字の幅に合わせる |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 文字の高さに合わせる |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<row gap="8" align="center">
    <text>お知らせ</text>
    <badge variant="primary">3</badge>
    <badge>公開中</badge>
</row>
```

## progress

進み具合を示す横棒。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：なし
- 割合や件数は表示しません。見せるときは `<text>` を並べます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `label` | 棒の上に出す文字 | 文字 | 表示しない |
| `value` | 進んだ量。0から `max` の間で書く | 数値 | 0 |
| `max` | 全体の量。0より大きくする | 数値 | 100 |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 縦並びの中では横いっぱい。それ以外では200px |
| `height` | 高さ。`label` を含む | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 棒の部分が12px |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<progress label="達成率" value="40" />
<row gap="8" align="center">
    <progress value="2" max="5" width="fill" />
    <text>2 / 5件</text>
</row>
```

## list

箇条書き。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<item>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：`<item>`・`<for>`
- 項目は `<item>` で書きます。
- `<item>` の中に `<list>` を書くと、入れ子になります。内側では `width`・`height`・`margin` を使えません。
- `marker` は段ごとに決めます。番号は、段ごとに1から数えます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `marker` | 項目の前に付ける印。`bullet` は「•」、`number` は番号 | `bullet` / `number` | `bullet`（「•」） |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<list>
    <item>項目1</item>
    <item>項目2</item>
</list>
```

```xml
<list marker="number">
    <item>申し込む
        <list>
            <item>名前を入力する</item>
            <item>送信する</item>
        </list>
    </item>
    <item>確認メールを開く</item>
</list>
```

## table

表。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：`<tr>`・`<for>`
- 行は `<tr>`、見出しのセルは `<th>`、通常のセルは `<td>` で書きます。
- 数値の列は、一番上の行の `<th>` に `textAlign="end"` を書くと、列全体を右に寄せられます。
- セルの中身は、上下中央に揃います。上に揃えるには、その行のすべてのセルの中身を、同じ `height` の `<column>` で囲みます。`height` は、一番高い中身に合わせます。
- 列の幅をそろえるには、一番上の行のすべてのセルに、同じ `width` を書きます。省くと、列の幅は中身の長さで変わります。
- すべての列に `width` を書き、合計が表の幅と違うときは、ほぼ同じ比率のまま、広がるか縮みます。列に収まらない文字は折り返します。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<table>
    <tr><th>名前</th><th width="80">操作</th></tr>
    <tr><td>山田</td><td><link>編集</link></td></tr>
    <tr><td>佐藤</td><td><link>編集</link></td></tr>
</table>
```

## menu

メニュー。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<item>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：`<item>`・`<for>`
- 項目は `<item>` で書きます。
- `<item>` の中に `<menu>` を書くと、入れ子になります。内側では `width`・`height`・`margin` を使えません。
- 内側を閉じた形で描くには、`<item>` に `open="false"` を付けます。
- 横に並べる `<menu>` は、入れ子にできません。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `direction` | 並べる向き。`column` は縦、`row` は横 | `column` / `row` | `column`（縦） |
| `selected` | 選択中にする項目の名前。直下の項目だけを指す | 文字 | 選択なし |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<menu selected="ユーザー">
    <item>ホーム</item>
    <item>ユーザー</item>
</menu>
<menu direction="row" selected="ホーム">
    <item>ホーム</item>
    <item>設定</item>
</menu>
```

```xml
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
```

## tabs

タブ。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：`<item>`・`<tabItem>`・`<for>`
- 中身も書くときは `<tabItem>`、見出しだけなら `<item>` で書きます。1つの `<tabs>` の中で混ぜません。
- `<tabItem>` では、選択中のタブの中身だけを表示します。プレビューで見出しを押すと、ほかのタブも見られます。コードの `selected` は変わりません。
- `<item>` では、選択中のタブの中身を、`<tabs>` の下に普通の部品として書きます。`variant="box"` で枠とつなげるには、`<tabItem>` を使います。
- Windows アプリのタブは `variant="box"`、「日・週・月」のような切り替えは `variant="pill"` が向いています。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `variant` | 形。`box` は中身の枠とつながる形、`pill` は選択中を塗りつぶす形 | `default` / `box` / `pill` | `default`（選択中に下線を引く形） |
| `selected` | 選択中にする項目の名前 | 文字 | 最初の項目を選択中にする |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<tabs variant="box" selected="詳細">
    <tabItem title="全般" padding="16" gap="12">
        <input label="名前" value="営業部" />
    </tabItem>
    <tabItem title="詳細" padding="16" gap="12">
        <checkbox checked="true">通知を受け取る</checkbox>
        <checkbox>一覧に表示する</checkbox>
    </tabItem>
</tabs>
```

```xml
<row align="center">
    <heading level="3">予定</heading>
    <spacer />
    <tabs variant="pill" selected="月">
        <item>日</item>
        <item>週</item>
        <item>月</item>
    </tabs>
</row>
```

```xml
<tabs selected="履歴">
    <item>基本情報</item>
    <item>履歴</item>
</tabs>
<text>履歴の内容</text>
```

## calendar

月のカレンダー。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：`<day>`・`<for>`・`<slot>`
- 日付の並びは、自動で決まります。中身のある日だけを `<day>` で書きます。
- 予定を見せるカレンダーには `cellHeight` を書きます。日付を選ぶだけなら省きます。
- 画面いっぱいに広げるには、`height="fill"` と `cellHeight="fill"` を書きます。
- 「2027年4月」のような見出しや、前後の月へのボタンは描きません。上に普通の部品で書きます。
- ほかの月の日は、空きマスにします。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `month` | 表示する年と月。`2027/04` とも書ける | 年と月（例: `2027-04`） | 警告し、曜日だけを描く |
| `selected` | 丸で強調する日。選んだ日か、今日 | 日（1〜31） | 強調しない |
| `weekStart` | 週の始まり | `sunday` / `monday` | `sunday`（日曜） |
| `weekday` | 曜日の行の形。`long` は「日曜日」、`none` は行を描かない | `short` / `long` / `none` | `short`（「日」） |
| `cellHeight` | マスの高さ。`fill` は、カレンダーの `height` を週の数で等分する | 数値（px） / `fill` | 枠線のない、日付だけの小さなカレンダーにする |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<row align="center" gap="8">
    <button>＜</button>
    <heading level="3">2027年4月</heading>
    <button>＞</button>
</row>
<calendar month="2027-04" selected="14" cellHeight="80">
    <day date="5"><event>週次会議</event></day>
    <day date="14">
        <event variant="primary">設計の相談</event>
        <event>歯医者</event>
    </day>
</calendar>
```

```xml
<calendar month="2027-04" selected="14" weekStart="monday" width="280">
    <day date="21"><text variant="note">●</text></day>
</calendar>
```

## timetable

時刻で並べる予定表。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：`<day>`・`<lane>`・`<for>`・`<slot>`
- 日付の列は、`date` と `days` で作ります。見出しは自動で並びます。予定のある日だけを `<day>` で書きます。
- 会議室や担当者ごとの列は、`date` を書かずに `<lane>` で並べます。
- 予定は `<event>` に時刻を書きます。位置と高さは、自動で決まります。
- 時刻のない `<event>` は、終日の予定として上の欄に置きます。
- 時間が重なる予定は、横に並べます。
- 高さは、時間の範囲と `hourHeight` で決まります。`height="fill"` を書いても、予定表は伸びません。
- 短い予定に何行も書くと、`hourHeight="auto"` では表がとても高くなります。画面に収めたいときは、数値で書くか、文字を減らします。
- 「1限」「2限」のような学校の時間割は、`<table>` で書きます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `date` | 最初の列の日。`2027/04/12` とも書ける | 年月日（例: `2027-04-12`） | 列を `<lane>` で書く |
| `days` | 日付の列の数 | 整数（1〜28） | 7 |
| `weekday` | 見出しの曜日の形。`long` は「12（月曜日）」、`none` は「12」 | `short` / `long` / `none` | `short`（「12（月）」） |
| `start` | 表示する最初の時刻 | 時刻（例: `9:00`） | `9:00` |
| `end` | 表示する最後の時刻 | 時刻（例: `9:00`） | `18:00` |
| `hourHeight` | 1時間の高さ。`auto` は、予定の文字がすべて収まるまで、表全体を高くする | 整数（1以上） / `auto` | 48 |
| `lineStep` | 1時間の線の間に引く点線の間隔（分）。30分や15分の枠を見せる画面で使う | `30` / `20` / `15` / `10` | 点線を引かない |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<timetable date="2027-04-12" days="3" start="9:00" end="13:00">
    <day date="12">
        <event>出張</event>
        <event start="9:00" end="10:00">朝会</event>
    </day>
    <day date="14">
        <event start="10:00" end="11:30" variant="primary">設計の相談</event>
        <event start="11:00" end="12:30">来客</event>
    </day>
</timetable>
```

```xml
<timetable start="9:00" end="12:00">
    <lane title="会議室A">
        <event start="9:00" end="10:30">営業部</event>
    </lane>
    <lane title="会議室B" />
</timetable>
```
