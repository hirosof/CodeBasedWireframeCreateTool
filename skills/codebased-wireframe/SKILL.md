---
name: codebased-wireframe
description: CodeBasedWireframeCreateTool で開けるワイヤーフレーム（.wfdata、.wfproj）を XML で書く。画面のワイヤーフレームや画面設計の下書きを頼まれたとき、.wfdata か .wfproj を作る、直す、元にして画面を実装するときに使う。
---

# ワイヤーフレームの書き方

CodeBasedWireframeCreateTool は、XML を書くとワイヤーフレームを描画するツールです。この説明は、AI がこのツールで開けるコードを書くためのものです。コードを元に HTML などを作るときは、「実装に使うとき」に従ってください。

- この説明は、バージョン 1.6.0-dev のアプリに合わせたものです
- ブラウザ版: https://hirosof.github.io/CodeBasedWireframeCreateTool/
- 部品と属性の説明は、最後の「部品の目次」に並べたファイルにあります。**書く前に、使う部品の説明を読んでください。** 説明にない要素と属性は使えません。
- 説明の例の多くは、`<screen>` の中に書く部分だけを示しています。

## 進め方

1. どの画面を描くか、何を置くかを決める
   - 画面の種類や目的がわからないときだけ、先に確認する
   - 項目名、文言、幅などの細かい点は、仮に決めて書く
2. ファイルの種類を選ぶ

   | 描くもの | 拡張子 | 一番外側の要素 |
   |---|---|---|
   | 画面が1つ | `.wfdata` | `<screen>` |
   | 画面が複数、または共通部品を使う | `.wfproj` | `<project>` |
   | 共通部品だけを頼まれた | `.wfproj` | `<project>`（下の「共通部品だけを頼まれたら」） |

   `folder` は、画面や共通部品が多く、一覧で探しにくいときだけ使います。

3. 大きな領域（`header`・`sidebar`・`main`・`footer`）から書き、その中に部品を入れる
4. 下の「書き終えたら確かめること」を見直す
5. 渡す
   - 利用者が渡し方を指定したら、それに従う
   - 指定がなければ、ファイルを作れるときは、上の拡張子で、UTF-8 で保存する。作れないときは、コードブロックで返す
   - コードブロックで返すときは、コード全体を**1つのコードブロック**に入れ、途中を「...」で省かない。頼まれていなければ、ファイルは作らない
   - 仮に決めたことがあれば、最後に短く伝える

ブラウザを操作できるときは、ブラウザ版で開き、エラーと警告がないか、表示が崩れていないかを確かめて直します。操作できないときは、利用者にツールで開いてもらい、下部に出たエラーや警告の文を伝えてもらえば、それを手がかりに直します。

- 利用者が別の場所のブラウザ版（自分の Web サーバーなど）を指定したら、確認にはそちらを使います。開けないときは、公開ページに切り替えず、利用者に伝えます
- 開くときは、「新規」の「コードを貼り付け」に、コード全体を入れます。上部の「開く」は、ファイルの選択画面が出るため使いません
- 開いたときに前の作業が出たら、利用者のものかもしれません。そのタブは残し、もう1つタブを開いて、そちらに貼り付けます。保存済みの作業は、確認なしで置き換わるためです。もう1つ開いたら、別のタブになり、前の作業が出ていないことを確かめてから貼り付けます
- 下部の「問題はありません」は、開いている画面だけでなく、すべての画面と共通部品を調べた結果です。はみ出しや見た目は含まないため、画面を開いて確かめます
- 2つ目からのタブには「自動保存していません」と出ます。前の作業を守るための正しい表示なので、そのまま使えます
- 保存していない内容があると確認が出ます。自分が貼ったままの内容なら、消してかまいません。変わっている所があるか、見分けられなければ、消してよいかを利用者に確かめます
- 直すときは、元のファイルを直してから、もう一度貼り付けます

### 画像を添える

ブラウザを操作でき、画像を利用者に見せられるときは、ブラウザ版で確かめたついでに、プレビューの画像を添えます。どちらかができなければ、コードだけを渡します。

| 場面 | 渡すもの |
|---|---|
| 画面の案を相談している途中 | 画像を主にして、コードも添える。ファイルを作れるなら、ファイルだけでよく、本文には載せない |
| 完成したものを渡す | ファイルかコードに、主な画面の画像を添える |

- 画像だけを渡さない。直すときも、実装に使うときも、元になるのはコード
- 画像は、プレビューのスクリーンショットを使う
- 上部の「書き出し」の PNG は、利用者に頼まれたときだけ使う。利用者の画面に保存ダイアログが開くことがあり、AI には操作できないため
- 画面の全体を入れる。右側が切れるときは、「コードを隠す」でプレビューを広げ、それでも足りなければブラウザの幅を広げる
- 画像を用意できないときに、HTML や文字の罫線で似た絵を描いて代わりにしない。実際の表示と食い違うため
- コードを直したら、画像も撮り直す
- 画面が多いときは、相談している画面や主な画面だけにする
- 「コードだけ」のように指定されたら、画像は付けない。「.wfproj で」のような形式だけの指定なら、画像も添える

### 警告が出たとき

この説明にある書き方に警告が出たら、アプリのバージョンを確かめます。設定の一番下に表示されます。この説明より古ければ、書き方は変えずに、アプリの更新が必要なことを利用者に伝えます。

## 基本の形

1画面のファイル：

```xml
<screen version="1" name="ログイン" device="phone">
    <main padding="24" gap="16">
        <heading>ログイン</heading>
        <input label="メールアドレス" placeholder="name@example.com" />
        <input label="パスワード" placeholder="8文字以上" />
        <button variant="primary" width="fill">ログイン</button>
    </main>
</screen>
```

複数の画面と共通部品のファイル：

```xml
<project version="1" name="サンプルアプリ">
    <component name="外枠">
        <header padding="16 24">
            <heading>サンプルアプリ</heading>
        </header>
        <divider />
        <row height="fill">
            <sidebar width="200" padding="16">
                <menu>
                    <item>ホーム</item>
                    <item>設定</item>
                </menu>
            </sidebar>
            <divider />
            <main padding="24" gap="16">
                <slot />
            </main>
        </row>
    </component>

    <screen name="ホーム" device="desktop">
        <use component="外枠" selected="ホーム" height="fill">
            <text>ようこそ</text>
        </use>
    </screen>

    <screen name="設定" device="desktop">
        <use component="外枠" selected="設定" height="fill">
            <switch checked="true">通知を受け取る</switch>
        </use>
    </screen>
</project>
```

### 画面の外枠を共通にするとき

ヘッダーやメニューの並びが複数の画面で同じなら、上の例のように、外枠を1つの共通部品にし、画面ごとに違う所に `<slot />` を書きます。画面の側は、`<use>` の中に部品を書きます。`<use>` の高さは中身に合わせるため、外枠には `height="fill"` を書きます。

本文のほかにも違う所があれば、`<slot name="左側" />` のように名前を付け、`<content>` で渡します。

```xml
<project version="1" name="会議室の予約">
    <component name="外枠">
        <row height="fill">
            <sidebar width="240" padding="16" gap="16">
                <heading>会議室の予約</heading>
                <slot name="左側" />
            </sidebar>
            <divider />
            <main padding="24" gap="16">
                <slot />
            </main>
        </row>
    </component>

    <screen name="予約の一覧" device="desktop">
        <use component="外枠" height="fill">
            <content name="左側">
                <checkbox checked="true">会議室A</checkbox>
            </content>
            <heading>予約の一覧</heading>
        </use>
    </screen>
</project>
```

- 渡さなかった差し込み口には、何も表示しない。`<slot>` の中に部品を書いておくと、代わりにそれを表示する
- `<calendar>` と `<timetable>` の直下にも `<slot />` を書ける。月や時間の設定を共通にし、予定だけを画面ごとに変えるときに使う。渡すのは `<day>`（会議室などの列なら `<lane>`）で、`<event>` だけは渡せない
- `<dialog>` は差し込めない。`<use>` の中ではなく、`<screen>` の直下に並べて書く

### 共通部品だけを頼まれたら

利用者は、受け取った `<project>` から、必要な共通部品を選んで自分のプロジェクトに取り込めます。

- `<component>` と、それを並べた `<screen name="使用例">` を1つ書く。「部品だけでよい」と言われたら、画面は書かない
- `<component>` に `previewWidth` を書く。使用例の画面を取り込まなくても、部品だけを表示するときの幅が変わらないようにするため

```xml
<project version="1" name="カードの部品">
    <component name="商品カード" previewWidth="240">
        <box padding="16" gap="8">
            <image height="120">商品の写真</image>
            <text>商品名</text>
            <button variant="primary" width="fill">カートに入れる</button>
        </box>
    </component>

    <screen name="使用例" device="desktop">
        <main padding="24">
            <row gap="16">
                <use component="商品カード" width="240" />
                <use component="商品カード" width="240" />
            </row>
        </main>
    </screen>
</project>
```

### 同じ形が続くとき

同じ形を何度も書かず、次のように使い分けます。

| 場合 | 書き方 |
|---|---|
| 形は同じで、名前や状態などの内容が違う | 共通部品にして、`<param>` で値を宣言し、`<use>` の中の `<set>` で渡す。2段以上に並べるときは、`<grid>` に入れる |
| 形も内容もほぼ同じで、番号だけが違う | `<for>` でくり返す。総数が決まっているなら `<grid>` の中で `count`、段と列の数が決まっているなら `columns` と `rows` を使う |
| アプリ名やログイン中の人の名前など、多くの画面に同じ文字が出る | `<project>` の直下の `<vars>` に `<var name="アプリ名" value="…" />` と書き、使う所に `%アプリ名%` と書く |
| 1、2回しか出てこない | そのまま書く |

見る人に伝えたい内容があるときは、`<for>` で「商品1、商品2」と並べず、`<set>` か直接書いて具体的な文言にします。`<for>` は、数が並んでいることだけが伝わればよい所に使います。

同じものが複数の画面に出るときは、名前や状態をそろえます。一覧を `<for>` で「商品1、商品2」と並べたら、ほかの画面でも「商品1」のように書きます。具体的な名前で見せたいときは、一覧も `<set>` か直接書いて並べます。

```xml
<project version="1" name="チームの管理">
    <component name="メンバー" previewWidth="240">
        <param name="氏名" default="氏名" />
        <param name="役割" default="メンバー" />
        <param name="強調" default="" description="役割を目立たせるなら primary" />
        <box padding="12" gap="8">
            <text>{氏名}</text>
            <badge variant="{強調}">{役割}</badge>
        </box>
    </component>

    <screen name="チーム" device="desktop">
        <main padding="24" gap="16">
            <row gap="16">
                <use component="メンバー" width="fill">
                    <set name="氏名" value="山田" />
                    <set name="役割" value="リーダー" />
                    <set name="強調" value="primary" />
                </use>
                <use component="メンバー" width="fill">
                    <set name="氏名" value="佐藤" />
                </use>
            </row>
            <heading level="2">招待中</heading>
            <grid columns="4" gap="16">
                <for count="6" counter="n">
                    <use component="メンバー">
                        <set name="氏名" value="招待{n}" />
                    </use>
                </for>
            </grid>
        </main>
    </screen>
</project>
```

### 画面の幅ごとに作り分けるとき

PC とスマートフォンなど、幅ごとに `<screen>` を分けます。中身は1つの共通部品にし、列の数を `<param>` で渡すと、同じ内容を2回書かずに済みます。並べ方が大きく違う所だけ、画面ごとに書きます。

```xml
<project version="1" name="商品の管理">
    <component name="商品の一覧">
        <param name="列" default="3" />
        <main padding="16" gap="16">
            <heading>商品</heading>
            <grid columns="{列}" gap="16">
                <for count="7" counter="n">
                    <box title="商品{n}" padding="12"><text>在庫あり</text></box>
                </for>
            </grid>
        </main>
    </component>

    <screen name="商品（PC）" device="desktop">
        <use component="商品の一覧" />
    </screen>

    <screen name="商品（スマートフォン）" device="phone">
        <use component="商品の一覧">
            <set name="列" value="1" />
        </use>
    </screen>
</project>
```

### 押せる一覧の行

スマートフォンの一覧など、行を押して詳細に移る形は、次のように書きます。

```xml
<box>
    <row padding="12" gap="8" align="center">
        <text width="fill">スーパー</text>
        <text>1,280円</text>
        <text>＞</text>
    </row>
    <divider />
    <row padding="12" gap="8" align="center">
        <text width="fill">電車</text>
        <text>420円</text>
        <text>＞</text>
    </row>
</box>
```

### 高さの目安

中身が画面やダイアログに収まるかを見積もるときに使います。環境によって少し変わります。

| 書き方 | 高さ（px） |
|---|---|
| `<text>文字</text>`（1行） | 21 |
| `<text variant="note">補足</text>`（1行） | 18 |
| `<text>1行目<br />2行目</text>`（2行） | 42 |
| `<heading>見出し</heading>` | 31 |
| `<heading level="2">見出し</heading>` | 26 |
| `<heading level="3">見出し</heading>` | 21 |
| `<button>保存</button>` | 34 |
| `<button>1行目<br />2行目</button>`（2行） | 54 |
| `<input />` | 34 |
| `<input label="名前" />` | 58 |
| `<select label="種類"><item>すべて</item></select>` | 58 |
| `<textarea />`（3行まで） | 75 |
| `<textarea label="備考" />`（3行まで） | 99 |
| `<checkbox>選ぶ</checkbox>` | 21 |
| `<badge>状態</badge>` | 22 |
| `<tabs><item>概要</item></tabs>` | 37 |
| `<tabs variant="box"><item>概要</item></tabs>` | 34 |
| `<tabs variant="pill"><item>概要</item></tabs>` | 35 |
| `<list><item>項目</item></list>`（1項目あたり） | 21 |
| `<menu><item>項目</item></menu>`（1項目あたり） | 33 |
| `<tr><td>文字</td></tr>`（表の1行） | 34 |
| `<calendar month="2027-04" />`（5週） | 176 |
| `<calendar month="2027-04" cellHeight="80" />`（5週） | 428 |
| `<timetable start="9:00" end="18:00"><lane title="月" /></timetable>` | 465 |
| `<tr><td><button>編集</button></td></tr>`（ボタンのある行） | 47 |

これに、並べた部品の間の `gap` と、上下の `padding` を足します。

カレンダーと時間割の高さは、次のように計算します。

- 予定が収まる `cellHeight`: 29＋予定の数×23。3件なら98。日を跨ぐ予定は、続く日のすべてで1件と数える
- 日に `<text>` を1行だけ入れるときの `cellHeight`: 53。`variant="note"` の文字なら50
- 日か見出しのある時間割: 33＋時間数×`hourHeight`。終日の予定があれば4を足し、さらに、一番多い列の1件につき23を足す。`hourHeight="auto"` の高さは、文字によって変わるため計算できない

予定の文字は1字12pxです。1行に入る文字は、列の幅から20pxほど引いて見積もります。

幅を見積もるときは、文字を1字14px、表のセルの余白を左右10pxずつ、バッジの余白を左右8pxずつとして足します。バッジと補足の文字は1字12pxです。数字は狭く、1字を約8px、バッジと補足の文字では約7pxとします。

## 決まり

- **位置は、座標ではなく入れ子で決めます。** 横に並べるときは `<row>`、縦に並べるときは `<column>`、同じ幅の列で何段かに並べるときは `<grid>` に入れます。間隔は `gap`、内側の余白は `padding` で決めます
- **色、書体、文字の大きさは指定できません。** 見た目は白黒とグレーだけです。強調は、見出しの `level` と、ボタンやバッジの `variant="primary"` で表します
- **HTML の要素や属性は使えません。** `<div>`・`<p>`・`class`・`style` などは書かず、説明にある要素で書きます
- 動きは書けません。ダイアログを開いた状態や、別のタブを選んだ状態は、`<dialog>`、`<tabItem>`、別の `<screen>` として書きます。タブごとに画像が要るときは、画面を分けます
- 特に指定がなければ、フォームは入力前の状態（`placeholder`）で描きます。編集画面や確認画面は、入力済みの値（`value`）で描きます。検索結果のある画面は、検索欄を入力済みで描きます
- `<select>` の未選択は、最初の `<item>` を「選んでください」にして表します
- 説明にない部品は、`<box>` や `<image>` に説明の文字を入れて代わりにします。グラフ、ガントチャート、箱を線でつなぐ図（ER図、画面遷移図など）は、共通の話題「専用の部品がない画面」に例があります
- 月のカレンダーは `<calendar>`、時刻で並べる予定は `<timetable>` で書きます。`<table>` や `<grid>` で組みません
- 何日も続く予定は、始まりの日の `<event>` に `to` か `toOffset` を付けて1回だけ書きます。日ごとに同じ予定を並べません。夜勤のように時刻のある予定も、`toOffset="1"` で次の日に続けます
- 縦に長くなってよい画面や、高さに収まるか迷う画面は、`<screen>` の `height` の代わりに、`minHeight` で最低の高さを書きます。中身に合わせて伸びます
- 字下げは半角スペース4つにします

## 間違えやすい点

- 文字の中の `&` は `&amp;`、`<` は `&lt;` と書く
- 属性の値は、必ず引用符で囲む。`disabled` のように名前だけでは書けない。`disabled="true"` と書く
- `version="1"` は、一番外側の要素だけに書く。`<project>` の中の `<screen>` には書かない
- 大きさに `px` や `%` は付けない。`width="200"` や `width="fill"`、比率なら `width="2fr"` と書く
- `padding` は、`<row>`・`<column>`・`<grid>`・`<box>`・`<main>`・`<tabItem>` など、中に部品を並べる要素にだけ書ける。`<tabs>`・`<menu>`・`<table>`・`<button>` などの周りを空けるには、`margin` を使う
- `<row>`・`<column>`・`<box>`・`<screen>` などに、文字を直接書かない。`<text>` で囲む
- `<dialog>` は、`<screen>`、`<dialog>`、`<component>` の直下にだけ書く。`<dialog>` を書いた共通部品の `<use>` は、`<screen>` か `<dialog>` の直下に書く
- `<component>` と `<use>` は、`.wfproj` でだけ使う。画面の名前どうし、共通部品の名前どうしは重複できない
- 共通メニューの選択中の項目は、画面ごとに `<use component="メニュー" selected="設定" />` のように書く。共通部品の中で呼び出した、別の共通部品のメニューにも届く。`<component>` の中の `<menu>` に書いた `selected` は、どれも選ばない画面でも残るため、そこには書かない
- 詳細や編集など、メニューに項目がない画面では、その画面の元になる項目（商品詳細なら「商品一覧」）を選択中にする
- 1つの `<component>` に、`<dialog>` とほかの部品を混ぜない
- `<slot>` は、`<component>` の中の、部品を並べられる所と、`<calendar>`・`<timetable>` の直下にだけ書く。`<for>` の中や、`<list>`・`<table>` などの直下には書けない。同じ名前の `<slot>` は1つだけにする
- `<use>` の中に書いた部品の `{名前}` は、書いた側の値になる。共通部品の `<param>` は使えない
- 共通部品に渡す値は、`<use>` の属性ではなく、中の `<set name="…" value="…" />` で書く
- `{名前}` は、`<param>` か、外側の `<for>` の `counter` などで宣言した所でだけ使える。`{n+1}` のような計算や、条件による出し分けはできない
- `%名前%` は、`<vars>` で宣言した名前にだけ使える。画面の `title` や `url` にも使えるが、`name`・`folder` と、`<use>` の `component` には使えない。`<vars>` は `.wfproj` に1つだけ書く
- `<for>` の番号は、共通部品の中からは見えない。`<set>` の `value` に書いて渡す
- `<for>` の `count` は、`columns`・`rows` と一緒に書かない。間隔は親の `gap` に従い、くり返した部品どうしの間だけを変えるときは `<for>` に `gap` を書く。中に `<dialog>` は書けない
- 選んでいる項目は、`<item>` ではなく親の `selected` に、項目の文字か `name` で書く。番号では書けない
- `<table>` の中は `<tr>`、その中は `<th>` か `<td>`。`<thead>` や `<tbody>`、セルの結合は使えない
- `<tr>` は共通部品にできない。番号だけが違う行は `<for>` でくり返し、内容が違う行はそのまま書く。ボタンの並びなど、セルの中身は共通部品にできる

## 書き終えたら確かめること

- 開始タグと終了タグが対応し、一番外側の要素が1つだけか
- 使った要素と属性が、すべて説明にあるか
- 横に並べた部品の幅の合計が、画面の幅を超えていないか。幅がはみ出しても、画面は横に伸びない
- `<use>` の `component` が `<component>` の `name` と、`selected` が共通部品の `<item>` の文字か `name` と一致しているか
- `<set>` と `{名前}` の名前が、`<param>` の `name` と一致しているか。`default` のない値を、すべて渡しているか
- `%名前%` の名前が、`<var>` の `name` と一致しているか

## 実装に使うとき

ワイヤーフレームを元に、HTML やアプリの画面を作るよう頼まれたときの読み取り方です。

- `<screen>` の `width` と `height` は、設計時の画面の大きさです。その大きさの枠を描かず、中身を画面全体に広げます。`minHeight` と `maxHeight` も、設計時の高さの目安です。中の要素に書かれた `width` などは守ります
- `<vars>` は、多くの画面に出る値をまとめたものです。`%名前%` は、その値に読み替えます。実装でも1か所にまとめます。ログイン中の人の名前のように、見本の値のこともあります
- `frame`・`title`・`url` は、見本として付けたウィンドウやブラウザの枠です。画面の中身には入れません
- 項目、文言、並び順は変えません。色、余白、文字の大きさは、指定がなければ整えてかまいません
- `<dialog>` は開閉する部品に、`<component>` は使い回す部品にします。`<param>` は、その部品に渡す値です。`default` は見本の値なので、データがないときの表示には使いません。`<slot>` は、呼び出す側の中身を受け取る場所です
- `<for>` は、データの数だけ並べる一覧にします。`count` や `rows` の数と、「商品1」のような番号付きの文言は見本です
- 補ったことは、最後に短く伝えます。送信先などの動作だけでなく、足した余白などの見た目も含めます

## 部品の目次

使う部品があるファイルだけを読みます。全部を読む必要はありません。

### 共通の話題：[reference/topics.md](reference/topics.md)

- サイズ：`width` と `height` の書き方
- 余白：`gap`・`padding`・`margin` の使い分け
- はみ出し：中身が `width` や `height` に収まらないとき
- 文字の書き方：要素の中と `text` 属性、記号の書き方
- 専用の部品がない画面：グラフ、ガントチャート、箱を線でつなぐ図などの書き方

### 配置：[reference/layout.md](reference/layout.md)

- `<row>`：横並び
- `<column>`：縦並び
- `<grid>`：内容の違うものを、同じ幅の列に並べる格子
- `<header>`：画面や領域の上部。横並び
- `<footer>`：画面や領域の下部。横並び
- `<main>`：主な内容の領域。残りを埋める。縦並び
- `<sidebar>`：左右に置くメニューなどの領域。縦並び
- `<box>`：枠付きの領域
- `<spacer>`：余白
- `<divider>`：区切り線

### 文字：[reference/text.md](reference/text.md)

- `<heading>`：見出し
- `<text>`：本文
- `<link>`：リンク
- `<br>`：文字の中の改行

### 入力：[reference/input.md](reference/input.md)

- `<input>`：1行の入力欄
- `<textarea>`：複数行の入力欄
- `<select>`：選択欄
- `<checkbox>`：チェックボックス
- `<radio>`：単一選択のボタン
- `<switch>`：オンとオフの切り替え
- `<slider>`：つまみで値を選ぶ欄
- `<button>`：ボタン

### 表示：[reference/display.md](reference/display.md)

- `<image>`：画像の仮枠
- `<badge>`：状態や件数を示す小さなラベル
- `<progress>`：進み具合を示す横棒
- `<list>`：箇条書き
- `<table>`：表
- `<menu>`：メニュー
- `<tabs>`：タブ
- `<calendar>`：月のカレンダー
- `<timetable>`：時刻で並べる予定表

### 重ね表示：[reference/dialog.md](reference/dialog.md)

- `<dialog>`：画面の中央か端に重ねる領域

### くり返し：[reference/repeat.md](reference/repeat.md)

- `<for>`：同じ形のくり返し

### 画面と項目：[reference/structure.md](reference/structure.md)

- `<screen>`：1つの画面。最上位に書く
- `<item>`：項目
- `<tabItem>`：中身のあるタブ
- `<tr>`：表の行
- `<th>`：表の見出しのセル
- `<td>`：表のセル
- `<day>`：カレンダーと時間割の、1日の中身
- `<lane>`：時間割の、日付ではない1列
- `<event>`：カレンダーと時間割の予定

### プロジェクト：[reference/project.md](reference/project.md)

- `<project>`：複数の画面をまとめる。.wfproj の最上位に書く
- `<vars>`：プロジェクト全体で使える値をまとめる
- `<var>`：プロジェクト全体で使える値の1つ
- `<component>`：共通部品。複数の画面で使い回す部品をまとめる
- `<use>`：共通部品を呼び出して置く
- `<param>`：共通部品に渡せる値の宣言
- `<set>`：共通部品に値を渡す
- `<slot>`：共通部品の中の、画面ごとに中身を変えられる場所（差し込み口）
- `<content>`：名前の付いた差し込み口に渡す中身

### 画面全体の例：[reference/samples.md](reference/samples.md)

- 一覧画面：ヘッダー、サイドバー、表のある基本の画面
- スマートフォンの画面：縦に並べた、幅の狭い画面
- ダイアログのある画面：表示する状態を切り替える書き方
- 設定画面：ウィンドウの枠と、開閉するメニューや項目のある画面
- 予定表：タブで切り替える、月のカレンダーと時間割
- 中身が収まらない画面：高さの決め方による、伸びるときの表示の違い
- 複数の画面と共通部品：外枠と全体の値を1か所で決め、画面をまとめる書き方
- 値を渡す共通部品とくり返し：内容の違う同じ形を、1つの共通部品で描く書き方
- 年間カレンダー：短いコードで、同じ形を12か月分並べる書き方
