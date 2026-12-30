import { describe, expect, it } from "vitest";
import { groupByFolder } from "./folders";
import { createProjectParser, splitProject } from "./project";

function read(content: string) {
  const result = splitProject(`<project>${content}</project>`);
  if ("errors" in result) throw new Error(result.errors[0].message);
  return [...createProjectParser()(result.project.entries).values()];
}

describe("フォルダーにまとめる", () => {
  it("離れて書いた項目も1つにまとめ、最初の項目が出てくる順に並べる", () => {
    const items = [
      { id: 0, folder: "" },
      { id: 1, folder: "PC" },
      { id: 2, folder: "スマホ" },
      { id: 3, folder: "PC" },
      { id: 4, folder: "" },
    ];
    const { folders, loose } = groupByFolder(items);
    expect(folders.map(({ name, items: inside }) => [name, inside.map(({ id }) => id)])).toEqual([
      ["PC", [1, 3]],
      ["スマホ", [2]],
    ]);
    expect(loose.map(({ id }) => id)).toEqual([0, 4]);
  });
});

describe("folder を読む", () => {
  it("名前の空白をまとめ、空なら書かなかったのと同じにする", () => {
    const results = read(
      '<screen name="a" folder=" 管理  画面 "/><screen name="b" folder=" "/><screen name="c"/><component name="d" folder="汎用"/>',
    );
    expect(results.map(({ folder }) => folder)).toEqual(["管理 画面", "", "", "汎用"]);
    expect(results.flatMap(({ diagnostics }) => diagnostics)).toEqual([]);
  });

  it("「/」があれば警告し、そのまま名前にする", () => {
    const [{ folder, diagnostics }] = read('<screen name="a" folder="PC/管理"/>');
    expect(folder).toBe("PC/管理");
    expect(diagnostics).toMatchObject([
      { severity: "warning", from: 17, to: 31, message: expect.stringContaining("「/」は使えません") },
    ]);
  });

  it("フォルダーが違っても、同じ名前はエラーにする", () => {
    const results = read('<screen name="一覧" folder="PC"/><screen name="一覧" folder="スマホ"/>');
    expect(results[1].diagnostics).toMatchObject([{ severity: "error", message: expect.stringContaining("ほかにもあります") }]);
  });

  it("XML に誤りがある間は、直前のフォルダーに置いておく", () => {
    const parse = createProjectParser();
    const entry = (code: string) => [{ id: 0, kind: "screen" as const, code }];
    parse(entry('<screen name="a" folder="PC"/>'));
    expect(parse(entry('<screen name="a" folder="スマホ"><text></screen>')).get(0)!.folder).toBe("PC");
    // 最初から誤りがあれば、読み取れる名前を使う
    expect(createProjectParser()(entry('<screen name="a" folder="スマホ"><text></screen>')).get(0)!.folder).toBe("スマホ");
  });

  it("1画面のファイルでは使わず、警告もしない", () => {
    const code = '<screen name="a" folder="PC/管理"/>';
    const result = createProjectParser()([{ id: 0, kind: "screen", code }], false).get(0)!;
    expect(result).toMatchObject({ folder: "", diagnostics: [] });
  });
});
