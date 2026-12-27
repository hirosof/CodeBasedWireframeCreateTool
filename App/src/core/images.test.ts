import { expect, it } from "vitest";
import { planImages } from "./images";
import { parseScreen } from "./parse";

const source = (name: string, xml = "") => ({
  fileTitle: name,
  screen: parseScreen(`<screen>${xml}</screen>`).screen,
});
const names = (...sources: Parameters<typeof planImages>[0]) =>
  planImages(sources).map((image) => image.fileName);

it("dialog なしと、dialog を1つずつ表示した状態を並べる", () => {
  const images = planImages([
    source("一覧", '<dialog name="編集"><dialog name="破棄"/></dialog><dialog name="削除"/>'),
    source("設定"),
  ]);
  expect(images.map(({ fileName }) => fileName)).toEqual([
    "一覧.png",
    "一覧_編集.png",
    "一覧_編集_破棄.png",
    "一覧_削除.png",
    "設定.png",
  ]);
  expect(images.map(({ dialogs }) => dialogs.map(({ name }) => name))).toEqual([
    [],
    ["編集"],
    ["編集", "破棄"],
    ["削除"],
    [],
  ]);
});

it("重なる名前に番号を付ける", () => {
  expect(names(source("a"), source("A"), source("a"), source("a/b"), source("a_b"))).toEqual([
    "a.png",
    "A (2).png",
    "a (3).png",
    "a_b.png",
    "a_b (2).png",
  ]);
  expect(names(source("a", '<dialog name="b"/>'), source("a_b"), source(""))).toEqual([
    "a.png",
    "a_b.png",
    "a_b (2).png",
    "無題.png",
  ]);
});

it("壊れた画面は除く", () => {
  expect(names({ fileTitle: "壊れた", screen: null }, source("a"))).toEqual(["a.png"]);
});

it("dialog の exportName を、名前の代わりに使う", () => {
  const xml =
    '<dialog name="編集" exportName="edit"><dialog name="破棄"/><dialog title="確認" exportName="a/b"/></dialog><dialog name="削除" exportName=" "/>';
  expect(names(source("user-list", xml))).toEqual([
    "user-list.png",
    "user-list_edit.png",
    "user-list_edit_破棄.png",
    "user-list_edit_a_b.png",
    "user-list_削除.png",
  ]);
});
