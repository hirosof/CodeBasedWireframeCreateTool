import { test as base, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

/** 操作の対象。利用者に見える名前で探す */
export class App {
  readonly page: Page;
  readonly code: Locator;
  readonly preview: Locator;
  readonly problems: Locator;
  readonly unsaved: Locator;

  constructor(page: Page) {
    this.page = page;
    this.code = page.getByRole("textbox", { name: "XML コード" });
    this.preview = page.getByRole("region", { name: "プレビュー" });
    this.problems = page.getByRole("region", { name: "エラーと警告" });
    this.unsaved = page.getByRole("img", { name: "未保存の変更あり" });
  }

  async start() {
    await this.page.goto("/");
    await expect(this.code).toBeVisible();
  }

  /** ツールバーのボタン */
  button(name: string) {
    return this.page.getByRole("banner").getByRole("button", { name, exact: true });
  }

  /** コード全体を書き換える */
  async write(xml: string) {
    await this.code.fill(xml);
  }
}

interface Fixtures {
  app: App;
  /** 起動する前に、ブラウザの機能を置き換える */
  prepare: ((page: Page) => Promise<unknown>) | null;
}

/** 空の状態で起動したアプリ。確認の間にブラウザのエラーが出たら、失敗にする */
export const test = base.extend<Fixtures>({
  prepare: [null, { option: true }],
  app: async ({ page, prepare }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await prepare?.(page);
    const app = new App(page);
    await app.start();
    await use(app);
    expect(errors, "ブラウザのエラー").toEqual([]);
  },
});

export { expect };

/** 文字を1つだけ置いた画面 */
export const screenWith = (text: string) =>
  `<screen version="1" name="確認" width="400" height="300">\n    <text>${text}</text>\n</screen>\n`;
