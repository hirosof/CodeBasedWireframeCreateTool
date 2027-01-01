# プロジェクト

## project

複数の画面をまとめる。.wfproj の最上位に書く。

- 書ける場所：最上位
- 中に書けるもの：`<vars>`・`<screen>`・`<component>`
- `<screen>` と `<component>` は、どの順番で書いても構いません。
- 多くの画面に出るアプリ名などは、`<vars>` で1か所にまとめられます。
- 画面や共通部品が多いときは、それぞれに `folder` を書くと、一覧で同じ名前のフォルダーにまとまります。表示や `<use>` の呼び出しは変わりません。
- フォルダーは、中の画面や共通部品が最初に出てくる順に並びます。書く順で決まるため、名前に `01` のような番号を付ける必要はありません。
- フォルダーは1段だけです。画面と共通部品は別々に分かれ、フォルダーが違っても、画面どうし、共通部品どうしで同じ名前は使えません。
- 普段はツールが書くため、コード欄には表示しません。コード欄には、一覧で選んだ画面、共通部品、全体の値のどれか1つだけを表示します。
- 全体のコードは、一覧のプロジェクト名の「…」から表示できます。
- 別のエディタで書くときや、誤りのある `.wfproj` を直すときに使います。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `version` | ファイル形式の版 | `1` | `1` |
| `name` | プロジェクトの名前。ファイル名にも使う | 文字 | 名前なし |
| `exportName` | ファイル名に、`name` の代わりに使う名前 | 文字 | `name` を使う |

```xml
<project version="1" name="サンプルアプリ">
    <screen name="ログイン" width="320" height="120" padding="16" gap="16">
        <heading>ログイン</heading>
        <button variant="primary">次へ</button>
    </screen>

    <screen name="ホーム" width="320" height="120" padding="16">
        <text>ようこそ</text>
    </screen>
</project>
```

```xml
<project version="1" name="フォルダー分けの例">
    <component name="検索欄" folder="汎用">
        <input placeholder="検索" />
    </component>

    <screen name="一覧" folder="PC" width="320" height="120" padding="16">
        <use component="検索欄" />
    </screen>

    <screen name="一覧（スマホ）" folder="スマホ" width="200" height="120" padding="16">
        <use component="検索欄" />
    </screen>
</project>
```

## vars

プロジェクト全体で使える値をまとめる。

- 書ける場所：`<project>`
- 中に書けるもの：`<var>`
- アプリ名、ログイン中の人の名前、サイトのアドレスのように、多くの所に出る同じ文字を、1か所で変えられます。
- 使う所には `%名前%` と書きます。`%サイト%/users` のように、前後に文字を付けられます。
- 文字と、ほとんどの属性に使えます。`<screen>` の `url` や `title`、`<param>` の `default`、`<set>` の `value` にも使えます。
- `name`・`folder`・`exportName` と、`<use>` の `component` のように、固定で書くものには使えません。
- 宣言した名前と一致したときだけ置き換えます。「50%→80%」などの `%` は、そのまま表示します。
- 名前に見える `%名前%` が宣言になければ、そのまま表示して警告します。`<vars>` のないプロジェクトでは、`%` は普通の文字です。
- 一覧のプロジェクト名の「…」にある「全体の値を追加」で加えられます。一覧の「全体の値」を選ぶと、コード欄で編集できます。
- 1つのプロジェクトに1つだけ書きます。`<vars>` を使ったファイルは、バージョン1.5.0以前では開けません。

```xml
<project version="1" name="会員サイト">
    <vars>
        <var name="アプリ名" value="サンプル会員サイト" />
        <var name="サイト" value="https://example.com" />
        <var name="利用者" value="山田 太郎" description="ログイン中の人" />
    </vars>

    <screen name="会員一覧" width="400" height="160" frame="browser" title="%アプリ名%" url="%サイト%/users">
        <header padding="12" justify="between">
            <heading level="2">%アプリ名%</heading>
            <text>%利用者% さん</text>
        </header>
        <text margin="12">会員の一覧</text>
    </screen>
</project>
```

## var

プロジェクト全体で使える値の1つ。

- 書ける場所：`<vars>`
- 中に書けるもの：なし
- 値の中に書いた `%名前%` と `{名前}` は、置き換えません。
- 値が空の属性は、書かなかったのと同じになります。
- 共通部品を呼び出すたびに変える値には、`<param>` を使います。
- `E3` のような16進2桁の名前は使えません。アドレスの中の `%E3%81` と見分けるためです。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `name` | 値の名前。使う所に `%名前%` のように書く。文字、数字、`_` が使え、数字では始められない | 文字 | 省略できない。警告し、使わない |
| `value` | 入れる値 | 文字 | 省略できない。空にするには `value=""` と書く |
| `description` | 値の簡単な説明。補完と、「全体の値」の表に出す。画面には表示しない | 文字 | 説明なし |

```xml
<project version="1" name="メモアプリ">
    <vars>
        <var name="版" value="2.1.0" description="設定画面と、画面の下に出す" />
    </vars>

    <component name="画面の下">
        <footer padding="8" justify="end">
            <text variant="note">バージョン %版%</text>
        </footer>
    </component>

    <screen name="設定" width="320" height="200">
        <main padding="16" gap="8">
            <heading level="2">設定</heading>
            <text>%版% に更新しました。</text>
        </main>
        <divider />
        <use component="画面の下" />
    </screen>
</project>
```

## component

共通部品。複数の画面で使い回す部品をまとめる。

- 書ける場所：`<project>`
- 中に書けるもの：すべての部品・`<param>`・`<dialog>`・`<use>`・`<for>`・`<slot>`
- `.wfproj` で使えます。一覧の「共通部品」の「＋」で追加できます。
- 中の部品は縦に並びます。別の共通部品も呼び出せますが、互いに呼び出し合うとエラーになります。
- `<dialog>` を入れると、同じダイアログを複数の画面で使い回せます。1つの共通部品に、`<dialog>` とほかの部品は混ぜられません。
- 置いたときの大きさは、`<use>` の `width` と `height` で決めます。`previewWidth` と `previewHeight` は、共通部品を選んでいるときのプレビューと、その画像の書き出しだけに使います。
- 一覧で名前を変えると、呼び出している `<use>` も書き換わります。
- 文字や値だけが違う部品は、`<param>` を使うと1つにまとめられます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `name` | 共通部品の名前。`<use>` で呼び出すときに使う | 文字 | 名前なし。呼び出せないため警告する |
| `folder` | 一覧で入れるフォルダーの名前 | 文字 | フォルダーに入れない |
| `exportName` | 画像のファイル名に、`name` の代わりに使う名前 | 文字 | `name` を使う |
| `previewWidth` | 共通部品だけを表示するときの幅。`<use>` で置いたときの幅は変わらない | 数値（px） | 使っている最初の画面の幅。使う画面がなければ1280px |
| `previewHeight` | 共通部品だけを表示するときの高さ。`<use>` で置いたときの高さは変わらない | 数値（px） / `auto` | `auto`（中身に合わせる） |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |

共通部品：

```xml
<component name="上部" previewWidth="320" padding="8" gap="8">
    <heading level="2">サンプルアプリ</heading>
    <divider />
</component>
```

画面：

```xml
<screen name="ホーム" width="320" height="120">
    <use component="上部" />
    <text margin="8">ようこそ</text>
</screen>
```

共通部品：

```xml
<component name="削除の確認">
    <dialog title="削除の確認" width="240" padding="16">
        <text>削除しますか？</text>
    </dialog>
</component>
```

画面：

```xml
<screen name="ユーザー一覧" width="400" height="200" padding="16">
    <text>背景の画面</text>
    <use component="削除の確認" />
</screen>
```

## use

共通部品を呼び出して置く。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<dialog>`・`<for>`・`<screen>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<set>`・`<content>`・`<day>`・`<lane>`・`<for>`・`<use>`・`<slot>`
- `.wfproj` で使えます。`component` の値は、補完で共通部品の名前から選べます。
- 中身を入れた `<column>` と同じように並びます。
- `<dialog>` を入れた共通部品は、`<screen>` か `<dialog>` の直下にだけ置けます。`width`・`height`・`margin` は使えません。
- 共通のメニューは、`selected` で画面ごとに選択中の項目を変えられます。入れ子の内側の項目も指定でき、閉じた親は開いて描きます。中で呼び出した、別の共通部品のメニューにも届きます。
- `selected` の項目は、`<menu>` と `<tabs>` の両方から探します。同じ名前の項目が複数あると警告し、最初のものを選択中にします。両方を変えるときは、片方を `<param>` で渡します。
- 中に `height="fill"` の部品があっても、`<use>` にも `height="fill"` を書かないと、残りいっぱいには広がりません。
- 共通部品の中の `<menu>` や `<tabs>` にも `selected` が書いてあれば、`<use>` を優先します。どれも選ばない画面があるときは、`<menu>` や `<tabs>` には書かずにおきます。
- 中の文字や値を変えるには、`<set>` で値を渡します。
- 共通部品に `<slot>` があれば、中に部品を書いて差し込めます。画面の外枠は、`height="fill"` を付けて置きます。`selected` は、差し込んだ部品には効きません。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `component` | 呼び出す `<component>` の名前 | 文字 | 省略できない。エラーになり、何も表示しない |
| `selected` | 共通部品の中の `<menu>` か `<tabs>` で、選択中にする項目の名前 | 文字 | 共通部品に書いたとおり |
| `width` | 幅 | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。縦並びの中では横いっぱい |
| `height` | 高さ | 数値（px） / `auto` / `fill` / 比率（例: `2fr`） | 内容に合わせる。横並びの中では並びの高さに揃える |
| `margin` | 外側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |

共通部品：

```xml
<component name="利用者" padding="8" gap="8">
    <image width="64" height="48">写真</image>
    <text>名前</text>
</component>
```

画面：

```xml
<screen name="一覧" width="400" height="160" padding="16">
    <row gap="16">
        <use component="利用者" width="1fr" />
        <use component="利用者" width="1fr" />
    </row>
</screen>
```

共通部品：

```xml
<component name="メニュー" padding="8">
    <menu>
        <item>商品一覧</item>
        <item>設定</item>
    </menu>
</component>
```

画面：

```xml
<screen name="設定" width="400" height="160">
    <row height="fill">
        <use component="メニュー" selected="設定" width="120" />
        <divider />
        <main padding="16">
            <heading>設定</heading>
        </main>
    </row>
</screen>
```

## param

共通部品に渡せる値の宣言。

- 書ける場所：`<component>`
- 中に書けるもの：なし
- 文字と、属性の値に使えます。`商品{番号}` のように、前後に文字を付けられます。
- `<component>` 自身では、`gap`・`padding`・`align`・`justify` に使えます。`<use>` の `component` には使えません。
- 値が空の属性は、書かなかったのと同じになります。`variant` などに「指定なし」を渡すときは、空にするか `default` と書きます。
- `<param>` にない `{名前}` は、そのまま表示して警告します。`<param>` のない共通部品と `<screen>` では、`{ }` は普通の文字です。ただし、番号を宣言した `<for>` の中では警告します。
- 中で別の共通部品を呼び出すときは、`<set>` で渡し直します。自動では伝わりません。
- どこでも同じ値は、`<vars>` にまとめると、渡さずに `%名前%` で使えます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `name` | 値の名前。使う所に `{名前}` のように書く。空白と `{`・`}` は使えない | 文字 | 省略できない。警告し、使わない |
| `default` | 渡さなかったときの値。共通部品だけを表示するときにも使う | 文字 | 必ず渡す値になる。渡さないと警告し、`{名前}` のまま表示する |
| `description` | 値の簡単な説明。`<set>` の `name` の補完に出す。画面には表示しない | 文字 | 説明なし |

共通部品：

```xml
<component name="カード" previewWidth="200">
    <param name="名前" default="買い物" />
    <param name="状態" default="進行中" />
    <param name="種類" default="" description="完了なら primary" />
    <box padding="8" gap="8">
        <text>{名前}のリスト</text>
        <badge variant="{種類}">{状態}</badge>
    </box>
</component>
```

画面：

```xml
<screen name="一覧" width="400" height="120" padding="16">
    <row gap="16">
        <use component="カード" width="fill" />
        <use component="カード" width="fill">
            <set name="名前" value="旅行" />
            <set name="状態" value="完了" />
            <set name="種類" value="primary" />
        </use>
    </row>
</screen>
```

## set

共通部品に値を渡す。

- 書ける場所：`<use>`
- 中に書けるもの：なし
- `name` の値は、補完で、呼び出している共通部品の `<param>` から選べます。
- 渡さなかった値は、`<param>` の `default` になります。
- 渡した値のせいで中の属性が誤りになると、`<use>` の場所に警告が出ます。
- 文言だけが違うダイアログも、1つの共通部品にまとめられます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `name` | 渡す先の `<param>` の名前 | 文字 | 省略できない。警告し、渡さない |
| `value` | 渡す値。空の値も渡せる | 文字 | 省略できない。警告し、渡さない |

共通部品：

```xml
<component name="確認">
    <param name="見出し" default="確認" />
    <param name="質問" />
    <param name="ボタン" default="OK" />
    <dialog title="{見出し}" width="240" padding="16" gap="16">
        <text>{質問}</text>
        <row justify="end">
            <button variant="primary">{ボタン}</button>
        </row>
    </dialog>
</component>
```

画面：

```xml
<screen name="商品" width="400" height="200" padding="16">
    <text>背景の画面</text>
    <use component="確認">
        <set name="見出し" value="商品の削除" />
        <set name="質問" value="削除しますか？" />
        <set name="ボタン" value="削除する" />
    </use>
</screen>
```

## slot

共通部品の中の、画面ごとに中身を変えられる場所（差し込み口）。

- 書ける場所：`<row>`・`<column>`・`<grid>`・`<header>`・`<footer>`・`<main>`・`<sidebar>`・`<box>`・`<calendar>`・`<timetable>`・`<dialog>`・`<tabItem>`・`<th>`・`<td>`・`<day>`・`<component>`・`<use>`・`<content>`
- 中に書けるもの：すべての部品・`<day>`・`<lane>`・`<for>`・`<use>`
- `<component>` の中で、部品を並べられる所に書きます。`<for>` の中と、`<list>` や `<table>` などの直下には書けません。
- `<calendar>` と `<timetable>` の直下にも書けます。そこに差し込めるのは、部品ではなく、`<day>` か `<lane>` です。
- 差し込んだ部品は、そこに直接書いたのと同じように並びます。幅や高さの `fill` も、そのまま使えます。
- 外枠は2段に重ねられます。共通部品の中で別の外枠を `<use>` で呼び出し、その中に `<slot />` を書きます。
- 中に部品を書いておくと、何も渡されなかったときに、代わりに表示します。書かなければ、何も表示しません。
- 共通部品だけを表示しているときは、空の差し込み口の場所を、点線の枠で示します。`<calendar>` と `<timetable>` の直下では、枠を出しません。
- 文字や値だけを変えるには、`<param>` を使います。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `name` | 差し込み口の名前。2つ以上置くときに、`<content>` で渡す先を選ぶ | 文字 | `<use>` に直接書いた部品が入る |

共通部品：

```xml
<component name="外枠">
    <header padding="8 16"><text>商品管理</text></header>
    <divider />
    <main padding="16" gap="8">
        <slot />
    </main>
    <slot name="下"><footer padding="8 16"><text>© 2027</text></footer></slot>
</component>
```

画面：

```xml
<screen name="一覧" width="400" height="240">
    <use component="外枠" height="fill">
        <heading>商品一覧</heading>
        <text>120件</text>
    </use>
</screen>
```

共通部品：

```xml
<component name="月の予定">
    <param name="月" default="1" />
    <box title="2027年{月}月" titleAlign="center" padding="8">
        <calendar month="2027/{月}" cellHeight="48">
            <slot />
        </calendar>
    </box>
</component>
```

画面：

```xml
<screen name="予定" width="480" height="auto" padding="8">
    <use component="月の予定">
        <set name="月" value="4" />
        <day date="5"><event>会議</event></day>
        <day date="20"><event to="23">出張</event></day>
    </use>
</screen>
```

## content

名前の付いた差し込み口に渡す中身。

- 書ける場所：`<use>`
- 中に書けるもの：すべての部品・`<day>`・`<lane>`・`<for>`・`<use>`・`<slot>`
- `<use>` の直下に書きます。名前のない `<slot>` に渡す部品は、`<content>` で囲まず、`<use>` に直接書きます。
- 差し込み口が `<calendar>` か `<timetable>` の直下にあれば、`<day>` か `<lane>` を書きます。共通部品に同じ日があると警告し、コードで先にあるほうを使います。
- 中の `{名前}` は、`<content>` を書いた側の値や番号になります。共通部品の `<param>` は使えません。
- `<dialog>` は渡せません。`<screen>` の直下に書きます。
- 中を空にすると、`<slot>` に書いた代わりの中身も表示しません。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `name` | 渡す先の `<slot>` の名前 | 文字 | 省略できない。警告し、渡さない |

共通部品：

```xml
<component name="二列">
    <row height="fill">
        <sidebar width="120" padding="12" gap="8">
            <text>メニュー</text>
            <slot name="左側" />
        </sidebar>
        <divider />
        <main padding="12" gap="8"><slot /></main>
    </row>
</component>
```

画面：

```xml
<screen name="予約" width="400" height="160">
    <use component="二列" height="fill">
        <content name="左側">
            <checkbox checked="true">会議室A</checkbox>
        </content>
        <heading>予約</heading>
        <text>今日は3件です。</text>
    </use>
</screen>
```
