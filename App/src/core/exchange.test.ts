import { describe, expect, it } from "vitest";
import { exportScreen, readImportFile } from "./exchange";
import { parseScreen } from "./parse";
import { createProjectParser, splitProject } from "./project";

function entriesOf(source: string) {
  const result = splitProject(source);
  if ("errors" in result) throw new Error(result.errors[0].message);
  return result.project.entries;
}
/** 最後の画面を書き出す */
function exportLast(source: string) {
  const entries = entriesOf(source);
  return exportScreen(entries, entries.at(-1)!.id);
}
/** 位置を除いた表示内容 */
const shapeOf = (value: unknown) =>
  JSON.parse(JSON.stringify(value, (key, item) => (["span", "use", "useDepth", "component", "generated", "slotted"].includes(key) ? undefined : item)));

describe("取り込み", () => {
  it("version と、前後のコメントを除く", () => {
    expect(readImportFile('<?xml version="1.0"?>\n<!-- 注 -->\n<screen version="1" name=" ログ  イン ">\n</screen>\n', "screen")).toEqual({
      code: '<screen name=" ログ  イン ">\n</screen>',
    });
  });

  it("プロジェクトは、選べるように画面と共通部品のまま返す", () => {
    const result = readImportFile('<project><component name="a"/><screen/></project>', "both");
    expect("entries" in result && result.entries.map(({ kind }) => kind)).toEqual(["component", "screen"]);
  });

  it.each([
    ["<screen>\n<row>\n</screen>", "screen", "2行目"],
    ["", "screen", "XML に誤り"],
    ["<box/>", "both", "<screen>"],
    ["<project>\n<text/>\n</project>", "both", "2行目"],
    ["<project/>", "both", "画面も共通部品もありません"],
    ['<project><component name="a"/></project>', "screen", "画面がありません"],
    ["<project><screen/></project>", "component", "共通部品がありません"],
    ["<screen/>", "component", ".wfdata"],
  ] as const)("取り込めない: %j（%s）", (source, kind, reason) => {
    expect(readImportFile(source, kind)).toEqual({ error: expect.stringContaining(reason) });
  });
});

describe("書き出し", () => {
  const SOURCE = `<project>
  <component name="ロゴ">
    <text>a &gt; b</text>
  </component>
  <component name="上部" padding="16" gap='8'>
    <!-- 注 -->
    <use component="ロゴ" margin="4" />
    <button>出る</button>
  </component>
  <component name="空"/>
  <component name="確認">
    <dialog title="確認" width="240">
      <use component="ロゴ" />
      <dialog title="中"/>
    </dialog>
  </component>
  <screen name="一覧" device="phone">
    <!-- <use component="なし" /> -->
    <row>
      <use component=" 上部 " width="fill" />
      <use component="空" height="20" />
    </row>
    <table><tr><td><use component="ロゴ" /></td></tr></table>
    <use component="確認" />
  </screen>
</project>`;

  it("共通部品を展開し、字下げを揃える", () => {
    expect(exportLast(SOURCE)).toEqual({
      source: `<screen version="1" name="一覧" device="phone">
  <!-- <use component="なし" /> -->
  <row>
    <column width="fill" padding="16" gap='8'>
      <!-- 注 -->
      <column margin="4">
        <text>a &gt; b</text>
      </column>
      <button>出る</button>
    </column>
    <column height="20" />
  </row>
  <table><tr><td><column>
    <text>a &gt; b</text>
  </column></td></tr></table>
  <dialog title="確認" width="240">
    <column>
      <text>a &gt; b</text>
    </column>
    <dialog title="中"/>
  </dialog>
</screen>
`,
    });
  });

  it("フォルダーは、書き出しに残さない", () => {
    expect(exportLast('<project><screen name="a" folder="PC" width="1"/></project>')).toEqual({
      source: '<screen version="1" name="a" width="1"/>\n',
    });
  });

  it("共通部品だけを表示するときの大きさは、書き出しに残さない", () => {
    const entries = entriesOf(
      '<project><component name="a" previewWidth="240" gap="8" previewHeight="80"><text>1</text></component><screen><use component="a" width="fill"/></screen></project>',
    );
    const result = exportScreen(entries, entries.at(-1)!.id);
    if ("error" in result) throw new Error(result.error);
    expect(result.source).toContain('<column width="fill" gap="8">');
    expect(result.source).not.toContain("preview");
    expect(parseScreen(result.source).diagnostics).toEqual([]);
  });

  it("use の selected を、展開した中身に書く", () => {
    const result = exportLast(`<project>
  <component name="m">
    <menu selected="p" padding="0">
      <item>p</item>
      <item open="false">q
        <menu
          selected='x'><item>x</item><item name="a&amp;b">y</item></menu>
      </item>
    </menu>
  </component>
  <screen>
    <use component="m" selected='a&amp;b' width="200" />
    <use component="m" />
  </screen>
</project>`);
    expect(result).toEqual({
      source: `<screen version="1">
  <column width="200">
    <menu padding="0">
      <item>p</item>
      <item>q
        <menu selected='a&amp;b'><item>x</item><item name="a&amp;b">y</item></menu>
      </item>
    </menu>
  </column>
  <column>
    <menu selected="p" padding="0">
      <item>p</item>
      <item open="false">q
        <menu
          selected='x'><item>x</item><item name="a&amp;b">y</item></menu>
      </item>
    </menu>
  </column>
</screen>
`,
    });
  });

  it("渡した値を埋め込み、param と set を残さない", () => {
    expect(
      exportLast(`<project>
  <component name="カード">
    <param name="名前" default="買い物" description="リストの名前" />
    <param name="種類" default="" />
    <box title="{名前}" padding="8">
      <badge variant="{種類}">{名前}用</badge>
    </box>
  </component>
  <screen>
    <use component="カード" width="fill">
      <set name="名前" value="A &amp; &quot;B&quot;" />
      <set name="種類" value="primary" />
    </use>
    <use component="カード" />
  </screen>
</project>`),
    ).toEqual({
      source: `<screen version="1">
  <column width="fill">
    <box title="A &amp; &quot;B&quot;" padding="8">
      <badge variant="primary">A &amp; "B"用</badge>
    </box>
  </column>
  <column>
    <box title="買い物" padding="8">
      <badge>買い物用</badge>
    </box>
  </column>
</screen>
`,
    });
  });

  it.each([
    ["さまざまな呼び出し", SOURCE],
    [
      "use の selected",
      '<project><component name="m"><tabs selected="c"><item>c</item><item>d</item></tabs><menu selected="a"><item>a</item><item open="false">b<menu><item>e</item></menu></item></menu></component><component name="n"><use component="m" selected="e"/></component><component name="d"><dialog><tabs><item>a</item><item>b</item></tabs></dialog></component><screen><use component="m" selected="d"/><use component="m" selected="e"/><use component="n"/><use component="n" selected="a"/><use component="n" selected="なし"/><use component="d" selected="b"/></screen></project>',
    ],
    [
      "use の selected と tabItem の中身",
      '<project><component name="b"><button>x</button></component><component name="m"><tabs variant="box"><tabItem title="c" padding="8"><use component="b"/></tabItem><tabItem title="d"><tabs><item>e</item><item>f</item></tabs></tabItem></tabs></component><screen><use component="m"/><use component="m" selected="d"/><use component="m" selected="f"/></screen></project>',
    ],
    [
      "値を渡す",
      `<project><component name="b"><param name="文" default="既定"/><param name="幅"/><text width="{幅}">{文}!{なし}</text><input value='"{文}"' label="{文}" textAlign="{幅}"/></component><component name="a" gap="{間}"><!-- 注 -->
        <param name="間" default="4"/><param name="x" default=""/> <param name="a&amp;b" default="&lt;"/>
        <text>{x}/{a&amp;b}/<![CDATA[<{x}>]]></text><button variant="{x}">{ x }</button><tabs selected="{x}"><item>p</item><item>q</item></tabs>
        <use component="b"><set name="文" value="{x}と{a&amp;b}"/><set name="幅" value="{間}"/></use><use component="b" width="{間}"/></component>
        <screen><use component="a"/><use component="a"><set name="x" value="q"/><set name="間" value="9"/></use><use component="a"><set name="x" value="&quot;'&lt;&amp;{間}]]&gt;&#10;"/></use></screen></project>`,
    ],
    [
      "値を渡す dialog",
      '<project><component name="d"><param name="題"/><dialog title="{題}"><text>{題}</text></dialog></component><screen><use component="d"><set name="題" value="削除"/></use><use component="d"><set name="題" value="公開"/></use><use component="d"/></screen></project>',
    ],
    [
      "属性の中の >",
      '<project><component name="a>b" gap="8"><box title="x>y"/></component><screen><use component="a>b"/></screen></project>',
    ],
    [
      "dialog とほかの部品の混在、使えない場所の dialog",
      '<project><component name="m"><dialog title="x"/><text>y</text></component><component name="d"><dialog/></component><screen><use component="m"/><row><use component="d"/></row></screen></project>',
    ],
  ])("プロジェクトの中と同じ表示になる: %s", (_, source) => {
    const entries = entriesOf(source);
    const { id } = entries.at(-1)!;
    const result = exportScreen(entries, id);
    if ("error" in result) throw new Error(result.error);
    const exported = parseScreen(result.source);
    expect(exported.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(shapeOf(exported.screen)).toEqual(shapeOf(createProjectParser()(entries).get(id)!.screen));
  });

  it.each([
    ["画面が壊れている", "<row>", "XML に誤り"],
    ["共通部品がない", '<screen><use component="x"/></screen>', "「x」"],
    ["共通部品の名前がない", "<screen><use/></screen>", "component"],
    ["循環している", '<screen><use component="a"/></screen>', "循環"],
    ["中の共通部品がない", '<screen><use component="c"/></screen>', "「y」"],
    ["共通部品が壊れている", '<screen><use component="e"/></screen>', "「e」"],
  ])("書き出せない: %s", (_, code, reason) => {
    const entries = [
      { id: 0, kind: "component", code: '<component name="a"><use component="b"/></component>' },
      { id: 1, kind: "component", code: '<component name="b"><use component="a"/></component>' },
      { id: 2, kind: "component", code: '<component name="c"><use component="y"/></component>' },
      { id: 3, kind: "component", code: '<component name="e"><row>' },
      { id: 4, kind: "screen", code },
    ] as const;
    expect(exportScreen(entries, 4)).toEqual({ error: expect.stringContaining(reason) });
  });
});
