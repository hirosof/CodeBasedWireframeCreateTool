import { describe, expect, it } from "vitest";
import {
  ELEMENT_DOCS,
  GROUPS,
  SHARED_ATTRS,
  TOPIC_DOCS,
  describeChildren,
  describeParents,
  findAttrDoc,
  isElementName,
  listAttrs,
  renderExample,
  searchReference,
  toScreenSource,
} from "./reference";
import type { ElementName, Example, TopicDoc } from "./reference";
import { ALL_ELEMENTS } from "./spec";
import { parseXml } from "./xml";
import type { XmlElement } from "./xml";

const elements = Object.keys(ALL_ELEMENTS) as ElementName[];

function namesIn(element: XmlElement): string[] {
  return [
    element.name,
    ...element.children.flatMap((child) => (child.kind === "element" ? namesIn(child) : [])),
  ];
}

describe("説明の過不足", () => {
  it("すべての要素に説明があり、定義にない要素の説明がない", () => {
    expect(Object.keys(ELEMENT_DOCS).sort()).toEqual([...elements].sort());
    for (const doc of Object.values(ELEMENT_DOCS)) expect(doc.summary).not.toBe("");
  });

  it("すべての要素が、一覧に1回ずつ載っている", () => {
    expect(GROUPS.flatMap((group) => group.names).sort()).toEqual([...elements].sort());
  });

  it.each(elements)("<%s> のすべての属性に説明があり、定義にない属性の説明がない", (name) => {
    const attrs = Object.keys(ALL_ELEMENTS[name].attrs);
    for (const attr of attrs) {
      const doc = findAttrDoc(name, attr);
      expect(doc?.summary, attr).toBeTruthy();
      expect(doc?.omitted, attr).toBeTruthy();
    }
    expect(attrs).toEqual(expect.arrayContaining(Object.keys(ELEMENT_DOCS[name].attrs ?? {})));
    expect(listAttrs(name).map((attr) => attr.name).sort()).toEqual([...attrs].sort());
  });

  it("使われていない共通の属性の説明がない", () => {
    for (const attr of Object.keys(SHARED_ATTRS)) {
      const used = elements.some(
        (name) => attr in ALL_ELEMENTS[name].attrs && !ELEMENT_DOCS[name].attrs?.[attr],
      );
      expect(used, attr).toBe(true);
    }
  });

  it("文中の要素名が、すべて実在する", () => {
    const texts = JSON.stringify([ELEMENT_DOCS, TOPIC_DOCS, SHARED_ATTRS]);
    for (const [, name] of texts.matchAll(/`<([a-zA-Z]+)>`/g)) expect(isElementName(name), name).toBe(true);
  });
});

describe("記述例", () => {
  const examples: [string, Example][] = [
    ...Object.entries(ELEMENT_DOCS),
    ...Object.entries(TOPIC_DOCS as Record<string, TopicDoc>),
  ].flatMap(([name, doc]) => doc.examples.map((example): [string, Example] => [name, example]));

  it.each(examples)("%s の例に指摘が出ない", (_, example) => {
    const { screen, diagnostics } = renderExample(example);
    expect(diagnostics).toEqual([]);
    expect(screen).not.toBeNull();
  });

  it.each(elements)("<%s> の例が、その要素を含んでいる", (name) => {
    const { examples } = ELEMENT_DOCS[name];
    expect(examples.length).toBeGreaterThan(0);
    for (const example of examples) {
      const source = example.xml.startsWith("<project") ? example.xml : toScreenSource(example);
      const names = [source, example.component ?? ""].flatMap((xml) => {
        const { root } = parseXml(xml);
        return root ? namesIn(root) : [];
      });
      expect(names).toContain(name);
      if (name === "screen") expect(example.xml).toMatch(/^<screen/);
    }
  });
});

it("共通部品と画面に分けた例は、組み合わせて表示する", () => {
  const { screen } = renderExample(ELEMENT_DOCS.use.examples[0]);
  expect(JSON.stringify(screen)).toContain("写真");
});

it("書ける場所と、中に書けるものを定義から作る", () => {
  expect(describeParents("item")).toBe("`<select>`・`<list>`・`<menu>`・`<tabs>`・`<for>`");
  expect(describeParents("tabItem")).toBe("`<tabs>`・`<for>`");
  expect(describeParents("screen")).toBe("最上位・`<project>`");
  expect(describeParents("project")).toBe("最上位");
  expect(describeChildren("project")).toBe("`<vars>`・`<screen>`・`<component>`");
  expect(describeParents("var")).toBe("`<vars>`");
  expect(describeChildren("screen")).toBe("すべての部品・`<dialog>`・`<for>`・`<use>`");
  expect(describeChildren("td")).toBe("文字・すべての部品・`<for>`・`<br>`・`<use>`・`<slot>`");
  expect(describeChildren("use")).toBe("すべての部品・`<set>`・`<content>`・`<day>`・`<lane>`・`<for>`・`<use>`・`<slot>`");
  expect(describeChildren("slot")).toBe("すべての部品・`<day>`・`<lane>`・`<for>`・`<use>`");
  expect(describeChildren("calendar")).toBe("`<day>`・`<for>`・`<slot>`");
  expect(describeParents("content")).toBe("`<use>`");
  expect(describeChildren("tr")).toBe("`<th>`・`<td>`・`<for>`");
  expect(describeChildren("for")).toBe("外側の要素に書けるもの（`<dialog>` を除く）");
  expect(describeChildren("button")).toBe("文字・`<br>`");
  expect(describeChildren("item")).toBe("文字・`<list>`・`<menu>`・`<br>`");
  expect(describeChildren("input")).toBe("なし");
});

describe("値の書き方", () => {
  const valuesOf = (element: ElementName, attr: string) =>
    listAttrs(element).find(({ name }) => name === attr)?.values;

  it("自分で決める値は言葉で書き、そのとおりに書く値と区別する", () => {
    expect(valuesOf("column", "width")).toBe("数値（px） / `auto` / `fill` / 比率（例: `2fr`）");
    expect(valuesOf("column", "padding")).toBe("数値（px）を1つ、2つ、4つ（例: `8 16`）");
    expect(valuesOf("column", "gap")).toBe("数値（px）");
    expect(valuesOf("screen", "height")).toBe("数値（px） / `auto`");
    expect(valuesOf("slider", "value")).toBe("数値（負の数も使える）");
    expect(valuesOf("progress", "value")).toBe("数値");
    expect(valuesOf("heading", "level")).toBe("`1` / `2` / `3`");
  });

  it.each(elements)("<%s> の、例ではない数値は、選べる値に限る", (name) => {
    for (const { name: attr, values } of listAttrs(name)) {
      if (ALL_ELEMENTS[name].attrs[attr].kind === "enum") continue;
      expect(values.replace(/例: `[^`]*`/g, ""), attr).not.toMatch(/`[^`]*\d[^`]*`/);
    }
  });
});

describe("検索", () => {
  const names = (query: string) =>
    searchReference(query).map(({ entry }) => (entry.kind === "element" ? entry.name : entry.id));

  it("要素名、日本語の別名で探せる", () => {
    expect(names("tabs")[0]).toBe("tabs");
    expect(names("プルダウン")).toEqual(["select"]);
    expect(names("ボタン")).toContain("button");
    expect(names("共通部品").slice(0, 2)).toEqual(["component", "use"]);
  });

  it("名前が完全に一致する要素を先に出す", () => {
    expect(names("text")[0]).toBe("text");
    expect(names("row")[0]).toBe("row");
  });

  it("大文字と全角を区別しない", () => {
    expect(names("ＴＡＢＳ")).toEqual(names("tabs"));
  });

  it("属性名で見つかったときは、その属性を示す", () => {
    const hits = searchReference("placeholder");
    expect(hits).toContainEqual({ entry: { kind: "element", name: "input" }, attrs: ["placeholder"] });
    expect(names("placeholder")).toEqual(["input", "textarea"]);
  });

  it("大文字を含む属性名でも探せる", () => {
    for (const query of ["previewWidth", "previewwidth"]) {
      expect(searchReference(query)[0]).toEqual({ entry: { kind: "element", name: "component" }, attrs: ["previewWidth"] });
    }
  });

  it("空白で区切ると、すべての語を含むものに絞る", () => {
    expect(names("selected 縦")).toEqual(["select", "menu", "tabs", "calendar", "tabItem", "use"]);
    expect(names("tabs 存在しない語")).toEqual([]);
  });

  it("空の検索では何も返さない", () => {
    expect(searchReference("　 ")).toEqual([]);
  });
});
