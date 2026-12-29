/// <reference types="vite/client" />
import { expect, it } from "vitest";
import { parseScreen } from "./parse";
import { createProjectParser, splitProject } from "./project";

/** 要件定義書のすべてのファイル */
const requirements = Object.values(
  import.meta.glob<string>(["../../../docs/requirements.md", "../../../docs/requirements/*.md"], {
    query: "?raw",
    import: "default",
    eager: true,
  }),
).join("\n");
const examples = [...requirements.matchAll(/```xml\r?\n([\s\S]*?)```/g)].map((match) => match[1]);
const isProject = (xml: string) => xml.startsWith("<project");

it.each(examples.filter((xml) => !isProject(xml)))("要件定義書の記述例に指摘が出ない: %s", (xml) => {
  const source = xml.startsWith("<screen") ? xml : `<screen>${xml}</screen>`;
  expect(parseScreen(source).diagnostics).toEqual([]);
});

it.each(examples.filter(isProject))("プロジェクトの記述例に指摘が出ない: %s", (xml) => {
  const result = splitProject(xml);
  if ("errors" in result) throw new Error(result.errors[0].message);
  for (const { diagnostics } of createProjectParser()(result.project.entries).values()) {
    expect(diagnostics).toEqual([]);
  }
});
