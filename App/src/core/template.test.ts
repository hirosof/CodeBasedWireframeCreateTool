import { describe, expect, it } from "vitest";
import { expandSource } from "./expandSource";
import { createProjectParser, splitProject } from "./project";

/** 項目ごとの表示内容と指摘を、書いた順に返す */
function parse(body: string) {
  const result = splitProject(`<project>${body}</project>`);
  if ("errors" in result) throw new Error(result.errors[0].message);
  const { entries } = result.project;
  const results = createProjectParser()(entries);
  return entries.map(({ id, code }) => {
    const { screen, diagnostics } = results.get(id)!;
    return {
      children: screen!.children,
      screen: screen!,
      problems: diagnostics.map((d) => `${d.severity}|${code.slice(d.from, d.to)}|${d.message}`),
    };
  });
}

const CARD = `<component name="カード" gap="{間}">
  <param name="名前" default="買い物"/><param name="種類" default=""/><param name="間" default="8"/>
  <text>{名前}と{名前}</text><badge variant="{種類}">{種類}</badge>
</component>`;

describe("値を渡す", () => {
  it("渡した値と既定の値を、文字と属性に入れる", () => {
    const [component, screen] = parse(
      `${CARD}<screen><use component="カード"/><use component="カード"><set name="名前" value="旅行"/><set name="種類" value="primary"/><set name="間" value="2"/></use></screen>`,
    );
    expect([...component.problems, ...screen.problems]).toEqual([]);
    const initial = [{ text: "買い物と買い物" }, { primary: false, text: "" }];
    expect(component.screen).toMatchObject({ gap: 8, children: initial });
    expect(screen.children).toMatchObject([
      { gap: 8, children: initial },
      { gap: 2, children: [{ text: "旅行と旅行" }, { primary: true, text: "primary" }] },
    ]);
  });

  it("空になった属性は、書かなかったのと同じにする", () => {
    const [a] = parse(
      '<component name="a"><param name="x" default=""/><text width="{x}" text="{x}">中</text><tabs selected="{x}"><item>p</item></tabs></component>',
    );
    expect(a.problems).toEqual([]);
    expect(a.children).toMatchObject([{ width: { kind: "auto" }, text: "中" }, { selected: 0 }]);
  });

  it("default のない値を渡さなければ、呼び出し側に警告し、名前のまま表示する", () => {
    const [a, screen] = parse(
      '<component name="a"><param name="x"/><text width="{x}">「{x}」</text><progress value="{x}"/><tabs selected="{x}"><item>p</item></tabs></component><screen><use component="a"/></screen>',
    );
    expect(a.problems).toEqual([]);
    expect(a.children).toMatchObject([{ text: "「{x}」", width: { kind: "auto" } }, { percent: 0 }, { selected: 0 }]);
    expect(screen.problems).toEqual(['warning|component="a"|「a」の「x」に、<set> で値を渡してください']);
  });

  it("別の共通部品には、渡し直した値だけが伝わる", () => {
    const [, b, screen] = parse(
      `<component name="a"><param name="x" default="既定"/><text>{x}</text></component>
       <component name="b"><param name="x"/><use component="a"/><use component="a"><set name="x" value="{x}!"/></use></component>
       <screen><use component="b"><set name="x" value="{x}値"/></use></screen>`,
    );
    expect([...b.problems, ...screen.problems]).toEqual([]);
    expect(b.children).toMatchObject([{ children: [{ text: "既定" }] }, { children: [{ text: "{x}!" }] }]);
    // 渡した値の中の {x} は、もう一度は置き換えない
    expect(screen.children).toMatchObject([
      { children: [{ children: [{ text: "既定" }] }, { children: [{ text: "{x}値!" }] }] },
    ]);
  });

  it("dialog の文言を変えて使い回せる", () => {
    const [, screen] = parse(
      '<component name="d"><param name="題"/><dialog title="{題}"/></component><screen><use component="d"><set name="題" value="削除"/></use><use component="d"><set name="題" value="公開"/></use></screen>',
    );
    expect(screen.problems).toEqual([]);
    expect(screen.screen.dialogs.map(({ title }) => title)).toEqual(["削除", "公開"]);
  });

  it("説明は表示に使わず、置き換えもしない", () => {
    const [a, screen] = parse(
      '<component name="a"><param name="x" default="1" description="{x}と{y}の説明"/><text>{x}</text></component><screen><use component="a"/></screen>',
    );
    expect([...a.problems, ...screen.problems]).toEqual([]);
    expect(a.children).toMatchObject([{ text: "1" }]);
  });

  it("記号を含む値と名前を扱える", () => {
    const [, screen] = parse(
      '<component name="a"><param name="a&amp;b"/><text>前{a&amp;b}後</text></component><screen><use component="a"><set name="a&amp;b" value="&lt;1 &amp; 2&gt;"/></use></screen>',
    );
    expect(screen.problems).toEqual([]);
    expect(screen.children).toMatchObject([{ children: [{ text: "前<1 & 2>後" }] }]);
  });

  it("param がなければ何も置き換えず、空白を含むものは名前とみなさない", () => {
    const [a, b, screen] = parse(
      '<component name="a"><text>{x}</text></component><component name="b"><param name="x" default="1"/><text>{ x } {} { id: 1 }</text></component><screen><text>{x}</text></screen>',
    );
    expect([a, b, screen].flatMap(({ problems }) => problems)).toEqual([]);
    expect([a, b, screen].map(({ children }) => children[0])).toMatchObject([
      { text: "{x}" },
      { text: "{ x } {} { id: 1 }" },
      { text: "{x}" },
    ]);
  });

  it("共通部品の名前と、表示するときの大きさには入れない", () => {
    const [a, b] = parse(
      '<component name="{x}" previewWidth="100"><param name="x" default="a"/><param name="y" default="{x}"/><text>{y}</text></component><component name="b"><param name="x" default="{x}"/><use component="{x}"/></component>',
    );
    expect(a.screen).toMatchObject({ name: "{x}", width: 100, children: [{ text: "{x}" }] });
    expect(a.problems).toEqual([]);
    expect(b.children).toMatchObject([{ children: [{ text: "{x}" }] }]);
  });
});

describe("値の誤り", () => {
  it("渡した値による誤りは use に、既定の値による誤りは共通部品に出す", () => {
    const [a, b, screen] = parse(
      `<component name="a"><param name="幅" default="大"/><param name="種類" default=""/><box width="{幅}"/><badge variant="{種類}"/></component>
       <component name="b"><param name="種類" default=""/><use component="a"><set name="種類" value="{種類}"/></use></component>
       <screen><use component="a"/><use component="b"><set name="種類" value="赤"/></use><use component="a"><set name="幅" value="小"/><set name="種類" value="青"/></use></screen>`,
    );
    expect(a.problems).toEqual([
      'warning|width="{幅}"|「width」に「大」は指定できません。数値、auto、fill、2fr のような比率のいずれかで指定してください',
    ]);
    expect(b.problems).toEqual([]);
    expect(screen.problems).toEqual([
      'warning|component="b"|「b」に渡した値で、中に誤りが出ます。「a」に渡した値で、中に誤りが出ます。「variant」に「赤」は指定できません。使える値は default、primary です',
      'warning|component="a"|「a」に渡した値で、中に誤りが出ます。「width」に「小」は指定できません。数値、auto、fill、2fr のような比率のいずれかで指定してください（ほか1件）',
    ]);
  });

  it("宣言のない名前は、その場所に警告してそのまま表示する", () => {
    const [a] = parse('<component name="a"><param name="x" default="1"/><text width="{z}">{x}{y}</text></component>');
    expect(a.problems).toEqual([
      "warning|{z}|「{z}」に当たる <param> はありません。そのまま表示します",
      "warning|{y}|「{y}」に当たる <param> はありません。そのまま表示します",
    ]);
    expect(a.children).toMatchObject([{ text: "1{y}", width: { kind: "auto" } }]);
  });

  it("param の書き方の誤り", () => {
    const [a, b] = parse(
      '<component name="a"><param/><param name="a b"/><param name="x" default="1"/><param name="x" default="2" z="1">文</param><text>{x}</text></component><component name="b"><row><param name="x"/></row></component>',
    );
    expect(a.children).toMatchObject([{ text: "1" }]);
    expect(a.problems).toEqual([
      "warning|param|「name」に、値の名前を書いてください",
      'warning|name="a b"|値の名前に、空白と「{」「}」は使えません',
      "warning|param|<param> の中には何も書けません",
      'warning|name="x"|「x」という <param> が、ほかにもあります。最初のものを使います',
      'warning|z="1"|<param> に「z」という属性はありません',
    ]);
    expect(b.problems).toEqual(["warning|param|<param> は <component> の直下にだけ書けます"]);
  });

  it("set の書き方の誤り", () => {
    const [, screen] = parse(
      '<component name="a"><param name="x" default="1"/><text>{x}</text></component><screen><use component="a">文<text/><set/><set name="y" value="2"/><set name="x"/><set name="x" value="3"/><set name="x" value="4"/></use><set/></screen>',
    );
    expect(screen.children).toMatchObject([{ children: [{ text: "3" }] }]);
    expect(screen.problems).toEqual([
      "warning|文|<use> に直接書いた文字は表示されません。<text> で囲んでください",
      "warning|text|「a」に名前のない <slot> がないため、<use> に直接書いた部品は表示されません",
      "warning|set|「name」に、渡す値の名前を書いてください",
      'warning|name="y"|「a」に「y」という <param> はありません',
      'warning|set|「value」に、渡す値を書いてください。空の値を渡すには、value="" と書きます',
      'warning|name="x"|「x」に渡す <set> が、ほかにもあります。最初のものを使います',
      "warning|set|<set> は <use> の中にだけ書けます",
    ]);
  });
});

it("渡した値とくり返しの間の br を、表示でも書き出しでも残す", () => {
  const code =
    '<component name="c"><param name="a"/><param name="b"/><button>{a}<br />（{b}）</button><list><for count="2" counter="n"><item>{n}<br/>x</item></for></list></component>';
  const use = '<use component="c"><set name="a" value="伝票"/><set name="b" value="F2"/></use>';
  const view = createProjectParser()([
    { id: 0, kind: "screen", code: `<screen version="1" name="s">${use}</screen>` },
    { id: 1, kind: "component", code },
  ]).get(0)!;
  expect(view.diagnostics).toEqual([]);
  const texts = [...JSON.stringify(view.screen).matchAll(/"text":"([^"]*)"/g)].map(([, text]) => text);
  expect(texts).toEqual(["伝票\\n（F2）", "1\\nx", "2\\nx"]);

  const expanded = expandSource(code, "component", new Map([["a", { text: "伝票", decided: true }], ["b", { text: "F2", decided: true }]])).code;
  expect(expanded).toContain("<button>伝票<br />（F2）</button>");
  expect(expanded).toContain("<item>1<br/>x</item><item>2<br/>x</item>");
});
