import { describe, expect, it } from "vitest";
import { newFileCode, newScreenCode, parseLength } from "./newFile";
import { parseScreen } from "./parse";
import { createProjectParser, joinProject, projectName, splitProject } from "./project";

describe("新しいファイル", () => {
  it.each([
    [{ device: "phone" }, 'device="phone"', 390, 844],
    [{ width: 1440, height: 900 }, 'width="1440" height="900"', 1440, 900],
    [{ width: 600, height: null }, 'width="600" height="auto"', 600, null],
  ] as const)("サイズ %j", (size, attrs, width, height) => {
    const code = newFileCode({ project: null, screen: { name: "A", size } });
    expect(code).toBe(`<screen version="1" name="A" ${attrs}>\n\n</screen>\n`);
    const { screen, diagnostics } = parseScreen(code);
    expect(screen).toMatchObject({ name: "A", width, height });
    expect(diagnostics).toEqual([]);
  });

  it("プロジェクトは、最初の画面を入れて作り、名前の記号も保つ", () => {
    const code = newFileCode({
      project: 'P & "Q"',
      screen: { name: "<A>", size: { device: "desktop" } },
    });
    const result = splitProject(code);
    if ("errors" in result) throw new Error(result.errors[0].message);
    expect(joinProject(result.project)).toBe(code);
    expect(projectName(result.project)).toBe('P & "Q"');
    const [entry] = result.project.entries;
    expect(entry.code).toBe(newScreenCode({ name: "<A>", size: { device: "desktop" } }));
    expect(createProjectParser()([entry]).get(entry.id)).toMatchObject({ name: "<A>", diagnostics: [] });
  });
});

it.each([
  ["390", 390],
  [" ３９０ ", 390],
  ["0", null],
  ["", null],
  ["-1", null],
  ["1.5", null],
  ["auto", null],
])("大きさ %j", (text, expected) => {
  expect(parseLength(text)).toBe(expected);
});
