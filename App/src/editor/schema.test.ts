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

const FILE: CompletionScope = { root: "screen", components: null };
const SCREEN: CompletionScope = { root: "screen", components: ["上部", 'a&"b'] };
const COMPONENT: CompletionScope = { root: "component", components: [] };
const PROJECT: CompletionScope = { root: "project", components: [] };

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
    expect(complete("<list><|</list>", SCREEN)).toEqual(["item"]);
  });

  it("共通部品の名前を、記号を置き換えて候補に出す", () => {
    expect(complete('<screen><use component="|"/></screen>', SCREEN)).toEqual([
      '"上部"',
      '"a&amp;&quot;b"',
    ]);
    expect(complete('<component><use component="|"/></component>', COMPONENT)).toEqual([]);
  });
});

describe("item", () => {
  it("中には、外側と同じ種類の部品だけを出す", () => {
    expect(complete("<list><item>a<|</item></list>", FILE)).toEqual(["list"]);
    expect(complete("<menu><item>a<|</item></menu>", FILE)).toEqual(["menu"]);
    expect(complete("<tabs><item>a<|</item></tabs>", FILE)).toEqual([]);
    expect(complete("<list><item>a<list><item><li|</item></list></item></list>", FILE)).toEqual(["list"]);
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

it("project の中では、画面と共通部品だけを出す", () => {
  expect(complete("<project><|</project>", PROJECT)).toEqual(["screen", "component"]);
  expect(complete("<project |></project>", PROJECT)).toEqual(["version", "name", "exportName"]);
});
