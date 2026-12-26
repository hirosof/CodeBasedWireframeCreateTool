import { expect, it } from "vitest";
import { locate } from "./locate";

/** `|` の位置を調べる */
function at(marked: string) {
  const position = marked.indexOf("|");
  return locate(marked.replace("|", ""), position);
}

it.each([
  ["<screen><ta|bs></tabs></screen>", "tabs", null],
  ["<screen>|<tabs></tabs></screen>", "tabs", null],
  ["<screen><tabs></tabs>|</screen>", "tabs", null],
  ["<screen><tabs></ta|bs></screen>", "tabs", null],
  ["<screen>\n  |\n  <tabs></tabs></screen>", "screen", null],
  ["<screen><text>文|字</text></screen>", "text", null],
  ["<screen><text>A &am|p; B</text></screen>", "text", null],
  ["<screen><row><!-- メ|モ --></row></screen>", "row", null],
  ['<screen><input lab|el="氏名" /></screen>', "input", "label"],
  ['<screen><input label="氏|名" /></screen>', "input", "label"],
  ['<screen><input label="氏名"| /></screen>', "input", "label"],
  ['<screen><input |label="氏名" /></screen>', "input", "label"],
  ['<screen><box title="a"><te|xt>b</text></box></screen>', "text", null],
  ["<screen><unk|nown /></screen>", "unknown", null],
])("%s", (source, element, attr) => {
  expect(at(source)).toEqual({ element, attr });
});

it.each([
  ["<screen><row><tabs sel|", "tabs", "sel"],
  ["<screen><row><tabs|", "tabs", null],
  ['<screen><row><button variant="|</row></screen>', "button", "variant"],
])("書きかけの XML でも調べられる: %s", (source, element, attr) => {
  expect(at(source)).toEqual({ element, attr });
});

it.each(["|", "\n|\n<screen></screen>", "<screen></screen>\n\n|"])("要素の外では null: %j", (source) => {
  expect(at(source)).toBeNull();
});
