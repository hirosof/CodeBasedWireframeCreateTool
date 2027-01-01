# 文字

## heading

見出し。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：文字・`<br>`

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `level` | 見出しの大きさ。`1` が最も大きい | `1` / `2` / `3` | `1` |
| `textAlign` | 文字を寄せる向き。折り返した行も寄せる | `start` / `center` / `end` | `start`（左）。表のセルの中では、セルの向きに従う |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<heading>画面の題名</heading>
<heading level="2">大きな区切り</heading>
<heading level="3">小さな区切り</heading>
```

## text

本文。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：文字・`<br>`
- 幅に収まらない文字は折り返します。決まった所で改行するには、`<br />` と書きます。
- 入力の決まりや更新日時などの添え書きは、`variant="note"` と書きます。1つの文の一部だけを薄くすることはできません。`<row>` に `<text>` を並べます。
- `textAlign` は、文字より幅が広いときと、折り返したときに効きます。横並びの中では幅が文字に合うため、寄せるには `width` も書きます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `variant` | `note` で、小さく薄い補足の文字にする | `default` / `note` | `default`（普通の文字） |
| `textAlign` | 文字を寄せる向き。折り返した行も寄せる | `start` / `center` / `end` | `start`（左）。表のセルの中では、セルの向きに従う |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<text>登録した内容は、あとから変更できます。</text>
```

```xml
<column gap="4">
    <input label="パスワード" />
    <text variant="note">8文字以上で入力してください</text>
</column>
```

```xml
<column gap="8">
    <heading level="3" textAlign="center">検索結果はありません</heading>
    <text textAlign="center">条件に合う本が見つかりませんでした。言葉を短くするか、絞り込みを外してもう一度お試しください。</text>
    <row justify="center"><button>条件を消す</button></row>
</column>
```

## link

リンク。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：文字・`<br>`
- 見た目だけです。押しても移動しません。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<link>パスワードを忘れた場合</link>
```

## br

文字の中の改行。

- 書ける場所：`<heading>`・`<text>`・`<link>`・`<checkbox>`・`<radio>`・`<switch>`・`<button>`・`<image>`・`<badge>`・`<for>`・`<item>`・`<th>`・`<td>`・`<event>`
- 中に書けるもの：なし
- 文字の中に `<br />` と書きます。HTML のような `<br>` は、閉じていないため誤りになります。
- `text`・`label`・`title` などの属性の中には書けません。`<textarea>` の `value` では、`&#10;` と書きます。
- 続けて書くと、間に空の行ができます。文字の先頭と末尾では無視します。
- `<button>` の文字は自動では折り返しません。行を分けるには `<br />` を書きます。
- `selected` で項目を選ぶときは、`<br />` を空白1つとして書きます。`<item>` に `name` を付けると、短く書けます。`<select>` の欄では改行せず、空白1つで表示します。
- 部品の間を空けるには、`gap` か `<spacer>` を使います。

```xml
<row gap="12">
    <button width="140" height="64">伝票入力<br />（F2）</button>
    <button width="140" height="64" variant="primary">売上の集計<br />（F3）</button>
</row>
```

```xml
<table>
    <tr><th>品名</th><th width="90" textAlign="end">単価<br />（税込）</th></tr>
    <tr><td>りんご</td><td>132</td></tr>
</table>
```

```xml
<text textAlign="center">検索結果はありません。<br />条件を変えてお試しください。</text>
```
