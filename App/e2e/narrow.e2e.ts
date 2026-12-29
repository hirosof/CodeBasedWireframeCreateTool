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
