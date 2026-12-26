import { beforeEach, expect, it, vi } from "vitest";
import { openSettingsFile } from "./settingsStore";

let content: string | null;
const file = {
  read: async () => content,
  write: vi.fn(async (text: string) => void (content = text)),
};
const open = () => openSettingsFile(file);

beforeEach(() => {
  content = null;
  file.write.mockClear();
});

it("ファイルに保存し、次に開いたときに読む", async () => {
  const { storage, flush } = await open();
  expect(storage.getItem("wireframe-settings")).toBeNull();
  storage.setItem("wireframe-settings", '{"theme":"dark"}');
  storage.setItem("wireframe-split", "0.4");
  await flush();
  expect(JSON.parse(content!)).toEqual({ settings: { theme: "dark" }, splitRatio: 0.4 });

  const reopened = await open();
  expect(reopened.storage.getItem("wireframe-settings")).toBe('{"theme":"dark"}');
  expect(reopened.storage.getItem("wireframe-split")).toBe("0.4");
});

it.each(["", "{", "null", "[]", '{"settings":null,"splitRatio":"a"}', '{"settings":[]}'])(
  "%j のように壊れていれば、空とみなす",
  async (text) => {
    content = text;
    const { storage } = await open();
    expect(storage.getItem("wireframe-settings")).toBeNull();
    expect(storage.getItem("wireframe-split")).toBeNull();
  },
);

it("続けて変えたときは、最後の内容が残る", async () => {
  const { storage, flush } = await open();
  for (const ratio of [0.1, 0.2, 0.3]) storage.setItem("wireframe-split", String(ratio));
  await flush();
  expect(JSON.parse(content!)).toEqual({ splitRatio: 0.3 });
  expect(file.write.mock.calls.length).toBeLessThanOrEqual(2);
});

it("保存に失敗しても、次の変更で保存し直す", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const { storage, flush } = await open();
  file.write.mockRejectedValueOnce(new Error("書けない"));
  storage.setItem("wireframe-split", "0.1");
  await flush();
  expect([content, log.mock.calls.length]).toEqual([null, 1]);
  storage.setItem("wireframe-split", "0.2");
  await flush();
  expect(JSON.parse(content!)).toEqual({ splitRatio: 0.2 });
  log.mockRestore();
});
