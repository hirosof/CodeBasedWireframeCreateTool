import { CompletionContext } from "@codemirror/autocomplete";
import { xml } from "@codemirror/lang-xml";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { completeDialogButtons } from "./dialogButtons";

/** 「|」の位置で補完を開く */
function complete(source: string, explicit: boolean) {
  const pos = source.indexOf("|");
  const state = EditorState.create({ doc: source.replace("|", ""), extensions: [xml()] });
  return completeDialogButtons(new CompletionContext(state, pos, explicit));
}

describe("候補を出す", () => {
  it.each([
    ["「<」を書いた直後", "<screen><dialog>\n  <|\n</dialog></screen>", false],
    ["要素名の途中", "<screen><dialog><bu|</dialog></screen>", false],
    ["部品の後ろ", "<screen><dialog><text>a</text><|</dialog></screen>", false],
    ["閉じた部品の後ろ", "<screen><dialog><input/><|</dialog></screen>", false],
    ["重ねた dialog", "<screen><dialog><dialog><|</dialog></dialog></screen>", false],
    ["重ねた dialog の後ろ", "<screen><dialog><dialog></dialog><|</dialog></screen>", false],
    ["何も書かずに開いた", "<screen><dialog>\n  |\n</dialog></screen>", true],
    ["開始タグの直後", "<screen><dialog>|</dialog></screen>", true],
    ["部品の直後", "<screen><dialog><text>a</text>|</dialog></screen>", true],
  ])("%s", (_, source, explicit) => {
    expect(complete(source, explicit)?.options.map((option) => option.displayLabel)).toEqual([
      "OK",
      "OK／キャンセル",
      "はい／いいえ",
      "はい／いいえ／キャンセル",
      "保存する／保存しない／キャンセル",
    ]);
  });
});

describe("候補を出さない", () => {
  it.each([
    ["画面の直下", "<screen><|</screen>", false],
    ["dialog の外", "<screen><dialog></dialog>|</screen>", true],
    ["空の dialog の外", "<screen><dialog/>|</screen>", true],
    ["dialog の中の部品", "<screen><dialog><row><|</row></dialog></screen>", false],
    ["文字の途中", "<screen><dialog><text>a|</text></dialog></screen>", true],
    ["開始タグの中", "<screen><dialog |></dialog></screen>", true],
    ["閉じタグの中", "<screen><dialog></|</dialog></screen>", true],
    ["コメントの中", "<screen><dialog><!-- | --></dialog></screen>", true],
    ["開いていない", "<screen><dialog>\n|\n</dialog></screen>", false],
  ])("%s", (_, source, explicit) => {
    expect(complete(source, explicit)).toBeNull();
  });
});

it("「<」から置き換える", () => {
  expect(complete("<screen><dialog><bu|</dialog></screen>", false)!.from).toBe(16);
});
