import { describe, expect, it } from "vitest";
import { countAdded, importEntries, planImport } from "./importEntries";
import { joinProject, splitProject } from "./project";

function split(source: string) {
  const result = splitProject(source);
  if ("errors" in result) throw new Error(result.errors[0].message);
  return result.project;
}
/** 名前で選ぶ */
function setup(current: string, source: string, ...names: string[]) {
  const project = split(`<project>${current}</project>`);
  const { entries } = split(source.startsWith("<project") ? source : `<project>${source}</project>`);
  const ids = new Set(entries.filter(({ code }) => names.some((name) => code.includes(`name="${name}"`))).map(({ id }) => id));
  const plan = planImport(project, entries, ids);
  const result = importEntries(project, entries, ids);
  return { plan, id: result.id, added: result.project.entries.slice(project.entries.length).map(({ code }) => code), result };
}
const component = (name: string, inner = "") => `<component name="${name}">${inner}</component>`;
const use = (name: string) => `<use component="${name}"/>`;

describe("使っている共通部品", () => {
  const SOURCE = component("a", use("b")) + component("b", use("c")) + component("c") + component("d") + `<screen name="s">${use("a")}</screen>`;

  it("間接に使うものも一緒に加え、使っている項目を示す", () => {
    const { plan, added } = setup("", SOURCE, "s");
    expect(plan.map(({ name, included, usedBy }) => [name, included, usedBy])).toEqual([
      ["a", true, "s"],
      ["b", true, "a"],
      ["c", true, "b"],
      ["d", false, null],
      ["s", true, null],
    ]);
    expect(added).toHaveLength(4);
    expect(countAdded(plan)).toBe(4);
  });

  it("元のファイルにもないものを呼び出していても、そのまま加える", () => {
    expect(setup("", component("a", use("x")), "a").added).toEqual([component("a", use("x"))]);
  });

  it("互いに呼び出していても、選んだ1つは外せる", () => {
    const { plan } = setup("", component("a", use("b")) + component("b", use("a")), "a");
    expect(plan.map(({ included, usedBy }) => [included, usedBy])).toEqual([[true, null], [true, "a"]]);
  });
});

describe("フォルダー", () => {
  const inFolder = (name: string, folder: string, inner = "") =>
    `<component name="${name}" folder="${folder}">${inner}</component>`;

  it("元のフォルダーを保ち、今あるフォルダーなら、その最後に置く", () => {
    const { plan, id, result } = setup(
      inFolder("a", "P") + component("b"),
      inFolder("c", "P") + inFolder("d", "Q") + component("e"),
      "c",
      "d",
      "e",
    );
    expect(plan.map(({ folder }) => folder)).toEqual(["P", "Q", ""]);
    expect(result.project.entries.map(({ code }) => code)).toEqual([
      inFolder("a", "P"),
      inFolder("c", "P"),
      component("b"),
      inFolder("d", "Q"),
      component("e"),
    ]);
    expect(result.project.entries.find((entry) => entry.id === id)!.code).toContain('"c"');
  });

  it("フォルダーだけが違う共通部品は、同じものとみなす", () => {
    const { plan, added } = setup(inFolder("a", "P", "<text>1</text>"), component("a", "<text>1</text>") + inFolder("b", "Q"), "a", "b");
    expect(plan.map(({ existing }) => existing)).toEqual(["a", null]);
    expect(added).toEqual([inFolder("b", "Q")]);
    expect(setup(component("a"), inFolder("a", "Q"), "a").added).toEqual([]);
  });
});

describe("名前の重なり", () => {
  it("中身が違えば番号を付け、加えたものの use だけを合わせる", () => {
    const { plan, added, result } = setup(
      component("a", "<text>旧</text>") + `<screen name="s">${use("a")}</screen>`,
      component("a", "<text>新</text>") + `<screen name="s">${use("a")}</screen>`,
      "s",
    );
    expect(plan.map(({ newName }) => newName)).toEqual(["a (2)", "s (2)"]);
    const codes = result.project.entries.map(({ code }) => code);
    expect(codes).toEqual([
      component("a", "<text>旧</text>"),
      component("a (2)", "<text>新</text>"),
      `<screen name="s">${use("a")}</screen>`,
      `<screen name="s (2)">${use("a (2)")}</screen>`,
    ]);
    expect(added).toHaveLength(2);
  });

  it("字下げを除いて同じなら、今あるものを使う", () => {
    const { plan, id, added } = setup(
      '<component name="a">\n<text/>\n</component>',
      '<project>\n  <component name="a">\n      <text/>\n  </component>\n</project>',
      "a",
    );
    expect(plan[0]).toMatchObject({ included: true, existing: "a", newName: null });
    expect([countAdded(plan), id, added]).toEqual([0, null, []]);
  });

  it("書き方が同じでも、使っているものが違えば別のものとして加える", () => {
    const { plan } = setup(
      component("a", use("b")) + component("b", "<text>旧</text>"),
      component("a", use("b")) + component("b", "<text>新</text>"),
      "a",
    );
    expect(plan.map(({ newName, existing }) => [newName, existing])).toEqual([["a (2)", null], ["b (2)", null]]);
  });

  it("前に番号を付けて取り込んだものと同じなら、それを使う", () => {
    const current = component("a", "<text>別</text>") + component("b", "<text>別</text>");
    const source = component("a", use("b")) + component("b", "<row/>") + `<screen name="s">${use("a")}</screen>`;
    const first = setup(current, source, "a").result.project.entries.map(({ code }) => code).join("");
    const { plan, added } = setup(first, source, "s");
    expect(plan.map(({ newName, existing }) => [newName, existing])).toEqual([[null, "a (2)"], [null, "b (2)"], [null, null]]);
    expect(added).toEqual([`<screen name="s">${use("a (2)")}</screen>`]);
    expect(countAdded(plan)).toBe(1);
  });

  it("同じ名前のものを、番号の付いたものより先に使う", () => {
    expect(setup(component("a (2)") + component("a"), component("a"), "a").plan[0].existing).toBe("a");
  });

  it("番号の付いたものでも、中身か使っているものが違えば使わない", () => {
    const current = component("a", "<text/>") + component("a (2)", use("c")) + component("c", "<text/>");
    expect(setup(current, component("a", "<row/>"), "a").plan[0].newName).toBe("a (3)");
    const { plan } = setup(current, component("a", use("b")) + component("b", "<text/>"), "a");
    expect(plan.map(({ newName, existing }) => [newName, existing])).toEqual([["a (3)", null], [null, null]]);
  });

  it("名前が違うだけのものは、同じとみなさない", () => {
    expect(setup(component("b"), component("a"), "a").plan[0].existing).toBeNull();
  });

  it("使っているものが元になくても、今のプロジェクトのものと同じ書き方なら同じとみなす", () => {
    expect(setup(component("a", use("b")) + component("b"), component("a", use("b")), "a").plan[0].existing).toBe("a");
  });

  it("付けた番号が、後から加えるものと重ならない", () => {
    const { plan } = setup(component("a"), component("a", "<text/>") + component("a (2)", use("a")), "a", "a (2)");
    expect(plan.map(({ newName }) => newName)).toEqual(["a (3)", null]);
  });

  it("入れ替わるように名前が変わっても、use を取り違えない", () => {
    const { added } = setup(
      component("a") + component("a (2)"),
      component("a", "<text/>") + component("a (2)", "<row/>") + component("z", use("a") + use("a (2)")),
      "z",
    );
    expect(added[2]).toBe(component("z", use("a (3)") + use("a (4)")));
  });

  it("名前のないものと、同じ名前の2つ目も加える", () => {
    const { added } = setup("", "<component><text/></component>" + component("a") + component("a", "<row/>"), "a");
    expect(added).toEqual([component("a"), component("a (2)", "<row/>")]);
  });
});

it("前後のコメントは入れず、中のコメントは残す。字下げは合わせる", () => {
  const project = split('<project>\n    <component name="a"/>\n</project>\n');
  const { entries } = split('<project>\n  <!-- 見出し -->\n\n  <!-- 説明 -->\n  <component name="b">\n    <!-- 中 -->\n    <text/>\n  </component> <!-- 行末 -->\n</project>');
  const { project: next } = importEntries(project, entries, new Set([0]));
  expect(joinProject(next)).toBe(
    '<project>\n    <component name="a"/>\n\n    <component name="b">\n      <!-- 中 -->\n      <text/>\n    </component>\n</project>\n',
  );
});

it("加えた最初の画面を示す。画面がなければ最初の共通部品", () => {
  const source = component("a") + '<screen name="s"/>';
  const { id, result } = setup("", source, "a", "s");
  expect(result.project.entries.find((entry) => entry.id === id)?.kind).toBe("screen");
  expect(setup("", source, "a").id).not.toBeNull();
});

it("名前が重なって付け直しても、param と set はそのまま写す", () => {
  const read = (source: string) => {
    const result = splitProject(source);
    if ("errors" in result) throw new Error(result.errors[0].message);
    return result.project;
  };
  const component = (initial: string) => `<component name="a"><param name="x" default="${initial}"/><text>{x}</text></component>`;
  const current = read(`<project>${component("1")}</project>`);
  const { entries } = read(
    `<project>${component("2")}<screen name="s"><use component="a"><set name="x" value="a"/></use></screen></project>`,
  );
  const { project } = importEntries(current, entries, new Set([entries[1].id]));
  expect(project.entries.map(({ code }) => code)).toEqual([
    component("1"),
    component("2").replace('"a"', '"a (2)"'),
    '<screen name="s"><use component="a (2)"><set name="x" value="a"/></use></screen>',
  ]);
});
