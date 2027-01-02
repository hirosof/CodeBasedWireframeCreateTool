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

/** 画像の大きさ、左上の色、左上と違う色の画素の数、ボタン（CLEAR では帯も）の塗りの色 */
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
    const button = [...context.getImageData(width * 0.075, height * 0.1, 1, 1).data];
    const band = [...context.getImageData(width * 0.5, height * 0.52, 1, 1).data];
    return { width, height, corner: [...pixels.slice(0, 4)], drawn, button, band };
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

test("背景を透明にし、文字の色と、見出しの帯の塗りを選べる", async ({ app, page }) => {
  await app.paste(`<screen version="1" name="画像の確認" width="400" height="300" padding="20" gap="20">
    <button variant="primary" width="200" height="100">ボタン</button>
    <box title="a"><text>中身</text></box>
</screen>`);
  const black = await exportPng(app, page, ["透明"]);
  expect(black).toMatchObject({ width: 800, height: 600, corner: [0, 0, 0, 0], button: [68, 68, 68, 255] });
  // 文字の色を、うすく重ねる
  expect(black.band[3] / 255).toBeCloseTo(0.12, 1);
  expect(Math.max(...black.band.slice(0, 3))).toBeLessThan(60);

  await app.button("書き出し").click();
  const dialog = app.dialog("PNG に書き出す");
  const sample = dialog.getByRole("group", { name: "見え方", exact: true });
  await expect(dialog.getByRole("group", { name: "文字の色", exact: true })).toHaveCount(0);
  await expect(sample).toHaveCount(0);
  await dialog.getByRole("radio", { name: "透明", exact: true }).click();
  await expect(sample.getByRole("img")).toBeVisible();
  await expect(sample).toHaveCSS("background-color", "rgb(207, 227, 247)");
  await dialog.getByRole("group", { name: "文字の色", exact: true }).getByRole("radio", { name: "白" }).click();
  await expect(sample).toHaveCSS("background-color", "rgb(21, 96, 130)");
  await dialog.getByRole("button", { name: "キャンセル" }).click();

  // 設定で決めた文字の色と塗りを使う
  await app.button("設定").click();
  const settings = app.dialog("設定");
  const choose = (group: string, name: string) =>
    settings.getByRole("group", { name: group, exact: true }).getByRole("radio", { name, exact: true }).click();
  await choose("背景", "透明");
  await choose("文字の色", "白");
  await choose("見出しの帯などの塗り", "なくす");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const white = await exportPng(app, page);
  expect(white).toMatchObject({ corner: [0, 0, 0, 0], button: [212, 212, 212, 255], band: [0, 0, 0, 0] });
  // ダイアログでの選択は、その1回だけ
  expect((await exportPng(app, page, ["暗い"])).corner[3]).toBe(255);
  expect((await exportPng(app, page)).corner[3]).toBe(0);
});

test("背景をプレビューに合わせ、最初の選択を設定で決める", async ({ app, page }) => {
  await app.paste(SCREEN);
  const setBackground = async (group: string, name: string) => {
    await app.button("設定").click();
    await app.dialog("設定").getByRole("group", { name: group, exact: true }).getByRole("radio", { name, exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  };
  const brightness = ({ corner }: { corner: number[] }) => Math.max(...corner.slice(0, 3));

  // 手元を暗くしただけでは、白いまま
  await setBackground("ワイヤーフレームの背景", "ダーク");
  expect(brightness(await exportPng(app, page))).toBe(255);
  expect(brightness(await exportPng(app, page, ["プレビューに合わせる（今は暗い）"]))).toBeLessThan(100);
  // ダイアログでの選択は、その1回だけ
  expect(brightness(await exportPng(app, page))).toBe(255);

  await setBackground("背景", "プレビューに合わせる");
  expect(brightness(await exportPng(app, page))).toBeLessThan(100);
  await setBackground("ワイヤーフレームの背景", "ライト");
  expect(brightness(await exportPng(app, page))).toBe(255);
});

test("解像度の最初の選択を設定で決め、ダイアログでは1回だけ変える", async ({ app, page }) => {
  await app.paste(SCREEN);
  await app.button("設定").click();
  const group = app.dialog("設定").getByRole("group", { name: "解像度", exact: true });
  await expect(group.getByRole("radio", { name: "2倍" })).toBeChecked();
  await group.getByRole("radio", { name: "等倍" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  expect((await exportPng(app, page)).width).toBe(400);
  expect((await exportPng(app, page, ["2倍"])).width).toBe(800);
  expect((await exportPng(app, page)).width).toBe(400);
  await page.reload();
  expect((await exportPng(app, page)).width).toBe(400);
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

test("画面の状態を選ぶ。最初はすべて選び、1枚だけなら PNG にする", async ({ app, page }) => {
  await app.paste(`<screen version="1" name="詳細" width="100" height="100">
    <dialog name="編集"><dialog name="破棄" /></dialog><dialog name="編集" />
</screen>`);
  await app.button("書き出し").click();
  const dialog = app.dialog("PNG に書き出す");
  await dialog.getByRole("radio", { name: "この画面の状態を選ぶ", exact: true }).click();
  const group = dialog.getByRole("group", { name: "書き出す状態", exact: true });
  const check = (name: string) => group.getByRole("checkbox", { name, exact: true });
  const list = dialog.getByRole("list", { name: "書き出す画像" }).getByRole("listitem");
  await expect(list).toHaveText(["詳細.png", "詳細_編集.png", "詳細_編集_破棄.png", "詳細_編集 (2).png"]);

  await check("編集").first().click();
  await check("ダイアログなし").click();
  await expect(check("すべて")).toHaveAttribute("aria-checked", "mixed");
  // 番号は、選び方で変わらない
  await expect(list).toHaveText(["詳細_編集_破棄.png", "詳細_編集 (2).png"]);
  const copy = dialog.getByRole("button", { name: "画像をコピー" });
  await expect(copy).toBeDisabled();
  await check("編集").last().click();
  await expect(copy).toBeEnabled();
  const downloading = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "書き出す" }).click();
  expect((await downloading).suggestedFilename()).toBe("詳細_編集_破棄.png");

  // 選択は覚えない
  await app.button("書き出し").click();
  await dialog.getByRole("radio", { name: "この画面の状態を選ぶ", exact: true }).click();
  await expect(list).toHaveCount(4);
  await check("すべて").click();
  await expect(list).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "書き出す" })).toBeDisabled();
});

test("フォルダーごと選び、ZIP の中も同じように分ける", async ({ app, page }) => {
  await app.paste(`<project version="1" name="分類">
    <screen name="設定" width="100" height="100" />
    <screen name="一覧" folder="PC" width="100" height="100"><dialog name="編集" /></screen>
    <screen name="一覧（スマホ）" folder="スマホ" width="100" height="100" />
    <component name="検索欄" folder="汎用"><input /></component>
</project>`);
  await app.button("書き出し").click();
  const dialog = app.dialog("PNG に書き出す");
  await dialog.getByRole("radio", { name: "画面と共通部品を選ぶ", exact: true }).click();
  await dialog.getByRole("checkbox", { name: "スマホ", exact: true }).click();
  await expect(dialog.getByRole("checkbox", { name: "画面", exact: true })).toHaveAttribute("aria-checked", "mixed");
  await dialog.getByRole("checkbox", { name: "汎用", exact: true }).click();
  const files = ["screens/PC/一覧.png", "screens/PC/一覧_編集.png", "screens/設定.png", "components/汎用/検索欄.png"];
  const list = dialog.getByRole("list", { name: "書き出す画像" }).getByRole("listitem");
  await expect(list).toHaveText(files);

  const downloading = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "書き出す" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("分類.zip");
  const content = await readFile(await download.path());
  for (const file of files) expect(content.includes(file), file).toBe(true);

  // 1枚だけなら、フォルダーを付けずに PNG にする
  await app.button("書き出し").click();
  await dialog.getByRole("radio", { name: "画面と共通部品を選ぶ", exact: true }).click();
  await dialog.getByRole("checkbox", { name: "画面", exact: true }).click();
  await dialog.getByRole("checkbox", { name: "スマホ", exact: true }).click();
  await expect(list).toHaveText(["一覧（スマホ）.png"]);
});

test("押して選んだタブで描く。コードを変えなければ、もう一度押すと戻る", async ({ app, page }) => {
  await app.paste(`<screen version="1" name="タブ" width="400" height="300">
    <tabs><tabItem title="空" /><tabItem title="ボタン"><button variant="primary" width="200" height="100">b</button></tabItem></tabs>
</screen>`);
  const heading = (name: string) => app.preview.locator(".wf-choice", { hasText: name });
  expect((await exportPng(app, page, ["等倍"])).drawn).toBeLessThan(BUTTON / 2);
  await heading("ボタン").click();
  expect((await exportPng(app, page, ["等倍"])).drawn).toBeGreaterThan(BUTTON / 2);
  await heading("空").click();
  await expect(app.preview.locator(".wf-button")).toHaveCount(0);
});
