import { expect, screenWith, test, withoutPickers } from "./app";

test("「書き方」と「使い方」を切り替え、検索は両方から探す", async ({ app, page }) => {
  await app.write(screenWith("文字"));
  await page.getByRole("button", { name: "ヘルプ", exact: true }).click();
  const help = page.getByRole("region", { name: "ヘルプ" });
  const section = (name: string) => help.getByRole("group", { name: "ヘルプの種類" }).getByRole("button", { name });
  const heading = (name: string | RegExp) => help.getByRole("heading", { name });
  const entry = (name: string) => help.locator(".entry", { hasText: name });
  const search = help.getByRole("searchbox", { name: "ヘルプを検索" });

  await expect(section("書き方")).toHaveAttribute("aria-pressed", "true");
  await expect(heading("共通の話題")).toBeVisible();
  await section("使い方").click();
  await expect(heading("共通の話題")).toHaveCount(0);

  // 関連する説明から「書き方」へ移ると、「書き方」の一覧に戻る
  await entry("破線の意味").click();
  await expect(heading("破線の意味")).toBeVisible();
  await entry("はみ出し").click();
  await expect(heading("はみ出し")).toBeVisible();
  await help.getByRole("button", { name: "一覧", exact: true }).click();
  await expect(section("書き方")).toHaveAttribute("aria-pressed", "true");

  await search.fill("破線");
  await expect(heading(/^使い方（\d+件）$/)).toBeVisible();
  await expect(heading(/^書き方（\d+件）$/)).toBeVisible();
  for (const name of ["書き方", "使い方"]) await expect(section(name)).toHaveAttribute("aria-pressed", "false");
  await entry("破線の意味").click();
  await help.getByRole("button", { name: "検索結果" }).click();
  await expect(search).toHaveValue("破線");
  // 見つからない側は出さない
  await search.fill("ChatGPT");
  await expect(heading(/^使い方/)).toBeVisible();
  await expect(heading(/^書き方/)).toHaveCount(0);
  await section("使い方").click();
  await expect(search).toHaveValue("");
  await expect(entry("ショートカット")).toBeVisible();
});

test("F1 は、コード欄では「書き方」を、外では最後に見ていた所を開く", async ({ app, page }) => {
  await app.write(screenWith("文字"));
  const help = page.getByRole("region", { name: "ヘルプ" });
  await page.getByRole("button", { name: "ヘルプ", exact: true }).click();
  await help.getByRole("button", { name: "使い方" }).click();
  await help.locator(".entry", { hasText: "ショートカット" }).click();
  await page.keyboard.press("F1");
  await expect(help).toHaveCount(0);
  await page.keyboard.press("F1");
  await expect(help.getByRole("heading", { name: "ショートカット" })).toBeVisible();

  await app.code.click();
  await page.keyboard.press("F1");
  await expect(help.getByRole("heading", { name: "ショートカット" })).toHaveCount(0);
  await expect(help.getByRole("heading", { level: 2 }).first()).toBeVisible();
});

test("一覧の名前が、どれも1行に収まる", async ({ app, page }) => {
  await app.write(screenWith("文字"));
  await page.getByRole("button", { name: "ヘルプ", exact: true }).click();
  for (const name of ["書き方", "使い方"]) {
    await page.getByRole("group", { name: "ヘルプの種類" }).getByRole("button", { name }).click();
    const wrapped = await page.locator(".entry .title").evaluateAll((titles) =>
      titles
        .filter((title) => {
          const range = document.createRange();
          range.selectNodeContents(title);
          return range.getClientRects().length > 1;
        })
        .map((title) => title.textContent),
    );
    expect(wrapped).toEqual([]);
  }
});

test.describe("説明ファイル", () => {
  test.use({
    prepare: async ({}, use) => {
      await use(withoutPickers);
    },
  });

  test("AI 用の説明ファイルを、「新規作成」とヘルプから保存する", async ({ app, page }) => {
    const save = async (button: string) => {
      const downloading = page.waitForEvent("download");
      await page.getByRole("button", { name: button }).first().click();
      return (await downloading).suggestedFilename();
    };
    const pane = await app.openPaste();
    await expect(pane.getByRole("button", { name: "スキルを保存" })).toBeVisible();
    expect(await save("ガイドを保存")).toMatch(/^CodeBasedWireframeCreateTool_.+_ai-guide\.md$/);
    await expect(page.getByText(/_ai-guide\.md」に書き出しました/).first()).toBeVisible();

    // ヘルプを開けないため、同じ説明をダイアログで読めるようにしている
    await pane.getByRole("button", { name: "くわしい渡し方" }).click();
    const dialog = page.getByRole("dialog", { name: "AI への頼み方" });
    await expect(dialog.getByRole("heading", { name: "Claude で使うときの注意" })).toBeVisible();
    await expect(dialog.getByText("関連する説明")).toHaveCount(0);
    const downloading = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "スキルを保存" }).first().click();
    expect((await downloading).suggestedFilename()).toMatch(/_ai-skill\.zip$/);
    await dialog.getByText("閉じる", { exact: true }).click();
    await expect(dialog).toHaveCount(0);

    await app.paste(screenWith("文字"));
    await page.getByRole("button", { name: "ヘルプ", exact: true }).click();
    await page.getByRole("group", { name: "ヘルプの種類" }).getByRole("button", { name: "使い方" }).click();
    await page.locator(".entry", { hasText: "AI への頼み方" }).click();
    expect(await save("スキルを保存")).toMatch(/^CodeBasedWireframeCreateTool_.+_ai-skill\.zip$/);
    // 編集中のファイルには影響しない
    await expect(app.code).toContainText("文字");
  });

  test("狭い画面の「新規作成」では、ダイアログから保存し、貼り付け欄を広く残す", async ({ app, page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    const pane = await app.openPaste();
    await expect(pane.getByRole("button", { name: "ガイドを保存" })).toHaveCount(0);
    expect((await pane.getByRole("textbox", { name: "コード" }).boundingBox())!.height).toBeGreaterThan(200);

    await pane.getByRole("button", { name: "渡し方と保存" }).click();
    const downloading = page.waitForEvent("download");
    await page.getByRole("dialog", { name: "AI への頼み方" }).getByRole("button", { name: "ガイドを保存" }).click();
    expect((await downloading).suggestedFilename()).toMatch(/_ai-guide\.md$/);
  });
});
