# くり返し

## for

同じ形のくり返し。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<select>`・`<list>`・`<table>`・`<menu>`・`<tabs>`・`<calendar>`・`<timetable>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<tr>`・`<th>`・`<td>`・`<day>`・`<lane>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：外側の要素に書けるもの（`<dialog>` を除く）
- `count` は数で、`columns` と `rows` は格子で並べます。どちらか一方だけを書きます。
- 総数が決まっているものを格子に並べるには、`<grid>` の中で `count` を使います。段数や、最後の段の余りを計算せずに済みます。
- `count` に `gap` を書いても、前後の部品との間隔は、親の `gap` のままです。
- `count` の `gap` は、`gap` のある要素の直下で使えます。項目、行、セルの中と、`<grid>` の直下では使えません。
- 格子の列は、どれも同じ幅です。中の部品は列の幅いっぱいに広がるため、`width` は要りません。`<button>` と `<badge>` は文字の幅のままなので、広げるなら `width="fill"` を書きます。
- 格子にできるのは、部品を並べられる所だけです。`<list>`・`<menu>`・`<tabs>`・`<select>`・`<table>`・`<tr>`・`<calendar>`・`<timetable>`・`<lane>` の中では `count` を使います。
- 番号は、文字と属性の値に使えます。計算はできません。
- 入れ子にすると、外側の番号を内側でも使えます。共通部品には、`<set>` の `value` に書いて渡します。
- 回ごとに違う内容にしたいときは、`<for>` を使わず、値を渡せる共通部品を並べます。格子にするには `<grid>` を使います。
- くり返しは、1画面で合計1000回までです。格子で空けたマスも数えます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `count` | くり返す回数。中身をその回数だけ書いたのと同じで、並ぶ向きは親に従う。間隔も、`gap` を省略すれば親に従う | 整数（0以上） | `columns` と `rows` を使う。どれもなければ警告し、1回だけ描く |
| `columns` | 格子で並べるときの列数。`rows` と一緒に書く。`count` とは一緒に使えない | 整数（1以上） | `count` で並べる。`rows` だけを書いたときは警告し、1列にする |
| `rows` | 格子で並べるときの段数。`columns` と一緒に書く | 整数（1以上） | `count` で並べる。`columns` だけを書いたときは警告し、1段にする |
| `lastColumns` | 格子の、最後の段に並べる数。`columns` までの数を書く。右側の余りは空け、列の幅は変えない | 整数（1以上） | 最後の段も、すべて埋める |
| `gap` | 並べた部品どうしの間隔。格子では、列と段の両方の間隔 | 数値（px） | `count` では、親の `gap` に従う。格子では0 |
| `counter` | 通し番号の名前。`counter="n"` と書くと、中の `{n}` が番号になる | 文字 | 通し番号を使わない |
| `start` | `counter` の最初の番号 | 整数（0以上） | 1 |
| `rowCounter` | 格子の段の番号の名前。常に1から数える | 文字 | 段の番号を使わない |
| `columnCounter` | 格子の列の番号の名前。常に1から数える | 文字 | 列の番号を使わない |

```xml
<for columns="3" rows="2" lastColumns="2" gap="8" counter="n">
    <box title="商品{n}" padding="8">
        <text>説明</text>
    </box>
</for>
```

```xml
<table>
    <tr><th>番号</th><th>名前</th></tr>
    <for count="3" counter="n" start="101">
        <tr><td>{n}</td><td>利用者{n}</td></tr>
    </for>
</table>
```

```xml
<column gap="24">
    <heading level="2">お知らせ</heading>
    <for count="3" counter="n" gap="8">
        <text>お知らせ{n}</text>
    </for>
</column>
```
