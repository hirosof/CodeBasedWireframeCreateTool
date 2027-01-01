/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import { formatXml } from "./format";
import { parseScreen } from "./parse";
import { ELEMENT_DOCS, TOPIC_DOCS, toScreenSource } from "./reference";

/** 要件定義書のすべてのファイル */
const requirements = Object.values(
  import.meta.glob<string>(["../../../docs/requirements.md", "../../../docs/requirements/*.md"], {
    query: "?raw",
    import: "default",
    eager: true,
  }),
).join("\n");

function format(source: string): string {
  const result = formatXml(source);
  if ("error" in result) throw new Error(result.error.message);
  let text = "";
  let last = 0;
  for (const { from, to, insert } of result.edits) {
    text += source.slice(last, from) + insert;
    last = to;
  }
  return text + source.slice(last);
}

/** 位置を除いた、画面データと指摘 */
const meaning = (source: string) => {
  const { screen, diagnostics } = parseScreen(source);
  const strip = (key: string, value: unknown) => (key === "span" ? undefined : value);
  return [JSON.stringify(screen, strip), diagnostics.map((d) => d.message)];
};

function check(source: string, expected?: string) {
  const formatted = format(source);
  if (expected !== undefined) expect(formatted).toBe(expected);
  expect(meaning(formatted)).toEqual(meaning(source));
  expect(format(formatted)).toBe(formatted);
}

it("字下げ、改行、属性、空要素を整える", () => {
  check(
    `<screen version="1"><row   gap='8'>
<text>氏名</text><divider/>
      <table><tr><th>名前</th>
      <th>操作</th></tr></table></row></screen>`,
    `<screen version="1">
    <row gap="8">
        <text>氏名</text>
        <divider />
        <table>
            <tr><th>名前</th><th>操作</th></tr>
        </table>
    </row>
</screen>`,
  );
});

describe("入れ子の list と menu", () => {
  it("文字を開始タグと同じ行に残し、内側を次の行から字下げする", () => {
    check(
      `<screen><list><item>
  申し込む <list><item>名前</item>
<item text="送信"><list><item>a</item></list></item></list></item></list></screen>`,
      `<screen>
    <list>
        <item>申し込む
            <list>
                <item>名前</item>
                <item text="送信">
                    <list>
                        <item>a</item>
                    </list>
                </item>
            </list>
        </item>
    </list>
</screen>`,
    );
  });

  it.each([
    "<screen><menu><item>a<menu><item>b</item></menu>c</item></menu></screen>",
    "<screen><menu><item>a<!-- メモ --><menu><item>b</item></menu><!-- メモ --></item></menu></screen>",
    "<screen><menu><item><!-- メモ -->a<menu><item>b</item></menu></item></menu></screen>",
    "<screen><list><item>a<text>b</text></item></list></screen>",
    "<screen><table><tr><td><list><item>a<list><item>b</item></list></item></list></td></tr></table></screen>",
    "<screen><list><item>a &amp; b<![CDATA[ <c> ]]><list><item>d</item></list></item></list></screen>",
  ])("表示が変わらない: %s", (source) => check(source));
});

describe("プレビューが変わらず、2回目は何も変わらない", () => {
  const examples = [
    ...[...Object.values(ELEMENT_DOCS), ...Object.values(TOPIC_DOCS)].flatMap((doc) =>
      doc.examples.map(toScreenSource),
    ),
    ...[...requirements.matchAll(/```xml\r?\n([\s\S]*?)```/g)]
      .map((match) => match[1])
      .filter((xml) => !xml.startsWith("<project"))
      .map((xml) => (xml.startsWith("<screen") ? xml : `<screen>${xml}</screen>`)),
  ];
  it.each(examples)("%s", (source) => {
    check(source);
    // 空白を詰めても、字下げを崩しても、同じ形に戻る
    check(source.replace(/>\s+</g, "><"));
    check(source.replace(/\n */g, "\n\n\n   "));
  });

  it.each([
    "<text>a<!-- 注 -->b</text>",
    "<text>\n  a &lt; b\n  <!-- 注 --> c<![CDATA[ <x>\n  y ]]>&amp;d\n</text>",
    "<text>　全角 　の空白　</text>",
    "<button>保<b/>存</button><text>a\n<text>b</text></text>",
    "直接の文字<row>文字<text>a</text>続き</row>",
    "<table><tr><td>山田<!-- 注 -->太郎 <link>編集</link>済み</td></tr></table>",
    "<foo>不明<bar/></foo><input>a</input><spacer> </spacer><box>\n\n</box>",
    `<text text='"引用" &apos;と&lt;' /><heading\n level = "2"\n text="a\n b"/>`,
    "<table>文字<tr>文字<th/></tr><text/></table>",
  ])("変わった書き方: %s", (body) => check(`<screen>${body}</screen>`));
});

it("続く空行は1行に減らす", () => {
  check(
    "<screen>\n<text>a</text>\n\n\n\n<text>b</text>\n<text>c</text>\n</screen>\n",
    "<screen>\n    <text>a</text>\n\n    <text>b</text>\n    <text>c</text>\n</screen>\n",
  );
});

it("コメントの内容を変えず、行末のコメントは動かさない", () => {
  check(
    "<!-- 先頭 -->\n<screen>\n<text>a</text>   <!--  行末  -->\n<!-- 複数\n行 --><text>b</text></screen>",
    "<!-- 先頭 -->\n<screen>\n    <text>a</text> <!--  行末  -->\n    <!-- 複数\n行 -->\n    <text>b</text>\n</screen>",
  );
});

it("100文字を超える表の行は、セルごとに改行する", () => {
  const cell = `<td>${"あ".repeat(50)}</td>`;
  check(
    `<screen><table><tr>${cell}${cell}</tr></table></screen>`,
    `<screen>\n    <table>\n        <tr>\n            ${cell}\n            ${cell}\n        </tr>\n    </table>\n</screen>`,
  );
});

describe("文字の中の br", () => {
  const long = "あ".repeat(50);

  it("100文字以内なら1行にまとめる", () => {
    check(
      "<screen><button>\n伝票入力 <br/>\n（F2）\n</button></screen>",
      "<screen>\n    <button>伝票入力<br />（F2）</button>\n</screen>",
    );
  });

  it("br が2つ以上あれば、短くても改行する。表のセルは1行のままにする", () => {
    const formatted = "<screen>\n    <text>\n        a<br />\n        <br />\n        b\n    </text>\n</screen>";
    expect(format("<screen><text>a<br/><br/>b</text></screen>")).toBe(formatted);
    expect(format(formatted)).toBe(formatted);
    expect(format("<table><tr><td>a<br/>b<br/>c</td></tr></table>")).toContain("<td>a<br />b<br />c</td>");
  });

  it("100文字を超えたら、br の後で改行する", () => {
    check(
      `<screen><text>${long}<br/>${long}<br/><br/>b</text></screen>`,
      `<screen>\n    <text>\n        ${long}<br />\n        ${long}<br />\n        <br />\n        b\n    </text>\n</screen>`,
    );
  });

  it("表では、行、セルの順に分ける", () => {
    check(
      `<screen><table><tr><td>a<br/>b</td><td>${long}<br/>${long}</td></tr></table></screen>`,
      `<screen>
    <table>
        <tr>
            <td>a<br />b</td>
            <td>
                ${long}<br />
                ${long}
            </td>
        </tr>
    </table>
</screen>`,
    );
  });

  it("入れ子を持つ項目の文字は、分けない", () => {
    const list = "<list><item>c</item></list>";
    const formatted = format(`<screen><list><item>${long}<br/>${long}${list}</item></list></screen>`);
    expect(formatted).toContain(`<item>${long}<br />${long}\n`);
  });

  it.each([
    `<text> ${long} <!-- 注 --> <br/> <!-- 注 --> ${long} <br/> </text>`,
    `<text><!-- 注 -->${long}<br/><![CDATA[ <br /> ]]>${long}<!-- 注 --></text>`,
    `<table><tr><td>${long}<br/>${long}<badge>c</badge> d<br/>e</td></tr></table>`,
    `<text>${long}<br/><!-- 注 -->${long} <!-- 注 --><br/></text>`,
    "<row><br/>a<br/></row><text>a<br></br>b<b/><br/>c</text>",
    `<text>\n\n${long}\n\n<br/>\n\n${long}\n\n</text>`,
  ])("表示が変わらない: %s", (body) => check(`<screen>${body}</screen>`));
});

it("set は、属性の数によらず1行に1つずつ書く", () => {
  check(
    '<screen><use component="a"><set name="x" value="1"/><set name="y" value="2"/></use></screen>',
    `<screen>
    <use component="a">
        <set name="x" value="1" />
        <set name="y" value="2" />
    </use>
</screen>`,
  );
});

it("長い属性や文章は折り返さない", () => {
  const text = "長い文章。".repeat(50);
  check(`<screen><text>${text}</text></screen>`, `<screen>\n    <text>${text}</text>\n</screen>`);
});

it("変更は空白と引用符だけに分ける", () => {
  const source = "<screen><box title='\"a\"'/></screen>";
  expect(format(source)).toBe('<screen>\n    <box title="&quot;a&quot;" />\n</screen>');
  const { edits } = formatXml(source) as { edits: { from: number; to: number }[] };
  for (const { from, to } of edits) expect(source.slice(from, to)).toMatch(/^['"\s]*$/);
});

it("壊れた XML では、最初の誤りを返す", () => {
  expect(formatXml("<screen><row></screen>")).toHaveProperty("error.message");
});
