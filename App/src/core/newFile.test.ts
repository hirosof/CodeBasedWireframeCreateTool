import { describe, expect, it } from "vitest";
import { SIZE_PRESETS, newFileCode, newScreenCode, parseLength } from "./newFile";
import { parseScreen } from "./parse";
import { createProjectParser, joinProject, projectName, splitProject } from "./project";

describe("新しいファイル", () => {
  it.each([
    [{ device: "phone" }, 'device="phone"', 390, 844],
    [{ width: 1440, height: 900 }, 'width="1440" height="900"', 1440, 900],
    [{ width: 600, height: null }, 'width="600" height="auto"', 600, null],
  ] as const)("サイズ %j", (size, attrs, width, height) => {
    const code = newFileCode({ project: null, screen: { name: "A", size, frame: null } });
    expect(code).toBe(`<screen version="1" name="A" ${attrs}>\n\n</screen>\n`);
    const { screen, diagnostics } = parseScreen(code);
    expect(screen).toMatchObject({ name: "A", width, height });
    expect(diagnostics).toEqual([]);
  });

  it.each(["window", "browser"] as const)("枠 %s", (frame) => {
    const screen = { name: "A", size: { device: "phone" }, frame } as const;
    expect(newScreenCode(screen)).toBe(`<screen name="A" device="phone" frame="${frame}">\n\n</screen>`);
    const result = parseScreen(newFileCode({ project: null, screen }));
    expect(result.screen).toMatchObject({ width: 390, height: 844, frame: { type: frame, title: "A" } });
    expect(result.diagnostics).toEqual([]);
  });

  it("よく使うサイズに、同じものが重複していない", () => {
    const sizes = SIZE_PRESETS.flatMap((group) => group.sizes.map(({ width, height }) => `${width}x${height}`));
    expect(new Set(sizes).size).toBe(sizes.length);
  });

  it("プロジェクトは、最初の画面を入れて作り、名前の記号も保つ", () => {
    const code = newFileCode({
      project: 'P & "Q"',
      screen: { name: "<A>", size: { device: "desktop" }, frame: null },
    });
    const result = splitProject(code);
    if ("errors" in result) throw new Error(result.errors[0].message);
    expect(joinProject(result.project)).toBe(code);
    expect(projectName(result.project)).toBe('P & "Q"');
    const [entry] = result.project.entries;
    expect(entry.code).toBe(newScreenCode({ name: "<A>", size: { device: "desktop" }, frame: null }));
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
