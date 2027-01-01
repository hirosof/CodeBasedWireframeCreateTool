import { expect, it } from "vitest";
import { nextTick, ref, shallowRef } from "vue";
import type { Screen } from "../core/model";
import { parseScreen } from "../core/parse";
import { useTabView } from "./useTabView";

const screenOf = (last: string, attr = "") =>
  parseScreen(`<screen><tabs${attr}><tabItem title="a"/><tabItem title="${last}"/></tabs></screen>`).screen;

function setup() {
  const screen = ref<Screen | null>(screenOf("b"));
  const file = shallowRef({});
  const entry = ref(0);
  const view = useTabView(screen, file, entry);
  const tabs = () => {
    const [node] = view.shown.value!.children;
    if (node.type !== "tabs") throw new Error("tabs がありません");
    return node;
  };
  return { screen, file, entry, selected: () => tabs().selected, press: (index: number) => view.choose(tabs().viewKey!, index) };
}

it("画面とファイルごとに覚え、別のファイルを開くと戻す", async () => {
  const { file, entry, selected, press } = setup();
  press(1);
  expect(selected()).toBe(1);
  entry.value = 1;
  expect(selected()).toBe(0);
  await nextTick();
  entry.value = 0;
  expect(selected()).toBe(1);
  const first = file.value;
  file.value = {};
  expect(selected()).toBe(0);
  await nextTick();
  file.value = first;
  expect(selected()).toBe(1);
});

it("見出しか selected を変えると戻し、書き戻しても前の選択に切り替えない", async () => {
  const { screen, selected, press } = setup();
  press(1);
  screen.value = screenOf("c");
  expect(selected()).toBe(0);
  await nextTick();
  screen.value = screenOf("b");
  expect(selected()).toBe(0);

  press(1);
  screen.value = screenOf("b", ' selected="a"');
  await nextTick();
  expect(selected()).toBe(0);
});
