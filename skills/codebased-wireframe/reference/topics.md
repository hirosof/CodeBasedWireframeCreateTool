# 共通の話題

## サイズ

`width` と `height` の書き方。

| 書き方 | 意味 |
| --- | --- |
| 数値（例: `200`） | 固定の大きさ（px） |
| `auto` | 内容に合わせる。`<main>` 以外では、省略したときと同じ |
| `fill` | 残りをすべて使う。`1fr` と同じ |
| 比率（例: `2fr`） | 残りを比率で分ける。`1fr` と `2fr` なら1対2 |

- 縦並びの中の部品は、幅を省略すると横いっぱいに広がります。親の `align` が `stretch` 以外なら、内容に合わせた幅になります。
- `height="fill"` は、親の高さに余りがあるときに広がります。
- `height` に数値を書いても、中身が収まらなければ下に伸びます。プレビューには、指定した高さに破線を出します。幅は伸びません。
- `margin` は、`width` と `height` に含みません。

```xml
<row gap="8">
    <box width="80" padding="8"><text>80</text></box>
    <box width="2fr" padding="8"><text>2fr</text></box>
    <box width="1fr" padding="8"><text>1fr</text></box>
</row>
```

## 余白

`gap`・`padding`・`margin` の使い分け。

| 書き方 | 意味 |
| --- | --- |
| 数値を1つ（例: `8`） | 上下左右すべて。例ではすべて8px |
| 数値を2つ（例: `8 16`） | 上下、左右の順。例では上下8px、左右16px |
| 数値を4つ（例: `8 16 24 16`） | 上、右、下、左の順。例では上8px、右16px、下24px、左16px |

- 表の書き方は `padding` と `margin` のものです。順番は CSS と同じです。`gap` には数値を1つだけ書きます。
- 普段の間隔は親の `gap` で揃え、一部の部品だけ離したいときに `margin` を使います。
- `gap` と `margin` は足し合わせます。負の値と `auto` は使えません。

```xml
<box padding="8 24" gap="8">
    <text>1行目</text>
    <text>gap だけ離れる</text>
    <text margin="16 0 0 0">gap と margin の分だけ離れる</text>
</box>
```

## はみ出し

中身が `width` や `height` に収まらないとき。

| 場合 | 動作 |
| --- | --- |
| 画面の `height` を超えた | 画面が下に伸びる。プレビューには、本来の高さに破線と数値が出る。右上のサイズは「指定 300、+40」のように、本来の高さと超えた分を示す |
| 画面の `maxHeight` を超えた | 切れずに下に伸びる。プレビューには、上限の高さに赤い破線と数値が出る。右上のサイズは「上限 300、+40」のように示す |
| 画面の `minHeight` を超えた | 高さを中身に合わせているため、破線は出ない |
| 部品の `height` を超えた | 部品が下に伸び、続く部品は下にずれる。プレビューには、指定した高さに破線が出る |
| 幅を超えた | 伸びずに、はみ出したまま表示する。破線は出ない |

- 間違いではないため、エラーや警告にはなりません。破線は、書き出した画像には入りません。
- 破線をなくすには、`height` を大きくするか、`auto` にします。`maxHeight` の赤い破線は、中身を減らすか、上限を上げるとなくなります。
- 内側の部品が伸びて外側にも収まらなくなると、外側も伸びます。
- 下の例では、`height="60"` の `<box>` が中身に合わせて伸びています。破線は、例には出ません。「新規」のサンプル「中身が収まらない画面」で確かめられます。

```xml
<column gap="8">
    <box height="60" padding="8" gap="8">
        <text>1行目</text>
        <text>2行目</text>
        <text>3行目</text>
    </box>
    <text>伸びた分だけ下にずれる</text>
</column>
```

## 文字の書き方

要素の中と `text` 属性、記号の書き方。

| 書き方 | 意味 |
| --- | --- |
| `<button>保存</button>` | 要素の中に書く |
| `<button text="保存" />` | `text` 属性に書く。表示は同じ |
| `&lt;` | 「<」を表示する |
| `&amp;` | 「&」を表示する |
| `<!-- メモ -->` | 表示しないメモ（コメント） |

- 両方に書いた場合は、要素の中の文字を使い、警告します。
- 前後の空白は除き、途中の改行と連続する空白は1つにまとめます。改行して表示するには `<br />` と書きます。
- `<row>` や `<box>` に直接書いた文字は表示されません。`<text>` で囲みます。

```xml
<row gap="8">
    <button>保存</button>
    <button text="保存" />
</row>
<text>A &amp; B &lt; C</text>
```

## 専用の部品がない画面

グラフ、ガントチャート、箱を線でつなぐ図などの書き方。

| 描きたいもの | 書き方 |
| --- | --- |
| グラフ、地図 | `<image>` に説明の文字を入れる |
| ガントチャート | 1行を `<row>` にし、`<spacer>` と `<badge>` の幅を比率で書く |
| 箱を線でつなぐ図（ER図、画面遷移図など） | 箱を `<box>` にし、間に `<divider>` を置く。矢印は `<text>→</text>` と書く |

- ガントチャートの幅の比率は、どの行も合計を見出しの数に揃えます。下の例は4週なので、合計を4にしています。
- 箱をつなぐ線は、横と縦だけです。斜めや、途中で折れる線は描けません。まっすぐつなげるように箱を並べます。縦の線は、高さを決めた `<row>` の中に `<divider>` を置きます。

```xml
<column gap="8">
    <row>
        <text width="80">作業</text>
        <text width="1fr">1週目</text>
        <text width="1fr">2週目</text>
        <text width="1fr">3週目</text>
        <text width="1fr">4週目</text>
    </row>
    <divider />
    <row align="center">
        <text width="80">設計</text>
        <badge variant="primary" width="2fr">完了</badge>
        <spacer width="2fr" />
    </row>
    <row align="center">
        <text width="80">実装</text>
        <spacer width="1fr" />
        <badge width="2fr">進行中</badge>
        <spacer width="1fr" />
    </row>
</column>
```

```xml
<column>
    <row align="center">
        <box title="顧客" width="140" padding="8"><text>PK 顧客番号</text></box>
        <column width="80">
            <row justify="between" padding="0 4">
                <text variant="note">1</text>
                <text variant="note">N</text>
            </row>
            <divider />
            <text variant="note" textAlign="center">注文する</text>
        </column>
        <box title="注文" width="140" padding="8"><text>PK 注文番号</text></box>
    </row>
    <row height="40">
        <spacer width="290" />
        <divider />
        <column padding="0 4" justify="between">
            <text variant="note">1</text>
            <text variant="note">N</text>
        </column>
    </row>
    <row>
        <spacer width="220" />
        <box title="注文明細" width="140" padding="8"><text>PK 明細番号</text></box>
    </row>
</column>
```
