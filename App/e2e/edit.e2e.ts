import { expect, screenWith, test } from "./app";

test("コードを直すと、プレビューとサイズの表示が変わる", async ({ app }) => {
  await app.write(screenWith("こんにちは"));
  await expect(app.preview.getByText("こんにちは")).toBeVisible();
  await expect(app.preview.getByText("400 × 300")).toBeVisible();
  await expect(app.problems).toContainText("問題はありません");
  await expect(app.unsaved).toBeVisible();
});

test("1文字ずつ入力しても、プレビューが変わる", async ({ app, page }) => {
  await app.write(screenWith("あ"));
  await expect(app.preview.getByText("あ", { exact: true })).toBeVisible();
  // 2行目の </text> の前に移る
  await page.keyboard.press("Control+Home");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("End");
  for (const _ of "</text>") await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("abc");
  await expect(app.preview.getByText("あabc", { exact: true })).toBeVisible();
});

test("XML を壊すとエラーを出し、直前の表示を残す", async ({ app }) => {
  await app.write(screenWith("残る文字"));
  await expect(app.preview.getByText("残る文字")).toBeVisible();

  await app.write('<screen version="1" name="確認"><text>壊れた文字</screen>');
  await expect(app.problems).toContainText(/エラー [1-9]/);
  await expect(app.preview).toContainText("直前の表示を残しています");
  await expect(app.preview.getByText("残る文字")).toBeVisible();

  await app.write(screenWith("直した文字"));
  await expect(app.problems).toContainText("問題はありません");
  await expect(app.preview.getByText("直した文字")).toBeVisible();
  await expect(app.preview.getByText("残る文字")).toHaveCount(0);
});

test("警告だけなら、描ける所を描く", async ({ app, page }) => {
  await app.write('<screen version="1" name="確認">\n    <text colour="red">描ける文字</text>\n</screen>\n');
  await expect(app.preview.getByText("描ける文字")).toBeVisible();
  await expect(app.problems).toContainText("エラー 0　警告 1");
  // 項目を選ぶと、コード欄のその場所へ移る
  await app.problems.getByRole("button").click();
  await expect(app.code).toBeFocused();
  await expect(page.locator(".cm-activeLine")).toContainText("colour");
});
