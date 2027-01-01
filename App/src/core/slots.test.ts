import { describe, expect, it } from "vitest";
import { exportScreen } from "./exchange";
import { formatXml } from "./format";
import type { WfNode } from "./model";
import { innerNodes } from "./nodes";
import { parseScreen } from "./parse";
import { createProjectParser, splitProject } from "./project";
import { renameUses } from "./projectEdit";

function parse(body: string) {
  const result = splitProject(`<project>${body}</project>`);
  if ("errors" in result) throw new Error(result.errors[0].message);
  const { entries } = result.project;
  const results = createProjectParser()(entries);
  const views = entries.map(({ id, code }) => {
    const { screen, diagnostics } = results.get(id)!;
    return { screen: screen!, problems: diagnostics.map((d) => `${code.slice(d.from, d.to)}|${d.message}`) };
  });
  return { entries, views, last: views.at(-1)! };
}

/** 文字のある部品を、書いた順に並べる */
const textsOf = (nodes: readonly WfNode[]): string[] =>
  nodes.flatMap((node) => (node.type === "text" ? [node.text] : node.slot !== undefined ? [`[${node.slot}]`] : textsOf(innerNodes(node))));
const show = (body: string) => {
  const { last } = parse(body);
  return { texts: textsOf(last.screen.children), problems: last.problems };
};

/** 位置と、コードのどこに書いたかを除いた表示内容 */
const shapeOf = (value: unknown) =>
  JSON.parse(JSON.stringify(value, (key, item) => (["span", "use", "useDepth", "component", "generated", "slotted"].includes(key) ? undefined : item)));

const FRAME = `<component name="枠"><param name="題" default="既定"/>
    <text>{題}</text>
    <row><slot name="左"><text>代わり</text></slot><divider/><main><slot/></main></row>
</component>`;

describe("差し込み口", () => {
  it("use に直接書いた部品と content を、slot の場所に並べる", () => {
    const { last } = parse(`${FRAME}<screen><use component="枠"><text>1</text><content name="左"><text>2</text><text>3</text></content><text>4</text></use></screen>`);
    expect(last.problems).toEqual([]);
    expect(last.screen.children).toMatchObject([
      { component: "枠", children: [{ text: "既定" }, { type: "row", children: [{ text: "2" }, { text: "3" }, { type: "divider" }, { type: "main", children: [{ text: "1" }, { text: "4" }] }] }] },
    ]);
  });

  it("渡さなければ代わりの中身を表示し、空の content なら何も表示しない", () => {
    expect(show(`${FRAME}<screen><use component="枠"/></screen>`)).toEqual({ texts: ["既定", "代わり"], problems: [] });
    expect(show(`${FRAME}<screen><use component="枠"><content name="左"/></use></screen>`)).toEqual({ texts: ["既定"], problems: [] });
  });

  it("中身の {名前} は、書いた側の値になる", () => {
    const { texts, problems } = show(
      `${FRAME}<screen><for count="2" counter="n"><use component="枠"><set name="題" value="題{n}"/><content name="左"/><text>{n}{題}</text></use></for></screen>`,
    );
    expect(texts).toEqual(["題1", "1{題}", "題2", "2{題}"]);
    expect(problems).toEqual(["{題}|「{題}」に当たる番号はありません。そのまま表示します"]);
  });

  it("直接書いた for を展開し、その中の set と content は使わない", () => {
    const { texts, problems } = show(
      `${FRAME}<screen><use component="枠"><for count="2" counter="n" gap="8"><text>{n}</text><set name="題" value="x"/><content name="左"/></for></use></screen>`,
    );
    expect(texts).toEqual(["既定", "代わり", "1", "2"]);
    expect(problems).toEqual(["set|<for> の中に <set> は書けません", "content|<for> の中に <content> は書けません"]);
  });

  it("selected は、差し込んだ中身の menu と tabs には効かない", () => {
    const { last } = parse(
      `<component name="枠"><slot/><menu><item>a</item></menu></component>
       <screen><use component="枠" selected="a"><tabs><item>b</item><item>a</item></tabs></use></screen>`,
    );
    expect(last.problems).toEqual([]);
    expect(last.screen.children).toMatchObject([{ children: [{ type: "tabs", selected: 0 }, { type: "menu", selected: 0 }] }]);
  });

  it("use の中の slot で、外側の共通部品の差し込み口へ渡せる", () => {
    const outer = `<component name="外"><use component="枠"><content name="左"><text>外</text></content><slot/><slot name="下"/></use></component>`;
    expect(show(`${FRAME}${outer}<screen><use component="外"><text>1</text><content name="下"><text>2</text></content></use></screen>`)).toEqual({
      texts: ["既定", "外", "1", "2"],
      problems: [],
    });
    const { last } = parse(`${FRAME}${outer}<screen><use component="外"><text>1</text></use></screen>`);
    const find = (nodes: readonly WfNode[]): WfNode[] => nodes.flatMap((node) => (node.type === "text" ? [node] : find(innerNodes(node))));
    expect(find(last.screen.children).map(({ slotted = 0 }) => slotted)).toEqual([0, 1, 2]);
  });

  it("同じ共通部品を、中身として入れ子にできる。自分を差し込めば循環として知らせる", () => {
    expect(show(`${FRAME}<screen><use component="枠"><use component="枠"><text>1</text></use></use></screen>`)).toEqual({
      texts: ["既定", "代わり", "既定", "代わり", "1"],
      problems: [],
    });
    expect(show('<component name="a"><slot/></component><component name="b"><use component="a"><use component="b"/></use></component>').problems.join()).toContain("循環");
  });

  it("dialog を入れた共通部品と、表のセル、カレンダーの日、タブの中にも置ける", () => {
    const { last } = parse(
      `<component name="a"><dialog title="確認"><slot/><row><slot name="操作"><button>OK</button></slot></row></dialog></component>
       <screen><use component="a"><text>1</text></use></screen>`,
    );
    expect(last.problems).toEqual([]);
    expect(last.screen.dialogs).toMatchObject([{ title: "確認", useDepth: 1, children: [{ text: "1" }, { children: [{ type: "button" }] }] }]);
    for (const place of [
      "<table><tr><td>前<slot/></td></tr></table>",
      '<calendar month="2027-04"><day date="1"><slot/></day></calendar>',
      '<tabs><tabItem title="a"><slot/></tabItem></tabs>',
      '<grid columns="2"><slot/></grid>',
      '<box title="a"><slot/></box>',
    ]) {
      const { texts, problems } = show(`<component name="a">${place}</component><screen><use component="a"><text>1</text><text>2</text></use></screen>`);
      expect(problems).toEqual([]);
      expect(texts.slice(-2)).toEqual(["1", "2"]);
    }
  });

  it("共通部品だけの表示では、代わりの中身か、場所の目印を残す", () => {
    const { views } = parse(FRAME);
    expect(textsOf(views[0].screen.children)).toEqual(["既定", "代わり", "[]"]);
  });

  it.each([
    ['<component name="a"><slot/><slot/></component>', 'slot|名前のない <slot> が、ほかにもあります。最初のものを使います'],
    ['<component name="a"><slot name="x"/><slot name=" x "/></component>', 'name=" x "|「x」という <slot> が、ほかにもあります。最初のものを使います'],
    ['<component name="a"><for count="2"><box><slot/></box></for></component>', "slot|<for> の中に <slot> は書けません"],
    ['<component name="a"><slot><slot name="x"/></slot></component>', "slot|<slot> の中に <slot> は書けません"],
    ['<component name="a"><list><slot/></list></component>', null],
    ["<screen><slot/></screen>", "slot|<slot> は、<component> の中の、部品を並べられる所にだけ書けます"],
    ["<screen><content/></screen>", "content|<content> は <use> の直下にだけ書けます"],
  ])("%s を1回だけ警告する", (body, problem) => {
    const { last } = parse(body);
    expect(last.problems).toHaveLength(1);
    if (problem) expect(last.problems).toEqual([problem]);
  });

  it.each([
    ['<content name="右"><text/></content>', 'name="右"|「枠」に「右」という <slot> はありません'],
    ["<content><text/></content>", "content|「name」に、<slot> の名前を書いてください。名前のない <slot> には、<use> に直接書いた部品が入ります"],
    ['<content name="左"/><content name="左"/>', 'name="左"|「左」に渡す <content> が、ほかにもあります。最初のものを使います'],
    ["文", "文|<use> に直接書いた文字は表示されません。<text> で囲んでください"],
    ["<dialog/>", "dialog|<dialog> は <screen> か <dialog> の直下にだけ書けます"],
    ['<text width="x"/>', null],
  ])("中身の誤り %s は、中身を書いた行に出す", (inner, problem) => {
    const { last } = parse(`${FRAME}<screen><use component="枠">${inner}</use></screen>`);
    expect(last.problems).toHaveLength(1);
    if (problem) expect(last.problems).toEqual([problem]);
  });
});

it("差し込んだ use も、共通部品の名前の変更で書き換える", () => {
  const source = '<screen><use component="枠"><content name="左"><use component="b"/></content><use component="b"/></use></screen>';
  expect(renameUses(source, new Map([["b", "c"]]))).toBe(source.replaceAll('"b"', '"c"'));
});

it("整形しても、差し込む部品と content の順番と中身は変わらない", () => {
  const source = '<screen><use component="枠" height="fill"><content name="左"><text>a</text></content><text>b</text></use></screen>';
  const result = formatXml(source);
  if ("error" in result) throw new Error(result.error.message);
  const text = [...result.edits].sort((a, b) => b.from - a.from).reduce((code, { from, to, insert }) => code.slice(0, from) + insert + code.slice(to), source);
  expect(text.trimEnd()).toBe(
    '<screen>\n    <use component="枠" height="fill">\n        <content name="左">\n            <text>a</text>\n        </content>\n        <text>b</text>\n    </use>\n</screen>',
  );
});

describe("差し込みの書き出し", () => {
  const MENU = '<component name="メニュー"><menu><item>a</item><item>b</item></menu></component>';
  const SHELL = `<component name="外枠" gap="4">
    <use component="メニュー" />
    <row height="fill">
        <slot name="左">
            <text>代わり</text>
            <tabs><item>a</item><item>b</item></tabs>
        </slot>
        <slot />
    </row>
</component>`;
  const OUTER = '<component name="外"><use component="外枠" selected="b"><slot/><content name="左"><slot name="x"/></content></use></component>';

  it.each([
    '<use component="外枠" selected="b"/>',
    '<use component="外枠" selected="b" height="fill"><main padding="8"><text>1</text></main></use>',
    '<use component="外枠"><content name="左"/><text>1</text></use>',
    '<use component="外枠" selected="b"><content name="左"><tabs><item>c</item><item>b</item></tabs></content><for count="3" counter="n" gap="2"><text>{n}</text></for></use>',
    '<for count="2" counter="n"><use component="外枠"><text>{n}</text><use component="メニュー" selected="b"/></use></for>',
    '<use component="外枠"><for count="2" counter="n"><use component="外枠"><content name="左"><text>{n}</text></content></use></for></use>',
    '<use component="外"><text>1</text><content name="x"><use component="メニュー" selected="a"/></content></use>',
    '<use component="外" />',
    '<use component="確認"><text>1</text></use>',
    '<use component="誤り"><text>1</text><text>2</text></use>',
  ])("%s を、画面と同じ表示になるように展開する", (body) => {
    const extra = `<component name="確認"><dialog title="a"><slot/></dialog></component>
      <component name="誤り"><text>0</text><for count="2"><box><slot/></box></for><slot><slot name="y"/></slot><slot/></component>`;
    const { entries, last } = parse(`${MENU}${SHELL}${OUTER}${extra}<screen width="400">${body}</screen>`);
    const result = exportScreen(entries, entries.at(-1)!.id);
    if ("error" in result) throw new Error(result.error);
    expect(result.source).not.toMatch(/<(slot|content|use|set)\b/);
    const exported = parseScreen(result.source);
    expect(exported.diagnostics).toEqual([]);
    expect(shapeOf(exported.screen)).toEqual(shapeOf(last.screen));
  });

  it("字下げをそろえて埋め込む", () => {
    const { entries } = parse(`<component name="枠">
    <main>
        <slot />
    </main>
</component>
<screen name="a">
    <use component="枠">
        <row>
            <text>1</text>
        </row>
        <content name="x" />
    </use>
</screen>`);
    expect(exportScreen(entries, entries.at(-1)!.id)).toEqual({
      source: `<screen version="1" name="a">
    <column>
        <main>
            <row>
                <text>1</text>
            </row>
        </main>
    </column>
</screen>
`,
    });
  });
});
