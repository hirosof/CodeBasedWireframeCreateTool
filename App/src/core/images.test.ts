import { expect, it } from "vitest";
import { planImages } from "./images";
import { parseScreen } from "./parse";

const source = (name: string, xml = "", kind: "screen" | "component" = "screen", folder = "") => ({
  kind,
  folder,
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
  expect(names({ kind: "screen", folder: "", fileTitle: "壊れた", screen: null }, source("a"))).toEqual(["a.png"]);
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

it("dialog だけの共通部品では、dialog なしの画像を作らない。画面では作る", () => {
  const xml = '<dialog name="確認"/>';
  expect(names(source("a", xml, "component"), source("c", "", "component"))).toEqual(["a_確認.png", "c.png"]);
  expect(names(source("b", xml))).toEqual(["b.png", "b_確認.png"]);
});

it("画面と共通部品の両方があるときだけフォルダーを分け、名前の重なりはフォルダーごとに調べる", () => {
  const component = source("a", "", "component");
  expect(names(source("a"), source("A"), component, component)).toEqual([
    "screens/a.png",
    "screens/A (2).png",
    "components/a.png",
    "components/a (2).png",
  ]);
  expect(names({ ...source("b"), screen: null }, component)).toEqual(["a.png"]);
});

it("一覧のフォルダーでも分け、名前の重なりはその中だけで調べる", () => {
  const pc = source("一覧", '<dialog name="編集"/>', "screen", "PC");
  const component = source("検索欄", "", "component", "汎用");
  expect(names(source("一覧"), pc, component)).toEqual([
    "screens/一覧.png",
    "screens/PC/一覧.png",
    "screens/PC/一覧_編集.png",
    "components/汎用/検索欄.png",
  ]);
  // すべて同じフォルダーでも作る。1枚だけなら作らない
  expect(names(pc)).toEqual(["PC/一覧.png", "PC/一覧_編集.png"]);
  expect(names(component)).toEqual(["検索欄.png"]);
  expect(names({ ...pc, screen: null }, component)).toEqual(["検索欄.png"]);
  // 使えない文字を置き換えて同じになったフォルダーは、1つにまとめる
  expect(names(source("a", "", "screen", "x/y"), source("a", "", "screen", "X_y"))).toEqual(["x_y/a.png", "X_y/a (2).png"]);
});

it("高さが auto の共通部品だけを、中身の高さに合わせる", () => {
  const auto = (kind: "screen" | "component", xml: string) => ({
    kind,
    folder: "",
    fileTitle: "a",
    screen: parseScreen(`<screen height="auto">${xml}</screen>`).screen,
  });
  const fits = (item: Parameters<typeof planImages>[0][number]) => planImages([item]).map(({ fit }) => fit);
  expect(fits(auto("component", '<text>1</text><dialog name="b"/>'))).toEqual([true, false]);
  expect(fits(auto("component", ""))).toEqual([false]);
  expect(fits(auto("screen", "<text>1</text>"))).toEqual([false]);
  expect(fits(source("a", "<text>1</text>", "component"))).toEqual([false]);
});
