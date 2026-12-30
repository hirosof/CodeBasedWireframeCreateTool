import { test as base, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

/** 操作の対象。利用者に見える名前で探す */
export class App {
  readonly page: Page;
  readonly code: Locator;
  readonly preview: Locator;
  readonly problems: Locator;
  readonly unsaved: Locator;
  /** 画面と共通部品の一覧 */
  readonly list: Locator;

  constructor(page: Page) {
    this.page = page;
    this.code = page.getByRole("textbox", { name: "XML コード" });
    this.preview = page.getByRole("region", { name: "プレビュー" });
    this.problems = page.getByRole("region", { name: "エラーと警告" });
    this.unsaved = page.getByRole("img", { name: "未保存の変更あり" });
    this.list = page.getByRole("navigation", { name: "画面と共通部品" });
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

  /** 開いているダイアログ。閉じる途中のものは除く */
  dialog(title: string) {
    return this.page.locator("[role=dialog][data-state=open]").filter({
      has: this.page.getByRole("heading", { name: title, exact: true }),
    });
  }

  /** 「…」や「＋」のメニューから選ぶ。続けて渡せば、内側のメニューから選ぶ */
  async choose(button: string, ...items: string[]) {
    await this.list.getByRole("button", { name: button, exact: true }).click();
    for (const item of items) await this.page.getByRole("menuitem", { name: item, exact: true }).click();
  }

  /** 新しいファイルとして開く、貼り付けの画面を出す */
  async openPaste() {
    await this.button("新規").click();
    const dialog = this.dialog("新規作成");
    await dialog.getByRole("tab", { name: "コードを貼り付け" }).click();
    return dialog;
  }

  /** コードを貼り付けて、新しいファイルとして開く */
  async paste(xml: string) {
    const dialog = await this.openPaste();
    await dialog.getByRole("textbox", { name: "コード" }).fill(xml);
    await dialog.getByRole("button", { name: "開く", exact: true }).click();
    await expect(this.page.getByRole("dialog")).toHaveCount(0);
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

/** Firefox や Safari と同じく、保存がダウンロードになるようにする */
export const withoutPickers = (page: Page) =>
  page.addInitScript(() => {
    delete window.showOpenFilePicker;
    delete window.showSaveFilePicker;
  });

/** 文字を1つだけ置いた画面 */
export const screenWith = (text: string) =>
  `<screen version="1" name="確認" width="400" height="300">\n    <text>${text}</text>\n</screen>\n`;

/** 画面2つと共通部品1つのプロジェクト */
export const PROJECT = `<project version="1" name="確認用">
    <screen name="一覧" width="400" height="300">
        <text>一覧の文字</text>
        <use component="カード" />
    </screen>
    <screen name="詳細" width="400" height="300">
        <text>詳細の文字</text>
    </screen>
    <component name="カード">
        <box title="カードの見出し"><text>カードの文字</text></box>
    </component>
</project>
`;
