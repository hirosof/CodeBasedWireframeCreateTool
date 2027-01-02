import { PROJECT, expect, screenWith, test } from "./app";

/** 一番外側が画面の、長いコード */
const LONG = `<screen version="1" name="長い" width="400">\n${"    <text>行</text>\n".repeat(150)}</screen>\n`;

test("切り替えると、カーソル、スクロール、履歴、選んだ画面、一覧の開閉が戻る", async ({ app, page }) => {
  const scroller = page.locator(".cm-scroller").first();
  const top = () => scroller.evaluate((node) => node.scrollTop);
  await app.paste(LONG);
  await app.code.press("Control+End");
  await page.keyboard.type("<!--印-->");
  await expect(app.code).toContainText("<!--印-->");
  await expect.poll(top).toBeGreaterThan(500);
  const before = await top();

  await app.paste(PROJECT);
  await expect(app.file("新規ファイル")).toHaveCount(2);
  await app.list.getByRole("button", { name: "詳細", exact: true }).click();
  await expect(app.preview.getByText("詳細の文字")).toBeVisible();
  await expect.poll(top).toBe(0);
  // 切り替えた直後は、ほかのファイルの履歴で元に戻さない
  await expect(page.getByRole("button", { name: "元に戻す" })).toBeDisabled();

  await app.file("新規ファイル").first().click();
  await expect(app.list).toHaveCount(0);
  await expect(app.code).toContainText("<!--印-->");
  await expect.poll(async () => Math.abs((await top()) - before)).toBeLessThan(3);
  await app.code.press("Control+z");
  await expect(app.code).not.toContainText("<!--印-->");

  await app.file("新規ファイル").last().click();
  await expect(app.preview.getByText("詳細の文字")).toBeVisible();
  await app.button("画面と共通部品の一覧").click();
  await expect(app.list).toHaveCount(0);
  await app.file("新規ファイル").first().click();
  await app.file("新規ファイル").last().click();
  await expect(app.preview.getByText("詳細の文字")).toBeVisible();
  await expect(app.list).toHaveCount(0);
});

test("×と中クリックで閉じ、最後の1つを閉じると「新規作成」に戻る", async ({ app, page }) => {
  await app.paste(screenWith("一つ目"));
  await app.paste(screenWith("二つ目"));
  await expect(app.file("新規ファイル")).toHaveCount(2);
  const dialog = app.dialog("未保存の変更があります");

  await app.file("新規ファイル").first().click({ button: "middle" });
  // 閉じようとしているファイルを見せて確かめ、取り消すと、そのまま残る
  await expect(dialog).toBeVisible();
  await expect(page.locator(".wf-text", { hasText: "一つ目" })).toBeVisible();
  await dialog.getByRole("button", { name: "キャンセル" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(app.file("新規ファイル")).toHaveCount(2);

  const close = app.files.getByRole("button", { name: "「新規ファイル」を閉じる" });
  await close.first().click();
  await dialog.getByRole("button", { name: "保存しない" }).click();
  await expect(app.preview.getByText("二つ目")).toBeVisible();
  await expect(app.file("新規ファイル")).toHaveCount(1);

  await close.click();
  await dialog.getByRole("button", { name: "保存しない" }).click();
  await expect(app.newFile).toBeVisible();
  await expect(app.file("新規作成")).toHaveCount(1);
  await expect(app.files.getByRole("button", { name: /閉じる$/ })).toHaveCount(0);
  // 閉じたものは、次に開いても戻らない
  await page.reload();
  await expect(app.newFile).toBeVisible();
  await expect(app.files.locator("button[title]")).toHaveCount(1);
});

test("「新規作成」の間は、保存や一覧を使えず、エラー表示も出さない", async ({ app, page }) => {
  for (const name of ["保存", "別名で保存", "書き出し", "画面と共通部品の一覧"]) await expect(app.button(name)).toBeDisabled();
  await expect(app.problems).toHaveCount(0);
  await expect(app.code).toBeHidden();
  // 起動したときは、どこにもカーソルを置かない
  await expect(app.newFile.getByRole("textbox", { name: "名前" })).not.toBeFocused();
  await page.keyboard.press("F1");
  await page.keyboard.press("Control+s");
  await expect(page.getByRole("region", { name: "ヘルプ" })).toHaveCount(0);
  await expect(app.newFile).toBeVisible();

  await app.write(screenWith("文字"));
  await expect(app.button("保存")).toBeEnabled();
  await expect(app.preview.locator(".wf-text")).toHaveText("文字");
});

test("タブの並びと、表示していたものが、再読み込みの後も戻る", async ({ app, page }) => {
  await app.paste(screenWith("一つ目"));
  await app.paste(screenWith("二つ目"));
  await app.paste(screenWith("三つ目"));
  await app.file("新規ファイル").nth(1).click();
  await expect(app.preview.getByText("二つ目")).toBeVisible();
  await page.reload();
  await expect(app.preview.getByText("二つ目")).toBeVisible();
  await expect(app.file("新規ファイル")).toHaveCount(3);
  await app.file("新規ファイル").last().click();
  await expect(app.preview.getByText("三つ目")).toBeVisible();
});

test("入りきらないときは横にスクロールし、表示中のタブを見せる", async ({ app, page }) => {
  await page.setViewportSize({ width: 800, height: 700 });
  for (const name of ["一", "二", "三", "四", "五", "六", "七", "八"]) await app.paste(screenWith(name));
  await expect(app.file("新規ファイル")).toHaveCount(8);
  await expect(app.file("新規ファイル").last()).toBeInViewport({ ratio: 1 });
  await expect(app.files.getByRole("button", { name: "「新規ファイル」を閉じる" }).last()).toBeInViewport({ ratio: 1 });
  await expect(app.file("新規ファイル").first()).not.toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(800);

  await app.files.hover();
  await page.mouse.wheel(0, -2000);
  await expect(app.file("新規ファイル").first()).toBeInViewport({ ratio: 1 });
});

test.describe("狭い画面", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("2つ以上のときだけ名前の行を出し、下の一覧で選び、閉じる", async ({ app, page }) => {
    await app.paste(screenWith("一つ目"));
    await expect(app.files).toHaveCount(0);
    await expect(page.getByRole("banner")).toContainText("新規ファイル");
    await app.paste(PROJECT);
    const row = app.files.getByRole("button", { name: "新規ファイル" });
    await expect(row).toBeVisible();
    await expect(page.getByRole("banner")).not.toContainText("新規ファイル");

    await row.tap();
    const sheet = app.dialog("開いているファイル");
    const files = sheet.getByRole("listitem");
    await expect(files).toHaveCount(2);
    await files.first().getByRole("button").first().tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(app.code).toContainText("一つ目");

    await row.tap();
    await files.last().getByRole("button", { name: "「新規ファイル」を閉じる" }).tap();
    const confirm = app.dialog("未保存の変更があります");
    await confirm.getByRole("button", { name: "保存しない" }).tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(app.files).toHaveCount(0);
    await expect(app.code).toContainText("一つ目");
  });

  test("1つだけのときは、上部のファイル名から閉じる", async ({ app, page }) => {
    const bar = page.getByRole("banner");
    const name = bar.getByRole("button", { name: "新規ファイル" });
    // 「新規作成」だけのときは、閉じるものがない
    await expect(bar).toContainText("新規作成");
    await expect(bar.getByRole("button", { name: "新規作成" })).toHaveCount(0);

    await app.paste(screenWith("一つ目"));
    await name.tap();
    const sheet = app.dialog("開いているファイル");
    await expect(sheet.getByRole("listitem")).toHaveCount(1);
    await sheet.getByRole("button", { name: "「新規ファイル」を閉じる" }).tap();
    const confirm = app.dialog("未保存の変更があります");
    await confirm.getByRole("button", { name: "キャンセル" }).tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(app.code).toContainText("一つ目");

    await name.tap();
    await sheet.getByRole("button", { name: "「新規ファイル」を閉じる" }).tap();
    await confirm.getByRole("button", { name: "保存しない" }).tap();
    await expect(app.newFile).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // 一覧を閉じた後も、ほかの操作ができる
    await app.newFile.getByRole("button", { name: "作成" }).tap();
    await expect(name).toBeVisible();
  });
});
