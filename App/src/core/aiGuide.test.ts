/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import guide from "../../scripts/ai-guide.md?raw";
import { createAiGuide } from "./aiGuide";
import { parseScreen } from "./parse";
import { createProjectParser, splitProject } from "./project";
import { ELEMENT_DOCS, toScreenSource } from "./reference";

const saved = import.meta.glob(["../../../skills/**/*.md", "../../public/ai-guide.md"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const toLf = (text: string) => text.replace(/\r\n/g, "\n");
const files = createAiGuide(guide, __APP_VERSION__);

describe("AI 用の説明ファイル", () => {
  it("作り直し忘れがない（違っていたら npm run ai-guide を実行する）", () => {
    const entries = Object.entries(saved).map(([path, text]) => [
      path.replace(/^(\.\.\/)+(?=skills)/, "").replace(/^(\.\.\/)+(?=public)/, "App/"),
      toLf(text),
    ]);
    expect(Object.fromEntries(entries)).toEqual(files);
  });

  it("差し込みの印が残っていない", () => {
    for (const text of Object.values(files)) expect(text).not.toContain("{{");
  });

  it("手で書いた例に指摘が出ない", () => {
    const examples = [...toLf(guide).matchAll(/```xml\n([\s\S]*?)```/g)].map((match) => match[1]);
    expect(examples).toHaveLength(7);
    for (const example of examples) {
      if (!example.startsWith("<project")) {
        expect(parseScreen(toScreenSource({ xml: example })).diagnostics).toEqual([]);
        continue;
      }
      const result = splitProject(example);
      if ("errors" in result) throw new Error(result.errors[0].message);
      const views = [...createProjectParser()(result.project.entries).values()];
      expect(views.flatMap((view) => view.diagnostics)).toEqual([]);
    }
  });

  it("目次と、分けたファイルに、すべての要素がある", () => {
    const folder = "skills/codebased-wireframe/";
    const skill = files[`${folder}SKILL.md`];
    const links = [...skill.matchAll(/\]\((reference\/[^)]+)\)/g)].map((match) => folder + match[1]);
    expect([...links].sort()).toEqual(Object.keys(files).filter((path) => path.includes("/reference/")).sort());
    const headings = links.flatMap((path) => [...files[path].matchAll(/^## (.+)$/gm)].map((match) => match[1]));
    for (const name of Object.keys(ELEMENT_DOCS)) {
      expect(headings).toContain(name);
      expect(skill).toContain(`- \`<${name}>\`：`);
    }
  });

  it("1ファイル版だけで、すべての要素の説明がそろう", () => {
    const headings = [...files["App/public/ai-guide.md"].matchAll(/^### (.+)$/gm)].map((match) => match[1]);
    expect(headings).toEqual(expect.arrayContaining(Object.keys(ELEMENT_DOCS)));
  });
});
