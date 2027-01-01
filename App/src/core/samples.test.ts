import { describe, expect, it } from "vitest";
import { exportScreen } from "./exchange";
import { formatXml } from "./format";
import { parseScreen } from "./parse";
import { createProjectParser, splitProject } from "./project";
import { SAMPLES, isProjectSample, sampleScreens } from "./samples";

it("サンプルの画面を、書いた順に返す", () => {
  const names = (title: string) => sampleScreens(SAMPLES.find((sample) => sample.title === title)!).map(({ name }) => name);
  expect(names("一覧画面")).toEqual(["ユーザー一覧"]);
  expect(names("複数の画面と共通部品")).toEqual(["ホーム", "ユーザー一覧", "ユーザーの詳細"]);
});

describe.each(SAMPLES)("サンプル「$title」", ({ code }) => {
  it("エラーや警告がない", () => {
    const split = code.startsWith("<project") ? splitProject(code) : null;
    if (split && "errors" in split) throw new Error(split.errors[0].message);
    const entries = split?.project.entries ?? [{ id: 0, kind: "screen" as const, code }];
    for (const { broken, diagnostics } of createProjectParser()(entries).values()) {
      expect(broken).toBe(false);
      expect(diagnostics).toEqual([]);
    }
  });

  it("整形しても変わらない", () => {
    expect(formatXml(code)).toEqual({ edits: [] });
  });
});

describe.each(SAMPLES.filter(isProjectSample))("プロジェクトのサンプル「$title」", ({ code }) => {
  it("画面を .wfdata に書き出しても、同じ表示になる", () => {
    const split = splitProject(code);
    if ("errors" in split) throw new Error(split.errors[0].message);
    const { entries } = split.project;
    const views = createProjectParser()(entries);
    /** 位置を除いて比べる */
    const strip = (value: unknown) => JSON.parse(JSON.stringify(value, (key, item) => (["span", "use", "useDepth", "component", "generated", "slotted", "isUse"].includes(key) ? undefined : item)));
    for (const { id } of entries.filter(({ kind }) => kind === "screen")) {
      const exported = exportScreen(entries, id);
      if ("error" in exported) throw new Error(exported.error);
      const { screen, diagnostics } = parseScreen(exported.source);
      expect(diagnostics).toEqual([]);
      expect(strip(screen)).toEqual(strip(views.get(id)!.screen));
    }
  });
});
