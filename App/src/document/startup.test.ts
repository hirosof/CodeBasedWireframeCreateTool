import { expect, it } from "vitest";
import { decideStartup, mergeSnapshot } from "./startup";
import { NEW_SCREEN, createState } from "./useDocument";

const saved = createState("保存済み");
const unsaved = { ...createState("前"), code: "未保存" };

it.each([
  ["初回はサンプル", null, "restore", true, "サンプル", false],
  ["続きを開く", unsaved, "restore", true, "未保存", false],
  ["新規で始める", saved, "new", true, NEW_SCREEN, false],
  ["新規でも未保存があれば確認する", unsaved, "new", true, NEW_SCREEN, true],
  ["2つ目のタブは続きを開かない", unsaved, "restore", false, NEW_SCREEN, false],
] as const)("%s", (_, draft, startup, primary, code, asks) => {
  const result = decideStartup({ draft, startup, primary, sample: "サンプル" });
  expect(result.initial.code).toBe(code);
  expect(result.recoverable !== null).toBe(asks);
});

it("閉じる瞬間の控えに、同じファイルの参照だけを補う", () => {
  const draft = { ...createState("前"), name: "a.wfdata", fileRef: "参照" };
  const { fileRef: _, ...snapshot } = { ...draft, code: "最新" };
  expect(mergeSnapshot(draft, snapshot)).toEqual({ ...draft, code: "最新" });
  expect(mergeSnapshot(draft, { ...snapshot, name: "b.wfdata" }).fileRef).toBeNull();
  expect(mergeSnapshot(null, snapshot)).toMatchObject({ code: "最新", fileRef: null });
});
