import { expect, it } from "vitest";
import { indentWidth } from "./lineWrap";

it.each([
  ["<screen>", 0],
  ["    <main>", 4],
  ["\t\t<text>", 8],
  ["  \t<text>", 4],
  ["        ", 8],
  ["", 0],
])("字下げの幅を数える: %j", (line, width) => {
  expect(indentWidth(line, 4)).toBe(width);
});
