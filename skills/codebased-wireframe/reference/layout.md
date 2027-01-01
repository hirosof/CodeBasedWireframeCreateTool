# 配置

## row

横並び。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<for>`・`<use>`・`<slot>`
- 中の部品を左から順に並べます。右端に寄せるには `justify` か `<spacer>` を使います。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<row gap="8" justify="between" align="center">
    <heading level="2">ユーザー一覧</heading>
    <button variant="primary">追加</button>
</row>
```

## column

縦並び。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<for>`・`<use>`・`<slot>`
- `<row>` の中に置くと、左右に分かれた画面を作れます。
- 枠のない領域としても使えます（HTML の `div` に近いもの）。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<row gap="16">
    <column width="100" gap="8">
        <link>ホーム</link>
        <link>設定</link>
    </column>
    <column width="fill" gap="8">
        <heading level="2">ホーム</heading>
        <text>ようこそ</text>
    </column>
</row>
```

## grid

内容の違うものを、同じ幅の列に並べる格子。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<for>`・`<use>`・`<slot>`
- 左上から右へ並べ、`columns` の数で次の段に移ります。最後の段の余りは空けます。
- 列は、どれも同じ幅です。変えたいときは `<row>` を使います。中の部品は列の幅いっぱいに広がるため、`width` は要りません。`<button>` と `<badge>` は文字の幅のままなので、広げるなら `width="fill"` を書きます。
- 段の高さは、その段で一番高い部品に合わせます。部品の高さをそろえるには、`height="fill"` と書きます。
- 同じ形を決まった数だけ並べるには、中に `<for>` を `count` で書きます。段と列の数が決まっているなら、`<grid>` を使わず、`<for>` の `columns` と `rows` で並べます。
- 共通部品の中で、`columns` を `<param>` で受け取ると、同じ中身を、画面の幅に合わせた列の数で並べられます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `columns` | 列の数。100まで | 整数（1以上） | 警告し、1列で描く |
| `gap` | 列と段の両方の間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<grid columns="2" gap="8">
    <box title="アカウント" height="fill" padding="8">
        <text>登録、ログイン、設定</text>
    </box>
    <box title="料金" height="fill" padding="8">
        <text>プラン</text>
        <text>支払い</text>
    </box>
    <box title="お問い合わせ" height="fill" padding="8">
        <text>電話、メール</text>
    </box>
</grid>
```

## header

画面や領域の上部。横並び。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<for>`・`<use>`・`<slot>`
- 上下中央に揃うほかは、`<row>` と同じです。書いた順に並ぶため、上部に置くには先頭に書きます。
- 枠や区切り線は付きません。線を引くには `<divider>` を置きます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 上下方向の揃え | `start` / `center` / `end` / `stretch` | `center`（上下中央に揃える） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<header padding="8" justify="between">
    <heading level="2">サンプルアプリ</heading>
    <button>ログアウト</button>
</header>
<divider />
```

## footer

画面や領域の下部。横並び。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<for>`・`<use>`・`<slot>`
- 上下中央に揃うほかは、`<row>` と同じです。画面の下端に付けるには、前に `<main>` を置きます。
- 枠や区切り線は付きません。線を引くには `<divider>` を置きます。
- `<dialog>` のボタン欄にも使えます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 上下方向の揃え | `start` / `center` / `end` / `stretch` | `center`（上下中央に揃える） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<divider />
<footer padding="8" justify="center">
    <text>フッター</text>
</footer>
```

## main

主な内容の領域。残りを埋める。縦並び。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<for>`・`<use>`・`<slot>`
- 大きさを省略すると残りの領域を埋めるほかは、`<column>` と同じです。
- `<header>` と `<footer>` の間に置くと、`<footer>` が下端に付きます。
- `<row>` の中でメニューと並べると、残りの幅を埋めます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | `fill`。横並びの中では、残りの幅を埋める |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | `fill`。縦並びの中では、残りの高さを埋める |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<header padding="8" justify="between">
    <heading level="2">サンプルアプリ</heading>
    <button>ログアウト</button>
</header>
<divider />
<main padding="16 8">
    <text>本文</text>
</main>
<divider />
<footer padding="8" justify="center">
    <text>フッター</text>
</footer>
```

```xml
<row gap="16">
    <menu width="100" selected="ホーム">
        <item>ホーム</item>
        <item>設定</item>
    </menu>
    <main gap="8">
        <heading level="2">ホーム</heading>
        <text>ようこそ</text>
    </main>
</row>
```

## sidebar

左右に置くメニューなどの領域。縦並び。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<for>`・`<use>`・`<slot>`
- 幅を省略すると200pxになるほかは、`<column>` と同じです。
- `<row>` の中で `<main>` と並べます。右に置くには、`<main>` の後に書きます。
- 枠や区切り線は付きません。線を引くには `<divider>` を置きます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 200px |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<row height="fill">
    <sidebar padding="8">
        <menu selected="ユーザー">
            <item>ホーム</item>
            <item>ユーザー</item>
        </menu>
    </sidebar>
    <divider />
    <main padding="16">
        <heading level="2">ユーザー一覧</heading>
    </main>
</row>
```

## box

枠付きの領域。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<for>`・`<use>`・`<slot>`
- 中の部品は縦に並びます。横に並べるには、中に `<row>` を置きます。
- `titlePosition="border"` は、WPF などの GroupBox や HTML の fieldset の形です。`open` とは一緒に使えません。
- `open="true"` は見出しに「▾」を付け、`open="false"` は「▸」を付けて中身を隠します。閉じている間は `height` を使いません。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `title` | 枠の上部に付ける見出し | 文字 | 見出しなし |
| `titlePosition` | `title` を枠の内側に帯で付けるか、上の枠線に重ねるか。`title` があるときだけ使える | `inside` / `border` | `inside`（内側の帯） |
| `titleAlign` | `title` の位置。`title` があるときだけ使える | `start` / `center` | `start`（左） |
| `open` | 折りたためる形で描き、開いているかを決める。`title` があるときだけ使える | `true` / `false` | 折りたためない普通の枠 |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<box title="詳細" padding="16" gap="8">
    <text>名前：山田</text>
    <text>所属：開発部</text>
</box>
```

```xml
<box title="出力設定" titlePosition="border" padding="8">
    <row gap="8">
        <button width="100">画像</button>
        <button width="100">文書</button>
    </row>
</box>
```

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

## spacer

余白。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：なし
- 大きさを1つも書かないと、並び方向の残りをすべて埋めます。残りがなければ広がりません。
- 部品どうしの間隔を揃えるだけなら、親の `gap` を使います。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 横並びの中では、残りの幅をすべて埋める |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 縦並びの中では、残りの高さをすべて埋める |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<row gap="8">
    <button>戻る</button>
    <spacer />
    <button>下書き</button>
    <button variant="primary">送信</button>
</row>
```

## divider

区切り線。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：なし
- 縦並びの中では横線、横並びの中では縦線になります。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `width` | 幅。横並びの中では線の太さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 縦並びの中では横いっぱい、横並びの中では太さ1px |
| `height` | 高さ。縦並びの中では線の太さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 縦並びの中では太さ1px、横並びの中では並びの高さいっぱい |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

```xml
<column gap="8">
    <text>上</text>
    <divider />
    <row gap="8">
        <text>左</text>
        <divider />
        <text>右</text>
    </row>
</column>
```
