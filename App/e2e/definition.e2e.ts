import type { Page } from "@playwright/test";
import type { App } from "./app";
import { expect, screenWith, test } from "./app";

const PROJECT = `<project version="1" name="確認用">
    <screen name="一覧" width="400" height="300">
        <text>一覧の文字</text>
        <use component="カード">
            <set name="題" value="渡した題" />
        </use>
        <use component="ない" />
    </screen>
    <screen name="詳細" width="400" height="300"><text>詳細の文字</text></screen>
    <component name="カード">
        <param name="印" default="" />
        <param name="題" default="題" />
        <box title="{題}">
            <use component="中身" />
        </box>
    </component>
    <component name="中身"><text>中身の文字</text></component>
</project>
`;

const current = (app: App) => app.list.locator("button[aria-current=true]");
const opener = (page: Page, name: string) => page.getByRole("button", { name: `「${name}」を開く`, exact: true });
const returner = (page: Page, name: string) => page.getByRole("button", { name: `「${name}」に戻る`, exact: true });
const line = (app: App, text: string) => app.code.locator(".cm-line", { hasText: text });
/** 行のタグの名前を押す */
const press = (app: App, text: string, modifiers: "Control"[] = []) =>
  line(app, text).getByText(/^(use|set|text|box)$/).first().click({ modifiers });

test("ボタンで共通部品を開き、1つずつ戻る", async ({ app, page }) => {
  await app.paste(PROJECT);
  await expect(opener(page, "カード")).toHaveCount(0);
  await press(app, 'component="カード"');
  await opener(page, "カード").click();
  await expect(current(app)).toHaveText("カード");
  await expect(app.code).toBeFocused();

  await press(app, 'component="中身"');
  await expect(returner(page, "一覧")).toBeVisible();
  await opener(page, "中身").click();
  await expect(current(app)).toHaveText("中身");
  await returner(page, "カード").click();
  await expect(current(app)).toHaveText("カード");
  await expect(app.code.locator(".cm-activeLine")).toContainText('component="中身"');
  await returner(page, "一覧").click();
  await expect(current(app)).toContainText("一覧");
  await expect(app.code.locator(".cm-activeLine")).toContainText('component="カード"');
  await expect(page.getByRole("button", { name: /に戻る$/ })).toHaveCount(0);

  // 自分で別の画面を選んだら、戻る先は消える
  await opener(page, "カード").click();
  await app.list.getByRole("button", { name: "詳細", exact: true }).click();
  await expect(current(app)).toHaveText("詳細");
  await expect(page.getByRole("button", { name: /に戻る$/ })).toHaveCount(0);
});

test("F12 は、<use> と <set> の中でだけ使う", async ({ app, page }) => {
  await app.paste(PROJECT);
  await page.evaluate(() => {
    window.addEventListener("keydown", (event) => {
      if (event.key === "F12") document.title = event.defaultPrevented ? "止めた" : "止めていない";
    });
  });
  await press(app, "一覧の文字");
  await app.code.press("F12");
  await expect(page).toHaveTitle("止めていない");
  await expect(current(app)).toContainText("一覧");

  // <set> からは、値を宣言している <param> へ移る
  await press(app, 'value="渡した題"');
  await app.code.press("F12");
  await expect(page).toHaveTitle("止めた");
  await expect(current(app)).toHaveText("カード");
  await expect(app.code.locator(".cm-activeLine")).toContainText('<param name="題"');

  // Shift+F12 で1つずつ戻り、戻る先がなければ使わない
  await press(app, 'component="中身"');
  await app.code.press("F12");
  await expect(current(app)).toHaveText("中身");
  await app.code.press("Shift+F12");
  await expect(current(app)).toHaveText("カード");
  await app.code.press("Shift+F12");
  await expect(page).toHaveTitle("止めた");
  await expect(current(app)).toContainText("一覧");
  await expect(app.code.locator(".cm-activeLine")).toContainText('value="渡した題"');
  await app.code.press("Shift+F12");
  await expect(page).toHaveTitle("止めていない");
});

test("Ctrl を押している間、移れるタグを指の形と下線で示す", async ({ app, page }) => {
  await app.paste(PROJECT);
  const link = page.locator(".cm-definition-link");
  const content = app.code;
  const tag = (text: string) => line(app, text).getByText("use", { exact: true });
  await tag('component="カード"').hover();
  await expect(link).toHaveCount(0);
  await page.keyboard.down("Control");
  await expect(link.first()).toBeVisible();
  expect((await link.allTextContents()).join("")).toBe('<use component="カード">');
  await expect(content).toHaveCSS("cursor", "pointer");
  // 該当する共通部品がなければ示さない
  await tag('component="ない"').hover();
  await expect(link).toHaveCount(0);
  await expect(content).not.toHaveCSS("cursor", "pointer");
  await tag('component="カード"').hover();
  await expect(link.first()).toBeVisible();
  await page.keyboard.up("Control");
  await expect(link).toHaveCount(0);
});

test("Ctrl+クリックは、<use> と <set> のタグの上だけで移る", async ({ app, page }) => {
  await app.paste(PROJECT);
  const cursors = page.locator(".cm-cursor");
  await press(app, "一覧の文字");
  await press(app, 'component="カード"', ["Control"]);
  await expect(current(app)).toHaveText("カード");
  await returner(page, "一覧").click();
  await expect(app.code.locator(".cm-activeLine")).toContainText('component="カード"');

  // 該当する共通部品がなければ、移らない
  await press(app, 'component="ない"', ["Control"]);
  await expect(app.code.locator(".cm-activeLine")).toContainText('component="ない"');
  await expect(current(app)).toContainText("一覧");
  await expect(cursors).toHaveCount(1);

  // ほかの場所では、カーソルを増やす
  await press(app, "一覧の文字", ["Control"]);
  await expect(cursors).toHaveCount(2);
  await expect(current(app)).toContainText("一覧");
});

test("プロジェクトでなければ、何も出さない", async ({ app, page }) => {
  await app.write(screenWith("文字").replace("<text>", '<use component="a" /><text>'));
  await press(app, "<use");
  await expect(page.getByRole("button", { name: /を開く$/ })).toHaveCount(0);
});

test.describe("狭い画面", () => {
  test.use({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });

  test("コードの表示のまま移り、入力は始めない", async ({ app, page }) => {
    await app.paste(PROJECT);
    await line(app, 'component="カード"').getByText("use", { exact: true }).tap();
    await opener(page, "カード").tap();
    await expect(app.code).toContainText('<component name="カード">');
    await expect(app.code).not.toBeFocused();
    await expect(returner(page, "一覧")).toBeVisible();
    await expect(page.getByText("「一覧」に戻る", { exact: true })).toBeHidden();
    await returner(page, "一覧").tap();
    await expect(app.code).toContainText("一覧の文字");
  });
});
