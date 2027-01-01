# 重ね表示

## dialog

画面の中央か端に重ねる領域。

- 書ける場所：`<dialog>`・`<screen>`・`<component>`
- 中に書けるもの：すべての部品・`<dialog>`・`<for>`・`<use>`・`<slot>`
- `<screen>` か `<dialog>` の直下にだけ書けます。背景の画面は、薄暗く覆います。
- 並べて書くと、プレビューの見出しの選択欄で、表示するものを切り替えられます。
- 直下で補完を開くと、「はい／いいえ」などのボタンを選んで挿入できます。
- `<dialog>` の直下に書くと、外側の `<dialog>` の上に重ねて表示します。
- `left`・`right` は画面の高さいっぱい、`top`・`bottom` は画面の幅いっぱいに広がります。
- 中の部品は縦に並びます。場所は `position` で決めるため、`margin` は使えません。場所は、画面が下に伸びていても、本来の高さの範囲で決めます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `name` | プレビューで選ぶときの名前。画面には表示しない | 文字 | `title` を使う。それもなければ「ダイアログ1」のような番号 |
| `exportName` | 画像のファイル名に、`name` の代わりに使う名前 | 文字 | プレビューで選ぶときの名前を使う |
| `title` | 上部に付ける見出し | 文字 | 見出しなし |
| `titleAlign` | `title` の位置。`title` があるときだけ使える | `start` / `center` | `start`（左） |
| `position` | 置く場所。`left`・`right`・`top`・`bottom` は、画面の端に付ける | `center` / `left` / `right` / `top` / `bottom` | `center`（中央） |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |
| `width` | 幅。画面の幅を超える分は縮める。`top`・`bottom` では使えない | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | `center` は480px、`left`・`right` は320px |
| `height` | 高さ。`left`・`right` では使えない | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる |

```xml
<text>背景の画面</text>
<dialog title="削除の確認" width="280" padding="16" gap="16">
    <text>このユーザーを削除しますか？</text>
    <row gap="8" justify="end">
        <button>キャンセル</button>
        <button variant="primary">削除</button>
    </row>
</dialog>
```

```xml
<dialog name="編集" title="編集" width="320" padding="16">
    <input label="名前" />
    <dialog name="破棄の確認" width="240" padding="16">
        <text>変更を破棄しますか？</text>
    </dialog>
</dialog>
```

```xml
<text>背景の画面</text>
<dialog title="絞り込み" position="right" width="180" padding="16" gap="16">
    <checkbox>在庫あり</checkbox>
    <button variant="primary">適用</button>
</dialog>
```
