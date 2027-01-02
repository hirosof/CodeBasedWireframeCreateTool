import { test as base, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

/** 操作の対象。利用者に見える名前で探す */
export class App {
  readonly page: Page;
  readonly code: Locator;
  readonly preview: Locator;
  readonly problems: Locator;
  /** 表示しているファイルの、未保存の印 */
  readonly unsaved: Locator;
  /** タブの行。狭い画面では、2つ以上開いているときのファイル名の行 */
  readonly files: Locator;
  /** 画面と共通部品の一覧 */
  readonly list: Locator;
  /** 「新規作成」のタブの中身 */
  readonly newFile: Locator;

  constructor(page: Page) {
    this.page = page;
    this.code = page.getByRole("textbox", { name: "XML コード" });
    this.preview = page.getByRole("region", { name: "プレビュー" });
    this.problems = page.getByRole("region", { name: "エラーと警告" });
    this.files = page.getByRole("navigation", { name: "開いているファイル" });
    this.unsaved = this.files
      .locator("[aria-current]")
      .or(page.getByRole("banner"))
      .getByRole("img", { name: "未保存の変更あり" });
    this.newFile = page.getByRole("region", { name: "新規作成" });
    this.list = page.getByRole("navigation", { name: "画面と共通部品" });
  }

  async start() {
    await this.page.goto("/");
    await expect(this.newFile).toBeVisible();
  }

  /** 名前からタブを探す */
  file(name: string) {
    return this.files.locator("[aria-current], button[title]:not([aria-label])").filter({ hasText: name });
  }

  /** ツールバーのボタン */
  button(name: string) {
    return this.page.getByRole("banner").getByRole("button", { name, exact: true });
  }

  /** コード全体を書き換える。「新規作成」を表示していれば、先にファイルを作る */
  async write(xml: string) {
    if (await this.newFile.isVisible()) await this.newFile.getByRole("button", { name: "作成" }).click();
    // fill は、ブラウザの選択だけを変える。コード欄が気づく前に表示が更新されると、選択が外れて先頭に足される
    await this.code.focus();
    await this.page.keyboard.press("ControlOrMeta+a");
    await this.page.keyboard.insertText(xml);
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

  /** 新しいファイルとして開く、貼り付けの欄を出す */
  async openPaste() {
    await this.button("新規").click();
    await this.newFile.getByRole("tab", { name: "コードを貼り付け" }).click();
    return this.newFile;
  }

  /** コードを貼り付けて、新しいファイルとして開く */
  async paste(xml: string) {
    const pane = await this.openPaste();
    await pane.getByRole("textbox", { name: "コード" }).fill(xml);
    await pane.getByRole("button", { name: "開く", exact: true }).click();
    await expect(pane).toHaveCount(0);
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
