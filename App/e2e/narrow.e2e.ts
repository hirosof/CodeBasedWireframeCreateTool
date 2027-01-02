import { PROJECT, expect, screenWith, test } from "./app";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test("コードとプレビューを切り替え、隠した側は見えない", async ({ app, page }) => {
  const pane = (name: string) =>
    page.getByRole("navigation", { name: "表示の切り替え" }).getByRole("button", { name, exact: true });
  // 「新規作成」の間は、切り替えるものがない
  await expect(pane("コード")).toHaveCount(0);
  await app.write(screenWith("狭い画面の文字"));

  // 隠した側は、読み上げの対象からも外れる。描いた文字は、場所で探す
  const drawn = page.locator(".wf-text", { hasText: "狭い画面の文字" });
  await expect(drawn).toHaveCount(1);
  await expect(drawn).toBeHidden();
  await expect(pane("コード")).toHaveAttribute("aria-pressed", "true");

  await pane("プレビュー").tap();
  await expect(drawn).toBeVisible();
  await expect(app.code).toBeHidden();

  await pane("ヘルプ").tap();
  await expect(page.getByRole("region", { name: "ヘルプ" })).toBeVisible();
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

for (const width of [320, 390]) {
  test(`ツールバーのボタンが、幅${width}でもはみ出さず、重ならず、文字も潰れない`, async ({ app, page }) => {
    await page.setViewportSize({ width, height: 700 });
    await app.paste(PROJECT);
    let end = 0;
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    for (const button of await page.getByRole("banner").getByRole("button").all()) {
      const box = (await button.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(end - 0.5);
      end = box.x + box.width;
      expect(end).toBeLessThanOrEqual(width + 0.5);
      // 入りきらない文字は、はみ出す代わりに潰れて消える
      const crushed = await button.evaluate((element) =>
        // ファイル名は長さが決まらないため、末尾を省く
        [...element.querySelectorAll("span:not(.file-name)")].filter((span) => span.scrollWidth > span.clientWidth).map((span) => span.textContent),
      );
      expect(crushed).toEqual([]);
    }
  });
}

for (const width of [320, 390]) {
  test(`新規作成のタブと下のボタンが、幅${width}でも1行に収まる`, async ({ app, page }) => {
    await page.setViewportSize({ width, height: 700 });
    await app.button("新規").tap();
    const pane = app.newFile;
    const tabs = pane.getByRole("tab");
    await expect(tabs).toHaveCount(3);
    for (const tab of await tabs.all()) {
      await tab.tap();
      const crushed = await tab.locator("span").evaluate((span) => span.scrollWidth > span.clientWidth);
      expect(crushed, "潰れた文字").toBe(false);
      expect(await pane.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
      // サンプルは、押すだけで開くため、ボタンを置かない
      const button = pane.getByRole("button", { name: /^(作成|開く)$/ });
      await expect(button).toHaveCount((await tab.textContent())!.includes("サンプル") ? 0 : 1);
      if (await button.count()) await expect(button).toBeInViewport({ ratio: 1 });
    }
  });
}

test("サンプルは一覧だけを出し、押すとすぐ開く", async ({ app }) => {
  await app.button("新規").tap();
  const pane = app.newFile;
  await pane.getByRole("tab", { name: "サンプル" }).tap();
  await expect(pane.getByRole("region", { name: "サンプルの表示" })).toHaveCount(0);
  await expect(pane.getByRole("button", { name: "開く", exact: true })).toHaveCount(0);
  await expect(pane.getByText("ダブルクリック")).toHaveCount(0);
  await pane.getByRole("button", { name: "設定画面" }).tap();
  await expect(pane).toHaveCount(0);
  await expect(app.code).toContainText('name="設定"');
});

test("高さを超えると、サイズを押して理由を見られ、画面の破線が目立つ", async ({ app, page }) => {
  const pane = (name: string) =>
    page.getByRole("navigation", { name: "表示の切り替え" }).getByRole("button", { name, exact: true });
  const screenOf = (attrs: string) =>
    `<screen version="1" name="高さ" width="480" ${attrs}><box title="箱" height="60"><image height="300">図</image></box></screen>`;
  await app.write(screenOf('height="200"'));
  await pane("プレビュー").tap();
  const size = page.getByRole("button", { name: /^480 × \d+、高さを超えた理由$/ });
  const line = page.locator(".fold");
  const thickness = async () => parseFloat(await line.evaluate((node) => getComputedStyle(node).borderTopWidth));
  const before = await thickness();
  await expect(line.locator(".fold-label")).toBeHidden();
  expect((await size.boundingBox())!.height).toBeGreaterThanOrEqual(40);

  await size.tap();
  await expect(page.getByText("指定した高さ：200", { exact: true })).toBeVisible();
  await expect(page.getByText(/^実際の高さ：\d+（\d+ 超えています）$/)).toBeVisible();
  await expect(line.locator(".fold-label")).toBeInViewport();
  await expect(line.locator(".fold-label")).toHaveText("200");
  expect(await thickness()).toBeGreaterThan(before);
  const [mark, label] = [(await line.boundingBox())!, (await line.locator(".fold-label").boundingBox())!];
  expect(label.x + label.width).toBeCloseTo(mark.x + mark.width, 0);

  await size.tap();
  await expect(page.getByText("指定した高さ：200", { exact: true })).toHaveCount(0);
  await expect(line.locator(".fold-label")).toBeHidden();

  // 収まっていれば押せない
  await pane("コード").tap();
  await app.write(screenOf('height="500"'));
  await pane("プレビュー").tap();
  await expect(page.locator(".screen-size")).toHaveText("480 × 500");
  await expect(size).toHaveCount(0);
});
