import { expect, it } from "vitest";
import { useReference } from "./useReference";

const tabs = { element: "tabs", attr: null };

it("カーソルのある要素を開き、同じ場所でもう一度押すとプレビューに戻る", () => {
  const reference = useReference();
  reference.openAt(tabs);
  expect(reference.visible.value).toBe(true);
  expect(reference.page.value).toEqual({ kind: "element", name: "tabs" });
  reference.openAt({ ...tabs });
  expect(reference.visible.value).toBe(false);
  reference.openAt(tabs);
  expect(reference.visible.value).toBe(true);
});

it("別の要素や属性に移っていれば、その説明に切り替える", () => {
  const reference = useReference();
  reference.openAt(tabs);
  reference.openAt({ element: "tabs", attr: "selected" });
  expect(reference.visible.value).toBe(true);
  expect(reference.page.value).toEqual({ kind: "element", name: "tabs", attr: "selected" });
});

it("自分でほかの項目を開いた後は、F1 でカーソルの要素に戻る", () => {
  const reference = useReference();
  reference.openAt(tabs);
  reference.open({ kind: "element", name: "item" });
  reference.openAt(tabs);
  expect(reference.visible.value).toBe(true);
  expect(reference.page.value).toEqual({ kind: "element", name: "tabs" });
});

it.each([null, { element: "unknown", attr: "a" }])("要素が分からなければ、検索を消して一覧を開く", (location) => {
  const reference = useReference();
  reference.query.value = "表";
  reference.openAt(location);
  expect(reference.page.value).toEqual({ kind: "index" });
  expect(reference.query.value).toBe("");
});

it("コード欄の外では、開いていた項目のまま切り替える", () => {
  const reference = useReference();
  reference.open({ kind: "topic", id: "size" });
  reference.toggle();
  expect(reference.visible.value).toBe(true);
  expect(reference.page.value).toEqual({ kind: "topic", id: "size" });
  reference.toggle();
  expect(reference.visible.value).toBe(false);
});
