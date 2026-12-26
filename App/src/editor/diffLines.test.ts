import { expect, it } from "vitest";
import { diffLines } from "./diffLines";

it.each([
  ["同じ", "a\nb", "a\nb", []],
  ["行ごとに分ける", '<a x="1"/>\n<b/>\n<a x="1"/>', '<a x="22"/>\n<b/>\n<a x="22"/>', [[6, 7, "22"], [22, 23, "22"]]],
  ["繰り返す文字", "aa", "aaa", [[2, 2, "a"]]],
  ["行数が違う", "a\nb\nc", "a\nc", [[2, 4, ""]]],
] as const)("%s", (_, before, after, expected) => {
  expect(diffLines(before, after).map(({ from, to, insert }) => [from, to, insert])).toEqual(expected);
});
