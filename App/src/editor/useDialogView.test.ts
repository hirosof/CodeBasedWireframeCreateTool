import { expect, it } from "vitest";
import { nextTick, ref } from "vue";
import { parseScreen } from "../core/parse";
import { NO_DIALOG, useDialogView } from "./useDialogView";

const screenOf = (...names: string[]) =>
  parseScreen(`<screen>${names.map((name) => `<dialog name="${name}"/>`).join("")}</screen>`).screen;

function setup(...names: string[]) {
  const screen = ref(screenOf(...names));
  const file = ref(0);
  const entry = ref(0);
  const view = useDialogView(screen, file, entry);
  const shown = () => view.layers.value.map((dialog) => dialog.name);
  return { screen, file, entry, shown, selected: view.selected };
}

it("最初は1つ目を表示する", () => {
  expect(setup("a", "b").shown()).toEqual(["a"]);
  expect(setup().shown()).toEqual([]);
});

it("編集しても、選んだ表示を続ける", async () => {
  const { screen, selected, shown } = setup("a", "b");
  selected.value = 1;
  screen.value = screenOf("x", "a", "b");
  await nextTick();
  expect(shown()).toEqual(["b"]);

  selected.value = NO_DIALOG;
  screen.value = screenOf("a");
  await nextTick();
  expect(shown()).toEqual([]);
});

it("すべて消してから書き直すと、最初の表示に戻る", async () => {
  const { screen, selected, shown } = setup("a");
  selected.value = NO_DIALOG;
  screen.value = screenOf();
  await nextTick();
  screen.value = screenOf("a");
  await nextTick();
  expect(shown()).toEqual(["a"]);
});

it("画面ごとに選択を覚える", async () => {
  const { screen, file, entry, selected, shown } = setup("a", "b");
  const show = async (id: number, ...names: string[]) => {
    entry.value = id;
    screen.value = screenOf(...names);
    await nextTick();
  };
  selected.value = 1;
  await show(1, "a", "b");
  expect(shown()).toEqual(["a"]);
  selected.value = NO_DIALOG;
  await show(2);
  await show(0, "a", "b");
  expect(shown()).toEqual(["b"]);
  await show(1, "a", "b");
  expect(shown()).toEqual([]);

  // 開き直すと、覚えた選択も消す
  file.value++;
  await show(0, "a", "b");
  await show(1, "a", "b");
  expect(shown()).toEqual(["a"]);
});

it("別のファイルでは、同じ名前があっても最初の表示に戻す", async () => {
  const { screen, file, selected, shown } = setup("a", "b");
  selected.value = 1;
  file.value++;
  screen.value = screenOf("c", "b");
  await nextTick();
  expect(shown()).toEqual(["c"]);
});
