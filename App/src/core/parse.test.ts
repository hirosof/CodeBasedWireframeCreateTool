import { describe, expect, it } from "vitest";
import { parseScreen } from "./parse";

/** 指摘の重要度・該当箇所・文面を1行にまとめる */
function problems(source: string): string[] {
  return parseScreen(source).diagnostics.map(
    (d) => `${d.severity}|${source.slice(d.from, d.to)}|${d.message}`,
  );
}
const first = (body: string) => parseScreen(`<screen>${body}</screen>`).screen!.children[0];

describe("画面", () => {
  it("省略した属性に既定値を補う", () => {
    const { screen, diagnostics } = parseScreen("<screen/>");
    expect(diagnostics).toEqual([]);
    expect(screen).toMatchObject({
      name: "", width: 1280, height: 800,
      gap: 0, padding: 0, align: "stretch", justify: "start", children: [],
    });
  });

  it("device のサイズを使い、width / height の指定を優先する", () => {
    expect(parseScreen('<screen device="phone"/>').screen).toMatchObject({ width: 390, height: 844 });
    expect(parseScreen('<screen device="tablet" height="500"/>').screen).toMatchObject({ width: 820, height: 500 });
  });

  it("XML 宣言とコメントを受け付ける", () => {
    const source = '<?xml version="1.0"?>\n<!-- 説明 -->\n<screen version="1" name="A &amp; B"><!-- 中 --></screen>\n';
    expect(parseScreen(source)).toMatchObject({ screen: { name: "A & B" }, diagnostics: [] });
  });
});

describe("部品", () => {
  it.each([
    ["200", { kind: "px", value: 200 }],
    ["auto", { kind: "auto" }],
    ["fill", { kind: "fr", value: 1 }],
    ["2fr", { kind: "fr", value: 2 }],
    ["1.5fr", { kind: "fr", value: 1.5 }],
  ])("サイズ %s を読む", (value, expected) => {
    expect(first(`<row width="${value}"/>`).width).toEqual(expected);
  });

  it("入れ子を保つ", () => {
    expect(first('<row gap="8"><column><text>a</text></column><box title="枠"/></row>')).toMatchObject({
      type: "row", gap: 8,
      children: [
        { type: "column", children: [{ type: "text", text: "a" }] },
        { type: "box", title: "枠", children: [] },
      ],
    });
  });

  it("見出しのレベルを読む", () => {
    expect(first("<heading>a</heading>")).toMatchObject({ level: 1 });
    expect(first('<heading level="3">a</heading>')).toMatchObject({ level: 3 });
  });

  it("本文の空白をまとめ、文字参照を戻す", () => {
    expect(first("<text>\n  1 &lt; 2 &amp;\n   3 &#12354;&#x3044;<![CDATA[<b>]]>\n</text>")).toMatchObject({
      text: "1 < 2 & 3 あい<b>",
    });
  });

  it("元の XML での位置を持つ", () => {
    const source = "<screen>\n  <text>a</text>\n</screen>";
    const { from, to } = parseScreen(source).screen!.children[0].span;
    expect(source.slice(from, to)).toBe("<text>a</text>");
  });
});

describe("警告", () => {
  it.each([
    ["<screen><colum/></screen>", "colum", "という要素はありません"],
    ["<screen><button>a</button></screen>", "button", "まだ表示できません"],
    ["<screen><screen/></screen>", "screen", "最上位にだけ"],
    ['<screen><row colour="1"/></screen>', 'colour="1"', "という属性はありません"],
    ['<screen><row align="middle"/></screen>', 'align="middle"', "start、center、end、stretch"],
    ['<screen><row gap="-1"/></screen>', 'gap="-1"', "0以上の数値"],
    ['<screen><row width="0fr"/></screen>', 'width="0fr"', "比率"],
    ['<screen width="fill"/>', 'width="fill"', "0以上の数値"],
    ["<screen><row>文字</row></screen>", "文字", "<text> で囲んで"],
    ["<screen><text>a<link>b</link></text></screen>", "link", "中に要素は書けません"],
    ["<screen><spacer>a</spacer></screen>", "spacer", "何も書けません"],
    ['<screen><row constructor="1"/></screen>', 'constructor="1"', "という属性はありません"],
  ])("%s", (source, target, message) => {
    const found = problems(source);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(`warning|${target}|`);
    expect(found[0]).toContain(message);
    expect(parseScreen(source).screen).not.toBeNull();
  });

  it("問題のない部分は残す", () => {
    const { screen } = parseScreen('<screen><colum/><text width="x">a</text></screen>');
    expect(screen!.children).toMatchObject([{ type: "text", text: "a", width: { kind: "auto" } }]);
  });
});

describe("エラー", () => {
  it.each([
    ["", "", "<screen> 要素がありません"],
    ["<row/>", "row", "<screen> にしてください"],
    ["<screen/><screen/>", "screen", "1つだけ"],
    ["a<screen/>", "a", "外に文字は書けません"],
    ["</screen>", "</screen>", "開始タグがありません"],
    ["<screen><row></colum></screen>", "</colum>", "<row> の閉じタグと一致しません"],
    ["<screen><row></screen>", "<row>", "<row> が閉じられていません"],
    ["<screen><row></row>", "<screen>", "<screen> が閉じられていません"],
    ["<screen><text>A & B</text></screen>", "&", "&amp;"],
    ["<screen><text>&foo;</text></screen>", "&foo;", "使えません"],
    ['<screen name="A & B"/>', "&", "&amp;"],
    ['<screen name="<"/>', "<", "&lt;"],
    ["<screen gap=8/>", "gap=8", "引用符"],
    ['<screen gap="1" gap="2"/>', 'gap="2"', "重複"],
    ["<screen><text>a < b</text></screen>", "", "&lt;"],
  ])("%s", (source, target, message) => {
    const { screen, diagnostics } = parseScreen(source);
    expect(screen).toBeNull();
    expect(diagnostics.length).toBeGreaterThan(0);
    expect(diagnostics[0].severity).toBe("error");
    if (target) expect(source.slice(diagnostics[0].from, diagnostics[0].to)).toBe(target);
    expect(diagnostics[0].message).toContain(message);
  });

  it("入力途中のどの状態でも例外を出さない", () => {
    const source = '<screen name="a&amp;b"><row gap="8"><text>x &lt; y</text><![CDATA[z]]></row></screen>';
    for (let i = 0; i <= source.length; i++) {
      expect(() => parseScreen(source.slice(0, i))).not.toThrow();
    }
  });
});
