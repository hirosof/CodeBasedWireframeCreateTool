import { expect, it } from "vitest";
import { nextTick, shallowRef } from "vue";
import { useClosedFolders } from "./useClosedFolders";
import type { EntryView } from "./useEntries";

const item = (id: number, folder: string) => ({ id, kind: "screen", folder }) as EntryView;

it("ファイルごとに閉じたフォルダーを覚え、別の項目に移ると、そのフォルダーを開く", async () => {
  const current = shallowRef<EntryView | null>(item(0, "甲"));
  const revision = shallowRef({});
  const { closed, toggle } = useClosedFolders(current, revision);
  toggle("screen 甲");
  toggle("screen 乙");

  const first = revision.value;
  revision.value = {};
  current.value = item(0, "");
  await nextTick();
  expect([...closed.value]).toEqual([]);

  revision.value = first;
  current.value = item(0, "甲");
  await nextTick();
  expect([...closed.value]).toEqual(["screen 甲", "screen 乙"]);

  current.value = item(1, "乙");
  await nextTick();
  expect([...closed.value]).toEqual(["screen 甲"]);
});
