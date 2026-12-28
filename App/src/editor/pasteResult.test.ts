import { expect, it } from "vitest";
import { readPasted } from "../core/pasted";
import { splitProject } from "../core/project";
import { describePasted } from "./pasteResult";

const result = splitProject('<project><component name="a"/></project>');
const project = "project" in result ? result.project : null;

const describeAs = (target: "file" | "project", source: string) => {
  const { accepted, message } = describePasted(readPasted(source), target === "file" ? null : project);
  return [accepted !== null, message];
};

it.each([
  ["", false, ""],
  ["<screen/>", true, "画面1つ"],
  ["<screen><row></screen>", true, "XML に誤り"],
  ["<project><screen/></project>", true, "プロジェクト（画面1つ、共通部品0つ）"],
  ["<project><screen></project>", true, "画面ごとに分けずに"],
  ["<component/>", false, "一覧の「コードを貼り付け」"],
  ["<main/>", false, "<main> だけでは開けません"],
  ["<html/>", false, "という要素はありません"],
])("新しいファイルとして開く: %j", (source, accepted, message) => {
  expect(describeAs("file", source)).toEqual([accepted, expect.stringContaining(message)]);
});

it.each([
  ["", false, ""],
  ["<screen/>", true, "画面を1つ追加"],
  ["<screen/><screen/>", false, "<project> で囲んで"],
  ["<screen/><component/>", false, "<project> で囲んで"],
  ["<component/><screen/>", false, "<project> で囲んで"],
  ['<component name="b"/>\n<component name="c"/>', true, "共通部品を2つ追加します"],
  ['<component name="a"/>\n<component name="b"/>', true, "1つは、同じものがすでにあるため"],
  ['<component name="a"/>', false, "追加するものはありません"],
  ["<component/>\n<component><row></component>", false, "コードの2行目"],
  ["<component/>", true, "共通部品を1つ追加"],
  ["<project><screen/></project>", true, "プロジェクト（画面1つ、共通部品0つ）"],
  ["<screen>\n<row>\n</screen>", false, "コードの2行目"],
  ["<component><row></component>", false, "誤りがあるため、入れられません"],
  ["<project><text/></project>", false, "誤りがあるため、入れられません"],
  ["<main/>", false, "<main> だけでは入れられません"],
  ["こんにちは", false, "見つかりません"],
])("今のプロジェクトに入れる: %j", (source, accepted, message) => {
  expect(describeAs("project", source)).toEqual([accepted, expect.stringContaining(message)]);
});

it("属性の誤りなどの警告だけなら、入れられる", () => {
  expect(describeAs("project", '<screen foo="1"><bar/></screen>')[0]).toBe(true);
});
