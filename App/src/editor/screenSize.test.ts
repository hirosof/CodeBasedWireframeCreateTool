import { expect, it } from "vitest";
import { describeScreenSize } from "./screenSize";

it.each([
  [240, 240, "440 × 240", "", false],
  [240, 240.3, "440 × 240", "", false],
  [240, 290, "440 × 290", "（指定 240、+50）", true],
  [null, 290, "440 × 290", "（高さ自動）", false],
])("高さ %s の画面が %s で描画されたとき", (height, actual, text, detail, extended) => {
  expect(describeScreenSize({ width: 440, height }, actual)).toEqual({ text, detail, extended });
});
