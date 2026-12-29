import { expect, it } from "vitest";
import { describeScreenSize } from "./screenSize";

it.each([
  [240, null, 240, "440 × 240", "", null],
  [240, null, 240.3, "440 × 240", "", null],
  [240, null, 290, "440 × 290", "（指定 240、+50）", { height: 240, isLimit: false }],
  [null, null, 290, "440 × 290", "（高さ自動）", null],
  [null, 300, 290, "440 × 290", "（高さ自動）", null],
  [null, 300, 300.3, "440 × 300", "（高さ自動）", null],
  [null, 240, 290, "440 × 290", "（上限 240、+50）", { height: 240, isLimit: true }],
])("高さ %s、上限 %s の画面が %s で描画されたとき", (height, maxHeight, actual, text, detail, exceeded) => {
  expect(describeScreenSize({ width: 440, height, maxHeight }, actual)).toEqual({ text, detail, exceeded });
});
