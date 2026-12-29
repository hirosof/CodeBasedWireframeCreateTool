import type { Page } from "@playwright/test";
// @ts-expect-error type error without @types/node package
import { readFile } from "node:fs/promises";
import type { App } from "./app";
import { expect, test, withoutPickers } from "./app";

test.use({
  prepare: async ({}, use) => {
    await use(withoutPickers);
  },
});

/** 画像の大きさ、左上の色、左上と違う色の画素の数 */
const inspect = (page: Page, base64: string) =>
  page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    const { naturalWidth: width, naturalHeight: height } = image;
    Object.assign(canvas, { width, height });
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const { data: pixels } = context.getImageData(0, 0, width, height);
    const at = (i: number) => pixels.slice(i, i + 4).join();
    let drawn = 0;
    for (let i = 0; i < pixels.length; i += 4) if (at(i) !== at(0)) drawn++;
    return { width, height, corner: [...pixels.slice(0, 4)], drawn };
  }, base64);

async function exportPng(app: App, page: Page, options: string[] = []) {
  await app.button("書き出し").click();
  const dialog = app.dialog("PNG に書き出す");
  for (const name of options) await dialog.getByRole("radio", { name, exact: true }).click();
  const downloading = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "書き出す" }).click();
  const download = await downloading;
  const content = await readFile(await download.path());
  await expect(page.getByRole("dialog")).toHaveCount(0);
  return { name: download.suggestedFilename(), ...(await inspect(page, content.toString("base64"))) };
}

const SCREEN = `<screen version="1" name="画像の確認" width="400" height="300" padding="20">
    <button variant="primary" width="200" height="100">ボタン</button>
    <dialog name="削除"><text>削除の文字</text></dialog>
</screen>`;
/** ボタンの面積。塗りつぶすので、少なくともこの半分は背景と違う色になる */
const BUTTON = 200 * 100;

test("2倍の大きさで、白い背景に描く", async ({ app, page }) => {
  await app.paste(SCREEN);
  const image = await exportPng(app, page);
  expect(image).toMatchObject({ name: "画像の確認.png", width: 800, height: 600, corner: [255, 255, 255, 255] });
  expect(image.drawn).toBeGreaterThan((BUTTON * 4) / 2);
});

test("等倍と暗い背景を選べる", async ({ app, page }) => {
  await app.paste(SCREEN);
  const image = await exportPng(app, page, ["暗い", "等倍"]);
  expect(image).toMatchObject({ width: 400, height: 300 });
  expect(Math.max(...image.corner.slice(0, 3)), "左上の明るさ").toBeLessThan(100);
  expect(image.drawn).toBeGreaterThan(BUTTON / 2);
});

test("表示中の dialog を重ねて描く", async ({ app, page }) => {
  await app.paste(SCREEN);
  await app.preview.getByRole("combobox", { name: "表示するダイアログ" }).click();
  await page.getByRole("option", { name: "削除", exact: true }).click();
  const image = await exportPng(app, page);
  expect(image).toMatchObject({ name: "画像の確認_削除.png", width: 800, height: 600 });
  // 背景を覆うため、左上も白ではなくなる
  expect(image.corner.slice(0, 3)).not.toEqual([255, 255, 255]);
});
