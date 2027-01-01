import type { Diagnostic, Screen, WfNode } from "./model";
import { createProjectParser, splitProject } from "./project";
import type { EntrySource } from "./project";
import { ALL_ELEMENTS, PART_NAMES } from "./spec";
import type { AttrSpec, PROJECT_SPECS, STRUCTURE_SPECS } from "./spec";

/*
 * ヘルプの「書き方」と補完に出す説明文と記述例。
 * 使える値や書ける場所は spec.ts から作り、ここには書かない。
 * 値は、そのとおりに書くものだけを `auto` のようなコードにし、自分で決めるものは言葉で書いて例を添える。
 * 文中の `<tabs>` のような要素名は、その要素の説明へのリンクになる。
 */

export type ElementName =
  | WfNode["type"]
  | keyof typeof STRUCTURE_SPECS
  | keyof typeof PROJECT_SPECS;

export interface AttrDoc {
  summary: string;
  /** 省略したときの動作 */
  omitted: string;
}

export interface Example {
  xml: string;
  /** 一緒に使う共通部品のコード。あれば、xml には画面のコードを書く */
  component?: string;
  /** 表示に使う画面の大きさ（px）。`<screen>` か `<project>` から書いた例では使わない */
  width?: number;
  height?: number;
  /** 表示する dialog の番号（書いた順、0から）。省略時は最初のもの */
  dialog?: number;
}

interface Doc {
  summary: string;
  /** 検索用の別名 */
  keywords: readonly string[];
  notes?: readonly string[];
  examples: readonly Example[];
}

export interface ElementDoc extends Doc {
  attrs?: Record<string, AttrDoc>;
}

export interface TopicDoc extends Doc {
  title: string;
  /** 表の見出し。省略すると「書き方」と「意味」 */
  columns?: readonly [string, string];
  /** 書き方と意味。書き方は、そのとおりに書く部分をコードで示す */
  rows: readonly (readonly [string, string])[];
}

/** 複数の要素で同じ意味の属性。要素側に説明があれば、そちらを優先する */
export const SHARED_ATTRS: Record<string, AttrDoc> = {
  width: { summary: "幅", omitted: "内容に合わせる。縦並びの中では横いっぱい" },
  height: { summary: "高さ", omitted: "内容に合わせる。横並びの中では並びの高さに揃える" },
  margin: { summary: "外側の余白", omitted: "0" },
  gap: { summary: "中の部品どうしの間隔", omitted: "0" },
  padding: { summary: "内側の余白", omitted: "0" },
  align: { summary: "並びと直交する方向の揃え", omitted: "`stretch`（いっぱいに広げる）" },
  justify: { summary: "並び方向の揃え。`between` は両端に寄せて等間隔", omitted: "`start`" },
  text: { summary: "表示する文字。要素の中に書く代わりに使う", omitted: "要素の中の文字を使う" },
  label: { summary: "欄の上に出す文字", omitted: "表示しない" },
  placeholder: { summary: "未入力のときの薄い文字", omitted: "表示しない" },
  value: { summary: "入力済みの文字。`placeholder` より優先", omitted: "未入力" },
  checked: { summary: "選択中にするか", omitted: "`false`（選択なし）" },
  disabled: { summary: "押せない、入力できない状態にするか。薄く表示する", omitted: "`false`（普通の状態）" },
};

const OWN_TEXT_ALIGN: AttrDoc = {
  summary: "文字を寄せる向き。折り返した行も寄せる",
  omitted: "`start`（左）。表のセルの中では、セルの向きに従う",
};
const FIELD_WIDTH: AttrDoc = {
  summary: "幅",
  omitted: "縦並びの中では横いっぱい。それ以外では200px",
};

const BAR_ALIGN: AttrDoc = {
  summary: "上下方向の揃え",
  omitted: "`center`（上下中央に揃える）",
};

export const ELEMENT_DOCS: Record<ElementName, ElementDoc> = {
  row: {
    summary: "横並び",
    keywords: ["横", "行", "配置", "レイアウト"],
    notes: ["中の部品を左から順に並べます。右端に寄せるには `justify` か `<spacer>` を使います。"],
    examples: [
      {
        xml: `<row gap="8" justify="between" align="center">
    <heading level="2">ユーザー一覧</heading>
    <button variant="primary">追加</button>
</row>`,
      },
    ],
  },
  column: {
    summary: "縦並び",
    keywords: ["縦", "列", "カラム", "配置", "レイアウト", "枠なし", "div"],
    notes: [
      "`<row>` の中に置くと、左右に分かれた画面を作れます。",
      "枠のない領域としても使えます（HTML の `div` に近いもの）。",
    ],
    examples: [
      {
        xml: `<row gap="16">
    <column width="100" gap="8">
        <link>ホーム</link>
        <link>設定</link>
    </column>
    <column width="fill" gap="8">
        <heading level="2">ホーム</heading>
        <text>ようこそ</text>
    </column>
</row>`,
      },
    ],
  },
  grid: {
    summary: "内容の違うものを、同じ幅の列に並べる格子",
    keywords: ["格子", "グリッド", "カード", "タイル", "折り返し", "並べる", "列", "レスポンシブ", "配置", "レイアウト"],
    attrs: {
      columns: { summary: "列の数。100まで", omitted: "警告し、1列で描く" },
      gap: { summary: "列と段の両方の間隔", omitted: "0" },
    },
    notes: [
      "左上から右へ並べ、`columns` の数で次の段に移ります。最後の段の余りは空けます。",
      "列は、どれも同じ幅です。変えたいときは `<row>` を使います。中の部品は列の幅いっぱいに広がるため、`width` は要りません。`<button>` と `<badge>` は文字の幅のままなので、広げるなら `width=\"fill\"` を書きます。",
      "段の高さは、その段で一番高い部品に合わせます。部品の高さをそろえるには、`height=\"fill\"` と書きます。",
      "同じ形を決まった数だけ並べるには、中に `<for>` を `count` で書きます。段と列の数が決まっているなら、`<grid>` を使わず、`<for>` の `columns` と `rows` で並べます。",
      "共通部品の中で、`columns` を `<param>` で受け取ると、同じ中身を、画面の幅に合わせた列の数で並べられます。",
    ],
    examples: [
      {
        xml: `<grid columns="2" gap="8">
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
</grid>`,
      },
    ],
  },
  header: {
    summary: "画面や領域の上部。横並び",
    keywords: ["ヘッダー", "ヘッダ", "上部", "配置", "レイアウト"],
    attrs: { align: BAR_ALIGN },
    notes: [
      "上下中央に揃うほかは、`<row>` と同じです。書いた順に並ぶため、上部に置くには先頭に書きます。",
      "枠や区切り線は付きません。線を引くには `<divider>` を置きます。",
    ],
    examples: [
      {
        xml: `<header padding="8" justify="between">
    <heading level="2">サンプルアプリ</heading>
    <button>ログアウト</button>
</header>
<divider />`,
      },
    ],
  },
  footer: {
    summary: "画面や領域の下部。横並び",
    keywords: ["フッター", "フッタ", "下部", "配置", "レイアウト"],
    attrs: { align: BAR_ALIGN },
    notes: [
      "上下中央に揃うほかは、`<row>` と同じです。画面の下端に付けるには、前に `<main>` を置きます。",
      "枠や区切り線は付きません。線を引くには `<divider>` を置きます。",
      "`<dialog>` のボタン欄にも使えます。",
    ],
    examples: [
      {
        xml: `<divider />
<footer padding="8" justify="center">
    <text>フッター</text>
</footer>`,
      },
    ],
  },
  main: {
    summary: "主な内容の領域。残りを埋める。縦並び",
    keywords: ["メイン", "本体", "中央", "配置", "レイアウト"],
    attrs: {
      width: { summary: "幅", omitted: "`fill`。横並びの中では、残りの幅を埋める" },
      height: { summary: "高さ", omitted: "`fill`。縦並びの中では、残りの高さを埋める" },
    },
    notes: [
      "大きさを省略すると残りの領域を埋めるほかは、`<column>` と同じです。",
      "`<header>` と `<footer>` の間に置くと、`<footer>` が下端に付きます。",
      "`<row>` の中でメニューと並べると、残りの幅を埋めます。",
    ],
    examples: [
      {
        height: 260,
        xml: `<header padding="8" justify="between">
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
</footer>`,
      },
      {
        xml: `<row gap="16">
    <menu width="100" selected="ホーム">
        <item>ホーム</item>
        <item>設定</item>
    </menu>
    <main gap="8">
        <heading level="2">ホーム</heading>
        <text>ようこそ</text>
    </main>
</row>`,
      },
    ],
  },
  sidebar: {
    summary: "左右に置くメニューなどの領域。縦並び",
    keywords: ["サイドバー", "サイドメニュー", "左", "右", "ナビゲーション", "配置", "レイアウト"],
    attrs: { width: { summary: "幅", omitted: "200px" } },
    notes: [
      "幅を省略すると200pxになるほかは、`<column>` と同じです。",
      "`<row>` の中で `<main>` と並べます。右に置くには、`<main>` の後に書きます。",
      "枠や区切り線は付きません。線を引くには `<divider>` を置きます。",
    ],
    examples: [
      {
        width: 560,
        height: 240,
        xml: `<row height="fill">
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
</row>`,
      },
    ],
  },
  box: {
    summary: "枠付きの領域",
    keywords: ["枠", "カード", "パネル", "グループ", "グループボックス", "GroupBox", "fieldset", "折りたたみ", "開閉", "アコーディオン"],
    attrs: {
      title: { summary: "枠の上部に付ける見出し", omitted: "見出しなし" },
      titlePosition: {
        summary: "`title` を枠の内側に帯で付けるか、上の枠線に重ねるか。`title` があるときだけ使える",
        omitted: "`inside`（内側の帯）",
      },
      titleAlign: { summary: "`title` の位置。`title` があるときだけ使える", omitted: "`start`（左）" },
      open: {
        summary: "折りたためる形で描き、開いているかを決める。`title` があるときだけ使える",
        omitted: "折りたためない普通の枠",
      },
    },
    notes: [
      "中の部品は縦に並びます。横に並べるには、中に `<row>` を置きます。",
      "`titlePosition=\"border\"` は、WPF などの GroupBox や HTML の fieldset の形です。`open` とは一緒に使えません。",
      "`open=\"true\"` は見出しに「▾」を付け、`open=\"false\"` は「▸」を付けて中身を隠します。閉じている間は `height` を使いません。",
    ],
    examples: [
      {
        xml: `<box title="詳細" padding="16" gap="8">
    <text>名前：山田</text>
    <text>所属：開発部</text>
</box>`,
      },
      {
        xml: `<box title="出力設定" titlePosition="border" padding="8">
    <row gap="8">
        <button width="100">画像</button>
        <button width="100">文書</button>
    </row>
</box>`,
      },
      {
        xml: `<column gap="8">
    <box title="基本設定" open="true" padding="16">
        <input label="名前" />
    </box>
    <box title="詳細設定" open="false" padding="16">
        <input label="識別子" />
    </box>
</column>`,
      },
    ],
  },
  spacer: {
    summary: "余白",
    keywords: ["空白", "間隔", "スペース", "寄せる"],
    attrs: {
      width: { summary: "幅", omitted: "横並びの中では、残りの幅をすべて埋める" },
      height: { summary: "高さ", omitted: "縦並びの中では、残りの高さをすべて埋める" },
    },
    notes: [
      "大きさを1つも書かないと、並び方向の残りをすべて埋めます。残りがなければ広がりません。",
      "部品どうしの間隔を揃えるだけなら、親の `gap` を使います。",
    ],
    examples: [
      {
        xml: `<row gap="8">
    <button>戻る</button>
    <spacer />
    <button>下書き</button>
    <button variant="primary">送信</button>
</row>`,
      },
    ],
  },
  divider: {
    summary: "区切り線",
    keywords: ["線", "罫線", "仕切り"],
    attrs: {
      width: { summary: "幅。横並びの中では線の太さ", omitted: "縦並びの中では横いっぱい、横並びの中では太さ1px" },
      height: { summary: "高さ。縦並びの中では線の太さ", omitted: "縦並びの中では太さ1px、横並びの中では並びの高さいっぱい" },
    },
    notes: ["縦並びの中では横線、横並びの中では縦線になります。"],
    examples: [
      {
        xml: `<column gap="8">
    <text>上</text>
    <divider />
    <row gap="8">
        <text>左</text>
        <divider />
        <text>右</text>
    </row>
</column>`,
      },
    ],
  },
  heading: {
    summary: "見出し",
    keywords: ["タイトル", "題名"],
    attrs: {
      level: { summary: "見出しの大きさ。`1` が最も大きい", omitted: "`1`" },
      textAlign: OWN_TEXT_ALIGN,
    },
    examples: [
      {
        xml: `<heading>画面の題名</heading>
<heading level="2">大きな区切り</heading>
<heading level="3">小さな区切り</heading>`,
      },
    ],
  },
  text: {
    summary: "本文",
    keywords: ["文字", "文章", "テキスト", "段落", "補足", "注釈", "説明", "更新日時", "中央寄せ", "空の状態"],
    attrs: {
      variant: { summary: "`note` で、小さく薄い補足の文字にする", omitted: "`default`（普通の文字）" },
      textAlign: OWN_TEXT_ALIGN,
    },
    notes: [
      "幅に収まらない文字は折り返します。決まった所で改行するには、`<br />` と書きます。",
      "入力の決まりや更新日時などの添え書きは、`variant=\"note\"` と書きます。1つの文の一部だけを薄くすることはできません。`<row>` に `<text>` を並べます。",
      "`textAlign` は、文字より幅が広いときと、折り返したときに効きます。横並びの中では幅が文字に合うため、寄せるには `width` も書きます。",
    ],
    examples: [
      { xml: `<text>登録した内容は、あとから変更できます。</text>` },
      {
        xml: `<column gap="4">
    <input label="パスワード" />
    <text variant="note">8文字以上で入力してください</text>
</column>`,
      },
      {
        xml: `<column gap="8">
    <heading level="3" textAlign="center">検索結果はありません</heading>
    <text textAlign="center">条件に合う本が見つかりませんでした。言葉を短くするか、絞り込みを外してもう一度お試しください。</text>
    <row justify="center"><button>条件を消す</button></row>
</column>`,
      },
    ],
  },
  br: {
    summary: "文字の中の改行",
    keywords: ["改行", "複数行", "2行", "折り返し"],
    notes: [
      "文字の中に `<br />` と書きます。HTML のような `<br>` は、閉じていないため誤りになります。",
      "`text`・`label`・`title` などの属性の中には書けません。`<textarea>` の `value` では、`&#10;` と書きます。",
      "続けて書くと、間に空の行ができます。文字の先頭と末尾では無視します。",
      "`<button>` の文字は自動では折り返しません。行を分けるには `<br />` を書きます。",
      "`selected` で項目を選ぶときは、`<br />` を空白1つとして書きます。`<item>` に `name` を付けると、短く書けます。`<select>` の欄では改行せず、空白1つで表示します。",
      "部品の間を空けるには、`gap` か `<spacer>` を使います。",
    ],
    examples: [
      {
        xml: `<row gap="12">
    <button width="140" height="64">伝票入力<br />（F2）</button>
    <button width="140" height="64" variant="primary">売上の集計<br />（F3）</button>
</row>`,
      },
      {
        xml: `<table>
    <tr><th>品名</th><th width="90" textAlign="end">単価<br />（税込）</th></tr>
    <tr><td>りんご</td><td>132</td></tr>
</table>`,
      },
      {
        xml: `<text textAlign="center">検索結果はありません。<br />条件を変えてお試しください。</text>`,
      },
    ],
  },
  link: {
    summary: "リンク",
    keywords: ["下線", "URL", "アンカー"],
    notes: ["見た目だけです。押しても移動しません。"],
    examples: [{ xml: `<link>パスワードを忘れた場合</link>` }],
  },
  input: {
    summary: "1行の入力欄",
    keywords: ["入力", "テキストボックス", "フォーム", "パスワード", "日付", "数値", "金額", "検索", "必須", "エラー", "無効", "入力できない"],
    attrs: {
      textAlign: {
        summary: "欄の中の文字を寄せる向き。`value` と `placeholder` に効く",
        omitted: "`start`（左）",
      },
      width: FIELD_WIDTH,
    },
    notes: [
      "種類を選ぶ属性はありません。パスワードや日付などは、`value` に見せたい文字を書きます。",
      "入力できない欄は、`disabled=\"true\"` と書きます。`<textarea>`・`<select>`・`<checkbox>`・`<radio>`・`<switch>`・`<slider>`・`<button>` にも使えます。",
      "数値は、`textAlign=\"end\"` で右に寄せられます。単位は、横に `<text>` を並べて書きます。",
    ],
    examples: [
      {
        xml: `<column gap="12">
    <input label="入力前" placeholder="例：山田太郎" />
    <input label="入力済み" value="山田太郎" />
    <input label="パスワード" value="●●●●●●●●" />
    <input label="日付" value="2026/04/01" />
    <input label="電話番号（必須）" />
    <input label="利用者番号（変更できません）" value="1024" disabled="true" />
</column>`,
      },
      {
        xml: `<row gap="8" align="end">
    <input label="金額" value="12,000" textAlign="end" width="120" />
    <text margin="0 0 6 0">円</text>
</row>`,
      },
      {
        xml: `<column gap="16">
    <row gap="8">
        <input placeholder="名前で検索" width="fill" />
        <button>検索</button>
    </row>
    <column gap="4">
        <input label="メールアドレス" value="yamada@" />
        <text>※ 正しい形式で入力してください</text>
    </column>
</column>`,
      },
    ],
  },
  textarea: {
    summary: "複数行の入力欄",
    keywords: ["入力", "テキストエリア", "フォーム", "備考", "改行", "複数行"],
    attrs: {
      width: FIELD_WIDTH,
      height: { summary: "高さ。`label` を含む", omitted: "3行分ほど。横並びの中では並びの高さに揃える" },
    },
    notes: [
      "`value` と `placeholder` の中で改行するには、`&#10;` と書きます。コードの中で直接改行しても、空白として扱います。",
      "`&#10;` のすぐ後に書いた半角スペースは、行頭の字下げとして残ります。ほかの所では、連続する空白を1つにまとめます。",
      "行が増えて収まらなければ、欄が下に伸びます。",
    ],
    examples: [
      { xml: `<textarea label="備考" placeholder="自由に入力" height="120" />` },
      { xml: `<textarea label="備考" value="1行目&#10;2行目" />` },
      { xml: `<textarea label="SQL" value="SELECT&#10;    id,&#10;    name&#10;FROM users;" />` },
    ],
  },
  select: {
    summary: "選択欄",
    keywords: ["選択", "プルダウン", "ドロップダウン", "セレクトボックス", "フォーム"],
    attrs: {
      selected: { summary: "選択中にする項目の名前", omitted: "最初の項目を選択中にする" },
      textAlign: { summary: "欄の中の文字を寄せる向き。「▼」は右端のまま", omitted: "`start`（左）" },
      width: FIELD_WIDTH,
    },
    notes: ["項目は `<item>` で書きます。選択中の項目だけを表示し、候補の一覧は開きません。"],
    examples: [
      {
        xml: `<select label="権限" selected="一般">
    <item>管理者</item>
    <item>一般</item>
</select>`,
      },
      {
        xml: `<row gap="8">
    <input label="単価" value="1,200" textAlign="end" width="120" />
    <select label="数量" selected="10" textAlign="end" width="120">
        <item>1</item>
        <item>10</item>
    </select>
</row>`,
      },
    ],
  },
  checkbox: {
    summary: "チェックボックス",
    keywords: ["チェック", "選択", "フォーム"],
    notes: ["文字は省けます。表のセルなどに、四角だけを置けます。"],
    examples: [
      {
        xml: `<checkbox checked="true">通知を受け取る</checkbox>
<checkbox>利用規約に同意する</checkbox>`,
      },
    ],
  },
  radio: {
    summary: "単一選択のボタン",
    keywords: ["ラジオボタン", "選択", "フォーム"],
    notes: ["1つずつ独立して扱います。複数を選択中にしても警告しません。"],
    examples: [
      {
        xml: `<row gap="16">
    <radio checked="true">メール</radio>
    <radio>電話</radio>
</row>`,
      },
    ],
  },
  switch: {
    summary: "オンとオフの切り替え",
    keywords: ["スイッチ", "トグル", "設定", "フォーム"],
    attrs: { checked: { summary: "オンにするか", omitted: "`false`（オフ）" } },
    examples: [
      {
        xml: `<switch checked="true">自動で更新する</switch>
<switch>通知音を鳴らす</switch>`,
      },
    ],
  },
  slider: {
    summary: "つまみで値を選ぶ欄",
    keywords: ["スライダー", "つまみ", "縦置き", "音量", "範囲", "フォーム"],
    attrs: {
      direction: { summary: "置く向き。`row` は横、`column` は縦", omitted: "`row`（横）" },
      min: { summary: "左端の値。縦置きでは下端の値。`max` より小さくする", omitted: "0" },
      max: { summary: "右端の値。縦置きでは上端の値", omitted: "100" },
      value: { summary: "選んでいる値。`min` から `max` の間で書く", omitted: "`min` と `max` の真ん中" },
      width: {
        summary: "幅",
        omitted: "縦並びの中では横いっぱい。それ以外では200px。縦置きでは内容に合わせる",
      },
      height: {
        summary: "高さ。`label` を含む",
        omitted: "内容に合わせる。縦置きでは線の部分が120px。横並びの中では並びの高さに揃える",
      },
    },
    notes: ["`min`・`max`・`value` は、つまみの位置を決めるためのものです。画面には表示しないため、見せるときは `<text>` を並べます。"],
    examples: [
      {
        xml: `<slider label="音量" value="70" />
<row gap="8" align="center">
    <text>16℃</text>
    <slider min="16" max="30" value="22" width="fill" />
    <text>30℃</text>
</row>`,
      },
      {
        xml: `<row gap="16">
    <slider direction="column" label="低音" value="70" />
    <slider direction="column" label="高音" value="40" />
</row>`,
      },
    ],
  },
  button: {
    summary: "ボタン",
    keywords: ["押す", "操作", "送信", "無効", "押せない"],
    attrs: {
      variant: { summary: "`primary` で主要なボタンにする", omitted: "`default`（枠線のみ）" },
      width: { summary: "幅", omitted: "文字の幅に合わせる" },
      height: { summary: "高さ", omitted: "文字の高さに合わせる" },
    },
    notes: ["横いっぱいに広げるには `width=\"fill\"` と書きます。"],
    examples: [
      {
        xml: `<row gap="8">
    <button variant="primary">保存</button>
    <button>キャンセル</button>
</row>
<button width="fill">横いっぱい</button>`,
      },
      {
        xml: `<row gap="8">
    <button variant="primary" disabled="true">登録</button>
    <button disabled="true">削除</button>
</row>`,
      },
    ],
  },
  badge: {
    summary: "状態や件数を示す小さなラベル",
    keywords: ["バッジ", "ラベル", "タグ", "状態", "ステータス", "件数"],
    attrs: {
      variant: { summary: "`primary` で濃い背景にする", omitted: "`default`（枠線のみ）" },
      width: { summary: "幅", omitted: "文字の幅に合わせる" },
      height: { summary: "高さ", omitted: "文字の高さに合わせる" },
    },
    notes: ["縦並びの中でも、横いっぱいには広がりません。`<row>` で囲む必要はありません。"],
    examples: [
      {
        xml: `<row gap="8" align="center">
    <text>お知らせ</text>
    <badge variant="primary">3</badge>
    <badge>公開中</badge>
</row>`,
      },
    ],
  },
  progress: {
    summary: "進み具合を示す横棒",
    keywords: ["進捗", "プログレスバー", "達成率", "割合", "パーセント", "完了", "使用量", "容量"],
    attrs: {
      label: { summary: "棒の上に出す文字", omitted: "表示しない" },
      value: { summary: "進んだ量。0から `max` の間で書く", omitted: "0" },
      max: { summary: "全体の量。0より大きくする", omitted: "100" },
      width: { summary: "幅", omitted: "縦並びの中では横いっぱい。それ以外では200px" },
      height: { summary: "高さ。`label` を含む", omitted: "棒の部分が12px" },
    },
    notes: ["割合や件数は表示しません。見せるときは `<text>` を並べます。"],
    examples: [
      {
        xml: `<progress label="達成率" value="40" />
<row gap="8" align="center">
    <progress value="2" max="5" width="fill" />
    <text>2 / 5件</text>
</row>`,
      },
    ],
  },
  image: {
    summary: "画像の仮枠",
    keywords: ["画像", "写真", "イラスト", "アイコン", "図"],
    attrs: {
      width: { summary: "幅", omitted: "縦並びの中では横いっぱい。それ以外では160px" },
      height: { summary: "高さ", omitted: "120px。横並びの中では、並びが120pxより高ければその高さに揃える" },
    },
    notes: ["×印の枠に説明文を重ねます。実際の画像は表示できません。"],
    examples: [{ xml: `<image width="200" height="120">商品写真</image>` }],
  },
  list: {
    summary: "箇条書き",
    keywords: ["リスト", "一覧", "項目", "番号", "番号付き", "手順", "入れ子", "ネスト"],
    attrs: {
      marker: { summary: "項目の前に付ける印。`bullet` は「•」、`number` は番号", omitted: "`bullet`（「•」）" },
    },
    notes: [
      "項目は `<item>` で書きます。",
      "`<item>` の中に `<list>` を書くと、入れ子になります。内側では `width`・`height`・`margin` を使えません。",
      "`marker` は段ごとに決めます。番号は、段ごとに1から数えます。",
    ],
    examples: [
      {
        xml: `<list>
    <item>項目1</item>
    <item>項目2</item>
</list>`,
      },
      {
        xml: `<list marker="number">
    <item>申し込む
        <list>
            <item>名前を入力する</item>
            <item>送信する</item>
        </list>
    </item>
    <item>確認メールを開く</item>
</list>`,
      },
    ],
  },
  table: {
    summary: "表",
    keywords: ["テーブル", "一覧", "グリッド"],
    notes: ["行は `<tr>`、見出しのセルは `<th>`、通常のセルは `<td>` で書きます。", "数値の列は、一番上の行の `<th>` に `textAlign=\"end\"` を書くと、列全体を右に寄せられます。", "セルの中身は、上下中央に揃います。上に揃えるには、その行のすべてのセルの中身を、同じ `height` の `<column>` で囲みます。`height` は、一番高い中身に合わせます。", "列の幅をそろえるには、一番上の行のすべてのセルに、同じ `width` を書きます。省くと、列の幅は中身の長さで変わります。", "すべての列に `width` を書き、合計が表の幅と違うときは、ほぼ同じ比率のまま、広がるか縮みます。列に収まらない文字は折り返します。"],
    examples: [
      {
        xml: `<table>
    <tr><th>名前</th><th width="80">操作</th></tr>
    <tr><td>山田</td><td><link>編集</link></td></tr>
    <tr><td>佐藤</td><td><link>編集</link></td></tr>
</table>`,
      },
    ],
  },
  menu: {
    summary: "メニュー",
    keywords: ["ナビゲーション", "ナビ", "サイドバー", "項目", "入れ子", "ネスト", "開閉"],
    attrs: {
      direction: { summary: "並べる向き。`column` は縦、`row` は横", omitted: "`column`（縦）" },
      selected: { summary: "選択中にする項目の名前。直下の項目だけを指す", omitted: "選択なし" },
    },
    notes: [
      "項目は `<item>` で書きます。",
      "`<item>` の中に `<menu>` を書くと、入れ子になります。内側では `width`・`height`・`margin` を使えません。",
      "内側を閉じた形で描くには、`<item>` に `open=\"false\"` を付けます。",
      "横に並べる `<menu>` は、入れ子にできません。",
    ],
    examples: [
      {
        xml: `<menu selected="ユーザー">
    <item>ホーム</item>
    <item>ユーザー</item>
</menu>
<menu direction="row" selected="ホーム">
    <item>ホーム</item>
    <item>設定</item>
</menu>`,
      },
      {
        xml: `<menu>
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
</menu>`,
      },
    ],
  },
  tabs: {
    summary: "タブ",
    keywords: ["タブ", "切り替え", "TabControl", "セグメント", "プロパティ"],
    attrs: {
      variant: {
        summary: "形。`box` は中身の枠とつながる形、`pill` は選択中を塗りつぶす形",
        omitted: "`default`（選択中に下線を引く形）",
      },
      selected: { summary: "選択中にする項目の名前", omitted: "最初の項目を選択中にする" },
    },
    notes: [
      "中身も書くときは `<tabItem>`、見出しだけなら `<item>` で書きます。1つの `<tabs>` の中で混ぜません。",
      "`<tabItem>` では、選択中のタブの中身だけを表示します。プレビューで見出しを押すと、ほかのタブも見られます。コードの `selected` は変わりません。",
      "`<item>` では、選択中のタブの中身を、`<tabs>` の下に普通の部品として書きます。`variant=\"box\"` で枠とつなげるには、`<tabItem>` を使います。",
      "Windows アプリのタブは `variant=\"box\"`、「日・週・月」のような切り替えは `variant=\"pill\"` が向いています。",
    ],
    examples: [
      {
        xml: `<tabs variant="box" selected="詳細">
    <tabItem title="全般" padding="16" gap="12">
        <input label="名前" value="営業部" />
    </tabItem>
    <tabItem title="詳細" padding="16" gap="12">
        <checkbox checked="true">通知を受け取る</checkbox>
        <checkbox>一覧に表示する</checkbox>
    </tabItem>
</tabs>`,
      },
      {
        xml: `<row align="center">
    <heading level="3">予定</heading>
    <spacer />
    <tabs variant="pill" selected="月">
        <item>日</item>
        <item>週</item>
        <item>月</item>
    </tabs>
</row>`,
      },
      {
        xml: `<tabs selected="履歴">
    <item>基本情報</item>
    <item>履歴</item>
</tabs>
<text>履歴の内容</text>`,
      },
    ],
  },
  calendar: {
    summary: "月のカレンダー",
    keywords: ["カレンダー", "日付", "月", "予定表", "勤怠", "シフト", "日付の選択"],
    attrs: {
      month: { summary: "表示する年と月。`2027/04` とも書ける", omitted: "警告し、曜日だけを描く" },
      selected: { summary: "丸で強調する日。選んだ日か、今日", omitted: "強調しない" },
      weekStart: { summary: "週の始まり", omitted: "`sunday`（日曜）" },
      weekday: { summary: "曜日の行の形。`long` は「日曜日」、`none` は行を描かない", omitted: "`short`（「日」）" },
      cellHeight: {
        summary: "マスの高さ。`fill` は、カレンダーの `height` を週の数で等分する",
        omitted: "枠線のない、日付だけの小さなカレンダーにする",
      },
    },
    notes: [
      "日付の並びは、自動で決まります。中身のある日だけを `<day>` で書きます。",
      "予定を見せるカレンダーには `cellHeight` を書きます。日付を選ぶだけなら省きます。",
      "画面いっぱいに広げるには、`height=\"fill\"` と `cellHeight=\"fill\"` を書きます。",
      "「2027年4月」のような見出しや、前後の月へのボタンは描きません。上に普通の部品で書きます。",
      "ほかの月の日は、空きマスにします。",
    ],
    examples: [
      {
        xml: `<row align="center" gap="8">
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
</calendar>`,
      },
      {
        xml: `<calendar month="2027-04" selected="14" weekStart="monday" width="280">
    <day date="21"><text variant="note">●</text></day>
</calendar>`,
      },
    ],
  },
  timetable: {
    summary: "時刻で並べる予定表",
    keywords: ["時間割", "予定表", "スケジュール", "週", "1日", "予約", "会議室", "タイムテーブル", "時間軸"],
    attrs: {
      date: { summary: "最初の列の日。`2027/04/12` とも書ける", omitted: "列を `<lane>` で書く" },
      days: { summary: "日付の列の数", omitted: "7" },
      weekday: { summary: "見出しの曜日の形。`long` は「12（月曜日）」、`none` は「12」", omitted: "`short`（「12（月）」）" },
      start: { summary: "表示する最初の時刻", omitted: "`9:00`" },
      end: { summary: "表示する最後の時刻", omitted: "`18:00`" },
      hourHeight: { summary: "1時間の高さ。`auto` は、予定の文字がすべて収まるまで、表全体を高くする", omitted: "48" },
      lineStep: { summary: "1時間の線の間に引く点線の間隔（分）。30分や15分の枠を見せる画面で使う", omitted: "点線を引かない" },
    },
    notes: [
      "日付の列は、`date` と `days` で作ります。見出しは自動で並びます。予定のある日だけを `<day>` で書きます。",
      "会議室や担当者ごとの列は、`date` を書かずに `<lane>` で並べます。",
      "予定は `<event>` に時刻を書きます。位置と高さは、自動で決まります。",
      "時刻のない `<event>` は、終日の予定として上の欄に置きます。",
      "時間が重なる予定は、横に並べます。",
      "高さは、時間の範囲と `hourHeight` で決まります。`height=\"fill\"` を書いても、予定表は伸びません。",
      "短い予定に何行も書くと、`hourHeight=\"auto\"` では表がとても高くなります。画面に収めたいときは、数値で書くか、文字を減らします。",
      "「1限」「2限」のような学校の時間割は、`<table>` で書きます。",
    ],
    examples: [
      {
        xml: `<timetable date="2027-04-12" days="3" start="9:00" end="13:00">
    <day date="12">
        <event>出張</event>
        <event start="9:00" end="10:00">朝会</event>
    </day>
    <day date="14">
        <event start="10:00" end="11:30" variant="primary">設計の相談</event>
        <event start="11:00" end="12:30">来客</event>
    </day>
</timetable>`,
      },
      {
        xml: `<timetable start="9:00" end="12:00">
    <lane title="会議室A">
        <event start="9:00" end="10:30">営業部</event>
    </lane>
    <lane title="会議室B" />
</timetable>`,
      },
    ],
  },
  dialog: {
    summary: "画面の中央か端に重ねる領域",
    keywords: ["ダイアログ", "モーダル", "ポップアップ", "確認画面", "ドロワー", "スライドオーバー", "引き出し"],
    attrs: {
      name: {
        summary: "プレビューで選ぶときの名前。画面には表示しない",
        omitted: "`title` を使う。それもなければ「ダイアログ1」のような番号",
      },
      exportName: { summary: "画像のファイル名に、`name` の代わりに使う名前", omitted: "プレビューで選ぶときの名前を使う" },
      title: { summary: "上部に付ける見出し", omitted: "見出しなし" },
      titleAlign: { summary: "`title` の位置。`title` があるときだけ使える", omitted: "`start`（左）" },
      position: {
        summary: "置く場所。`left`・`right`・`top`・`bottom` は、画面の端に付ける",
        omitted: "`center`（中央）",
      },
      width: {
        summary: "幅。画面の幅を超える分は縮める。`top`・`bottom` では使えない",
        omitted: "`center` は480px、`left`・`right` は320px",
      },
      height: { summary: "高さ。`left`・`right` では使えない", omitted: "内容に合わせる" },
    },
    notes: [
      "`<screen>` か `<dialog>` の直下にだけ書けます。背景の画面は、薄暗く覆います。",
      "並べて書くと、プレビューの見出しの選択欄で、表示するものを切り替えられます。",
      "直下で補完を開くと、「はい／いいえ」などのボタンを選んで挿入できます。",
      "`<dialog>` の直下に書くと、外側の `<dialog>` の上に重ねて表示します。",
      "`left`・`right` は画面の高さいっぱい、`top`・`bottom` は画面の幅いっぱいに広がります。",
      "中の部品は縦に並びます。場所は `position` で決めるため、`margin` は使えません。場所は、画面が下に伸びていても、本来の高さの範囲で決めます。",
    ],
    examples: [
      {
        width: 400,
        height: 220,
        xml: `<text>背景の画面</text>
<dialog title="削除の確認" width="280" padding="16" gap="16">
    <text>このユーザーを削除しますか？</text>
    <row gap="8" justify="end">
        <button>キャンセル</button>
        <button variant="primary">削除</button>
    </row>
</dialog>`,
      },
      {
        width: 400,
        height: 220,
        dialog: 1,
        xml: `<dialog name="編集" title="編集" width="320" padding="16">
    <input label="名前" />
    <dialog name="破棄の確認" width="240" padding="16">
        <text>変更を破棄しますか？</text>
    </dialog>
</dialog>`,
      },
      {
        width: 400,
        height: 220,
        xml: `<text>背景の画面</text>
<dialog title="絞り込み" position="right" width="180" padding="16" gap="16">
    <checkbox>在庫あり</checkbox>
    <button variant="primary">適用</button>
</dialog>`,
      },
    ],
  },
  screen: {
    summary: "1つの画面。最上位に書く",
    keywords: ["画面", "ページ", "スクリーン", "サイズ", "スマートフォン", "ウィンドウ", "ブラウザ", "枠", "タイトルバー", "クライアント領域"],
    attrs: {
      version: { summary: "ファイル形式の版", omitted: "`1`" },
      name: { summary: "画面の名前。ファイル名にも使う", omitted: "名前なし" },
      folder: { summary: "一覧で入れるフォルダーの名前。`.wfproj` の中で使う", omitted: "フォルダーに入れない" },
      exportName: { summary: "ファイル名に、`name` の代わりに使う名前", omitted: "`name` を使う" },
      device: {
        summary: "定型の画面サイズ。`phone` は390×844、`tablet` は820×1180、`desktop` は1280×800",
        omitted: "`desktop`",
      },
      width: { summary: "画面の幅。`device` より優先。枠は含まない", omitted: "`device` の幅" },
      height: {
        summary: "画面の高さ。`device` より優先。`auto` は中身に合わせる。枠は含まない",
        omitted: "`device` の高さ。`minHeight` か `maxHeight` があれば `auto`",
      },
      minHeight: {
        summary: "高さの下限。画面の高さを中身に合わせ、少なくてもこの高さを確保する。数値の `height` とは一緒に使えない",
        omitted: "100。`maxHeight` のほうが小さければ、その値",
      },
      maxHeight: {
        summary: "高さの上限。画面の高さを中身に合わせ、超えたらプレビューに赤い破線を出す。数値の `height` とは一緒に使えない",
        omitted: "上限なし",
      },
      frame: {
        summary: "画面の外側に付ける枠。`window` はウィンドウ、`browser` はブラウザ",
        omitted: "`none`（枠なし）",
      },
      title: { summary: "枠の題名か、タブに出す文字。`frame` で枠を付けたときだけ使える", omitted: "`name` を使う" },
      url: { summary: "アドレス欄に出す文字。`frame=\"browser\"` でだけ使える", omitted: "空" },
    },
    notes: [
      "中の部品は縦に並びます。",
      "中身が高さを超えると、画面を下に伸ばして全体を表示します。プレビューには、本来の高さに破線を出します。",
      "大きさは、枠の内側（クライアント領域）のものです。`frame` の枠はその外側に付くため、付け外ししても中の配置は変わりません。画像には枠も含まれ、その分だけ大きくなります。",
      "`exportName` を書くと、書き出すファイル名だけを変えられます。例えば `exportName=\"user-list\"` なら `user-list.png` になり、`<dialog>` を重ねた画像は `user-list_edit.png` のように、それぞれの名前をつなぎます。",
      "`height=\"auto\"` では余りの高さがないため、直下の `height=\"fill\"` や、大きさを書かない `<spacer>` は縦に広がりません。`minHeight` を書くと、その高さまで広がります。",
      "`maxHeight` は、CSS の `max-height` と違い、超えた分を切りません。画面を伸ばして、全体を表示します。",
    ],
    examples: [
      {
        xml: `<screen version="1" name="ログイン" width="320" height="200" padding="16" gap="16">
    <heading>ログイン</heading>
    <input label="メールアドレス" />
    <button variant="primary">次へ</button>
</screen>`,
      },
      {
        xml: `<screen version="1" name="お知らせ" width="320" height="auto" padding="16">
    <text>高さは中身に合わせる</text>
</screen>`,
      },
      {
        xml: `<screen version="1" name="完了" width="320" minHeight="160" padding="16">
    <text>中身が少なくても、160の高さを確保する</text>
    <spacer />
    <button variant="primary">閉じる</button>
</screen>`,
      },
      {
        xml: `<screen version="1" name="設定" width="320" height="100" padding="16" frame="window">
    <switch checked="true">自動で更新する</switch>
</screen>`,
      },
      {
        xml: `<screen version="1" name="ユーザー一覧" width="320" height="100" padding="16" frame="browser" url="https://example.com/users">
    <heading level="2">ユーザー一覧</heading>
</screen>`,
      },
    ],
  },
  item: {
    summary: "項目",
    keywords: ["選択肢", "リスト", "メニュー", "タブ"],
    attrs: {
      name: { summary: "`selected` で指定するときの名前", omitted: "表示する文字が名前になる" },
      open: {
        summary: "内側の `<menu>` を開いた形で描くか。内側に `<menu>` がある項目だけで使える",
        omitted: "`true`（開いた形）",
      },
    },
    notes: [
      "表示する文字が長いときや、同じ文字の項目があるときは、`name` を付けると選びやすくなります。",
      "`<list>` の項目には `<list>` を、`<menu>` の項目には `<menu>` を1つ書けます。`<tabs>` と `<select>` の項目には、文字と `<br />` だけを書けます。",
    ],
    examples: [
      {
        xml: `<tabs selected="history">
    <item name="basic">基本情報</item>
    <item name="history" text="変更履歴（過去1年分）" />
</tabs>`,
      },
    ],
  },
  day: {
    summary: "カレンダーと時間割の、1日の中身",
    keywords: ["カレンダー", "日付", "予定", "マス"],
    attrs: {
      date: { summary: "日。月は `<calendar>` か `<timetable>` に書く", omitted: "`<timetable>` では `dateOffset` を使う。どちらもなければ警告し、表示しない" },
      dateOffset: { summary: "最初の列を0として数えた位置。`<timetable>` でだけ使える", omitted: "`date` を使う" },
    },
    notes: [
      "`<calendar>` か、`date` のある `<timetable>` の中に、中身のある日だけを書きます。",
      "予定は `<event>` で書きます。`<calendar>` では、勤怠の時刻や印など、ほかの部品も書けます。書いた順に縦に並びます。",
      "`<timetable>` で決まった日の予定を書くなら `date`、毎週同じ形の予定なら `dateOffset` が向いています。`dateOffset` なら、`<timetable>` の `date` を変えても中身がずれません。",
      "同じ日を2回書くと、警告し、最初のものを使います。",
    ],
    examples: [
      {
        xml: `<calendar month="2027-04" cellHeight="60">
    <day date="1"><text>9:00〜18:00</text></day>
    <day date="2">
        <event>面談</event>
    </day>
</calendar>`,
      },
    ],
  },
  lane: {
    summary: "時間割の、日付ではない1列",
    keywords: ["時間割", "列", "日", "会議室", "担当者"],
    attrs: { title: { summary: "列の見出し。会議室、担当者など", omitted: "空にする。どの列にもなければ、見出しの行を描かない" } },
    notes: [
      "`<timetable>` の中に、列の数だけ書きます。中には `<event>` だけを書けます。",
      "日付の列には `<day>` を使います。見出しと曜日を書かずに済みます。",
    ],
    examples: [
      {
        xml: `<timetable start="9:00" end="12:00">
    <lane title="会議室A">
        <event start="9:00" end="10:30">営業部</event>
    </lane>
    <lane title="会議室B" />
</timetable>`,
      },
    ],
  },
  event: {
    summary: "カレンダーと時間割の予定",
    keywords: ["予定", "カレンダー", "時間割", "イベント", "スケジュール"],
    attrs: {
      start: { summary: "始まる時刻。`<timetable>` でだけ使う", omitted: "終わる時刻も省略すると、終日の予定になる" },
      end: { summary: "終わる時刻。`<timetable>` でだけ使う", omitted: "`start` も省略すると、終日の予定になる" },
      endOffset: { summary: "`end` の代わりに、`start` からの長さを書く。`1:30` なら1時間30分", omitted: "`end` を使う" },
      to: { summary: "続く予定の、終わりの日。その日も含む。`<day>` の予定でだけ使う", omitted: "1日の予定になる" },
      toOffset: { summary: "`to` の代わりに、`<day>` の日から何日後まで続くか。`2` なら3日間", omitted: "1日の予定になる" },
      variant: { summary: "`primary` で濃い背景にする", omitted: "`default`（薄い背景）" },
    },
    notes: [
      "`<calendar>` の中と、終日の予定では、1行に収まらない文字を「…」で省きます。",
      "時刻を書いた予定では、文字を折り返します。高さは時刻で決まり、収まらない文字は切れます。切らないようにするには、`<timetable>` の `hourHeight` を大きくするか、`auto` にします。",
      "何日も続く予定は、始まりの日の `<day>` に1回だけ書き、`to` か `toOffset` で終わりの日を決めます。続く日の上に、1本の帯で描きます。",
      "帯は日付のすぐ下に置き、ほかの予定はその下に並べます。週の変わり目では切って、次の週に続けます。",
      "`<timetable>` で時刻と一緒に書くと、次の日からの列に続けて描きます。夜勤は `start=\"22:00\" end=\"6:00\" toOffset=\"1\"` です。表示する時間を、`<timetable>` の `start` と `end` で広げておきます。",
      "ふだんは `end` を使います。`endOffset` は、共通部品で始まりの時刻を値として受け取り、長さを変えたくないときに使います。24:00を過ぎれば、次の日に続きます。",
      "月末や最後の列より先に続く予定は、`toOffset` で書きます。見えている所までを描きます。",
    ],
    examples: [
      {
        xml: `<timetable start="9:00" end="12:00">
    <lane title="山田">
        <event>出張</event>
        <event start="9:00" end="10:00">朝会</event>
        <event start="10:00" end="11:30" variant="primary">設計の相談<br />会議室A</event>
    </lane>
</timetable>`,
      },
      {
        xml: `<calendar month="2027-04" cellHeight="80">
    <day date="12"><event to="14" variant="primary">出張</event></day>
    <day date="13"><event>週次会議</event></day>
    <day date="22"><event toOffset="5">研修</event></day>
</calendar>`,
      },
      {
        xml: `<timetable date="2027-04-12" days="3" start="0:00" end="24:00" hourHeight="24">
    <day date="12"><event start="22:00" end="6:00" toOffset="1">夜勤</event></day>
    <day date="13"><event start="13:00" endOffset="1:30">面談</event></day>
</timetable>`,
      },
    ],
  },
  tabItem: {
    summary: "中身のあるタブ",
    keywords: ["タブ", "切り替え", "TabItem"],
    attrs: {
      title: { summary: "タブの見出し。必ず書く", omitted: "見出しが空になり、警告する" },
      name: { summary: "`selected` で指定するときの名前", omitted: "`title` が名前になる" },
    },
    notes: [
      "`<tabs>` の中に書きます。中の部品は縦に並びます。",
      "見出しと中身の間は `padding` で空けます。",
      "中身は省けます。`<tabItem title=\"履歴\" />` と書いたタブを選択中にすると、見出しだけを表示します。`height` を書いた `variant=\"box\"` では、空の枠も表示します。",
      "表示していないタブの中身も、誤りがあれば知らせます。",
    ],
    examples: [
      {
        xml: `<tabs>
    <tabItem title="基本情報" padding="16 0" gap="12">
        <input label="氏名" value="山田太郎" />
        <input label="部署" value="開発部" />
    </tabItem>
    <tabItem title="履歴" />
</tabs>`,
      },
    ],
  },
  tr: {
    summary: "表の行",
    keywords: ["表", "テーブル", "行"],
    examples: [
      {
        xml: `<table>
    <tr><th>名前</th><th>所属</th></tr>
    <tr><td>山田</td><td>開発部</td></tr>
</table>`,
      },
    ],
  },
  th: {
    summary: "表の見出しのセル",
    keywords: ["表", "テーブル", "セル", "列幅"],
    attrs: {
      width: { summary: "列の幅。セルの左右の余白も含む", omitted: "内容から自動で決まる" },
      textAlign: {
        summary: "中身を寄せる向き。一番上の行に書くと、その列の下のセルにも効く",
        omitted: "`start`（左）",
      },
    },
    notes: ["文字も部品も置けます。複数あれば、8px の間隔で横に並びます。"],
    examples: [
      {
        xml: `<table>
    <tr><th width="80">番号</th><th>名前</th></tr>
    <tr><td>1</td><td>山田</td></tr>
</table>`,
      },
      {
        xml: `<table>
    <tr><th>品名</th><th width="100" textAlign="end">金額</th></tr>
    <tr><td>りんご</td><td>120</td></tr>
    <tr><td>みかん</td><td>1,200</td></tr>
</table>`,
      },
    ],
  },
  td: {
    summary: "表のセル",
    keywords: ["表", "テーブル", "セル", "列幅"],
    attrs: {
      width: { summary: "列の幅。セルの左右の余白も含む", omitted: "内容から自動で決まる" },
      textAlign: {
        summary: "中身を寄せる向き",
        omitted: "一番上の行の `<th>` と同じ。そこにもなければ `start`（左）",
      },
    },
    notes: [
      "文字も部品も置けます。複数あれば、8px の間隔で横に並びます。",
      "入力欄などに `width=\"fill\"` を書くと、セルの幅いっぱいに広がります。",
    ],
    examples: [
      {
        xml: `<table>
    <tr><th>名前</th><th>操作</th></tr>
    <tr><td>山田</td><td><button>編集</button><button>削除</button></td></tr>
</table>`,
      },
    ],
  },
  project: {
    summary: "複数の画面をまとめる。.wfproj の最上位に書く",
    keywords: ["プロジェクト", "複数画面", "まとめる", "フォルダー", "分類"],
    attrs: {
      version: { summary: "ファイル形式の版", omitted: "`1`" },
      name: { summary: "プロジェクトの名前。ファイル名にも使う", omitted: "名前なし" },
      exportName: { summary: "ファイル名に、`name` の代わりに使う名前", omitted: "`name` を使う" },
    },
    notes: [
      "`<screen>` と `<component>` は、どの順番で書いても構いません。",
      "多くの画面に出るアプリ名などは、`<vars>` で1か所にまとめられます。",
      "画面や共通部品が多いときは、それぞれに `folder` を書くと、一覧で同じ名前のフォルダーにまとまります。表示や `<use>` の呼び出しは変わりません。",
      "フォルダーは、中の画面や共通部品が最初に出てくる順に並びます。書く順で決まるため、名前に `01` のような番号を付ける必要はありません。",
      "フォルダーは1段だけです。画面と共通部品は別々に分かれ、フォルダーが違っても、画面どうし、共通部品どうしで同じ名前は使えません。",
      "普段はツールが書くため、コード欄には表示しません。コード欄には、一覧で選んだ画面、共通部品、全体の値のどれか1つだけを表示します。",
      "全体のコードは、一覧のプロジェクト名の「…」から表示できます。",
      "別のエディタで書くときや、誤りのある `.wfproj` を直すときに使います。",
    ],
    examples: [
      {
        xml: `<project version="1" name="サンプルアプリ">
    <screen name="ログイン" width="320" height="120" padding="16" gap="16">
        <heading>ログイン</heading>
        <button variant="primary">次へ</button>
    </screen>

    <screen name="ホーム" width="320" height="120" padding="16">
        <text>ようこそ</text>
    </screen>
</project>`,
      },
      {
        xml: `<project version="1" name="フォルダー分けの例">
    <component name="検索欄" folder="汎用">
        <input placeholder="検索" />
    </component>

    <screen name="一覧" folder="PC" width="320" height="120" padding="16">
        <use component="検索欄" />
    </screen>

    <screen name="一覧（スマホ）" folder="スマホ" width="200" height="120" padding="16">
        <use component="検索欄" />
    </screen>
</project>`,
      },
    ],
  },
  vars: {
    summary: "プロジェクト全体で使える値をまとめる",
    keywords: ["全体の値", "変数", "環境変数", "定数", "グローバル", "アプリ名"],
    notes: [
      "アプリ名、ログイン中の人の名前、サイトのアドレスのように、多くの所に出る同じ文字を、1か所で変えられます。",
      "使う所には `%名前%` と書きます。`%サイト%/users` のように、前後に文字を付けられます。",
      "文字と、ほとんどの属性に使えます。`<screen>` の `url` や `title`、`<param>` の `default`、`<set>` の `value` にも使えます。",
      "`name`・`folder`・`exportName` と、`<use>` の `component` のように、固定で書くものには使えません。",
      "宣言した名前と一致したときだけ置き換えます。「50%→80%」などの `%` は、そのまま表示します。",
      "名前に見える `%名前%` が宣言になければ、そのまま表示して警告します。`<vars>` のないプロジェクトでは、`%` は普通の文字です。",
      "一覧のプロジェクト名の「…」にある「全体の値を追加」で加えられます。一覧の「全体の値」を選ぶと、コード欄で編集できます。",
      "1つのプロジェクトに1つだけ書きます。`<vars>` を使ったファイルは、バージョン1.5.0以前では開けません。",
    ],
    examples: [
      {
        xml: `<project version="1" name="会員サイト">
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
</project>`,
      },
    ],
  },
  var: {
    summary: "プロジェクト全体で使える値の1つ",
    keywords: ["全体の値", "変数", "環境変数", "定数"],
    attrs: {
      name: {
        summary: "値の名前。使う所に `%名前%` のように書く。文字、数字、`_` が使え、数字では始められない",
        omitted: "省略できない。警告し、使わない",
      },
      value: { summary: "入れる値", omitted: "省略できない。空にするには `value=\"\"` と書く" },
      description: {
        summary: "値の簡単な説明。補完と、「全体の値」の表に出す。画面には表示しない",
        omitted: "説明なし",
      },
    },
    notes: [
      "値の中に書いた `%名前%` と `{名前}` は、置き換えません。",
      "値が空の属性は、書かなかったのと同じになります。",
      "共通部品を呼び出すたびに変える値には、`<param>` を使います。",
      "`E3` のような16進2桁の名前は使えません。アドレスの中の `%E3%81` と見分けるためです。",
    ],
    examples: [
      {
        xml: `<project version="1" name="メモアプリ">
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
</project>`,
      },
    ],
  },
  component: {
    summary: "共通部品。複数の画面で使い回す部品をまとめる",
    keywords: ["共通部品", "コンポーネント", "使い回し", "再利用", "テンプレート"],
    attrs: {
      name: {
        summary: "共通部品の名前。`<use>` で呼び出すときに使う",
        omitted: "名前なし。呼び出せないため警告する",
      },
      folder: { summary: "一覧で入れるフォルダーの名前", omitted: "フォルダーに入れない" },
      exportName: { summary: "画像のファイル名に、`name` の代わりに使う名前", omitted: "`name` を使う" },
      previewWidth: {
        summary: "共通部品だけを表示するときの幅。`<use>` で置いたときの幅は変わらない",
        omitted: "使っている最初の画面の幅。使う画面がなければ1280px",
      },
      previewHeight: {
        summary: "共通部品だけを表示するときの高さ。`<use>` で置いたときの高さは変わらない",
        omitted: "`auto`（中身に合わせる）",
      },
    },
    notes: [
      "`.wfproj` で使えます。一覧の「共通部品」の「＋」で追加できます。",
      "中の部品は縦に並びます。別の共通部品も呼び出せますが、互いに呼び出し合うとエラーになります。",
      "`<dialog>` を入れると、同じダイアログを複数の画面で使い回せます。1つの共通部品に、`<dialog>` とほかの部品は混ぜられません。",
      "置いたときの大きさは、`<use>` の `width` と `height` で決めます。`previewWidth` と `previewHeight` は、共通部品を選んでいるときのプレビューと、その画像の書き出しだけに使います。",
      "一覧で名前を変えると、呼び出している `<use>` も書き換わります。",
      "文字や値だけが違う部品は、`<param>` を使うと1つにまとめられます。",
    ],
    examples: [
      {
        component: `<component name="上部" previewWidth="320" padding="8" gap="8">
    <heading level="2">サンプルアプリ</heading>
    <divider />
</component>`,
        xml: `<screen name="ホーム" width="320" height="120">
    <use component="上部" />
    <text margin="8">ようこそ</text>
</screen>`,
      },
      {
        component: `<component name="削除の確認">
    <dialog title="削除の確認" width="240" padding="16">
        <text>削除しますか？</text>
    </dialog>
</component>`,
        xml: `<screen name="ユーザー一覧" width="400" height="200" padding="16">
    <text>背景の画面</text>
    <use component="削除の確認" />
</screen>`,
      },
    ],
  },
  use: {
    summary: "共通部品を呼び出して置く",
    keywords: ["共通部品", "コンポーネント", "呼び出し", "使い回し", "再利用"],
    attrs: {
      component: {
        summary: "呼び出す `<component>` の名前",
        omitted: "省略できない。エラーになり、何も表示しない",
      },
      selected: {
        summary: "共通部品の中の `<menu>` か `<tabs>` で、選択中にする項目の名前",
        omitted: "共通部品に書いたとおり",
      },
    },
    notes: [
      "`.wfproj` で使えます。`component` の値は、補完で共通部品の名前から選べます。",
      "中身を入れた `<column>` と同じように並びます。",
      "`<dialog>` を入れた共通部品は、`<screen>` か `<dialog>` の直下にだけ置けます。`width`・`height`・`margin` は使えません。",
      "共通のメニューは、`selected` で画面ごとに選択中の項目を変えられます。入れ子の内側の項目も指定でき、閉じた親は開いて描きます。中で呼び出した、別の共通部品のメニューにも届きます。",
      "`selected` の項目は、`<menu>` と `<tabs>` の両方から探します。同じ名前の項目が複数あると警告し、最初のものを選択中にします。両方を変えるときは、片方を `<param>` で渡します。",
      "中に `height=\"fill\"` の部品があっても、`<use>` にも `height=\"fill\"` を書かないと、残りいっぱいには広がりません。",
      "共通部品の中の `<menu>` や `<tabs>` にも `selected` が書いてあれば、`<use>` を優先します。どれも選ばない画面があるときは、`<menu>` や `<tabs>` には書かずにおきます。",
      "中の文字や値を変えるには、`<set>` で値を渡します。",
      "共通部品に `<slot>` があれば、中に部品を書いて差し込めます。画面の外枠は、`height=\"fill\"` を付けて置きます。`selected` は、差し込んだ部品には効きません。",
    ],
    examples: [
      {
        component: `<component name="利用者" padding="8" gap="8">
    <image width="64" height="48">写真</image>
    <text>名前</text>
</component>`,
        xml: `<screen name="一覧" width="400" height="160" padding="16">
    <row gap="16">
        <use component="利用者" width="1fr" />
        <use component="利用者" width="1fr" />
    </row>
</screen>`,
      },
      {
        component: `<component name="メニュー" padding="8">
    <menu>
        <item>商品一覧</item>
        <item>設定</item>
    </menu>
</component>`,
        xml: `<screen name="設定" width="400" height="160">
    <row height="fill">
        <use component="メニュー" selected="設定" width="120" />
        <divider />
        <main padding="16">
            <heading>設定</heading>
        </main>
    </row>
</screen>`,
      },
    ],
  },
  for: {
    summary: "同じ形のくり返し",
    keywords: ["くり返し", "繰り返し", "ループ", "格子", "グリッド", "番号", "連番", "カウンター", "repeat", "loop", "grid"],
    attrs: {
      count: {
        summary: "くり返す回数。中身をその回数だけ書いたのと同じで、並ぶ向きは親に従う。間隔も、`gap` を省略すれば親に従う",
        omitted: "`columns` と `rows` を使う。どれもなければ警告し、1回だけ描く",
      },
      columns: {
        summary: "格子で並べるときの列数。`rows` と一緒に書く。`count` とは一緒に使えない",
        omitted: "`count` で並べる。`rows` だけを書いたときは警告し、1列にする",
      },
      rows: {
        summary: "格子で並べるときの段数。`columns` と一緒に書く",
        omitted: "`count` で並べる。`columns` だけを書いたときは警告し、1段にする",
      },
      lastColumns: {
        summary: "格子の、最後の段に並べる数。`columns` までの数を書く。右側の余りは空け、列の幅は変えない",
        omitted: "最後の段も、すべて埋める",
      },
      gap: {
        summary: "並べた部品どうしの間隔。格子では、列と段の両方の間隔",
        omitted: "`count` では、親の `gap` に従う。格子では0",
      },
      counter: {
        summary: '通し番号の名前。`counter="n"` と書くと、中の `{n}` が番号になる',
        omitted: "通し番号を使わない",
      },
      start: { summary: "`counter` の最初の番号", omitted: "1" },
      rowCounter: {
        summary: "格子の段の番号の名前。常に1から数える",
        omitted: "段の番号を使わない",
      },
      columnCounter: {
        summary: "格子の列の番号の名前。常に1から数える",
        omitted: "列の番号を使わない",
      },
    },
    notes: [
      "`count` は数で、`columns` と `rows` は格子で並べます。どちらか一方だけを書きます。",
      "総数が決まっているものを格子に並べるには、`<grid>` の中で `count` を使います。段数や、最後の段の余りを計算せずに済みます。",
      "`count` に `gap` を書いても、前後の部品との間隔は、親の `gap` のままです。",
      "`count` の `gap` は、`gap` のある要素の直下で使えます。項目、行、セルの中と、`<grid>` の直下では使えません。",
      "格子の列は、どれも同じ幅です。中の部品は列の幅いっぱいに広がるため、`width` は要りません。`<button>` と `<badge>` は文字の幅のままなので、広げるなら `width=\"fill\"` を書きます。",
      "格子にできるのは、部品を並べられる所だけです。`<list>`・`<menu>`・`<tabs>`・`<select>`・`<table>`・`<tr>`・`<calendar>`・`<timetable>`・`<lane>` の中では `count` を使います。",
      "番号は、文字と属性の値に使えます。計算はできません。",
      "入れ子にすると、外側の番号を内側でも使えます。共通部品には、`<set>` の `value` に書いて渡します。",
      "回ごとに違う内容にしたいときは、`<for>` を使わず、値を渡せる共通部品を並べます。格子にするには `<grid>` を使います。",
      "くり返しは、1画面で合計1000回までです。格子で空けたマスも数えます。",
    ],
    examples: [
      {
        xml: `<for columns="3" rows="2" lastColumns="2" gap="8" counter="n">
    <box title="商品{n}" padding="8">
        <text>説明</text>
    </box>
</for>`,
      },
      {
        xml: `<table>
    <tr><th>番号</th><th>名前</th></tr>
    <for count="3" counter="n" start="101">
        <tr><td>{n}</td><td>利用者{n}</td></tr>
    </for>
</table>`,
      },
      {
        xml: `<column gap="24">
    <heading level="2">お知らせ</heading>
    <for count="3" counter="n" gap="8">
        <text>お知らせ{n}</text>
    </for>
</column>`,
      },
    ],
  },
  slot: {
    summary: "共通部品の中の、画面ごとに中身を変えられる場所（差し込み口）",
    keywords: ["差し込み口", "差し込み", "外枠", "レイアウト", "テンプレート", "スロット", "中身", "共通部品"],
    attrs: {
      name: { summary: "差し込み口の名前。2つ以上置くときに、`<content>` で渡す先を選ぶ", omitted: "`<use>` に直接書いた部品が入る" },
    },
    notes: [
      "`<component>` の中で、部品を並べられる所に書きます。`<for>` の中と、`<list>` や `<table>` などの直下には書けません。",
      "`<calendar>` と `<timetable>` の直下にも書けます。そこに差し込めるのは、部品ではなく、`<day>` か `<lane>` です。",
      "差し込んだ部品は、そこに直接書いたのと同じように並びます。幅や高さの `fill` も、そのまま使えます。",
      "外枠は2段に重ねられます。共通部品の中で別の外枠を `<use>` で呼び出し、その中に `<slot />` を書きます。",
      "中に部品を書いておくと、何も渡されなかったときに、代わりに表示します。書かなければ、何も表示しません。",
      "共通部品だけを表示しているときは、空の差し込み口の場所を、点線の枠で示します。`<calendar>` と `<timetable>` の直下では、枠を出しません。",
      "文字や値だけを変えるには、`<param>` を使います。",
    ],
    examples: [
      {
        component: `<component name="外枠">
    <header padding="8 16"><text>商品管理</text></header>
    <divider />
    <main padding="16" gap="8">
        <slot />
    </main>
    <slot name="下"><footer padding="8 16"><text>© 2027</text></footer></slot>
</component>`,
        xml: `<screen name="一覧" width="400" height="240">
    <use component="外枠" height="fill">
        <heading>商品一覧</heading>
        <text>120件</text>
    </use>
</screen>`,
      },
      {
        component: `<component name="月の予定">
    <param name="月" default="1" />
    <box title="2027年{月}月" titleAlign="center" padding="8">
        <calendar month="2027/{月}" cellHeight="48">
            <slot />
        </calendar>
    </box>
</component>`,
        xml: `<screen name="予定" width="480" height="auto" padding="8">
    <use component="月の予定">
        <set name="月" value="4" />
        <day date="5"><event>会議</event></day>
        <day date="20"><event to="23">出張</event></day>
    </use>
</screen>`,
      },
    ],
  },
  content: {
    summary: "名前の付いた差し込み口に渡す中身",
    keywords: ["差し込み口", "差し込み", "中身", "渡す", "スロット"],
    attrs: {
      name: { summary: "渡す先の `<slot>` の名前", omitted: "省略できない。警告し、渡さない" },
    },
    notes: [
      "`<use>` の直下に書きます。名前のない `<slot>` に渡す部品は、`<content>` で囲まず、`<use>` に直接書きます。",
      "差し込み口が `<calendar>` か `<timetable>` の直下にあれば、`<day>` か `<lane>` を書きます。共通部品に同じ日があると警告し、コードで先にあるほうを使います。",
      "中の `{名前}` は、`<content>` を書いた側の値や番号になります。共通部品の `<param>` は使えません。",
      "`<dialog>` は渡せません。`<screen>` の直下に書きます。",
      "中を空にすると、`<slot>` に書いた代わりの中身も表示しません。",
    ],
    examples: [
      {
        component: `<component name="二列">
    <row height="fill">
        <sidebar width="120" padding="12" gap="8">
            <text>メニュー</text>
            <slot name="左側" />
        </sidebar>
        <divider />
        <main padding="12" gap="8"><slot /></main>
    </row>
</component>`,
        xml: `<screen name="予約" width="400" height="160">
    <use component="二列" height="fill">
        <content name="左側">
            <checkbox checked="true">会議室A</checkbox>
        </content>
        <heading>予約</heading>
        <text>今日は3件です。</text>
    </use>
</screen>`,
      },
    ],
  },
  param: {
    summary: "共通部品に渡せる値の宣言",
    keywords: ["値", "変数", "引数", "パラメーター", "パラメータ", "プロパティ"],
    attrs: {
      name: {
        summary: "値の名前。使う所に `{名前}` のように書く。空白と `{`・`}` は使えない",
        omitted: "省略できない。警告し、使わない",
      },
      default: {
        summary: "渡さなかったときの値。共通部品だけを表示するときにも使う",
        omitted: "必ず渡す値になる。渡さないと警告し、`{名前}` のまま表示する",
      },
      description: {
        summary: "値の簡単な説明。`<set>` の `name` の補完に出す。画面には表示しない",
        omitted: "説明なし",
      },
    },
    notes: [
      "文字と、属性の値に使えます。`商品{番号}` のように、前後に文字を付けられます。",
      "`<component>` 自身では、`gap`・`padding`・`align`・`justify` に使えます。`<use>` の `component` には使えません。",
      "値が空の属性は、書かなかったのと同じになります。`variant` などに「指定なし」を渡すときは、空にするか `default` と書きます。",
      "`<param>` にない `{名前}` は、そのまま表示して警告します。`<param>` のない共通部品と `<screen>` では、`{ }` は普通の文字です。ただし、番号を宣言した `<for>` の中では警告します。",
      "中で別の共通部品を呼び出すときは、`<set>` で渡し直します。自動では伝わりません。",
      "どこでも同じ値は、`<vars>` にまとめると、渡さずに `%名前%` で使えます。",
    ],
    examples: [
      {
        component: `<component name="カード" previewWidth="200">
    <param name="名前" default="買い物" />
    <param name="状態" default="進行中" />
    <param name="種類" default="" description="完了なら primary" />
    <box padding="8" gap="8">
        <text>{名前}のリスト</text>
        <badge variant="{種類}">{状態}</badge>
    </box>
</component>`,
        xml: `<screen name="一覧" width="400" height="120" padding="16">
    <row gap="16">
        <use component="カード" width="fill" />
        <use component="カード" width="fill">
            <set name="名前" value="旅行" />
            <set name="状態" value="完了" />
            <set name="種類" value="primary" />
        </use>
    </row>
</screen>`,
      },
    ],
  },
  set: {
    summary: "共通部品に値を渡す",
    keywords: ["値", "変数", "引数", "渡す", "差し替え"],
    attrs: {
      name: {
        summary: "渡す先の `<param>` の名前",
        omitted: "省略できない。警告し、渡さない",
      },
      value: {
        summary: "渡す値。空の値も渡せる",
        omitted: "省略できない。警告し、渡さない",
      },
    },
    notes: [
      "`name` の値は、補完で、呼び出している共通部品の `<param>` から選べます。",
      "渡さなかった値は、`<param>` の `default` になります。",
      "渡した値のせいで中の属性が誤りになると、`<use>` の場所に警告が出ます。",
      "文言だけが違うダイアログも、1つの共通部品にまとめられます。",
    ],
    examples: [
      {
        component: `<component name="確認">
    <param name="見出し" default="確認" />
    <param name="質問" />
    <param name="ボタン" default="OK" />
    <dialog title="{見出し}" width="240" padding="16" gap="16">
        <text>{質問}</text>
        <row justify="end">
            <button variant="primary">{ボタン}</button>
        </row>
    </dialog>
</component>`,
        xml: `<screen name="商品" width="400" height="200" padding="16">
    <text>背景の画面</text>
    <use component="確認">
        <set name="見出し" value="商品の削除" />
        <set name="質問" value="削除しますか？" />
        <set name="ボタン" value="削除する" />
    </use>
</screen>`,
      },
    ],
  },
};

export const TOPIC_DOCS = {
  size: {
    title: "サイズ",
    summary: "`width` と `height` の書き方",
    keywords: ["幅", "高さ", "大きさ", "比率", "割合"],
    rows: [
      ["数値（例: `200`）", "固定の大きさ（px）"],
      ["`auto`", "内容に合わせる。`<main>` 以外では、省略したときと同じ"],
      ["`fill`", "残りをすべて使う。`1fr` と同じ"],
      ["比率（例: `2fr`）", "残りを比率で分ける。`1fr` と `2fr` なら1対2"],
    ],
    notes: [
      "縦並びの中の部品は、幅を省略すると横いっぱいに広がります。親の `align` が `stretch` 以外なら、内容に合わせた幅になります。",
      "`height=\"fill\"` は、親の高さに余りがあるときに広がります。",
      "`height` に数値を書いても、中身が収まらなければ下に伸びます。プレビューには、指定した高さに破線を出します。幅は伸びません。",
      "`margin` は、`width` と `height` に含みません。",
    ],
    examples: [
      {
        xml: `<row gap="8">
    <box width="80" padding="8"><text>80</text></box>
    <box width="2fr" padding="8"><text>2fr</text></box>
    <box width="1fr" padding="8"><text>1fr</text></box>
</row>`,
      },
    ],
  },
  spacing: {
    title: "余白",
    summary: "`gap`・`padding`・`margin` の使い分け",
    keywords: ["間隔", "スペース", "パディング", "マージン"],
    rows: [
      ["数値を1つ（例: `8`）", "上下左右すべて。例ではすべて8px"],
      ["数値を2つ（例: `8 16`）", "上下、左右の順。例では上下8px、左右16px"],
      ["数値を4つ（例: `8 16 24 16`）", "上、右、下、左の順。例では上8px、右16px、下24px、左16px"],
    ],
    notes: [
      "表の書き方は `padding` と `margin` のものです。順番は CSS と同じです。`gap` には数値を1つだけ書きます。",
      "普段の間隔は親の `gap` で揃え、一部の部品だけ離したいときに `margin` を使います。",
      "`gap` と `margin` は足し合わせます。負の値と `auto` は使えません。",
    ],
    examples: [
      {
        xml: `<box padding="8 24" gap="8">
    <text>1行目</text>
    <text>gap だけ離れる</text>
    <text margin="16 0 0 0">gap と margin の分だけ離れる</text>
</box>`,
      },
    ],
  },
  overflow: {
    title: "はみ出し",
    summary: "中身が `width` や `height` に収まらないとき",
    keywords: ["はみ出す", "はみ出る", "伸びる", "超える", "収まらない", "破線", "点線", "オーバーフロー", "overflow"],
    columns: ["場合", "動作"],
    rows: [
      [
        "画面の `height` を超えた",
        "画面が下に伸びる。プレビューには、本来の高さに破線と数値が出る。右上のサイズは「指定 300、+40」のように、本来の高さと超えた分を示す",
      ],
      [
        "画面の `maxHeight` を超えた",
        "切れずに下に伸びる。プレビューには、上限の高さに赤い破線と数値が出る。右上のサイズは「上限 300、+40」のように示す",
      ],
      ["画面の `minHeight` を超えた", "高さを中身に合わせているため、破線は出ない"],
      ["部品の `height` を超えた", "部品が下に伸び、続く部品は下にずれる。プレビューには、指定した高さに破線が出る"],
      ["幅を超えた", "伸びずに、はみ出したまま表示する。破線は出ない"],
    ],
    notes: [
      "間違いではないため、エラーや警告にはなりません。破線は、書き出した画像には入りません。",
      "破線をなくすには、`height` を大きくするか、`auto` にします。`maxHeight` の赤い破線は、中身を減らすか、上限を上げるとなくなります。",
      "内側の部品が伸びて外側にも収まらなくなると、外側も伸びます。",
      "下の例では、`height=\"60\"` の `<box>` が中身に合わせて伸びています。破線は、例には出ません。「新規」のサンプル「中身が収まらない画面」で確かめられます。",
    ],
    examples: [
      {
        xml: `<column gap="8">
    <box height="60" padding="8" gap="8">
        <text>1行目</text>
        <text>2行目</text>
        <text>3行目</text>
    </box>
    <text>伸びた分だけ下にずれる</text>
</column>`,
      },
    ],
  },
  text: {
    title: "文字の書き方",
    summary: "要素の中と `text` 属性、記号の書き方",
    keywords: ["記号", "エスケープ", "改行", "空白", "コメント"],
    rows: [
      ["`<button>保存</button>`", "要素の中に書く"],
      ["`<button text=\"保存\" />`", "`text` 属性に書く。表示は同じ"],
      ["`&lt;`", "「<」を表示する"],
      ["`&amp;`", "「&」を表示する"],
      ["`<!-- メモ -->`", "表示しないメモ（コメント）"],
    ],
    notes: [
      "両方に書いた場合は、要素の中の文字を使い、警告します。",
      "前後の空白は除き、途中の改行と連続する空白は1つにまとめます。改行して表示するには `<br />` と書きます。",
      "`<row>` や `<box>` に直接書いた文字は表示されません。`<text>` で囲みます。",
    ],
    examples: [
      {
        xml: `<row gap="8">
    <button>保存</button>
    <button text="保存" />
</row>
<text>A &amp; B &lt; C</text>`,
      },
    ],
  },
  noParts: {
    title: "専用の部品がない画面",
    summary: "グラフ、ガントチャート、箱を線でつなぐ図などの書き方",
    keywords: ["代わり", "代用", "グラフ", "地図", "ガントチャート", "工程表", "スケジュール", "ER図", "画面遷移図", "フローチャート", "線", "矢印", "図"],
    columns: ["描きたいもの", "書き方"],
    rows: [
      ["グラフ、地図", "`<image>` に説明の文字を入れる"],
      ["ガントチャート", "1行を `<row>` にし、`<spacer>` と `<badge>` の幅を比率で書く"],
      ["箱を線でつなぐ図（ER図、画面遷移図など）", "箱を `<box>` にし、間に `<divider>` を置く。矢印は `<text>→</text>` と書く"],
    ],
    notes: [
      "ガントチャートの幅の比率は、どの行も合計を見出しの数に揃えます。下の例は4週なので、合計を4にしています。",
      "箱をつなぐ線は、横と縦だけです。斜めや、途中で折れる線は描けません。まっすぐつなげるように箱を並べます。縦の線は、高さを決めた `<row>` の中に `<divider>` を置きます。",
    ],
    examples: [
      {
        xml: `<column gap="8">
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
</column>`,
      },
      {
        xml: `<column>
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
</column>`,
      },
    ],
  },
} satisfies Record<string, TopicDoc>;

export type TopicId = keyof typeof TOPIC_DOCS;
export const TOPIC_IDS = Object.keys(TOPIC_DOCS) as TopicId[];

/** 一覧での分類と並び順 */
export const GROUPS: readonly { title: string; names: readonly ElementName[] }[] = [
  { title: "配置", names: ["row", "column", "grid", "header", "footer", "main", "sidebar", "box", "spacer", "divider"] },
  { title: "文字", names: ["heading", "text", "link", "br"] },
  { title: "入力", names: ["input", "textarea", "select", "checkbox", "radio", "switch", "slider", "button"] },
  { title: "表示", names: ["image", "badge", "progress", "list", "table", "menu", "tabs", "calendar", "timetable"] },
  { title: "重ね表示", names: ["dialog"] },
  { title: "くり返し", names: ["for"] },
  { title: "画面と項目", names: ["screen", "item", "tabItem", "tr", "th", "td", "day", "lane", "event"] },
  { title: "プロジェクト", names: ["project", "vars", "var", "component", "use", "param", "set", "slot", "content"] },
];
const ELEMENT_NAMES = GROUPS.flatMap((group) => group.names);

export const isElementName = (name: string): name is ElementName =>
  Object.hasOwn(ELEMENT_DOCS, name);

export const findAttrDoc = (element: ElementName, attr: string): AttrDoc | undefined =>
  ELEMENT_DOCS[element].attrs?.[attr] ?? SHARED_ATTRS[attr];

/** 説明文から、コードを示す記号を除く */
export const plainText = (text: string) => text.replace(/`/g, "");

function describeValues(spec: AttrSpec): string {
  switch (spec.kind) {
    case "string":
      return "文字";
    case "number":
      return "数値（px）";
    case "amount":
      return "数値";
    case "signed":
      return "数値（負の数も使える）";
    case "integer":
      return `整数（${spec.min}${spec.max === undefined ? "以上" : `〜${spec.max}`}）`;
    case "screenHeight":
      return "数値（px） / `auto`";
    case "size":
      return "数値（px） / `auto` / `fill` / 比率（例: `2fr`）";
    case "edges":
      return "数値（px）を1つ、2つ、4つ（例: `8 16`）";
    case "month":
      return "年と月（例: `2027-04`）";
    case "fullDate":
      return "年月日（例: `2027-04-12`）";
    case "date":
      return "日（1〜31）";
    case "time":
      return "時刻（例: `9:00`）";
    case "duration":
      return "長さ（例: `1:30`）";
    case "cellHeight":
      return "数値（px） / `fill`";
    case "hourHeight":
      return "整数（1以上） / `auto`";
    case "enum":
      return spec.values.map((value) => `\`${value}\``).join(" / ");
  }
}

const COMMON_ATTRS = ["width", "height", "margin"];

/** 属性の表。多くの部品に共通する属性は後に置く */
export function listAttrs(element: ElementName) {
  const names = Object.keys(ALL_ELEMENTS[element].attrs);
  const own = names.filter((name) => !COMMON_ATTRS.includes(name));
  const common = COMMON_ATTRS.filter((name) => names.includes(name));
  return [...own, ...common].map((name) => ({
    name,
    values: describeValues(ALL_ELEMENTS[element].attrs[name]),
    ...findAttrDoc(element, name)!,
  }));
}

const link = (name: string) => `\`<${name}>\``;

/** 書ける場所 */
export function describeParents(element: ElementName): string {
  const root = element === "screen" || element === "project" ? ["最上位"] : [];
  const parents = ELEMENT_NAMES.filter((name) => ALL_ELEMENTS[name].children.includes(element));
  return [...root, ...parents.map(link)].join("・");
}

/** 中に書けるもの */
export function describeChildren(element: ElementName): string {
  if (element === "for") return "外側の要素に書けるもの（`<dialog>` を除く）";
  const { attrs, children } = ALL_ELEMENTS[element];
  const hasText = Object.hasOwn(attrs, "text") || element === "th" || element === "td";
  const text = hasText ? ["文字"] : [];
  if (children.length === 0) return text[0] ?? "なし";
  const anyPart = PART_NAMES.every((name) => children.includes(name));
  if (!anyPart) return [...text, ...children.map(link)].join("・");
  const rest = children.filter((name) => !(PART_NAMES as string[]).includes(name)).map(link);
  return [...text, "すべての部品", ...rest].join("・");
}

/** 記述例を、単独で表示できる画面の XML にする */
export function toScreenSource({ xml, width = 400, height = 0 }: Example): string {
  if (xml.startsWith("<screen")) return xml;
  return `<screen width="${width}" height="${height}" padding="16" gap="16">${xml}</screen>`;
}

/** 記述例を、画面と共通部品に分ける */
function readExample(example: Example): { entries: EntrySource[] } | { errors: Diagnostic[] } {
  if (example.xml.startsWith("<project")) {
    const result = splitProject(example.xml);
    return "errors" in result ? result : { entries: result.project.entries };
  }
  const entries: EntrySource[] = [{ id: 0, kind: "screen", code: toScreenSource(example) }];
  if (example.component) entries.push({ id: 1, kind: "component", code: example.component });
  return { entries };
}

/** 記述例の表示内容。`<project>` から書いた例では、最初の画面を表示する */
export function renderExample(example: Example): {
  screen: Screen | null;
  diagnostics: Diagnostic[];
} {
  const result = readExample(example);
  if ("errors" in result) return { screen: null, diagnostics: result.errors };
  const { entries } = result;
  const views = createProjectParser()(entries);
  const first = entries.find(({ kind }) => kind === "screen");
  return {
    screen: (first && views.get(first.id)?.screen) ?? null,
    diagnostics: [...views.values()].flatMap((view) => view.diagnostics),
  };
}

export type Entry = { kind: "element"; name: ElementName } | { kind: "topic"; id: TopicId };

export interface SearchHit<T = Entry> {
  entry: T;
  /** 名前が検索語に一致した属性 */
  attrs: string[];
}

/** 大文字と小文字、全角と半角の違いをなくす */
export const fold = (text: string) => text.normalize("NFKC").toLowerCase();

interface IndexItem<T = Entry> {
  entry: T;
  /** 名前と別名。`body` と同じく、fold した文字 */
  names: string[];
  attrs: string[];
  body: string;
}

const docText = (doc: Doc) => [doc.summary, ...(doc.notes ?? [])];

const SEARCH_INDEX: IndexItem[] = [
  ...TOPIC_IDS.map((id): IndexItem => {
    const doc: TopicDoc = TOPIC_DOCS[id];
    return {
      entry: { kind: "topic", id },
      names: [doc.title, ...doc.keywords].map(fold),
      attrs: [],
      body: fold(plainText([...docText(doc), ...doc.rows.flat()].join("\n"))),
    };
  }),
  ...ELEMENT_NAMES.map((name): IndexItem => {
    const doc = ELEMENT_DOCS[name];
    const attrs = listAttrs(name);
    return {
      entry: { kind: "element", name },
      names: [name, doc.summary, ...doc.keywords].map(fold),
      attrs: attrs.map((attr) => attr.name),
      body: fold(
        plainText(
          [...docText(doc), ...attrs.flatMap((attr) => [attr.summary, attr.omitted])].join("\n"),
        ),
      ),
    };
  }),
];

/** すべての語を含む項目を探す。名前、属性名、説明文の順に近いものを先に出す */
export function rankMatches<T>(items: readonly IndexItem<T>[], query: string): SearchHit<T>[] {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  const hits: (SearchHit<T> & { rank: number })[] = [];
  for (const { entry, names, attrs, body } of items) {
    const ranks = terms.map((term) => {
      if (names[0] === term) return 0;
      if (names.some((name) => name.includes(term))) return 1;
      if (attrs.some((attr) => fold(attr).includes(term))) return 2;
      return body.includes(term) ? 3 : Infinity;
    });
    const rank = Math.max(...ranks);
    if (rank === Infinity) continue;
    hits.push({ entry, attrs: attrs.filter((a) => terms.some((t) => fold(a).includes(t))), rank });
  }
  return hits.sort((a, b) => a.rank - b.rank).map(({ entry, attrs }) => ({ entry, attrs }));
}

export const searchReference = (query: string): SearchHit[] => rankMatches(SEARCH_INDEX, query);
