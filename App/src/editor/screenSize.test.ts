import { expect, it } from "vitest";
import { addScale, describeScreenSize, explainExceeded } from "./screenSize";

it.each([
  [240, null, 240, "440 × 240", "", null],
  [240, null, 240.3, "440 × 240", "", null],
  [240, null, 290, "440 × 290", "（指定 240、+50）", { height: 240, isLimit: false, extra: 50 }],
  [null, null, 290, "440 × 290", "（高さ自動）", null],
  [null, 300, 290, "440 × 290", "（高さ自動）", null],
  [null, 300, 300.3, "440 × 300", "（高さ自動）", null],
  [null, 240, 290, "440 × 290", "（上限 240、+50）", { height: 240, isLimit: true, extra: 50 }],
])("高さ %s、上限 %s の画面が %s で描画されたとき", (height, maxHeight, actual, text, detail, exceeded) => {
  expect(describeScreenSize({ width: 440, height, maxHeight }, actual)).toEqual({ text, detail, exceeded });
});

it("高さを超えた理由を、指定と上限で書き分ける", () => {
  expect(explainExceeded({ height: 280, isLimit: false, extra: 64 })).toEqual([
    "指定した高さ：280",
    "実際の高さ：344（64 超えています）",
    "画面の端から端まで通る、太い破線が280の位置です。",
  ]);
  expect(explainExceeded({ height: 280, isLimit: true, extra: 64 })[0]).toBe("高さの上限：280");
});

it.each([
  ["", 1, ""],
  ["", 0.386, "（39%）"],
  ["（指定 240、+50）", 0.5, "（指定 240、+50、50%）"],
])("補足「%s」に、割合 %s を足す", (detail, scale, expected) => {
  expect(addScale(detail, scale)).toBe(expected);
});
