import { expect, it } from "vitest";
import { parseScreen } from "./parse";
import { SAMPLE_SCREEN } from "./sample";

it("サンプルにエラーや警告がない", () => {
  const { screen, diagnostics } = parseScreen(SAMPLE_SCREEN);
  expect(screen).not.toBeNull();
  expect(diagnostics).toEqual([]);
});
