# 文字

## heading

見出し。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<th>`・`<td>`・`<component>`
- 中に書けるもの：文字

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

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<th>`・`<td>`・`<component>`
- 中に書けるもの：文字
- 幅に収まらない文字は折り返します。改行を指定する書き方はないため、行を分けるときは `<text>` を分けます。
- 入力の決まりや更新日時などの添え書きは、`variant="note"` と書きます。1つの文の一部だけを薄くすることはできません。`<row>` に `<text>` を並べます。
- `textAlign` は、文字より幅が広いときと、折り返したときに効きます。横並びの中では幅が文字に合うため、寄せるには `width` も書きます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `variant` | `note` で、小さく薄い補足の文字にする | `note` | 普通の文字 |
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

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<th>`・`<td>`・`<component>`
- 中に書けるもの：文字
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
