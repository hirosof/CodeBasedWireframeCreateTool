import { expect, it } from "vitest";
import type { WfNode } from "./model";
import { parseScreen } from "./parse";
import { switchTabs } from "./switchTabs";

const TABS = '<tabs><tabItem title="a"><text>1</text></tabItem><tabItem title="b"><text>2</text></tabItem></tabs>';
const parse = (body: string) => parseScreen(`<screen>${body}</screen>`).screen!;
const listSelected = (nodes: WfNode[]) => nodes.flatMap((node) => (node.type === "tabs" ? [node.selected] : []));

it("同じ形の tabs が並んでいても、選んだものだけを切り替え、元の画面は変えない", () => {
  const screen = parse(TABS + TABS);
  const { keys } = switchTabs(screen, new Map());
  expect(new Set(keys).size).toBe(2);
  const changed = switchTabs(screen, new Map([[keys[1], 1]]));
  expect(listSelected(changed.screen.children)).toEqual([0, 1]);
  expect(changed.keys).toEqual(keys);
  expect(listSelected(screen.children)).toEqual([0, 0]);
});

it("表、box、dialog、ほかのタブの中の tabs も探す", () => {
  const outer = `<tabs><tabItem title="x"/><tabItem title="y">${TABS}</tabItem></tabs>`;
  const screen = parse(
    `<table><tr><td>${TABS}</td></tr></table><box title="t" open="false">${TABS}</box>${outer}<dialog>${TABS}<dialog>${TABS}</dialog></dialog>`,
  );
  expect(switchTabs(screen, new Map()).keys).toHaveLength(6);
});

it("見出しか selected を書き換えると、目印が変わる。中身では変わらない", () => {
  const keyOf = (body: string) => switchTabs(parse(body), new Map()).keys[0];
  const key = keyOf(TABS);
  expect(keyOf(TABS.replace("1", "9"))).toBe(key);
  expect(keyOf(TABS.replace('"b"', '"c"'))).not.toBe(key);
  expect(keyOf(TABS.replace("<tabs>", '<tabs selected="b">'))).not.toBe(key);
});

it("見出しだけの tabs は切り替えない", () => {
  const screen = parse("<tabs><item>a</item><item>b</item></tabs>");
  expect(switchTabs(screen, new Map())).toEqual({ screen, keys: [] });
});
