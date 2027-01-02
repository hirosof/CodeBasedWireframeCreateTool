import type { Page } from "@playwright/test";
import { expect, screenWith, test } from "./app";

/**
 * Windows 版で、ダブルクリックなどで渡されたファイルを開く。
 * ブラウザでは起きないため、アプリの土台（Tauri）の受け答えだけを置き換える。
 */
interface Fake {
  disk: Record<string, string>;
  pass(paths: string[]): void;
}
const FOLDER = "C:\\場所\\";
const KEY = "次の起動で渡すもの";

test.use({
  prepare: async ({}, use) => {
    await use((page: Page) =>
      page.addInitScript((key) => {
        const callbacks: ((event: unknown) => void)[] = [];
        // 起動する前に渡されたものは、開き直しても残るところに置いておく
        const before = JSON.parse(sessionStorage.getItem(key) ?? '{"disk":{},"passed":[]}');
        sessionStorage.removeItem(key);
        const disk: Record<string, string> = before.disk;
        let passed: string[] = before.passed;
        let notify = () => {};
        const answers: Record<string, (args: any, options: any) => unknown> = {
          "plugin:event|listen": ({ event, handler }) => {
            if (event === "files-passed") notify = () => callbacks[handler]({ event, id: 1, payload: null });
            return 1;
          },
          take_passed_files: () => {
            const taken = passed;
            passed = [];
            return taken;
          },
          "plugin:fs|exists": ({ path }) => path in disk,
          "plugin:fs|read_file": ({ path }) => {
            if (!(path in disk)) throw new Error("ファイルがない");
            return [...new TextEncoder().encode(disk[path])];
          },
        };
        const fake: Fake = {
          disk,
          pass: (paths) => {
            passed.push(...paths);
            notify();
          },
        };
        const label = { label: "main", windowLabel: "main" };
        Object.assign(window, {
          fake,
          isTauri: true,
          __TAURI_INTERNALS__: {
            metadata: { currentWindow: label, currentWebview: label },
            transformCallback: (callback: (event: unknown) => void) => callbacks.push(callback) - 1,
            invoke: async (command: string, args: unknown, options: unknown) => answers[command]?.(args, options) ?? null,
          },
        });
      }, KEY),
    );
  },
});

/** 場所と中身。中身が null なら、なくなっているファイル */
type Files = Record<string, string | null>;
const pass = (page: Page, files: Files) =>
  page.evaluate(
    ([folder, entries]) => {
      const { fake } = window as unknown as { fake: Fake };
      for (const [name, code] of Object.entries(entries)) if (code !== null) fake.disk[folder + name] = code;
      fake.pass(Object.keys(entries).map((name) => folder + name));
    },
    [FOLDER, files] as const,
  );

const names = "button[title]:not([aria-label])";

test("渡されたファイルをタブで開き、同じものなら切り替える", async ({ app, page }) => {
  await expect(app.newFile).toBeVisible();
  await pass(page, { "一.wfdata": screenWith("一つ目"), "二.wfdata": screenWith("二つ目") });
  await expect(app.files.locator(names)).toHaveText([/一\.wfdata/, /二\.wfdata/]);
  await expect(app.preview.getByText("二つ目")).toBeVisible();
  await expect(app.unsaved).toHaveCount(0);

  await pass(page, { "一.wfdata": screenWith("一つ目") });
  await expect(app.preview.getByText("一つ目")).toBeVisible();
  await expect(app.files.locator(names)).toHaveCount(2);
});

test("Ctrl+N で「新規作成」を開き、設定を開いている間は受け付けない", async ({ app, page }) => {
  await pass(page, { "一.wfdata": screenWith("一つ目") });
  await expect(app.newFile).toHaveCount(0);
  await expect(app.button("新規")).toHaveAttribute("title", "Ctrl+N");
  await app.button("設定").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Control+n");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(app.newFile).toHaveCount(0);

  await app.code.click();
  await page.keyboard.press("Control+n");
  await expect(app.newFile).toBeVisible();
  await expect(app.newFile.getByRole("textbox", { name: "名前" })).toBeFocused();
  // もう一度押しても、増やさない
  await page.keyboard.press("Control+n");
  await expect(app.files.locator("button[title]:not([aria-label])")).toHaveCount(2);
});

test("開けないものは、理由を知らせる", async ({ app, page }) => {
  await pass(page, { "メモ.txt": "文字", "ない.wfdata": null, "三.wfdata": screenWith("三つ目") });
  await expect(app.preview.getByText("三つ目")).toBeVisible();
  await expect(page.getByText("2個のファイルを開けませんでした").first()).toBeVisible();
  await expect(page.getByText("「ない.wfdata」を読み込めませんでした").first()).toBeVisible();
});

test("設定を開いている間は待ち、閉じてから開く", async ({ app, page }) => {
  await app.button("設定").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await pass(page, { "一.wfdata": screenWith("一つ目") });
  await pass(page, { "二.wfdata": screenWith("二つ目") });
  await page.waitForTimeout(300);
  await expect(app.files.locator(names)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(app.files.locator(names)).toHaveText([/一\.wfdata/, /二\.wfdata/]);
  await expect(app.preview.getByText("二つ目")).toBeVisible();
});

test.describe("起動するときに渡されたファイル", () => {
  const reopen = async (page: Page, startup: "restore" | "new") => {
    await page.evaluate(
      ([key, text]) => sessionStorage.setItem(key, text),
      [
        KEY,
        JSON.stringify({
          disk: {
            [`${FOLDER}渡した.wfdata`]: screenWith("渡した文字"),
            "settings.json": JSON.stringify({ settings: { startup } }),
          },
          passed: [`${FOLDER}渡した.wfdata`],
        }),
      ] as const,
    );
    await page.reload();
  };

  test("前回の続きを戻してから、右端に足して表示する", async ({ app, page }) => {
    await app.paste(screenWith("前回の文字"));
    await reopen(page, "restore");
    await expect(app.files.locator(names)).toHaveText([/新規ファイル/, /渡した\.wfdata/]);
    await expect(app.preview.getByText("渡した文字")).toBeVisible();
    await app.file("新規ファイル").click();
    await expect(app.preview.getByText("前回の文字")).toBeVisible();
    await expect(app.unsaved).toBeVisible();
  });

  test("「新規で始める」では、復元するかを先に確認する", async ({ app, page }) => {
    await app.paste(screenWith("前回の文字"));
    await reopen(page, "new");
    const dialog = app.dialog("未保存の内容が残っています");
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(300);
    await expect(app.files.locator(names)).toHaveCount(0);
    await dialog.getByRole("button", { name: "復元する" }).click();
    await expect(app.files.locator(names)).toHaveText([/新規ファイル/, /渡した\.wfdata/]);
    await expect(app.preview.getByText("渡した文字")).toBeVisible();
  });

  test("前回の内容がなければ、渡されたファイルだけを開く", async ({ app, page }) => {
    await reopen(page, "restore");
    await expect(app.preview.getByText("渡した文字")).toBeVisible();
    await expect(app.files.locator(names)).toHaveText([/渡した\.wfdata/]);
  });
});
