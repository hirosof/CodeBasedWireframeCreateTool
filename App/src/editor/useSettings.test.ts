import { expect, it } from "vitest";
import { mergeSettings, settings, wireframeDark } from "./useSettings";

it("以前の「常に白」は「ライト」として引き継ぐ", () => {
  const defaults = { ...settings.value };
  expect(defaults.wireframe).toBe("match");
  expect(mergeSettings({ theme: "dark", wireframe: "white" }, defaults)).toEqual({
    ...defaults,
    theme: "dark",
    wireframe: "light",
  });
  expect(mergeSettings({ wireframe: "match" }, defaults).wireframe).toBe("match");
  expect(mergeSettings({}, defaults)).toEqual(defaults);
});

it.each([
  ["light", "match", false],
  ["dark", "match", true],
  ["light", "light", false],
  ["dark", "light", false],
  ["light", "dark", true],
  ["dark", "dark", true],
] as const)("配色 %s、背景 %s のとき、本体を暗くするか: %s", (theme, wireframe, dark) => {
  settings.value.theme = theme;
  settings.value.wireframe = wireframe;
  expect(wireframeDark.value).toBe(dark);
});
