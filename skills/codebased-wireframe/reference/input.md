# 入力

## input

1行の入力欄。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：なし
- 種類を選ぶ属性はありません。パスワードや日付などは、`value` に見せたい文字を書きます。
- 入力できない欄は、`disabled="true"` と書きます。`<textarea>`・`<select>`・`<checkbox>`・`<radio>`・`<switch>`・`<slider>`・`<button>` にも使えます。
- 数値は、`textAlign="end"` で右に寄せられます。単位は、横に `<text>` を並べて書きます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `label` | 欄の上に出す文字 | 文字 | 表示しない |
| `placeholder` | 未入力のときの薄い文字 | 文字 | 表示しない |
| `value` | 入力済みの文字。`placeholder` より優先 | 文字 | 未入力 |
| `textAlign` | 欄の中の文字を寄せる向き。`value` と `placeholder` に効く | `start` / `center` / `end` | `start`（左） |
| `disabled` | 押せない、入力できない状態にするか。薄く表示する | `true` / `false` | `false`（普通の状態） |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 縦並びの中では横いっぱい。それ以外では200px |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<column gap="12">
    <input label="入力前" placeholder="例：山田太郎" />
    <input label="入力済み" value="山田太郎" />
    <input label="パスワード" value="●●●●●●●●" />
    <input label="日付" value="2026/04/01" />
    <input label="電話番号（必須）" />
    <input label="利用者番号（変更できません）" value="1024" disabled="true" />
</column>
```

```xml
<row gap="8" align="end">
    <input label="金額" value="12,000" textAlign="end" width="120" />
    <text margin="0 0 6 0">円</text>
</row>
```

```xml
<column gap="16">
    <row gap="8">
        <input placeholder="名前で検索" width="fill" />
        <button>検索</button>
    </row>
    <column gap="4">
        <input label="メールアドレス" value="yamada@" />
        <text>※ 正しい形式で入力してください</text>
    </column>
</column>
```

## textarea

複数行の入力欄。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：なし
- `value` と `placeholder` の中で改行するには、`&#10;` と書きます。コードの中で直接改行しても、空白として扱います。
- `&#10;` のすぐ後に書いた半角スペースは、行頭の字下げとして残ります。ほかの所では、連続する空白を1つにまとめます。
- 行が増えて収まらなければ、欄が下に伸びます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `label` | 欄の上に出す文字 | 文字 | 表示しない |
| `placeholder` | 未入力のときの薄い文字 | 文字 | 表示しない |
| `value` | 入力済みの文字。`placeholder` より優先 | 文字 | 未入力 |
| `disabled` | 押せない、入力できない状態にするか。薄く表示する | `true` / `false` | `false`（普通の状態） |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 縦並びの中では横いっぱい。それ以外では200px |
| `height` | 高さ。`label` を含む | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 3行分ほど。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<textarea label="備考" placeholder="自由に入力" height="120" />
```

```xml
<textarea label="備考" value="1行目&#10;2行目" />
```

```xml
<textarea label="SQL" value="SELECT&#10;    id,&#10;    name&#10;FROM users;" />
```

## select

選択欄。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：`<item>`・`<for>`
- 項目は `<item>` で書きます。選択中の項目だけを表示し、候補の一覧は開きません。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `label` | 欄の上に出す文字 | 文字 | 表示しない |
| `selected` | 選択中にする項目の名前 | 文字 | 最初の項目を選択中にする |
| `textAlign` | 欄の中の文字を寄せる向き。「▼」は右端のまま | `start` / `center` / `end` | `start`（左） |
| `disabled` | 押せない、入力できない状態にするか。薄く表示する | `true` / `false` | `false`（普通の状態） |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 縦並びの中では横いっぱい。それ以外では200px |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<select label="権限" selected="一般">
    <item>管理者</item>
    <item>一般</item>
</select>
```

```xml
<row gap="8">
    <input label="単価" value="1,200" textAlign="end" width="120" />
    <select label="数量" selected="10" textAlign="end" width="120">
        <item>1</item>
        <item>10</item>
    </select>
</row>
```

## checkbox

チェックボックス。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：文字・`<br>`
- 文字は省けます。表のセルなどに、四角だけを置けます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `checked` | 選択中にするか | `true` / `false` | `false`（選択なし） |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `disabled` | 押せない、入力できない状態にするか。薄く表示する | `true` / `false` | `false`（普通の状態） |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<checkbox checked="true">通知を受け取る</checkbox>
<checkbox>利用規約に同意する</checkbox>
```

## radio

単一選択のボタン。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：文字・`<br>`
- 1つずつ独立して扱います。複数を選択中にしても警告しません。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `checked` | 選択中にするか | `true` / `false` | `false`（選択なし） |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `disabled` | 押せない、入力できない状態にするか。薄く表示する | `true` / `false` | `false`（普通の状態） |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<row gap="16">
    <radio checked="true">メール</radio>
    <radio>電話</radio>
</row>
```

## switch

オンとオフの切り替え。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：文字・`<br>`

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `checked` | オンにするか | `true` / `false` | `false`（オフ） |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `disabled` | 押せない、入力できない状態にするか。薄く表示する | `true` / `false` | `false`（普通の状態） |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<switch checked="true">自動で更新する</switch>
<switch>通知音を鳴らす</switch>
```

## slider

つまみで値を選ぶ欄。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：なし
- `min`・`max`・`value` は、つまみの位置を決めるためのものです。画面には表示しないため、見せるときは `<text>` を並べます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `direction` | 置く向き。`row` は横、`column` は縦 | `column` / `row` | `row`（横） |
| `label` | 欄の上に出す文字 | 文字 | 表示しない |
| `min` | 左端の値。縦置きでは下端の値。`max` より小さくする | 数値（負の数も使える） | 0 |
| `max` | 右端の値。縦置きでは上端の値 | 数値（負の数も使える） | 100 |
| `value` | 選んでいる値。`min` から `max` の間で書く | 数値（負の数も使える） | `min` と `max` の真ん中 |
| `disabled` | 押せない、入力できない状態にするか。薄く表示する | `true` / `false` | `false`（普通の状態） |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 縦並びの中では横いっぱい。それ以外では200px。縦置きでは内容に合わせる |
| `height` | 高さ。`label` を含む | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦置きでは線の部分が120px。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<slider label="音量" value="70" />
<row gap="8" align="center">
    <text>16℃</text>
    <slider min="16" max="30" value="22" width="fill" />
    <text>30℃</text>
</row>
```

```xml
<row gap="16">
    <slider direction="column" label="低音" value="70" />
    <slider direction="column" label="高音" value="40" />
</row>
```

## button

ボタン。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：文字・`<br>`
- 横いっぱいに広げるには `width="fill"` と書きます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `variant` | `primary` で主要なボタンにする | `default` / `primary` | `default`（枠線のみ） |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `disabled` | 押せない、入力できない状態にするか。薄く表示する | `true` / `false` | `false`（普通の状態） |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 文字の幅に合わせる |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 文字の高さに合わせる |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<row gap="8">
    <button variant="primary">保存</button>
    <button>キャンセル</button>
</row>
<button width="fill">横いっぱい</button>
```

```xml
<row gap="8">
    <button variant="primary" disabled="true">登録</button>
    <button disabled="true">削除</button>
</row>
```
