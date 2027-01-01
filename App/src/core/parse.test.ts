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
      gap: 0, padding: { top: 0, right: 0, bottom: 0, left: 0 },
      align: "stretch", justify: "start", children: [], dialogs: [],
    });
  });

  it("screen の height だけに auto を使える", () => {
    const auto = parseScreen('<screen device="phone" height="auto"/>');
    expect(auto.screen).toMatchObject({ width: 390, height: null });
    expect(auto.diagnostics).toEqual([]);

    const wrong = parseScreen('<screen width="auto" height="fill"/>');
    expect(wrong.screen).toMatchObject({ width: 1280, height: 800 });
    expect(wrong.diagnostics.map((d) => d.severity)).toEqual(["warning", "warning"]);
  });

  it("device のサイズを使い、width / height の指定を優先する", () => {
    expect(parseScreen('<screen device="phone"/>').screen).toMatchObject({ width: 390, height: 844 });
    expect(parseScreen('<screen device="tablet" height="500"/>').screen).toMatchObject({ width: 820, height: 500 });
  });

  it.each([
    ['minHeight="300"', { height: null, minHeight: 300, maxHeight: null }, []],
    ['maxHeight="800"', { height: null, minHeight: null, maxHeight: 800 }, []],
    ['height="auto" minHeight="300" maxHeight="300"', { height: null, minHeight: 300, maxHeight: 300 }, []],
    ['device="phone" minHeight="300"', { width: 390, height: null, minHeight: 300 }, []],
    [
      'height="600" minHeight="300" maxHeight="800"',
      { height: 600, minHeight: null, maxHeight: null },
      ["minHeight", "maxHeight"].map(
        (name) => `「${name}」は、数値の「height」と一緒には使えません。「height」だけを使います`,
      ),
    ],
    [
      'minHeight="800" maxHeight="300"',
      { height: null, minHeight: 800, maxHeight: null },
      ["「maxHeight」が「minHeight」より小さいため、「minHeight」だけを使います"],
    ],
    [
      'maxHeight="auto"',
      { height: 800, maxHeight: null },
      ["「maxHeight」に「auto」は指定できません。0以上の数値で指定してください"],
    ],
  ])("高さの下限と上限を読む: %s", (attrs, expected, messages) => {
    const { screen, diagnostics } = parseScreen(`<screen version="1" name="a" ${attrs} />`);
    expect(screen).toMatchObject(expected);
    expect(diagnostics.map(({ message }) => message)).toEqual(messages);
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

  it("grid の列の数と間隔を読む", () => {
    expect(first('<grid columns="3" gap="8" padding="4"><text>a</text><for count="2"><text>b</text></for></grid>')).toMatchObject({
      type: "grid", columns: 3, gap: 8, padding: { top: 4 }, children: [{ text: "a" }, { text: "b" }, { text: "b" }],
    });
  });

  it.each([
    ["<grid/>", 1, "「columns」に列の数を書いてください"],
    ['<grid columns="0"/>', 1, "「columns」"],
    ['<grid columns="101"/>', 100, "「columns」は100までです"],
  ])("grid の列の数の誤りを警告する: %s", (xml, columns, message) => {
    const { screen, diagnostics } = parseScreen(`<screen version="1">${xml}</screen>`);
    expect(screen!.children[0]).toMatchObject({ columns });
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({ severity: "warning", message: expect.stringContaining(message) });
  });

  it("sidebar は縦並びで、幅を省略すると200にする", () => {
    expect(first("<sidebar><text>a</text></sidebar>")).toMatchObject({
      type: "sidebar", direction: "column", align: "stretch",
      width: { kind: "px", value: 200 }, height: { kind: "auto" }, children: [{ text: "a" }],
    });
    expect(first('<sidebar width="auto"/>')).toMatchObject({ width: { kind: "auto" } });
    expect(first('<sidebar width="1fr" height="80"/>')).toMatchObject({
      width: { kind: "fr" }, height: { kind: "px", value: 80 },
    });
  });

  it("box の開閉を読み、閉じていれば高さの指定を使わない", () => {
    expect(first('<box title="a" height="80"/>')).toMatchObject({ open: null, height: { value: 80 } });
    expect(first('<box title="a" open="true" height="80"/>')).toMatchObject({ open: true, height: { value: 80 } });
    expect(first('<box title="a" open="false" height="80"/>')).toMatchObject({ open: false, height: { kind: "auto" } });
  });

  it("見出しのない box では、open を使わない", () => {
    const { screen } = parseScreen('<screen><box open="false" height="80"/></screen>');
    expect(screen!.children[0]).toMatchObject({ open: null, height: { value: 80 } });
  });

  it("header と footer は横並びで、上下中央に揃える", () => {
    for (const name of ["header", "footer"]) {
      expect(first(`<${name}><text>a</text></${name}>`)).toMatchObject({
        type: name, direction: "row", align: "center", width: { kind: "auto" }, height: { kind: "auto" },
        children: [{ type: "text", text: "a" }],
      });
      expect(first(`<${name} align="end"/>`)).toMatchObject({ align: "end" });
    }
  });

  it("main は縦並びで、大きさを省略した方向だけ残りを埋める", () => {
    const fill = { kind: "fr", value: 1 };
    expect(first("<main/>")).toMatchObject({
      direction: "column", align: "stretch", width: fill, height: fill,
    });
    expect(first('<main width="200"/>')).toMatchObject({ width: { kind: "px", value: 200 }, height: fill });
    expect(first('<main height="auto"/>')).toMatchObject({ width: fill, height: { kind: "auto" } });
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

describe("余白", () => {
  it.each([
    ["8", { top: 8, right: 8, bottom: 8, left: 8 }],
    ["8 16", { top: 8, right: 16, bottom: 8, left: 16 }],
    [" 1  2 3 4 ", { top: 1, right: 2, bottom: 3, left: 4 }],
  ])("%s を CSS の順で読む", (value, expected) => {
    expect(first(`<row margin="${value}" padding="${value}"/>`)).toMatchObject({
      margin: expected, padding: expected,
    });
  });
});

describe("入力と表示の部品", () => {
  it.each(["heading", "text", "link", "button", "checkbox", "radio", "switch", "badge", "image"])(
    "%s の文字は中でも text 属性でも同じ",
    (name) => {
      expect(first(`<${name}> a  b </${name}>`)).toMatchObject({ type: name, text: "a b" });
      expect(first(`<${name} text=" a  b "/>`)).toMatchObject({ type: name, text: "a b" });
    },
  );

  it("入力欄の属性を読む", () => {
    expect(first('<input label="氏名" placeholder="例" value="山田"/>')).toMatchObject({
      label: "氏名", placeholder: "例", value: "山田",
    });
    expect(first("<textarea/>")).toMatchObject({ label: "", placeholder: "", value: "" });
    expect(first('<checkbox checked="true">a</checkbox>')).toMatchObject({ checked: true });
    expect(first('<radio checked="false">a</radio>')).toMatchObject({ checked: false });
    expect(first('<switch checked="true">a</switch>')).toMatchObject({ checked: true });
    expect(first("<switch>a</switch>")).toMatchObject({ checked: false });
    expect(first('<button variant="primary">a</button>')).toMatchObject({ primary: true });
    expect(first('<badge variant="primary">a</badge>')).toMatchObject({ primary: true });
    expect(first("<badge>a</badge>")).toMatchObject({ primary: false });
  });

  it.each([
    ["", 50],
    ['value="0"', 0],
    ['value="12.5"', 12.5],
    ['value="100"', 100],
    ['min="16" max="26" value="21"', 50],
    ['min="16" max="26"', 50],
    ['min="-10" max="10" value="-5"', 25],
    ['min="-0.5" max="0.5" value="0.5"', 100],
    ['max="200" value="50"', 25],
  ])("slider %s のつまみの位置", (attr, position) => {
    expect(first(`<slider label="音量" ${attr}/>`)).toMatchObject({ label: "音量", position });
  });

  it.each([
    ["", 0],
    ['value="40"', 40],
    ['value="2" max="5"', 40],
    ['value="0.5" max="2"', 25],
    ['value="5" max="5"', 100],
  ])("progress %s の進んだ割合", (attrs, percent) => {
    expect(first(`<progress label="達成率" ${attrs}/>`)).toMatchObject({ label: "達成率", percent });
  });

  it("progress の範囲を超えた値は100%、0の max は100として扱う", () => {
    const percent = (attrs: string) => parseScreen(`<screen><progress ${attrs}/></screen>`).screen!.children[0];
    expect(percent('value="6" max="5"')).toMatchObject({ percent: 100 });
    expect(percent('value="30" max="0"')).toMatchObject({ percent: 30 });
  });

  it("slider の向きを読む", () => {
    expect(first("<slider/>")).toMatchObject({ direction: "row" });
    expect(first('<slider direction="column"/>')).toMatchObject({ direction: "column" });
  });

  it("slider の使えない範囲や値は、省略したときと同じ扱いにする", () => {
    const position = (attrs: string) => parseScreen(`<screen><slider ${attrs}/></screen>`).screen!.children[0];
    expect(position('min="30" max="16" value="22"')).toMatchObject({ position: 22 });
    expect(position('min="16" max="30" value="40"')).toMatchObject({ position: 50 });
  });

  const items = '<item>基本</item><item name="history" text="履歴"/>';
  it.each([
    ["tabs", "", 0],
    ["select", "", 0],
    ["menu", "", null],
    ["tabs", 'selected="history"', 1],
    ["select", 'selected="基本"', 0],
    ["menu", 'selected="history"', 1],
    ["tabs", 'selected="履歴"', 0],
    ["menu", 'selected="なし"', null],
  ])("%s %s の選択中の項目", (name, attr, selected) => {
    expect(first(`<${name} ${attr}>${items}</${name}>`)).toMatchObject({
      items: name === "menu" ? [{ text: "基本" }, { text: "履歴" }] : ["基本", "履歴"], selected,
    });
  });

  it("項目がなければ選択なしにする", () => {
    expect(first("<tabs/>")).toMatchObject({ items: [], selected: null });
  });

  it("menu の向きと list を読む", () => {
    expect(first("<menu/>")).toMatchObject({ direction: "column" });
    expect(first('<menu direction="row"/>')).toMatchObject({ direction: "row" });
    expect(first("<list><item>a</item><item>b</item></list>")).toMatchObject({
      marker: "bullet", items: [{ text: "a", nested: null }, { text: "b", nested: null }],
    });
  });

  it("list を入れ子にし、段ごとに印を決める", () => {
    const source = '<list marker="number"><item>a<list><item>b<list marker="number"><item>c</item></list></item></list></item><item text="d"><list/></item></list>';
    expect(first(source)).toMatchObject({
      marker: "number",
      items: [
        {
          text: "a",
          nested: { marker: "bullet", items: [{ text: "b", nested: { marker: "number", items: [{ text: "c" }] } }] },
        },
        { text: "d", nested: { marker: "bullet", items: [] } },
      ],
    });
  });

  it("menu を入れ子にし、選択と開閉を読む", () => {
    const inner = '<menu selected="b"><item>a</item><item>b</item></menu>';
    expect(first(`<menu selected="x"><item>x${inner}</item><item open="false">y${inner}</item></menu>`)).toMatchObject({
      selected: 0,
      items: [
        { text: "x", open: true, nested: { selected: 1, direction: "column" } },
        { text: "y", open: false, nested: { selected: 1 } },
      ],
    });
  });

  it("使えない書き方の入れ子は、警告したうえで描ける形にする", () => {
    const items = (source: string) => (parseScreen(`<screen>${source}</screen>`).screen!.children[0] as { items: unknown }).items;
    expect(items('<menu direction="row"><item>a<menu><item>b</item></menu></item></menu>')).toMatchObject([
      { text: "a", nested: null },
    ]);
    expect(items('<menu><item>a<menu direction="row"/></item></menu>')).toMatchObject([
      { nested: { direction: "column" } },
    ]);
    expect(items("<list><item>a<list><item>1</item></list><list><item>2</item></list></item></list>")).toMatchObject([
      { nested: { items: [{ text: "1" }] } },
    ]);
  });

  it("表のセルに文字と部品を混ぜられる", () => {
    const source = '<table><tr><th width="80">名前</th><th/></tr><tr><td>山<!-- -->田</td><td>a<link>編集</link> b </td></tr></table>';
    expect(first(source)).toMatchObject({
      rows: [
        [{ header: true, width: 80, children: [{ text: "名前" }] }, { header: true, children: [] }],
        [
          { header: false, children: [{ type: "text", text: "山田" }] },
          { children: [{ type: "text", text: "a" }, { type: "link", text: "編集" }, { type: "text", text: "b" }] },
        ],
      ],
    });
  });

  it("省略したときと同じ形を、値でも書ける", () => {
    const strip = (xml: string) => JSON.stringify(first(xml), (key, value) => (key === "span" ? undefined : value));
    for (const [open, rest] of [["<button", ">a</button>"], ["<badge", ">a</badge>"], ["<text", ">a</text>"], ["<tabs", "><item>a</item></tabs>"]]) {
      expect(strip(`${open} variant="default"${rest}`)).toBe(strip(open + rest));
    }
    const framed = parseScreen('<screen frame="none"/>');
    expect(framed).toMatchObject({ screen: { frame: null }, diagnostics: [] });
    expect(parseScreen('<screen frame="none" title="a"/>').diagnostics.map(({ message }) => message)).toEqual([
      "「title」は、「frame」で枠を付けた <screen> でだけ使えます",
    ]);
  });

  it("tabItem の見出しと中身を読む。item だけの tabs には中身がない", () => {
    expect(first('<tabs selected="z"><tabItem title="a"/><tabItem title="b" name="z" gap="8"><text>c</text></tabItem></tabs>')).toMatchObject({
      variant: "default",
      items: ["a", "b"],
      names: ["a", "z"],
      selected: 1,
      panels: [null, { gap: 8, children: [{ text: "c" }] }],
    });
    expect(first('<tabs><for count="2" counter="n"><tabItem title="{n}"><text>{n}</text></tabItem></for></tabs>')).toMatchObject({
      items: ["1", "2"],
      selected: 0,
    });
    expect(first('<tabs variant="box"><item>a</item></tabs>')).toMatchObject({ variant: "box", panels: null });
  });

  it("br の所だけで改行し、前後の空白と、先頭と末尾の br を除く", () => {
    expect(first("<text>\n a\n b <br/>\n c<!-- 注 --><br/><br/>d\n</text>")).toMatchObject({ text: "a b\nc\n\nd" });
    expect(first("<button><br/>a<br/></button>")).toMatchObject({ text: "a" });
    expect(first("<table><tr><td>a<br/> b<br/></td></tr></table>")).toMatchObject({
      rows: [[{ children: [{ type: "text", text: "a\nb" }] }]],
    });
  });

  it("項目の名前では、br を空白1つとして扱う。select では表示も空白にする", () => {
    const items = "<item>c</item><item>a<br/>b</item>";
    expect(first(`<tabs selected="a b">${items}</tabs>`)).toMatchObject({ items: ["c", "a\nb"], selected: 1 });
    expect(first(`<select selected="a b">${items}</select>`)).toMatchObject({ items: ["c", "a b"], selected: 1 });
  });

  it("text と heading の向きと、補足の文字を読む", () => {
    expect(first('<text variant="note" textAlign="center">あ</text>')).toMatchObject({ note: true, textAlign: "center" });
    expect(first("<text>あ</text>")).toMatchObject({ note: false, textAlign: undefined });
    expect(first('<heading textAlign="end">あ</heading>')).toMatchObject({ textAlign: "end" });
  });

  it("一番上の行の th の textAlign を、下のセルに引き継ぐ", () => {
    const aligns = (rows: string) => {
      const node = first(`<table>${rows}</table>`);
      return node.type === "table" ? node.rows.map((row) => row.map(({ textAlign }) => textAlign)) : [];
    };
    expect(
      aligns('<tr><th/><th textAlign="end"/></tr><tr><td/><td/></tr><tr><td textAlign="center"/><td textAlign="start"/><td/></tr>'),
    ).toEqual([["start", "end"], ["start", "end"], ["center", "start", "start"]]);
    // td や、2行目以降の th は、そのセルだけに効く
    expect(aligns('<tr><td textAlign="end"/></tr><tr><th textAlign="center"/></tr><tr><td/></tr>')).toEqual([
      ["end"],
      ["center"],
      ["start"],
    ]);
  });

  it("押せない、入力できない状態を読む", () => {
    for (const name of ["input", "textarea", "checkbox", "radio", "switch", "slider", "button"]) {
      expect(first(`<${name} disabled="true"/>`)).toMatchObject({ disabled: true });
      expect(first(`<${name}/>`)).toMatchObject({ disabled: false });
    }
    expect(first('<select disabled="true"><item>a</item></select>')).toMatchObject({ disabled: true });
    expect(parseScreen('<screen><badge disabled="true">a</badge></screen>').diagnostics).toHaveLength(1);
  });

  it("属性値では &#10; だけを改行として残し、直接書いた改行は空白にする", () => {
    expect(first('<textarea value="a&#10;b\nc\r\nd\te"/>')).toMatchObject({ value: "a\nb c d e" });
  });

  it("属性値の &#10; の後の空白は残し、そこで直接改行したときの空白は除く", () => {
    expect(first('<textarea value="a&#10;  b"/>')).toMatchObject({ value: "a\n  b" });
    expect(first('<textarea value="a&#10;\n    b&#xA; \r\n\tc&#10;&#10;\n  d"/>')).toMatchObject({ value: "a\nb\nc\n\nd" });
  });

  it("入力欄の文字と、見出しの位置を読む", () => {
    expect(first('<input textAlign="end"/>')).toMatchObject({ textAlign: "end" });
    expect(first("<input/>")).toMatchObject({ textAlign: "start" });
    expect(first('<select textAlign="end"><item>1</item></select>')).toMatchObject({ textAlign: "end" });
    expect(first('<box title="a" titleAlign="center"/>')).toMatchObject({ titleAlign: "center" });
    const { screen, diagnostics } = parseScreen(
      '<screen><dialog title="a" titleAlign="center"/><dialog titleAlign="center"/><box titleAlign="center"/><box title="a" titleAlign="end"/></screen>',
    );
    expect(screen!.dialogs[0].titleAlign).toBe("center");
    expect(diagnostics.map(({ message }) => message)).toEqual([
      "「titleAlign」は、「title」のある <dialog> でだけ使えます",
      "「titleAlign」は、「title」のある <box> でだけ使えます",
      expect.stringContaining("「titleAlign」に「end」は指定できません"),
    ]);
  });

  it("box の見出しを枠線に重ねるかを読む", () => {
    expect(first('<box title="a"/>')).toMatchObject({ titleOnBorder: false });
    expect(first('<box title="a" titlePosition="inside" open="true"/>')).toMatchObject({ titleOnBorder: false, open: true });
    expect(first('<box title="a" titlePosition="border" titleAlign="center"/>')).toMatchObject({
      titleOnBorder: true,
      titleAlign: "center",
      open: null,
    });
    // 見出しがないとき、折りたためるとき、値が誤りのときは、重ねない
    const { screen, diagnostics } = parseScreen(
      '<screen><box titlePosition="border"/><box title="a" titlePosition="border" open="true"/><box title="a" titlePosition="top"/><dialog title="a" titlePosition="border"/></screen>',
    );
    expect(screen!.children.map((node) => node.type === "box" && [node.titleOnBorder, node.open])).toEqual([
      [false, null],
      [false, true],
      [false, null],
    ]);
    expect(diagnostics.map(({ message }) => message)).toEqual([
      "「titlePosition」は、「title」のある <box> でだけ使えます",
      expect.stringContaining("枠線に重ねられません"),
      expect.stringContaining("「titlePosition」に「top」は指定できません"),
      expect.stringContaining("titlePosition"),
    ]);
  });

  it("dialog を画面の部品と分けて読む", () => {
    const { screen, diagnostics } = parseScreen(
      '<screen><text>a</text><dialog title="確認" width="400" gap="8"><text>b</text></dialog></screen>',
    );
    expect(diagnostics).toEqual([]);
    expect(screen!.children).toHaveLength(1);
    expect(screen!.dialogs).toMatchObject([
      { title: "確認", width: { kind: "px", value: 400 }, gap: 8, children: [{ text: "b" }] },
    ]);
  });

  it("画面の枠を読む。題名は、省略すると name を使う", () => {
    const read = (attrs: string) => parseScreen(`<screen name="一覧" width="300" height="200" ${attrs}/>`).screen!;
    expect(read("").frame).toBeNull();
    expect(read('frame="window"').frame).toEqual({ type: "window", title: "一覧", url: "" });
    expect(read('frame="browser" title="題名" url="https://example.com"')).toMatchObject({
      frame: { type: "browser", title: "題名", url: "https://example.com" }, width: 300, height: 200,
    });
  });

  it("dialog の場所を読み、端では使えない大きさを無視する", () => {
    const dialog = (attrs: string) => parseScreen(`<screen><dialog ${attrs}/></screen>`).screen!.dialogs[0];
    const px = (value: number) => ({ kind: "px", value });
    const auto = { kind: "auto" };
    const size = 'width="200" height="100"';
    expect(dialog(size)).toMatchObject({ position: "center", width: px(200), height: px(100) });
    expect(dialog(`position="right" ${size}`)).toMatchObject({ position: "right", width: px(200), height: auto });
    expect(dialog(`position="left" ${size}`)).toMatchObject({ width: px(200), height: auto });
    expect(dialog(`position="top" ${size}`)).toMatchObject({ width: auto, height: px(100) });
    expect(dialog(`position="bottom" ${size}`)).toMatchObject({ width: auto, height: px(100) });
  });

  it("dialog の中の dialog を、重ねるものとして分けて読む", () => {
    const { screen, diagnostics } = parseScreen(
      '<screen><dialog name=" 編集 "><text>a</text><dialog name="確認"/></dialog><dialog/></screen>',
    );
    expect(diagnostics).toEqual([]);
    expect(screen!.dialogs).toMatchObject([
      { name: "編集", children: [{ text: "a" }], dialogs: [{ name: "確認", dialogs: [] }] },
      { name: "", dialogs: [] },
    ]);
  });
});

describe("警告", () => {
  it.each([
    ["<screen><colum/></screen>", "colum", "という要素はありません"],
    ['<screen><list><use component="a"/></list></screen>', "use", "ここには書けません"],
    ['<screen><component name="a"/></screen>', "component", "<project> の直下"],
    ["<screen><item>a</item></screen>", "item", "の中にだけ書けます"],
    ["<screen><td>a</td></screen>", "td", "<tr> の中にだけ"],
    ["<screen><box><dialog/></box></screen>", "dialog", "直下にだけ"],
    ["<screen><dialog><box><dialog/></box></dialog></screen>", "dialog", "直下にだけ"],
    ["<screen><tabs>a</tabs></screen>", "a", "<item> か <tabItem> で囲んで"],
    ["<screen><list><text>a</text></list></screen>", "text", "<item> だけです"],
    ["<screen><list><itm>a</itm></list></screen>", "itm", "という要素はありません"],
    ["<screen><table><td>a</td></table></screen>", "td", "<tr> だけです"],
    ["<screen><input>a</input></screen>", "input", "何も書けません"],
    ['<screen><button text="a">b</button></screen>', 'text="a"', "使われません"],
    ['<screen><list selected="a"><item>a</item></list></screen>', 'selected="a"', "という属性はありません"],
    ['<screen><tabs><item selected="true">a</item></tabs></screen>', 'selected="true"', "という属性はありません"],
    ['<screen><tabs selected="x"><item>a</item></tabs></screen>', 'selected="x"', "項目はありません"],
    ['<screen><tabs selected="a"><item>a</item><item name="a">b</item></tabs></screen>', 'selected="a"', "複数あります"],
    ["<screen><row><tabItem/></row></screen>", "tabItem", "<tabs> の中にだけ書けます"],
    ["<screen><list><tabItem/></list></screen>", "tabItem", "<item> だけです"],
    ["<screen><tabs><tabItem/></tabs></screen>", "tabItem", "タブの見出し"],
    ['<screen><tabs><tabItem title="a">b</tabItem></tabs></screen>', "b", "<text> で囲んで"],
    ['<screen><tabs><tabItem title="a"/><item>b</item></tabs></screen>', "item", "混ぜて書けません"],
    ['<screen><tabs><tabItem title="a"/><tabItem title="b"><row><itm/></row></tabItem></tabs></screen>', "itm", "という要素はありません"],
    ["<screen><row><br/></row></screen>", "br", "文字の中にだけ書けます"],
    ["<screen><text>a<br>b</br></text></screen>", "br", "何も書けません"],
    ['<screen><text>a<br clear="all"/></text></screen>', 'clear="all"', "という属性はありません"],
    ["<screen><table><tr><td>a<br/><badge>b</badge></td></tr></table></screen>", "br", "部品の隣では使えません"],
    ["<screen><table><tr><td><badge>b</badge><br/>a</td></tr></table></screen>", "br", "部品の隣では使えません"],
    ["<screen><list><item>a<menu/></item></list></screen>", "menu", "<list> と <br> だけです"],
    ["<screen><menu><item>a<text>b</text></item></menu></screen>", "text", "<menu> と <br> だけです"],
    ["<screen><menu><item>a<mennu/></item></menu></screen>", "mennu", "という要素はありません"],
    ["<screen><tabs><item>a<tabs/></item></tabs></screen>", "tabs", "<br> だけです"],
    ["<screen><select><item>a<list/></item></select></screen>", "list", "<br> だけです"],
    ["<screen><list><item>a<list/><!-- --><list ></list></item></list></screen>", "list", "1つだけです"],
    ['<screen><list><item>a<list width="80"/></item></list></screen>', 'width="80"', "使えません"],
    ['<screen><menu><item>a<menu margin="8"/></item></menu></screen>', 'margin="8"', "使えません"],
    ['<screen><menu direction="row"><item>a<menu/></item></menu></screen>', "menu", "入れ子にできない"],
    ['<screen><menu><item>a<menu direction="row"/></item></menu></screen>', 'direction="row"', "縦に並べます"],
    ['<screen><menu><item open="false">a</item></menu></screen>', 'open="false"', "項目でだけ使えます"],
    ['<screen><list><item open="true">a<list/></item></list></screen>', 'open="true"', "項目でだけ使えます"],
    ['<screen><menu><item open="false">a<menu selected="x"/></item></menu></screen>', 'selected="x"', "項目はありません"],
    ['<screen><slider value="101"/></screen>', 'value="101"', "0〜100の数値"],
    ['<screen><slider value="-1"/></screen>', 'value="-1"', "0〜100の数値"],
    ['<screen><slider value="50%"/></screen>', 'value="50%"', "数値で指定"],
    ['<screen><slider min="16" max="30" value="15"/></screen>', 'value="15"', "16〜30の数値"],
    ['<screen><slider min="30" max="16"/></screen>', 'min="30"', "より小さく"],
    ['<screen><slider min="5" max="5"/></screen>', 'min="5"', "より小さく"],
    ['<screen><slider max="-1"/></screen>', 'max="-1"', "より小さく"],
    ['<screen><progress value="101"/></screen>', 'value="101"', "0〜100の数値"],
    ['<screen><progress value="6" max="5"/></screen>', 'value="6"', "0〜5の数値"],
    ['<screen><progress value="-1"/></screen>', 'value="-1"', "0以上の数値"],
    ['<screen><progress value="40%"/></screen>', 'value="40%"', "0以上の数値"],
    ['<screen><progress max="0"/></screen>', 'max="0"', "0より大きく"],
    ["<screen><progress>40%</progress></screen>", "progress", "何も書けません"],
    ['<screen><text margin="-1">a</text></screen>', 'margin="-1"', "0以上の数値"],
    ["<screen><slider>a</slider></screen>", "slider", "何も書けません"],
    ['<screen><switch checked="on">a</switch></screen>', 'checked="on"', "true、false"],
    ['<screen><badge variant="danger">a</badge></screen>', 'variant="danger"', "primary"],
    ['<screen><box open="false"/></screen>', 'open="false"', "「title」のある"],
    ['<screen><box title="" open="true"/></screen>', 'open="true"', "「title」のある"],
    ['<screen><box title="a" open="false"><row gap="x"/></box></screen>', 'gap="x"', "0以上の数値"],
    ['<screen><dialog position="right" height="80"/></screen>', 'height="80"', "高さいっぱい"],
    ['<screen><dialog position="top" width="80"/></screen>', 'width="80"', "幅いっぱい"],
    ['<screen><dialog position="middle"/></screen>', 'position="middle"', "center、left、right、top、bottom"],
    ['<screen title="a"/>', 'title="a"', "「frame」で枠を付けた"],
    ['<screen url="a"/>', 'url="a"', "「browser」の"],
    ['<screen frame="window" url="a"/>', 'url="a"', "「browser」の"],
    ['<screen frame="chrome" title="a" url="b"/>', 'frame="chrome"', "window、browser"],
    ['<screen><list marker="abc"/></screen>', 'marker="abc"', "bullet、number"],
    ['<screen><text margin="-8">a</text></screen>', 'margin="-8"', "0以上の数値"],
    ['<screen><text margin="auto">a</text></screen>', 'margin="auto"', "0以上の数値"],
    ['<screen><row padding="1 2 3"/></screen>', 'padding="1 2 3"', "1つ、2つ、4つ"],
    ['<screen><text padding="8">a</text></screen>', 'padding="8"', "という属性はありません"],
    ['<screen><dialog margin="8"/></screen>', 'margin="8"', "という属性はありません"],
    ['<screen><button variant="danger">a</button></screen>', 'variant="danger"', "primary"],
    ["<screen><screen/></screen>", "screen", "最上位にだけ"],
    ['<screen><row colour="1"/></screen>', 'colour="1"', "という属性はありません"],
    ['<screen><row align="middle"/></screen>', 'align="middle"', "start、center、end、stretch"],
    ['<screen><row gap="-1"/></screen>', 'gap="-1"', "0以上の数値"],
    ['<screen><row width="0fr"/></screen>', 'width="0fr"', "比率"],
    ['<screen width="fill"/>', 'width="fill"', "0以上の数値"],
    ["<screen><row>文字</row></screen>", "文字", "<text> で囲んで"],
    ["<screen><text>a<link>b</link></text></screen>", "link", "<br> だけです"],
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
    ["<screen><text>a<br>b</text></screen>", "<br>", "「<br />」と書いてください"],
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
