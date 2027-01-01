import type { App } from "./app";
import { expect, test } from "./app";

const TABS = `<tabs>
        <tabItem title="全般" padding="8"><text>全般の中身</text></tabItem>
        <tabItem title="詳細" padding="8"><text>詳細の中身</text></tabItem>
    </tabs>`;
const SCREEN = `<screen version="1" name="設定" width="400" height="300">
    ${TABS}
    <dialog name="編集">${TABS.replaceAll("の中身", "の編集")}</dialog>
</screen>`;

const heading = (app: App, name: string) => app.preview.locator(".wf-choice", { hasText: name });
const texts = (app: App) => app.preview.locator(".wf-text");

test("見出しを押すと切り替わり、コードは変えない", async ({ app, page }) => {
  await app.paste(SCREEN);
  await expect(texts(app)).toHaveText(["全般の中身"]);
  const before = await app.code.innerText();
  await heading(app, "詳細").click();
  await expect(texts(app)).toHaveText(["詳細の中身"]);
  expect(await app.code.innerText()).toBe(before);

  // 中身を書き換えても続け、selected を書くとコードどおりに戻す
  await app.write(SCREEN.replace("詳細の中身", "詳細の続き"));
  await expect(texts(app)).toHaveText(["詳細の続き"]);
  await app.write(SCREEN.replace("<tabs>", '<tabs selected="全般">'));
  await expect(texts(app)).toHaveText(["全般の中身"]);

  // dialog の中のタブは、背景のタブとは別に切り替わる
  await app.preview.getByRole("combobox").click();
  await page.getByRole("option", { name: "編集" }).click();
  await heading(app, "詳細").last().click();
  await expect(texts(app)).toHaveText(["全般の中身", "詳細の編集"]);
});

test("調べている間は切り替えず、見出しだけのタブも切り替わらない", async ({ app }) => {
  await app.write(`<screen version="1" name="設定" width="400" height="300">${TABS}<tabs><item>日</item><item>週</item></tabs></screen>`);
  await heading(app, "週").click();
  await expect(app.preview.locator(".wf-choice-on")).toHaveText(["全般", "日"]);
  await app.preview.getByRole("button", { name: "調べる", exact: true }).click();
  await heading(app, "詳細").click();
  await expect(texts(app)).toHaveText(["全般の中身"]);
});

test.describe("狭い画面", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("見出しでは切り替え、ほかの場所では等倍にする", async ({ app, page }) => {
    await app.paste(SCREEN.replace('width="400"', 'width="800"'));
    await page.getByRole("navigation", { name: "表示の切り替え" }).getByRole("button", { name: "プレビュー", exact: true }).tap();
    const area = page.locator(".preview-area");
    await expect(area).toHaveClass(/fitted/);
    await page.locator(".wf-choice", { hasText: "詳細" }).tap();
    await expect(page.locator(".wf-text")).toHaveText(["詳細の中身"]);
    await expect(area).toHaveClass(/fitted/);
    await page.locator(".wf-text").tap();
    await expect(area).not.toHaveClass(/fitted/);
  });
});

test("リファレンスで、大文字を含む要素の名前からも説明へ移れる", async ({ app, page }) => {
  await app.write(SCREEN);
  await expect(app.preview).toBeVisible();
  await page.getByRole("button", { name: "リファレンス", exact: true }).click();
  await page.locator(".entry", { hasText: "tabs" }).first().click();
  await expect(page.getByRole("heading", { name: "tabs", level: 2 })).toBeVisible();
  await page.getByRole("button", { name: "<tabItem>", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "tabItem", level: 2 })).toBeVisible();
});
