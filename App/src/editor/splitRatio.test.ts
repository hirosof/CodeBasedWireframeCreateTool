import { expect, it } from "vitest";
import { clampRatio } from "./splitRatio";

it.each([
  [0.3, 2000, 0.3],
  [0, 1280, 0.25],
  [1, 1280, 0.75],
  // 両方は収まらない幅
  [0.8, 600, 0.5],
  // 幅が測れるまでは、保存した割合をそのまま使う
  [0.8, 0, 0.8],
  // 保存された値が壊れている
  [NaN, 1280, 0.5],
])("割合 %s、幅 %s のときは %s", (ratio, width, expected) => {
  expect(clampRatio(ratio, width)).toBe(expected);
});
