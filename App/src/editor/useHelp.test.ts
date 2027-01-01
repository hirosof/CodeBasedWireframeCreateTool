import { expect, it } from "vitest";
import { useHelp } from "./useHelp";

const tabs = { element: "tabs", attr: null };

it("カーソルのある要素を開き、同じ場所でもう一度押すとプレビューに戻る", () => {
  const help = useHelp();
  help.openAt(tabs);
  expect(help.visible.value).toBe(true);
  expect(help.page.value).toEqual({ kind: "element", name: "tabs" });
  help.openAt({ ...tabs });
  expect(help.visible.value).toBe(false);
  help.openAt(tabs);
  expect(help.visible.value).toBe(true);
});

it("別の要素や属性に移っていれば、その説明に切り替える", () => {
  const help = useHelp();
  help.openAt(tabs);
  help.openAt({ element: "tabs", attr: "selected" });
  expect(help.visible.value).toBe(true);
  expect(help.page.value).toEqual({ kind: "element", name: "tabs", attr: "selected" });
});

it("自分でほかの項目を開いた後は、F1 でカーソルの要素に戻る", () => {
  const help = useHelp();
  help.openAt(tabs);
  help.open({ kind: "element", name: "item" });
  help.openAt(tabs);
  expect(help.visible.value).toBe(true);
  expect(help.page.value).toEqual({ kind: "element", name: "tabs" });
});

it.each([null, { element: "unknown", attr: "a" }])("要素が分からなければ、検索を消して一覧を開く", (location) => {
  const help = useHelp();
  help.query.value = "表";
  help.openAt(location);
  expect(help.page.value).toEqual({ kind: "index", section: "syntax" });
  expect(help.query.value).toBe("");
});

it("コード欄の外では、開いていた項目のまま切り替える", () => {
  const help = useHelp();
  help.open({ kind: "topic", id: "size" });
  help.toggle();
  expect(help.visible.value).toBe(true);
  expect(help.page.value).toEqual({ kind: "topic", id: "size" });
  help.toggle();
  expect(help.visible.value).toBe(false);
});
