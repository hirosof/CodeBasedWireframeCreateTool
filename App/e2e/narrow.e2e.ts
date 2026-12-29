import { PROJECT, expect, screenWith, test } from "./app";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test("コードとプレビューを切り替え、隠した側は見えない", async ({ app, page }) => {
  const pane = (name: string) =>
    page.getByRole("navigation", { name: "表示の切り替え" }).getByRole("button", { name, exact: true });
  await pane("コード").tap();
  await expect(app.code).toBeVisible();
  await app.write(screenWith("狭い画面の文字"));

  // 隠した側は、読み上げの対象からも外れる。描いた文字は、場所で探す
  const drawn = page.locator(".wf-text", { hasText: "狭い画面の文字" });
  await expect(drawn).toHaveCount(1);
  await expect(drawn).toBeHidden();
  await expect(pane("コード")).toHaveAttribute("aria-pressed", "true");

  await pane("プレビュー").tap();
  await expect(drawn).toBeVisible();
  await expect(app.code).toBeHidden();

  await pane("リファレンス").tap();
  await expect(page.getByRole("region", { name: "リファレンス" })).toBeVisible();
  await expect(drawn).toBeHidden();
  await expect(app.code).toBeHidden();
});

test("一覧は重ねて出し、選ぶと閉じる", async ({ app, page }) => {
  await app.paste(PROJECT);
  await expect(app.list).toHaveCount(0);
  await app.button("画面と共通部品の一覧").tap();
  await expect(app.list).toBeVisible();
  await app.list.getByRole("button", { name: "詳細", exact: true }).tap();
  await expect(app.list).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "表示の切り替え" })
    .getByRole("button", { name: "プレビュー", exact: true })
    .tap();
  await expect(app.preview.getByText("詳細の文字")).toBeVisible();
});

test("ツールバーのボタンが、はみ出さず、文字も潰れない", async ({ app, page }) => {
  await app.paste(PROJECT);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
  for (const button of await page.getByRole("banner").getByRole("button").all()) {
    const box = (await button.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    // 入りきらない文字は、はみ出す代わりに潰れて消える
    const crushed = await button.evaluate((element) =>
      [...element.querySelectorAll("span")].filter((span) => span.scrollWidth > span.clientWidth).map((span) => span.textContent),
    );
    expect(crushed).toEqual([]);
  }
});

for (const width of [320, 390]) {
  test(`新規作成のタブと下のボタンが、幅${width}でも1行に収まる`, async ({ app, page }) => {
    await page.setViewportSize({ width, height: 700 });
    await app.button("新規").tap();
    const dialog = app.dialog("新規作成");
    const tabs = dialog.getByRole("tab");
    await expect(tabs).toHaveCount(3);
    for (const tab of await tabs.all()) {
      await tab.tap();
      const crushed = await tab.locator("span").evaluate((span) => span.scrollWidth > span.clientWidth);
      expect(crushed, "潰れた文字").toBe(false);
      const buttons = await dialog.getByRole("button", { name: /^(キャンセル|作成|開く)$/ }).all();
      const tops = await Promise.all(buttons.map(async (button) => (await button.boundingBox())!.y));
      expect(new Set(tops.map(Math.round)).size).toBe(1);
    }
  });
}

test("サンプルは一覧だけを出し、押すとすぐ開く", async ({ app, page }) => {
  await app.button("新規").tap();
  const dialog = app.dialog("新規作成");
  await dialog.getByRole("tab", { name: "サンプル" }).tap();
  await expect(dialog.getByRole("region", { name: "サンプルの表示" })).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "開く", exact: true })).toHaveCount(0);
  await expect(dialog.getByText("ダブルクリック")).toHaveCount(0);
  await dialog.getByRole("button", { name: "設定画面" }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(app.code).toContainText('name="設定"');
});
