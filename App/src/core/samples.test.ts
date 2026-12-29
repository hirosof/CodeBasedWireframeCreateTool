import { describe, expect, it } from "vitest";
import { exportScreen } from "./exchange";
import { formatXml } from "./format";
import { parseScreen } from "./parse";
import { createProjectParser, splitProject } from "./project";
import { SAMPLES } from "./samples";

describe.each(SAMPLES)("サンプル「$title」", ({ code }) => {
  it("エラーや警告がない", () => {
    const split = code.startsWith("<project") ? splitProject(code) : null;
    if (split && "errors" in split) throw new Error(split.errors[0].message);
    const entries = split?.project.entries ?? [{ id: 0, kind: "screen" as const, code }];
    for (const { screen, diagnostics } of createProjectParser()(entries).values()) {
      expect(screen).not.toBeNull();
      expect(diagnostics).toEqual([]);
    }
  });

  it("整形しても変わらない", () => {
    expect(formatXml(code)).toEqual({ edits: [] });
  });
});

describe.each(SAMPLES.filter(({ code }) => code.startsWith("<project")))("プロジェクトのサンプル「$title」", ({ code }) => {
  it("画面を .wfdata に書き出しても、同じ表示になる", () => {
    const split = splitProject(code);
    if ("errors" in split) throw new Error(split.errors[0].message);
    const { entries } = split.project;
    const views = createProjectParser()(entries);
    /** 位置を除いて比べる */
    const strip = (value: unknown) => JSON.parse(JSON.stringify(value, (key, item) => (key === "span" ? undefined : item)));
    for (const { id } of entries.filter(({ kind }) => kind === "screen")) {
      const exported = exportScreen(entries, id);
      if ("error" in exported) throw new Error(exported.error);
      const { screen, diagnostics } = parseScreen(exported.source);
      expect(diagnostics).toEqual([]);
      expect(strip(screen)).toEqual(strip(views.get(id)!.screen));
    }
  });
});
