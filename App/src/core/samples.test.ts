import { describe, expect, it } from "vitest";
import { formatXml } from "./format";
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
