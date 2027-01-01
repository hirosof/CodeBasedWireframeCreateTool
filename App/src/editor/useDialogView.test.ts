import { expect, it } from "vitest";
import { nextTick, ref, shallowRef } from "vue";
import type { Screen } from "../core/model";
import { parseScreen } from "../core/parse";
import { NO_DIALOG, useDialogView } from "./useDialogView";

const dialogs = (names: string[]) => names.map((name) => `<dialog name="${name}"/>`).join("");
const screenOf = (...names: string[]) => parseScreen(`<screen><text>背景</text>${dialogs(names)}</screen>`).screen;
/** 背景に部品がない画面 */
const bareOf = (...names: string[]) => parseScreen(`<screen>${dialogs(names)}</screen>`).screen;

function setup(first: Screen | null) {
  const screen = ref(first);
  const file = shallowRef({});
  const entry = ref(0);
  const view = useDialogView(screen, file, entry);
  const shown = () => view.layers.value.map((dialog) => dialog.name);
  const edit = async (next: Screen | null) => {
    screen.value = next;
    await nextTick();
  };
  const show = async (id: number, next: Screen | null) => {
    entry.value = id;
    await edit(next);
  };
  return { file, shown, edit, show, selected: view.selected };
}

it("最初は背景だけを表示する", () => {
  expect(setup(screenOf("a", "b")).shown()).toEqual([]);
  expect(setup(screenOf()).shown()).toEqual([]);
});

it("背景に部品がなければ、最初から1つ目を表示する", async () => {
  const { shown, show } = setup(bareOf("a", "b"));
  expect(shown()).toEqual(["a"]);
  await show(1, screenOf("c"));
  expect(shown()).toEqual([]);
  await show(2, bareOf("d"));
  expect(shown()).toEqual(["d"]);
});

it("書き足した dialog に切り替える", async () => {
  const { selected, shown, edit } = setup(screenOf());
  await edit(screenOf("a"));
  expect(shown()).toEqual(["a"]);
  await edit(screenOf("a", "b"));
  expect(shown()).toEqual(["b"]);

  selected.value = NO_DIALOG;
  await edit(screenOf("x", "a", "b"));
  expect(shown()).toEqual(["x"]);
  // 名前を直しても続ける
  await edit(screenOf("y", "a", "b"));
  expect(shown()).toEqual(["y"]);
});

it("編集しても、選んだ表示を続ける", async () => {
  const { selected, shown, edit } = setup(screenOf("x", "a", "b"));
  selected.value = 2;
  await edit(screenOf("a", "b"));
  expect(shown()).toEqual(["b"]);

  selected.value = NO_DIALOG;
  await edit(screenOf("a", "c"));
  expect(shown()).toEqual([]);
});

it("表示中の dialog を消すと、最初の表示に戻す", async () => {
  const { selected, shown, edit } = setup(screenOf("a", "b"));
  selected.value = 1;
  await edit(screenOf("a"));
  expect(shown()).toEqual([]);
  selected.value = 0;
  await edit(screenOf());
  await edit(screenOf("a"));
  expect(shown()).toEqual(["a"]);
});

it("描けるようになったときは、書き足したとみなさない", async () => {
  const { selected, shown, edit, show } = setup(null);
  await edit(screenOf("a"));
  expect(shown()).toEqual([]);
  selected.value = 0;
  await edit(null);
  await edit(screenOf("a"));
  expect(shown()).toEqual(["a"]);

  await show(1, null);
  await edit(screenOf("b"));
  expect(shown()).toEqual([]);
});

it("画面ごとに選択を覚える", async () => {
  const { file, selected, shown, show } = setup(screenOf("a", "b"));
  selected.value = 1;
  await show(1, screenOf("a", "b"));
  expect(shown()).toEqual([]);
  await show(2, screenOf());
  await show(0, screenOf("a", "b"));
  expect(shown()).toEqual(["b"]);
  // 見ていない間に共通部品で増えても、切り替えない
  await show(1, screenOf("a", "b", "c"));
  expect(shown()).toEqual([]);

  // 開き直すと、覚えた選択も消す
  file.value = {};
  await show(0, screenOf("a", "b"));
  expect(shown()).toEqual([]);
});

it("別のファイルでは、同じ名前があっても最初の表示に戻す", async () => {
  const { file, selected, shown, edit } = setup(screenOf("a", "b"));
  selected.value = 1;
  const first = file.value;
  file.value = {};
  await edit(screenOf("c", "b", "d"));
  expect(shown()).toEqual([]);

  // 元のファイルに戻ると、選んでいたものに戻る
  selected.value = 2;
  file.value = first;
  await edit(screenOf("a", "b"));
  expect(shown()).toEqual(["b"]);
});
