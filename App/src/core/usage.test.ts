import { describe, expect, it } from "vitest";
import { TOPIC_DOCS, isElementName } from "./reference";
import { USAGE_DOCS, USAGE_GROUPS, searchHelp } from "./usage";

it("「使い方」のすべての項目が、一覧に1回ずつ載っている", () => {
  expect(USAGE_GROUPS.flatMap(({ ids }) => [...ids]).sort()).toEqual(Object.keys(USAGE_DOCS).sort());
});

it("共通の話題と「使い方」の名前が、一覧の欄に1行で収まる", () => {
  for (const { title } of [...Object.values(TOPIC_DOCS), ...Object.values(USAGE_DOCS)]) {
    expect(title.length, title).toBeLessThanOrEqual(10);
  }
});

it("関連する説明に、自分自身がない", () => {
  for (const [id, { related = [] }] of Object.entries(USAGE_DOCS)) expect(related).not.toContainEqual({ kind: "usage", id });
});

it("文中の要素名が、すべて実在する", () => {
  for (const [, name] of JSON.stringify(USAGE_DOCS).matchAll(/`<([a-zA-Z]+)>`/g)) {
    expect(isElementName(name), name).toBe(true);
  }
});

describe("検索", () => {
  const usageIds = (query: string) =>
    searchHelp(query).usage.map(({ entry }) => (entry.kind === "usage" ? entry.id : entry.kind));

  it("「使い方」と「書き方」の両方から、分けて探す", () => {
    const { syntax } = searchHelp("破線");
    expect(usageIds("破線")).toContain("dashes");
    expect(syntax.map(({ entry }) => entry)).toContainEqual({ kind: "topic", id: "overflow" });
  });

  it("名前が合うものを先に出し、大文字と全角の違いは区別しない", () => {
    expect(usageIds("ショートカット")[0]).toBe("keys");
    expect(usageIds("ｃｈａｔｇｐｔ")).toEqual(["ai"]);
  });

  it("手順、表、注意点の文からも見つかる", () => {
    expect(usageIds("先に開いたほうに戻る")).toEqual(["files"]);
    expect(usageIds("ctrl+shift+s")).toEqual(["keys"]);
    expect(usageIds("続きから始められます")).toEqual(["files"]);
  });

  it("何も入れていないか、どこにもなければ、何も返さない", () => {
    expect(searchHelp(" ")).toEqual({ usage: [], syntax: [] });
    expect(searchHelp("存在しない語")).toEqual({ usage: [], syntax: [] });
  });
});
