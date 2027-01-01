import { devices } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expect, test } from "./app";

// スクロールバーの有無で幅が変わる、PC と同じ状態にする
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const screen = (height: number, width = 1280) =>
  `<screen version="1" name="画面" width="${width}" height="${height}"><row><spacer /><text width="40">右端</text></row></screen>`;
const body = (page: Page) =>
  page.locator(".preview").evaluate((element) => ({
    overflow: element.scrollWidth - element.clientWidth,
    bar: (element as HTMLElement).offsetWidth - element.clientWidth,
    top: element.scrollTop,
  }));

test("幅に合わせて縮め、選んだほうを再読み込みの後も使う", async ({ app, page }) => {
  await app.write(screen(800));
  const fit = app.preview.getByRole("button", { name: "幅に合わせる" });
  await expect(fit).toHaveAttribute("aria-pressed", "false");
  await expect(app.preview.getByText("1280 × 800", { exact: true })).toBeVisible();
  expect((await body(page)).overflow).toBeGreaterThan(500);

  await fit.click();
  await expect(fit).toHaveAttribute("aria-pressed", "true");
  await expect(app.preview.getByText(/^1280 × 800（4\d%）$/)).toBeVisible();
  await expect(app.preview.getByText("右端")).toBeInViewport({ ratio: 1 });
  expect((await body(page)).overflow).toBe(0);
  // 押しても、等倍には切り替えない
  await app.preview.getByText("右端").click();
  await expect(fit).toHaveAttribute("aria-pressed", "true");

  // 調べた大きさは、縮める前の数値
  await app.preview.getByRole("button", { name: "調べる" }).click();
  await app.preview.getByText("右端").hover();
  await expect(app.preview.getByText(/^text 40 × /)).toBeVisible();

  // 枠が狭くなると高さの補足は省くが、割合は残す
  await app.write(screen(800).replace("<row>", '<box height="1000" /><row>'));
  await expect(app.preview.getByText(/^1280 × 1\d+（指定 800、\+\d+、4\d%）$/)).toBeVisible();
  await page.setViewportSize({ width: 820, height: 800 });
  await expect(app.preview.getByRole("button", { name: "高さを超えた理由" })).toHaveText(/^1280 × 1\d+（2\d%）$/);
  const header = await app.preview.locator("header").evaluate((e) => e.scrollWidth - e.clientWidth);
  expect(header).toBe(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await app.write(screen(800));

  // コードを隠すと、広がった幅に合わせ直す
  await page.getByRole("button", { name: "コードを隠す" }).click();
  await expect(app.preview.getByText(/^1280 × 800（9\d%）$/)).toBeVisible();

  await page.reload();
  await expect(fit).toHaveAttribute("aria-pressed", "true");

  // 収まる画面は拡大せず、ボタンも残す
  await app.write(screen(200, 300));
  await expect(app.preview.getByText("300 × 200", { exact: true })).toBeVisible();
  await expect(fit).toBeVisible();
});

test("見ていた高さのまま切り替える", async ({ app, page }) => {
  await app.write(screen(4000));
  await expect(app.preview.getByText("1280 × 4000", { exact: true })).toBeVisible();
  await page.locator(".preview").evaluate((element) => element.scrollTo(0, 2000));
  await app.preview.getByRole("button", { name: "幅に合わせる" }).click();
  await expect(app.preview.getByText(/^1280 × 4000（/)).toBeVisible();
  const scale = await page.locator(".preview-screen").evaluate((e) => e.getBoundingClientRect().width / 1280);
  expect(Math.abs((await body(page)).top - 2000 * scale)).toBeLessThan(3);
});

test("等倍で右下の端まで動かすと、左上と同じ余白がある", async ({ app, page }) => {
  await app.write(screen(800));
  await expect(app.preview.getByText("右端")).toBeVisible();
  const space = await page.locator(".preview").evaluate((pane) => {
    const target = pane.querySelector(".preview-screen")!;
    const distance = () => {
      const [outer, inner] = [pane.getBoundingClientRect(), target.getBoundingClientRect()];
      return {
        left: inner.left - outer.left,
        top: inner.top - outer.top,
        right: outer.left + pane.clientWidth - inner.right,
        bottom: outer.top + pane.clientHeight - inner.bottom,
      };
    };
    const { left, top } = distance();
    pane.scrollTo(pane.scrollWidth, pane.scrollHeight);
    const { right, bottom } = distance();
    return [left, top, right, bottom].map(Math.round);
  });
  expect(space).toEqual([16, 16, 16, 16]);
});

test("スクロールバーが出るかどうかの境目でも、表示が揺れない", async ({ app, page }) => {
  await app.write(screen(800));
  await app.preview.getByRole("button", { name: "幅に合わせる" }).click();
  // 縮めた後の高さが、枠の高さの前後になる画面を、順に試す
  const { ratio, bar } = await page.locator(".preview").evaluate((element) => ({
    ratio: (element.clientHeight - 32) / (element.clientWidth - 32),
    bar: (element as HTMLElement).offsetWidth - element.clientWidth,
  }));
  expect(bar).toBeGreaterThan(0);
  for (const extra of [-20, 0, 10, 20, 30, 40, 60]) {
    await app.write(screen(Math.round(1280 * ratio) + extra));
    await page.waitForTimeout(400);
    const widths = await page.locator(".preview-screen").evaluate(async (element) => {
      const seen = new Set<number>();
      for (let i = 0; i < 20; i++) {
        await new Promise(requestAnimationFrame);
        seen.add(element.getBoundingClientRect().width);
      }
      return seen.size;
    });
    expect(widths, `高さ +${extra}`).toBe(1);
  }
});

test.describe("狭い画面", () => {
  test.use({ viewport: devices["iPhone 13"].viewport });

  test("PC で選んだほうに関わらず、縮めて表示し、押すと等倍になる", async ({ app, page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await app.write(screen(800));
    await expect(app.preview.getByRole("button", { name: "幅に合わせる" })).toHaveAttribute("aria-pressed", "false");
    await page.setViewportSize(devices["iPhone 13"].viewport);
    await page.getByRole("button", { name: "プレビュー", exact: true }).click();
    await expect(app.preview.getByRole("button", { name: "幅に合わせる" })).toHaveCount(0);
    expect((await body(page)).overflow).toBe(0);
    await app.preview.getByText("右端").click();
    await expect(app.preview.getByRole("button", { name: "幅に合わせる" })).toBeVisible();
    expect((await body(page)).overflow).toBeGreaterThan(500);
  });
});
