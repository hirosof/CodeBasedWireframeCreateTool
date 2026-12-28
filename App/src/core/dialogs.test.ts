import { describe, expect, it } from "vitest";
import { findAdded, followSelection, imageTitle, listDialogs } from "./dialogs";
import { parseScreen } from "./parse";

const views = (xml: string) => listDialogs(parseScreen(`<screen>${xml}</screen>`).screen!);
const named = (...names: string[]) => views(names.map((name) => `<dialog name="${name}"/>`).join(""));

describe("listDialogs", () => {
  it("name、title、番号の順で名前を決める", () => {
    const labels = views('<dialog name="a" title="b"/><dialog title="c"/><dialog/>').map((v) => v.label);
    expect(labels).toEqual(["a", "c", "ダイアログ3"]);
  });

  it("中の dialog は、外側と重ねて表示する", () => {
    const list = views('<dialog name="a"><dialog name="b"><dialog/></dialog></dialog><dialog name="c"/>');
    expect(list.map((view) => view.label)).toEqual(["a", "a › b", "a › b › ダイアログ3", "c"]);
    expect(list[1].layers.map((dialog) => dialog.name)).toEqual(["a", "b"]);
    expect(list[3].layers).toHaveLength(1);
  });

  it("dialog がなければ空", () => {
    expect(views("<text>a</text>")).toEqual([]);
  });
});

it("画像の名前は、画面と dialog の名前をつなぐ", () => {
  const list = views('<dialog name="a › b"><dialog name="c"/></dialog>');
  expect(imageTitle("一覧", undefined)).toBe("一覧");
  expect(imageTitle("一覧", list[1])).toBe("一覧_a › b_c");
  expect(imageTitle("", list[0])).toBe("無題_a › b");
});

describe("followSelection", () => {
  it.each([
    ["変化がない", named("a", "b"), 1, named("a", "b"), 1],
    ["前に追加した", named("a", "b"), 1, named("x", "a", "b"), 2],
    ["名前を変えた", named("a", "b"), 1, named("a", "c"), 1],
    ["前のものを消した", named("a", "b"), 1, named("b"), 0],
    ["選んでいたものを消した", named("a", "b", "c"), 1, named("a", "c"), null],
    ["同じ名前がある", named("a", "a"), 1, named("a", "a"), 1],
  ])("%s", (_, before, selected, after, expected) => {
    expect(followSelection(before, selected, after)).toBe(expected);
  });
});

describe("findAdded", () => {
  const nested = views('<dialog name="a"><dialog name="b"/></dialog>');
  it.each([
    ["初めて書いた", [], named("a"), 0],
    ["前に書いた", named("a", "b"), named("x", "a", "b"), 0],
    ["間に書いた", named("a", "b"), named("a", "x", "b"), 1],
    ["一度に複数書いた", named("a"), named("a", "x", "y"), 1],
    ["入れ子ごと書いた", [], nested, 0],
    ["中に書いた", named("a"), nested, 1],
    ["複製した", named("a", "b"), named("a", "a", "b"), 1],
    ["入れ子ごと複製した", nested, [...nested, ...nested], 2],
    ["名前を変えた", named("a"), named("b"), null],
    ["消した", named("a", "b"), named("b"), null],
    ["変化がない", named("a"), named("a"), null],
  ])("%s", (_, before, after, expected) => {
    expect(findAdded(before, after)).toBe(expected);
  });
});
