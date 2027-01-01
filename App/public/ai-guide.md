# ワイヤーフレームの書き方

CodeBasedWireframeCreateTool は、XML を書くとワイヤーフレームを描画するツールです。この説明は、AI がこのツールで開けるコードを書くためのものです。コードを元に HTML などを作るときは、「実装に使うとき」に従ってください。

- この説明は、バージョン 1.7.0-dev のアプリに合わせたものです
- ブラウザ版: https://hirosof.github.io/CodeBasedWireframeCreateTool/
- 部品と属性の説明は、この文書の「共通の話題」から後にあります。**書く前に、使う部品の説明を読んでください。** 説明にない要素と属性は使えません。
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

**開き方**

- 利用者が別の場所のブラウザ版（自分の Web サーバーなど）を指定したら、確認にはそちらを使います。開けないときは、公開ページに切り替えず、利用者に伝えます
- 「新規」の「コードを貼り付け」に、コード全体を入れます。「開く」と「ファイルを開く」は、ファイルの選択画面が出るため使いません
- コードは、ブラウザを操作する機能で、貼り付け欄に直接入力します。**そのために、テキストエディターなどほかのアプリを起動したり、利用者のクリップボードを使ったりしません**
- 長いコードも、まず直接入力します。入らないときだけ、コマンドとページの JavaScript を実行できるなら、この PC の中だけで動く一時的な Web サーバーから読み込んでもかまいません。その許可を求めるときは目的を伝え、渡すファイルだけを置き、終わったら止めます
- 長くて入力できないなど、コードを渡せないときは、無理に続けず、表示を確かめないまま渡します。確かめていないことと、利用者がツールで開けば下部にエラーと警告が出ることを伝えます
- 前の作業が開いていることがあります。以前の確認の残りか、利用者のものかを見分けられないため、変えたり閉じたりしません。「新規」で開いたものは別のタブになり、前の作業は残ります
- 「新規」を押して、タブではなくダイアログが出たら、古い版です。前の作業が置き換わることがあるため、キャンセルして、ブラウザのタブをもう1つ開き、前の作業が出ていないことを確かめてから貼り付けます
- 「自動保存していません」と出ることがあります。ブラウザの別のタブでも開いているためで、そのまま使えます

**確かめること**

- 下部の「問題はありません」は、開いている画面だけでなく、すべての画面と共通部品を調べた結果です。はみ出しや見た目は含まないため、画面を開いて確かめます
- 画面が多いときは、全部を開かなくてもかまいません。並べ方の違う画面を1つずつ、幅ごとに見ます。`<dialog>` と、長い表や文章のある画面も見ます。`<dialog>` は、プレビューの上の「表示するダイアログ」の欄で選ぶと出ます。見た画面と、見ていない画面があることを伝えます

**直すときと、終わったとき**

- 直すときは、元のファイルを直してから、もう一度貼り付けます。貼るたびにタブが増えるため、直す前のものは閉じます
- 確かめ終わったら、アプリの中の、自分が貼ったファイルのタブを閉じます。ブラウザのタブを閉じるだけでは、自動保存された内容が残り、次に開いたときにも出て、確認のたびに増えます
- 閉じるときに確認が出ます。自分が貼ったままの内容なら、「保存しない」を選んでかまいません。変わっている所があるか、見分けられなければ、閉じずに利用者に伝えます

### 画像を添える

ブラウザを操作でき、画像を利用者に見せられるときは、ブラウザ版で確かめたついでに、プレビューの画像を添えます。どちらかができなければ、コードだけを渡します。

| 場面 | 渡すもの |
|---|---|
| 画面の案を相談している途中 | 画像を主にして、コードも添える。ファイルを作れるなら、ファイルだけでよく、本文には載せない |
| 完成したものを渡す | ファイルかコードに、主な画面の画像を添える |

- 画像だけを渡さない。直すときも、実装に使うときも、元になるのはコード
- 画像は、プレビューのスクリーンショットを使う
- 上部の「書き出し」の PNG は、利用者に頼まれたときだけ使う。利用者の画面に保存ダイアログが開くことがあり、AI には操作できないため
- 画面の全体を入れる。右側が切れるときは、「コードを隠す」でプレビューを広げ、それでも足りなければ「幅に合わせる」で縮める。文字が小さくて読めなければ、ブラウザの幅を広げる
- 下が切れるときは、ブラウザの高さを広げるか、プレビューをスクロールして分けて撮る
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

## 共通の話題

### サイズ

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

### 余白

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

### はみ出し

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

### 文字の書き方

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

### 専用の部品がない画面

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

## 配置

### row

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

### column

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

### grid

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

### header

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

### footer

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

### main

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

### sidebar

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

### box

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

### spacer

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

### divider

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

## 文字

### heading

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

### text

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

### link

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

### br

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

## 入力

### input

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

### textarea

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

### select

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

### checkbox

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

### radio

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

### switch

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

### slider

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

### button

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

## 表示

### image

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

### badge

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

### progress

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

### list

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

### table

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

### menu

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

### tabs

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

### calendar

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

### timetable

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

## 重ね表示

### dialog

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

## くり返し

### for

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

## 画面と項目

### screen

1つの画面。最上位に書く。

- 書ける場所：最上位・`<project>`
- 中に書けるもの：すべての部品・`<dialog>`・`<for>`・`<use>`
- 中の部品は縦に並びます。
- 中身が高さを超えると、画面を下に伸ばして全体を表示します。プレビューには、本来の高さに破線を出します。
- 大きさは、枠の内側（クライアント領域）のものです。`frame` の枠はその外側に付くため、付け外ししても中の配置は変わりません。画像には枠も含まれ、その分だけ大きくなります。
- `exportName` を書くと、書き出すファイル名だけを変えられます。例えば `exportName="user-list"` なら `user-list.png` になり、`<dialog>` を重ねた画像は `user-list_edit.png` のように、それぞれの名前をつなぎます。
- `height="auto"` では余りの高さがないため、直下の `height="fill"` や、大きさを書かない `<spacer>` は縦に広がりません。`minHeight` を書くと、その高さまで広がります。
- `maxHeight` は、CSS の `max-height` と違い、超えた分を切りません。画面を伸ばして、全体を表示します。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `version` | ファイル形式の版 | `1` | `1` |
| `name` | 画面の名前。ファイル名にも使う | 文字 | 名前なし |
| `folder` | 一覧で入れるフォルダーの名前。`.wfproj` の中で使う | 文字 | フォルダーに入れない |
| `exportName` | ファイル名に、`name` の代わりに使う名前 | 文字 | `name` を使う |
| `device` | 定型の画面サイズ。`phone` は390×844、`tablet` は820×1180、`desktop` は1280×800 | `phone` / `tablet` / `desktop` | `desktop` |
| `minHeight` | 高さの下限。画面の高さを中身に合わせ、少なくてもこの高さを確保する。数値の `height` とは一緒に使えない | 数値（px） | 100。`maxHeight` のほうが小さければ、その値 |
| `maxHeight` | 高さの上限。画面の高さを中身に合わせ、超えたらプレビューに赤い破線を出す。数値の `height` とは一緒に使えない | 数値（px） | 上限なし |
| `frame` | 画面の外側に付ける枠。`window` はウィンドウ、`browser` はブラウザ | `none` / `window` / `browser` | `none`（枠なし） |
| `title` | 枠の題名か、タブに出す文字。`frame` で枠を付けたときだけ使える | 文字 | `name` を使う |
| `url` | アドレス欄に出す文字。`frame="browser"` でだけ使える | 文字 | 空 |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |
| `width` | 画面の幅。`device` より優先。枠は含まない | 数値（px） | `device` の幅 |
| `height` | 画面の高さ。`device` より優先。`auto` は中身に合わせる。枠は含まない | 数値（px） / `auto` | `device` の高さ。`minHeight` か `maxHeight` があれば `auto` |

```xml
<screen version="1" name="ログイン" width="320" height="200" padding="16" gap="16">
    <heading>ログイン</heading>
    <input label="メールアドレス" />
    <button variant="primary">次へ</button>
</screen>
```

```xml
<screen version="1" name="お知らせ" width="320" height="auto" padding="16">
    <text>高さは中身に合わせる</text>
</screen>
```

```xml
<screen version="1" name="完了" width="320" minHeight="160" padding="16">
    <text>中身が少なくても、160の高さを確保する</text>
    <spacer />
    <button variant="primary">閉じる</button>
</screen>
```

```xml
<screen version="1" name="設定" width="320" height="100" padding="16" frame="window">
    <switch checked="true">自動で更新する</switch>
</screen>
```

```xml
<screen version="1" name="ユーザー一覧" width="320" height="100" padding="16" frame="browser" url="https://example.com/users">
    <heading level="2">ユーザー一覧</heading>
</screen>
```

### item

項目。

- 書ける場所：`<select>`・`<list>`・`<menu>`・`<tabs>`・`<for>`
- 中に書けるもの：文字・`<list>`・`<menu>`・`<br>`
- 表示する文字が長いときや、同じ文字の項目があるときは、`name` を付けると選びやすくなります。
- `<list>` の項目には `<list>` を、`<menu>` の項目には `<menu>` を1つ書けます。`<tabs>` と `<select>` の項目には、文字と `<br />` だけを書けます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `name` | `selected` で指定するときの名前 | 文字 | 表示する文字が名前になる |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |
| `open` | 内側の `<menu>` を開いた形で描くか。内側に `<menu>` がある項目だけで使える | `true` / `false` | `true`（開いた形） |

```xml
<tabs selected="history">
    <item name="basic">基本情報</item>
    <item name="history" text="変更履歴（過去1年分）" />
</tabs>
```

### tabItem

中身のあるタブ。

- 書ける場所：`<tabs>`・`<for>`
- 中に書けるもの：すべての部品・`<for>`・`<use>`・`<slot>`
- `<tabs>` の中に書きます。中の部品は縦に並びます。
- 見出しと中身の間は `padding` で空けます。
- 中身は省けます。`<tabItem title="履歴" />` と書いたタブを選択中にすると、見出しだけを表示します。`height` を書いた `variant="box"` では、空の枠も表示します。
- 表示していないタブの中身も、誤りがあれば知らせます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `title` | タブの見出し。必ず書く | 文字 | 見出しが空になり、警告する |
| `name` | `selected` で指定するときの名前 | 文字 | `title` が名前になる |
| `gap` | 中の部品どうしの間隔 | 数値（px） | 0 |
| `padding` | 内側の余白 | 数値（px）を1つ、2つ、4つ（例: `8 16`） | 0 |
| `align` | 並びと直交する方向の揃え | `start` / `center` / `end` / `stretch` | `stretch`（いっぱいに広げる） |
| `justify` | 並び方向の揃え。`between` は両端に寄せて等間隔 | `start` / `center` / `end` / `between` | `start` |

```xml
<tabs>
    <tabItem title="基本情報" padding="16 0" gap="12">
        <input label="氏名" value="山田太郎" />
        <input label="部署" value="開発部" />
    </tabItem>
    <tabItem title="履歴" />
</tabs>
```

### tr

表の行。

- 書ける場所：`<table>`・`<for>`
- 中に書けるもの：`<th>`・`<td>`・`<for>`

```xml
<table>
    <tr><th>名前</th><th>所属</th></tr>
    <tr><td>山田</td><td>開発部</td></tr>
</table>
```

### th

表の見出しのセル。

- 書ける場所：`<for>`・`<tr>`
- 中に書けるもの：文字・すべての部品・`<for>`・`<br>`・`<use>`・`<slot>`
- 文字も部品も置けます。複数あれば、8px の間隔で横に並びます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `textAlign` | 中身を寄せる向き。一番上の行に書くと、その列の下のセルにも効く | `start` / `center` / `end` | `start`（左） |
| `width` | 列の幅。セルの左右の余白も含む | 数値（px） | 内容から自動で決まる |

```xml
<table>
    <tr><th width="80">番号</th><th>名前</th></tr>
    <tr><td>1</td><td>山田</td></tr>
</table>
```

```xml
<table>
    <tr><th>品名</th><th width="100" textAlign="end">金額</th></tr>
    <tr><td>りんご</td><td>120</td></tr>
    <tr><td>みかん</td><td>1,200</td></tr>
</table>
```

### td

表のセル。

- 書ける場所：`<for>`・`<tr>`
- 中に書けるもの：文字・すべての部品・`<for>`・`<br>`・`<use>`・`<slot>`
- 文字も部品も置けます。複数あれば、8px の間隔で横に並びます。
- 入力欄などに `width="fill"` を書くと、セルの幅いっぱいに広がります。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `textAlign` | 中身を寄せる向き | `start` / `center` / `end` | 一番上の行の `<th>` と同じ。そこにもなければ `start`（左） |
| `width` | 列の幅。セルの左右の余白も含む | 数値（px） | 内容から自動で決まる |

```xml
<table>
    <tr><th>名前</th><th>操作</th></tr>
    <tr><td>山田</td><td><button>編集</button><button>削除</button></td></tr>
</table>
```

### day

カレンダーと時間割の、1日の中身。

- 書ける場所：`<calendar>`・`<timetable>`・`<for>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：すべての部品・`<event>`・`<for>`・`<use>`・`<slot>`
- `<calendar>` か、`date` のある `<timetable>` の中に、中身のある日だけを書きます。
- 予定は `<event>` で書きます。`<calendar>` では、勤怠の時刻や印など、ほかの部品も書けます。書いた順に縦に並びます。
- `<timetable>` で決まった日の予定を書くなら `date`、毎週同じ形の予定なら `dateOffset` が向いています。`dateOffset` なら、`<timetable>` の `date` を変えても中身がずれません。
- 同じ日を2回書くと、警告し、最初のものを使います。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `date` | 日。月は `<calendar>` か `<timetable>` に書く | 日（1〜31） | `<timetable>` では `dateOffset` を使う。どちらもなければ警告し、表示しない |
| `dateOffset` | 最初の列を0として数えた位置。`<timetable>` でだけ使える | 整数（0以上） | `date` を使う |

```xml
<calendar month="2027-04" cellHeight="60">
    <day date="1"><text>9:00〜18:00</text></day>
    <day date="2">
        <event>面談</event>
    </day>
</calendar>
```

### lane

時間割の、日付ではない1列。

- 書ける場所：`<timetable>`・`<for>`・`<use>`・`<slot>`・`<content>`
- 中に書けるもの：`<event>`・`<for>`
- `<timetable>` の中に、列の数だけ書きます。中には `<event>` だけを書けます。
- 日付の列には `<day>` を使います。見出しと曜日を書かずに済みます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `title` | 列の見出し。会議室、担当者など | 文字 | 空にする。どの列にもなければ、見出しの行を描かない |

```xml
<timetable start="9:00" end="12:00">
    <lane title="会議室A">
        <event start="9:00" end="10:30">営業部</event>
    </lane>
    <lane title="会議室B" />
</timetable>
```

### event

カレンダーと時間割の予定。

- 書ける場所：`<for>`・`<day>`・`<lane>`
- 中に書けるもの：文字・`<br>`
- `<calendar>` の中と、終日の予定では、1行に収まらない文字を「…」で省きます。
- 時刻を書いた予定では、文字を折り返します。高さは時刻で決まり、収まらない文字は切れます。切らないようにするには、`<timetable>` の `hourHeight` を大きくするか、`auto` にします。
- 何日も続く予定は、始まりの日の `<day>` に1回だけ書き、`to` か `toOffset` で終わりの日を決めます。続く日の上に、1本の帯で描きます。
- 帯は日付のすぐ下に置き、ほかの予定はその下に並べます。週の変わり目では切って、次の週に続けます。
- `<timetable>` で時刻と一緒に書くと、次の日からの列に続けて描きます。夜勤は `start="22:00" end="6:00" toOffset="1"` です。表示する時間を、`<timetable>` の `start` と `end` で広げておきます。
- ふだんは `end` を使います。`endOffset` は、共通部品で始まりの時刻を値として受け取り、長さを変えたくないときに使います。24:00を過ぎれば、次の日に続きます。
- 月末や最後の列より先に続く予定は、`toOffset` で書きます。見えている所までを描きます。

| 属性 | 説明 | 値 | 省略したとき |
| --- | --- | --- | --- |
| `start` | 始まる時刻。`<timetable>` でだけ使う | 時刻（例: `9:00`） | 終わる時刻も省略すると、終日の予定になる |
| `end` | 終わる時刻。`<timetable>` でだけ使う | 時刻（例: `9:00`） | `start` も省略すると、終日の予定になる |
| `endOffset` | `end` の代わりに、`start` からの長さを書く。`1:30` なら1時間30分 | 長さ（例: `1:30`） | `end` を使う |
| `to` | 続く予定の、終わりの日。その日も含む。`<day>` の予定でだけ使う | 日（1〜31） | 1日の予定になる |
| `toOffset` | `to` の代わりに、`<day>` の日から何日後まで続くか。`2` なら3日間 | 整数（0以上） | 1日の予定になる |
| `variant` | `primary` で濃い背景にする | `default` / `primary` | `default`（薄い背景） |
| `text` | 表示する文字。要素の中に書く代わりに使う | 文字 | 要素の中の文字を使う |

```xml
<timetable start="9:00" end="12:00">
    <lane title="山田">
        <event>出張</event>
        <event start="9:00" end="10:00">朝会</event>
        <event start="10:00" end="11:30" variant="primary">設計の相談<br />会議室A</event>
    </lane>
</timetable>
```

```xml
<calendar month="2027-04" cellHeight="80">
    <day date="12"><event to="14" variant="primary">出張</event></day>
    <day date="13"><event>週次会議</event></day>
    <day date="22"><event toOffset="5">研修</event></day>
</calendar>
```

```xml
<timetable date="2027-04-12" days="3" start="0:00" end="24:00" hourHeight="24">
    <day date="12"><event start="22:00" end="6:00" toOffset="1">夜勤</event></day>
    <day date="13"><event start="13:00" endOffset="1:30">面談</event></day>
</timetable>
```

## プロジェクト

### project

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

### vars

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

### var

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

### component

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

### use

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

### param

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

### set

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

### slot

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

### content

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

## 画面全体の例

### 一覧画面

ヘッダー、サイドバー、表のある基本の画面。

```xml
<screen version="1" name="ユーザー一覧" width="560" height="440">
    <header padding="12" justify="between" align="center">
        <heading>ユーザー一覧</heading>
        <button variant="primary">追加</button>
    </header>
    <divider />
    <row height="fill">
        <sidebar width="140" padding="12">
            <menu selected="ユーザー">
                <item>ホーム</item>
                <item>ユーザー</item>
                <item>設定</item>
            </menu>
        </sidebar>
        <divider />
        <main padding="16" gap="16">
            <input label="検索" placeholder="名前で検索" width="fill" />
            <table>
                <tr><th>名前</th><th>所属</th><th>状態</th></tr>
                <tr><td>山田</td><td>開発部</td><td><badge variant="primary">有効</badge></td></tr>
                <tr><td>佐藤</td><td>営業部</td><td><badge>招待中</badge></td></tr>
            </table>
        </main>
    </row>
</screen>
```

### スマートフォンの画面

縦に並べた、幅の狭い画面。

```xml
<screen version="1" name="ホーム" device="phone">
    <header padding="16" justify="between" align="center">
        <heading level="2">ホーム</heading>
        <link>設定</link>
    </header>
    <divider />
    <main padding="16" gap="16">
        <image width="fill" height="160">お知らせの画像</image>
        <heading level="2">最近の記録</heading>
        <box title="今日" padding="16" gap="8">
            <text>散歩　30分</text>
            <text>読書　1時間</text>
        </box>
        <box title="昨日" padding="16" gap="8">
            <text>買い物</text>
        </box>
        <button variant="primary" width="fill">記録を追加</button>
    </main>
    <divider />
    <footer padding="16" justify="between">
        <text>ホーム</text>
        <link>一覧</link>
        <link>グラフ</link>
        <link>その他</link>
    </footer>
</screen>
```

### ダイアログのある画面

表示する状態を切り替える書き方。

```xml
<screen version="1" name="ユーザーの詳細" width="560" height="440">
    <header padding="16" justify="between" align="center">
        <heading>ユーザーの詳細</heading>
        <row gap="8">
            <button>履歴</button>
            <button>編集</button>
            <button>削除</button>
        </row>
    </header>
    <divider />
    <main padding="16" gap="8">
        <text>名前：山田</text>
        <text>所属：開発部</text>
    </main>

    <!-- どの dialog を表示するかは、プレビューの上の「ダイアログ」で選びます -->
    <dialog name="編集" title="ユーザーの編集" width="360" padding="16" gap="16">
        <input label="名前" value="山田" width="fill" />
        <select label="所属" width="fill">
            <item>開発部</item>
            <item>営業部</item>
        </select>
        <row justify="end" gap="8">
            <button>キャンセル</button>
            <button variant="primary">保存</button>
        </row>
        <!-- 中に書いた dialog は、外側の dialog に重なります -->
        <dialog name="破棄の確認" title="変更の破棄" width="280" padding="16" gap="16">
            <text>変更を破棄しますか？</text>
            <row justify="end" gap="8">
                <button>戻る</button>
                <button variant="primary">破棄する</button>
            </row>
        </dialog>
    </dialog>
    <dialog name="削除の確認" title="ユーザーの削除" width="320" padding="16" gap="16">
        <text>「山田」を削除しますか？</text>
        <row justify="end" gap="8">
            <button>キャンセル</button>
            <button variant="primary">削除する</button>
        </row>
    </dialog>
    <!-- position を書くと、画面の端に付きます -->
    <dialog name="履歴" title="変更の履歴" position="right" width="240" padding="16" gap="16">
        <list>
            <item>所属を変更（4月1日）</item>
            <item>登録（3月15日）</item>
        </list>
        <spacer />
        <button>閉じる</button>
    </dialog>
</screen>
```

### 設定画面

ウィンドウの枠と、開閉するメニューや項目のある画面。

```xml
<screen version="1" name="設定" width="640" height="480" frame="window">
    <row height="fill">
        <sidebar width="180" padding="12">
            <!-- 項目の中に menu を書くと入れ子になり、open="false" で閉じた形になります -->
            <menu>
                <item>全般</item>
                <item>通知
                    <menu selected="音">
                        <item>音</item>
                        <item>メール</item>
                    </menu>
                </item>
                <item open="false">アカウント
                    <menu>
                        <item>プロフィール</item>
                        <item>パスワード</item>
                    </menu>
                </item>
            </menu>
        </sidebar>
        <divider />
        <main padding="16" gap="16">
            <heading level="2">音</heading>
            <switch checked="true">通知音を鳴らす</switch>
            <slider label="音量" value="70" />
            <box title="時間帯" open="true" padding="16" gap="16">
                <column gap="4">
                    <switch>夜間は鳴らさない</switch>
                    <text variant="note">次の時間は、通知音を止めます</text>
                </column>
                <row gap="16">
                    <input label="開始" value="22:00" width="fill" />
                    <input label="終了" value="7:00" width="fill" />
                </row>
            </box>
            <box title="詳細設定" open="false" padding="16">
                <checkbox>画面を開いている間も鳴らす</checkbox>
            </box>
        </main>
    </row>
</screen>
```

### 予定表

タブで切り替える、月のカレンダーと時間割。

```xml
<screen version="1" name="予定表" width="640" height="auto" padding="16" gap="16">
    <heading>予定表</heading>
    <tabs selected="月">
        <!-- プレビューのタブを押すと、中身が切り替わります -->
        <tabItem title="月">
            <calendar month="2027/4">
                <day date="1">
                    <event>入社式</event>
                </day>
                <day date="14">
                    <event>定例会議</event>
                </day>
                <!-- to を書くと、その日まで続く予定になります -->
                <day date="20">
                    <event to="22" variant="primary">研修</event>
                </day>
            </calendar>
        </tabItem>
        <tabItem title="日">
            <timetable start="9:00" end="13:00">
                <lane title="会議室A">
                    <event start="9:30" end="10:30">定例会議</event>
                </lane>
                <lane title="会議室B">
                    <event start="11:00" end="12:00">面談</event>
                </lane>
            </timetable>
        </tabItem>
    </tabs>
</screen>
```

### 中身が収まらない画面

高さの決め方による、伸びるときの表示の違い。

```xml
<project version="1" name="中身が収まらない画面">
    <screen name="高さを決める" width="480" height="280">
        <!-- 一覧の3画面は、高さの決め方だけが違います -->
        <!-- 収まらないと、画面が下に伸びます -->
        <!-- 280の位置の破線は、本来の高さです -->
        <!-- なくすには、height を大きくするか、auto にします -->
        <use component="お知らせ" />
    </screen>
    <screen name="下限を決める" width="480" minHeight="280">
        <!-- 高さは中身に合い、少なくても280を確保します -->
        <!-- 伸びても、280の位置に破線は出ません -->
        <use component="お知らせ" />
    </screen>
    <screen name="上限を決める" width="480" maxHeight="280">
        <!-- 高さは中身に合い、280を超えると赤い破線が出ます -->
        <!-- 超えた分も切れずに、最後まで表示します -->
        <use component="お知らせ" />
    </screen>

    <component name="お知らせ">
        <header padding="16">
            <heading>お知らせ</heading>
        </header>
        <divider />
        <main padding="16" gap="16">
            <!-- 部品も下に伸び、続く部品はその分だけ下がります -->
            <!-- 箱の中の破線は、この box の height の位置です -->
            <box title="メンテナンス" height="100" padding="16" gap="8">
                <text>4月1日の午前2時から5時まで、サービスを停止します。</text>
                <text>停止中は、保存していない内容が失われることがあります。</text>
                <text>作業中の方は、早めに保存してください。</text>
            </box>
            <box title="新しい機能" padding="16">
                <text>一覧を名前で検索できるようになりました。</text>
            </box>
        </main>
    </component>
</project>
```

### 複数の画面と共通部品

外枠と全体の値を1か所で決め、画面をまとめる書き方。

```xml
<project version="1" name="会員サイト">
    <!-- どこでも同じ値は、ここで1回だけ決めます。使う所には %名前% と書きます -->
    <vars>
        <var name="アプリ名" value="サンプルアプリ" />
        <var name="サイト" value="https://example.com" />
    </vars>

    <component name="外枠" previewWidth="480">
        <header padding="12" justify="between" align="center">
            <heading level="2">%アプリ名%</heading>
            <menu direction="row">
                <item>ホーム</item>
                <item>ユーザー</item>
            </menu>
        </header>
        <divider />
        <main padding="16" gap="16">
            <!-- 呼び出す側の use の中に書いた部品が、ここに入ります -->
            <slot />
        </main>
    </component>
    <component name="削除の確認">
        <dialog name="削除の確認" title="削除" width="320" padding="16" gap="16">
            <text>このユーザーを削除しますか？</text>
            <row justify="end" gap="8">
                <button>キャンセル</button>
                <button variant="primary">削除する</button>
            </row>
        </dialog>
    </component>

    <screen name="ホーム" width="480" height="400" frame="browser" title="%アプリ名%" url="%サイト%/">
        <!-- selected は、外枠の中のメニューに届きます -->
        <use component="外枠" selected="ホーム">
            <heading>ホーム</heading>
            <text>登録しているユーザーは2人です。</text>
            <button variant="primary">ユーザーを見る</button>
        </use>
    </screen>
    <!-- folder が同じ画面は、一覧で1つのフォルダーに入ります -->
    <screen name="ユーザー一覧" folder="ユーザー" width="480" height="400" frame="browser" title="%アプリ名%" url="%サイト%/users">
        <use component="外枠" selected="ユーザー">
            <heading>ユーザー一覧</heading>
            <table>
                <tr><th>名前</th><th>所属</th></tr>
                <tr><td>山田</td><td>開発部</td></tr>
                <tr><td>佐藤</td><td>営業部</td></tr>
            </table>
        </use>
    </screen>
    <screen name="ユーザーの詳細" folder="ユーザー" width="480" height="400" frame="browser" title="%アプリ名%" url="%サイト%/users/1">
        <use component="外枠" selected="ユーザー">
            <row justify="between" align="center">
                <heading>山田</heading>
                <button>削除</button>
            </row>
            <text>所属：開発部</text>
        </use>
        <use component="削除の確認" />
    </screen>
</project>
```

### 値を渡す共通部品とくり返し

内容の違う同じ形を、1つの共通部品で描く書き方。

```xml
<project version="1" name="商品の管理">
    <component name="商品カード" previewWidth="200">
        <!-- param で宣言した名前を、{名前} と書いた所に入れます -->
        <param name="名前" default="商品名" />
        <param name="価格" default="1,000円" />
        <param name="状態" default="在庫あり" />
        <!-- 空の値は、属性を書かないのと同じになります -->
        <param name="強調" default="" description="状態を目立たせるなら primary" />
        <box padding="12" gap="8">
            <image height="80">{名前}の写真</image>
            <heading level="3">{名前}</heading>
            <row justify="between" align="center">
                <text>{価格}</text>
                <badge variant="{強調}">{状態}</badge>
            </row>
        </box>
    </component>
    <component name="確認">
        <!-- default のない値は、呼び出すときに必ず渡します -->
        <param name="操作" description="削除、公開など" />
        <param name="質問" />
        <dialog name="{操作}の確認" title="{操作}" width="320" padding="16" gap="16">
            <text>{質問}</text>
            <row justify="end" gap="8">
                <button>キャンセル</button>
                <button variant="primary">{操作}する</button>
            </row>
        </dialog>
    </component>

    <screen name="おすすめ" width="640" height="280">
        <main padding="16" gap="16">
            <heading>おすすめ</heading>
            <!-- 内容が違うときは、set でそれぞれの値を渡します -->
            <row gap="16">
                <use component="商品カード" width="fill">
                    <set name="名前" value="コーヒー豆" />
                    <set name="価格" value="1,200円" />
                </use>
                <use component="商品カード" width="fill">
                    <set name="名前" value="マグカップ" />
                    <set name="価格" value="1,800円" />
                    <set name="状態" value="新着" />
                    <set name="強調" value="primary" />
                </use>
                <use component="商品カード" width="fill">
                    <set name="名前" value="ドリッパー" />
                    <set name="価格" value="2,400円" />
                    <set name="状態" value="入荷待ち" />
                </use>
            </row>
        </main>
    </screen>
    <screen name="商品一覧" width="640" height="480">
        <main padding="16" gap="16">
            <row gap="8" align="center">
                <heading width="fill">商品一覧</heading>
                <button>削除</button>
                <button variant="primary">公開</button>
            </row>
            <!-- 同じ形を並べるだけなら、for でくり返します。{n} は通し番号です -->
            <!-- grid の中に置くと、3列で折り返します -->
            <grid columns="3" gap="16">
                <for count="5" counter="n">
                    <use component="商品カード">
                        <set name="名前" value="商品{n}" />
                    </use>
                </for>
            </grid>
        </main>
        <!-- 同じ dialog を、文言を変えて使い回します -->
        <use component="確認">
            <set name="操作" value="削除" />
            <set name="質問" value="選んだ商品を削除しますか？" />
        </use>
        <use component="確認">
            <set name="操作" value="公開" />
            <set name="質問" value="選んだ商品を公開しますか？" />
        </use>
    </screen>
</project>
```

### 年間カレンダー

短いコードで、同じ形を12か月分並べる書き方。

```xml
<project version="1" name="年間カレンダー">
    <vars>
        <!-- ここを変えると、12か月すべてが変わります -->
        <var name="年" value="2027" description="表示する年" />
    </vars>

    <component name="月" previewWidth="250">
        <param name="月" default="1" />
        <box title="{月}月" titleAlign="center" titlePosition="inside" padding="8">
            <calendar month="%年%/{月}" cellHeight="35" />
        </box>
    </component>

    <screen name="年間カレンダー" width="800" height="auto" padding="16" gap="16">
        <heading>%年%年</heading>
        <grid columns="3" gap="12">
            <for count="12" counter="n">
                <use component="月">
                    <set name="月" value="{n}" />
                </use>
            </for>
        </grid>
    </screen>
</project>
```
