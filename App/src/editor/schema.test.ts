import { CompletionContext } from "@codemirror/autocomplete";
import type { CompletionResult } from "@codemirror/autocomplete";
import { xmlLanguage } from "@codemirror/lang-xml";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { createCompletionSource } from "./schema";
import type { CompletionScope } from "./schema";

/** 「|」の位置で補完を開く */
function open(source: string, scope: CompletionScope) {
  const pos = source.indexOf("|");
  const state = EditorState.create({ doc: source.replace("|", ""), extensions: [xmlLanguage] });
  const context = new CompletionContext(state, pos, false);
  return createCompletionSource(scope)(context) as CompletionResult | null;
}
const complete = (source: string, scope: CompletionScope): string[] =>
  open(source, scope)?.options.map(({ label }) => label) ?? [];

const FILE: CompletionScope = { root: "screen", components: null, folders: [] };
const param = (initial: string | null, description = "") => ({ initial, description });
const PARAMS = new Map([
  ["title", param("情報", "見出し")],
  ["subname", param("情報")],
  ["content", param(null, "本文")],
  ['a&"b', param("", "空の値")],
  ["long", param("とても長い既定の値を書いたときの、途中まで")],
]);
const SCREEN: CompletionScope = {
  root: "screen",
  components: new Map([["上部", new Map()], ['a&"b', PARAMS]]),
  folders: ["PC", 'a&"b'],
};
const COMPONENT: CompletionScope = { root: "component", components: new Map(), folders: [] };
const PROJECT: CompletionScope = { root: "project", components: new Map(), folders: [] };

describe("最上位の要素", () => {
  it.each([
    [FILE, ["screen"]],
    [SCREEN, ["screen"]],
    [COMPONENT, ["component"]],
    [PROJECT, ["project"]],
  ])("%j", (scope, expected) => {
    expect(complete("<|", scope)).toEqual(expected);
  });
});

describe("use", () => {
  it.each(["screen", "component", "row", "td", "dialog"])("<%s> の中で候補に出す", (name) => {
    expect(complete(`<${name}><|</${name}>`, SCREEN)).toContain("use");
  });

  it("1画面のファイルと、部品を置けない場所では出さない", () => {
    expect(complete("<screen><|</screen>", FILE)).not.toContain("use");
    expect(complete("<list><|</list>", SCREEN)).toEqual(["item", "for"]);
  });

  it("共通部品の名前を、記号を置き換えて候補に出す", () => {
    expect(complete('<screen><use component="|"/></screen>', SCREEN)).toEqual([
      '"上部"',
      '"a&amp;&quot;b"',
    ]);
    expect(complete('<component><use component="|"/></component>', COMPONENT)).toEqual([]);
  });
});

describe("folder", () => {
  it("今あるフォルダーの名前を、記号を置き換えて候補に出す", () => {
    expect(complete('<screen folder="|"/>', SCREEN)).toEqual(['"PC"', '"a&amp;&quot;b"']);
    expect(complete('<component folder="|"/>', COMPONENT)).toEqual([]);
  });

  it("1画面のファイルでは、属性の候補に出さない", () => {
    expect(complete("<screen |/>", SCREEN)).toContain("folder");
    expect(complete("<component |/>", COMPONENT)).toContain("folder");
    expect(complete("<screen |/>", FILE)).not.toContain("folder");
  });
});

it("for の中では、外側の要素に書けるものだけを出す", () => {
  expect(complete("<screen><list><for><|</for></list></screen>", SCREEN)).toEqual(["item", "for"]);
  expect(complete("<screen><table><tr><for><|</for></tr></table></screen>", SCREEN)).toEqual(["th", "td", "for"]);
  const inScreen = complete("<screen><for><for><|</for></for></screen>", SCREEN);
  expect(inScreen).toEqual(expect.arrayContaining(["box", "use", "for"]));
  expect(inScreen).not.toContain("item");
  expect(inScreen).not.toContain("dialog");
  expect(complete("<screen><for><|</for></screen>", FILE)).not.toContain("use");
  expect(complete("<screen><for |></for></screen>", SCREEN)).toContain("lastColumns");
});

it("br は、文字を書ける要素の中だけに出す", () => {
  for (const name of ["text", "button", "item", "td"]) expect(complete(`<screen><${name}><|</${name}></screen>`, FILE)).toContain("br");
  for (const name of ["row", "input", "list"]) expect(complete(`<screen><${name}><|</${name}></screen>`, FILE)).not.toContain("br");
  expect(complete("<screen><row><for><|</for></row></screen>", FILE)).not.toContain("br");
  expect(complete("<screen><table><tr><td><for><|</for></td></tr></table></screen>", FILE)).toContain("br");
});

it("param は共通部品の直下、set と content は use の中だけに出す", () => {
  expect(complete("<component><|</component>", COMPONENT)).toContain("param");
  expect(complete("<component><row><|</row></component>", COMPONENT)).not.toContain("param");
  expect(complete("<screen><use><|</use></screen>", SCREEN)).toEqual(expect.arrayContaining(["set", "content", "text", "use", "for"]));
  expect(complete("<screen><|</screen>", SCREEN)).not.toEqual(expect.arrayContaining(["set"]));
  expect(complete("<screen><|</screen>", SCREEN)).not.toContain("content");
});

it("slot は共通部品の、部品を並べられる所だけに出す", () => {
  for (const inner of ["<|", "<row><|</row>", "<dialog><|</dialog>", "<use><|</use>", "<use><content><|</content></use>"]) {
    expect(complete(`<component>${inner}</component>`, COMPONENT)).toContain("slot");
    expect(complete(`<screen>${inner}</screen>`, SCREEN)).not.toContain("slot");
  }
  for (const inner of ["<for><|</for>", "<list><|</list>", "<slot><|</slot>"]) {
    expect(complete(`<component>${inner}</component>`, COMPONENT)).not.toContain("slot");
  }
});

it("差し込む中身の候補は、差し込み口に入るものだけにする", () => {
  const slots = new Map([["上部", new Map([["", "calendar" as const], ["列", "timetable" as const], ["左", "part" as const]])]]);
  const list = (inner: string) => complete(`<screen><use component="上部">${inner}</use></screen>`, { ...SCREEN, slots });
  expect(list("<|")).toEqual(["set", "content", "day", "for"]);
  expect(list("<for><|</for>")).toEqual(["day", "for"]);
  expect(list('<content name="列"><|</content>')).toEqual(["day", "lane", "for"]);
  const parts = list('<content name="左"><|</content>');
  expect(parts).toEqual(expect.arrayContaining(["text", "use", "for"]));
  expect(parts).not.toContain("day");
  expect(complete("<screen><use><|</use></screen>", SCREEN)).not.toContain("day");
  expect(complete("<component><calendar><|</calendar></component>", COMPONENT)).toEqual(["day", "for", "slot"]);
  expect(complete("<component><calendar><slot><|</slot></calendar></component>", COMPONENT)).toEqual(["day", "for"]);
  expect(complete("<component><row><slot><|</slot></row></component>", COMPONENT)).not.toContain("day");
  expect(complete("<screen><calendar><|</calendar></screen>", SCREEN)).toEqual(["day", "for"]);
});

it("content の name に、差し込み口の名前を出す。ほかの content に書いた名前は除く", () => {
  const scope = { ...SCREEN, slots: new Map([["上部", new Map([["", "part" as const], ["左", "part" as const], ['a&"b', "part" as const]])]]) };
  const inUse = (inner: string) => `<screen><use component="上部">${inner}</use></screen>`;
  expect(complete(inUse('<content name="|" />'), scope)).toEqual(['"左"', '"a&amp;&quot;b"']);
  expect(complete(inUse('<content name="左" /><content name="|" />'), scope)).toEqual(['"a&amp;&quot;b"']);
  expect(open(inUse('<content name="|" />'), SCREEN)).toBeNull();
});

describe("set の name", () => {
  const inUse = (inner: string) => `<screen><use component="a&amp;&quot;b">${inner}</use></screen>`;

  it("呼び出している共通部品の値を、説明を添えて宣言した順に出す", () => {
    const result = open(inUse('<set name="|" />'), SCREEN)!;
    expect(result.options.map(({ label, detail }) => [label, detail])).toEqual([
      ['"title"', "見出し（既定：情報）"],
      ['"subname"', "既定：情報"],
      ['"content"', "本文（必須）"],
      ['"a&amp;&quot;b"', "空の値（既定：空）"],
      ['"long"', "既定：とても長い既定の値を書いたときの、途中ま…"],
    ]);
    expect(result.options.map(({ boost }) => boost)).toEqual([0, -1, -2, -3, -4].map((n) => expect.closeTo(n)));
  });

  it("ほかの set に書いた名前は除き、書き直している名前は残す", () => {
    const written = '<set name="title" value="1" />';
    const others = ['"subname"', '"content"', '"a&amp;&quot;b"', '"long"'];
    expect(complete(inUse(`${written}\n<set name="|" />`), SCREEN)).toEqual(others);
    expect(complete(inUse(`<set name="|" />\n${written}`), SCREEN)).toEqual(others);
    expect(complete(inUse(`<set name="|"\n${written}`), SCREEN)).toEqual(others);
    expect(complete(inUse(`<set name="|">\n${written}`), SCREEN)).toEqual(others);
    expect(complete(inUse(`<set name="title|" />\n<set name="a&amp;&quot;b" value="" />`), SCREEN)).toEqual([
      '"title"',
      '"subname"',
      '"content"',
      '"long"',
    ]);
  });

  it("別の use に書いた名前は除かない", () => {
    const other = '<use component="上部"><set name="title" value="1" /></use>';
    expect(complete(`<screen>${inUse('<set name="|"')}${other}</screen>`, SCREEN)).toHaveLength(5);
    expect(complete(`<screen>${other}${inUse('<set name="|" />')}</screen>`, SCREEN)).toHaveLength(5);
  });

  it("共通部品が決まらないときや、ほかの属性では出さない", () => {
    expect(complete('<screen><use><set name="|" /></use></screen>', SCREEN)).toEqual([]);
    expect(complete('<screen><use component="なし"><set name="|" /></use></screen>', SCREEN)).toEqual([]);
    expect(complete('<screen><use component="上部"><set name="|" /></use></screen>', SCREEN)).toEqual([]);
    expect(complete(inUse('<set value="|" />'), SCREEN)).toEqual([]);
    expect(complete(inUse("<set |/>"), SCREEN)).toEqual(["name", "value"]);
  });
});

describe("item", () => {
  it("中には、外側と同じ種類の部品だけを出す", () => {
    expect(complete("<list><item>a<|</item></list>", FILE)).toEqual(["list", "br"]);
    expect(complete("<menu><item>a<|</item></menu>", FILE)).toEqual(["menu", "br"]);
    expect(complete("<tabs><item>a<|</item></tabs>", FILE)).toEqual(["br"]);
    expect(complete("<list><item>a<list><item><li|</item></list></item></list>", FILE)).toEqual(["list", "br"]);
  });

  it("open は menu の項目だけに出す", () => {
    expect(complete("<menu><item |></item></menu>", FILE)).toContain("open");
    expect(complete("<list><item |></item></list>", FILE)).toEqual(["name", "text"]);
    expect(complete('<menu><item open="|"', FILE)).toEqual(['"true"', '"false"']);
  });
});

it("値が空なら絞り込まずに出し、書き始めたら絞り込む", () => {
  expect(open('<screen><row align="|"', FILE)).toMatchObject({ filter: false, validFor: undefined });
  expect(open('<screen><row align="c|"', FILE)?.filter).toBeUndefined();
});

it("project の中では、全体の値、画面、共通部品だけを出す", () => {
  expect(complete("<project><|</project>", PROJECT)).toEqual(["vars", "screen", "component"]);
  expect(complete("<project |></project>", PROJECT)).toEqual(["version", "name", "exportName"]);
});
