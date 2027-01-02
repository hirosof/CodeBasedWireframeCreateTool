import type { Page } from "@playwright/test";
import type { App } from "./app";
import { PROJECT, expect, screenWith, test } from "./app";

const entries = (app: App) => app.list.locator("button[aria-current]");
const current = (app: App) => app.list.locator("button[aria-current=true]");

test.describe("プロジェクト", () => {
  test.beforeEach(async ({ app }) => {
    await app.paste(PROJECT);
    await expect(entries(app)).toHaveText(["一覧", "詳細", "カード"]);
    await expect(app.problems).toContainText("問題はありません");
  });

  test("一覧で選んだ画面と共通部品を表示する", async ({ app }) => {
    await expect(app.preview.getByText("一覧の文字")).toBeVisible();
    // 呼び出した共通部品も描く
    await expect(app.preview.getByText("カードの文字")).toBeVisible();

    await entries(app).filter({ hasText: "詳細" }).click();
    await expect(current(app)).toHaveText("詳細");
    await expect(app.preview.getByText("詳細の文字")).toBeVisible();
    await expect(app.preview.getByText("一覧の文字")).toHaveCount(0);
    await expect(app.code).toContainText("詳細の文字");

    await entries(app).filter({ hasText: "カード" }).click();
    await expect(app.preview.getByText("カードの見出し")).toBeVisible();
    await expect(app.code).toContainText("カードの文字");
  });

  test("画面を追加し、重なる名前は断る", async ({ app }) => {
    await app.choose("画面を追加", "新しい画面");
    const dialog = app.dialog("画面の追加");
    const name = dialog.getByRole("textbox", { name: "名前" });
    const add = dialog.getByRole("button", { name: "追加", exact: true });
    await name.fill("詳細");
    await expect(dialog).toContainText("「詳細」という画面は、すでにあります");
    await expect(add).toBeDisabled();
    await name.fill("設定");
    await add.click();
    await expect(entries(app)).toHaveText(["一覧", "詳細", "設定", "カード"]);
    await expect(current(app)).toHaveText("設定");
    await expect(app.code).toContainText('name="設定"');
  });

  test("共通部品の名前を変えると、呼び出す側も変わる", async ({ app }) => {
    await app.choose("カードの操作", "名前の変更");
    const dialog = app.dialog("共通部品の名前の変更");
    await dialog.getByRole("textbox", { name: "名前" }).fill("枠");
    await dialog.getByRole("button", { name: "変更", exact: true }).click();
    await expect(entries(app)).toHaveText(["一覧", "詳細", "枠"]);
    await expect(app.code).toContainText('<use component="枠" />');
    await expect(app.preview.getByText("カードの文字")).toBeVisible();
    await expect(app.problems).toContainText("問題はありません");
  });

  test("共通部品を複製しても、画面は元のものを呼び出したまま", async ({ app }) => {
    await app.choose("カードの操作", "複製");
    await expect(entries(app)).toHaveText(["一覧", "詳細", "カード", "カード (2)"]);
    await expect(current(app)).toHaveText("カード (2)");
    await expect(app.code).toContainText('name="カード (2)"');
    await app.write('<component name="カード (2)"><text>別の案</text></component>');
    await expect(app.preview.getByText("別の案")).toBeVisible();

    await entries(app).filter({ hasText: "一覧" }).click();
    await expect(app.preview.getByText("カードの文字")).toBeVisible();
    await expect(app.code).toContainText('<use component="カード" />');
    await app.write('<screen name="一覧" width="400" height="300"><use component="カード (2)" /></screen>');
    await expect(app.preview.getByText("別の案")).toBeVisible();
    await expect(app.problems).toContainText("問題はありません");
  });

  test("並べ替えと削除ができる", async ({ app }) => {
    await app.choose("詳細の操作", "上へ");
    await expect(entries(app)).toHaveText(["詳細", "一覧", "カード"]);

    await app.choose("一覧の操作", "削除");
    await app.dialog("画面「一覧」を削除しますか？").getByRole("button", { name: "削除する" }).click();
    await expect(entries(app)).toHaveText(["詳細", "カード"]);
  });
});

test.describe("フォルダー", () => {
  const screen = (name: string, folder: string, content = "") =>
    `<screen name="${name}" ${folder && `folder="${folder}" `}width="300" height="200">${content}</screen>`;
  const folders = (app: App) => app.list.locator("button[aria-expanded]:not([aria-haspopup])");

  test.beforeEach(async ({ app }) => {
    await app.paste(`<project version="1" name="分類">
    ${screen("設定", "")}
    ${screen("一覧", "PC", "<text>PCの一覧</text>")}
    ${screen("小さい一覧", "スマホ")}
    ${screen("詳細", "PC", '<box colour="red" />')}
    <component name="検索欄" folder="PC"><input /></component>
</project>`);
  });

  test("フォルダーを上に並べ、開け閉めできる", async ({ app }) => {
    await expect(folders(app)).toHaveText(["PC", "スマホ", "PC"]);
    await expect(entries(app)).toHaveText(["一覧", "詳細●1", "小さい一覧", "設定", "検索欄"]);

    const pc = folders(app).first();
    await pc.click();
    await expect(pc).toHaveAttribute("aria-expanded", "false");
    // 閉じている間は、中の問題の件数を出す。共通部品の同じ名前のフォルダーは閉じない
    await expect(pc).toHaveText("PC●1");
    await expect(entries(app)).toHaveText(["小さい一覧", "設定", "検索欄"]);
    await pc.click();
    await expect(entries(app)).toHaveCount(5);
  });

  test("閉じたフォルダーの項目の警告を選ぶと、開く", async ({ app }) => {
    const pc = folders(app).first();
    const problem = app.problems.getByText("colour");
    await pc.click();
    await problem.click();
    await expect(current(app)).toHaveText("詳細●1");
    // 編集中の項目のフォルダーを閉じた後も、同じように開く
    await pc.click();
    await expect(current(app)).toHaveCount(0);
    await problem.click();
    await expect(current(app)).toHaveText("詳細●1");
  });

  test("項目を、フォルダーに入れる、出す、新しく作る", async ({ app }) => {
    await app.choose("設定の操作", "フォルダーへ移動", "PC");
    await expect(entries(app)).toHaveText(["一覧", "詳細●1", "設定", "小さい一覧", "検索欄"]);
    await expect(app.code).toContainText('name="設定" folder="PC"');

    await app.choose("設定の操作", "フォルダーへ移動", "新しいフォルダー");
    const dialog = app.dialog("新しいフォルダー");
    const name = dialog.getByRole("textbox", { name: "名前" });
    await name.fill("PC");
    await expect(dialog).toContainText("「PC」というフォルダーは、すでにあります");
    await name.fill("PC/管理");
    await expect(dialog).toContainText("「/」は使えません");
    await name.fill("管理");
    await dialog.getByRole("button", { name: "移動", exact: true }).click();
    await expect(folders(app)).toHaveText(["PC", "スマホ", "管理", "PC"]);

    await app.choose("設定の操作", "フォルダーへ移動", "フォルダーから出す");
    // 最後の1つを出したフォルダーは、なくなる
    await expect(folders(app)).toHaveText(["PC", "スマホ", "PC"]);
    await expect(app.code).not.toContainText("folder");
  });

  test("フォルダーに追加し、名前の変更、並べ替え、解除ができる", async ({ app }) => {
    await app.choose("フォルダー「スマホ」の操作", "ここに追加");
    const dialog = app.dialog("画面の追加");
    await dialog.getByRole("textbox", { name: "名前" }).fill("新しい一覧");
    await dialog.getByRole("button", { name: "追加", exact: true }).click();
    await expect(entries(app)).toHaveText(["一覧", "詳細●1", "小さい一覧", "新しい一覧", "設定", "検索欄"]);
    await expect(current(app)).toHaveText("新しい一覧");

    await app.choose("フォルダー「スマホ」の操作", "上へ");
    await expect(folders(app)).toHaveText(["スマホ", "PC", "PC"]);

    await app.choose("フォルダー「スマホ」の操作", "名前の変更");
    const rename = app.dialog("フォルダーの名前の変更");
    await rename.getByRole("textbox", { name: "名前" }).fill("携帯");
    await rename.getByRole("button", { name: "変更", exact: true }).click();
    await expect(folders(app)).toHaveText(["携帯", "PC", "PC"]);
    await expect(app.code).toContainText('folder="携帯"');

    await app.choose("フォルダー「携帯」の操作", "フォルダーを解除");
    await expect(folders(app)).toHaveText(["PC", "PC"]);
    await expect(entries(app)).toHaveText(["一覧", "詳細●1", "設定", "小さい一覧", "新しい一覧", "検索欄"]);
  });

  test("XML に誤りがある間は、動かせない", async ({ app, page }) => {
    await entries(app).filter({ hasText: "小さい一覧" }).click();
    await app.write('<screen name="小さい一覧" folder="スマホ"><text></screen>');
    await expect(current(app)).toContainText("●");
    await app.list.getByRole("button", { name: "小さい一覧の操作" }).click();
    await expect(page.getByRole("menuitem", { name: "フォルダーへ移動" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await app.list.getByRole("button", { name: "フォルダー「スマホ」の操作" }).click();
    await expect(page.getByRole("menuitem", { name: "名前の変更" })).toBeDisabled();
    await expect(page.getByRole("menuitem", { name: "フォルダーを解除" })).toBeDisabled();
    await expect(page.getByRole("menuitem", { name: "上へ" })).toBeEnabled();
  });

  test("コードに folder を書くと移り、今ある名前を補完で選べる", async ({ app, page }) => {
    await expect(current(app)).toHaveText("設定");
    await app.write('<screen name="設定" folder=></screen>');
    await app.code.press("Control+Home");
    for (let i = 0; i < '<screen name="設定" folder='.length; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.type('"');
    await expect(page.getByRole("option")).toHaveText([/PC/, /スマホ/]);
    await page.getByRole("option", { name: "スマホ" }).click();
    await expect(app.code).toContainText('folder="スマホ"');
    // ファイルでは「設定」が最初にあるため、「スマホ」が上になる
    await expect(folders(app)).toHaveText(["スマホ", "PC", "PC"]);
    await expect(entries(app)).toHaveText(["設定", "小さい一覧", "一覧", "詳細●1", "検索欄"]);
  });
});

test("渡した値を表示し、誤りは呼び出した画面に出す", async ({ app }) => {
  await app.paste(`<project version="1" name="値">
    <component name="カード">
        <param name="名前" default="買い物" />
        <param name="種類" default="" />
        <box title="{名前}"><badge variant="{種類}">{名前}用</badge></box>
    </component>
    <screen name="一覧" width="400" height="300">
        <use component="カード" />
        <use component="カード"><set name="名前" value="旅行" /><set name="種類" value="primary" /></use>
    </screen>
</project>`);
  await expect(app.preview.getByText("買い物用")).toBeVisible();
  await expect(app.preview.getByText("旅行用")).toBeVisible();
  await expect(app.problems).toContainText("問題はありません");

  await app.write(`<screen name="一覧" width="400" height="300">
    <use component="カード"><set name="種類" value="赤" /></use>
</screen>`);
  await expect(app.problems).toContainText("「カード」に渡した値で、中に誤りが出ます");
  await expect(app.preview.getByText("買い物用")).toBeVisible();

  // 共通部品だけなら、既定の値で表示する
  await entries(app).filter({ hasText: "カード" }).click();
  await expect(app.code).toContainText("{名前}用");
  await expect(app.preview.getByText("買い物用")).toBeVisible();
});

test("共通部品だけの表示では、空の差し込み口を枠で示す。画面には出さない", async ({ app }) => {
  await app.paste(`<project version="1" name="差し込み">
    <component name="枠" previewWidth="400"><slot name="左側" /><slot><text>代わりの文</text></slot><slot name="下" /></component>
    <screen name="一覧" width="400" height="300"><use component="枠"><content name="下"><text>下の文</text></content></use></screen>
</project>`);
  await expect(app.preview.getByText("下の文")).toBeVisible();
  await expect(app.preview.getByText("代わりの文")).toBeVisible();
  await expect(app.preview.locator(".wf-slot")).toHaveCount(0);
  await expect(app.problems).toContainText("問題はありません");

  await entries(app).filter({ hasText: "枠" }).click();
  await expect(app.preview.getByText("差し込み口：左側", { exact: true })).toBeVisible();
  await expect(app.preview.getByText("差し込み口：下", { exact: true })).toBeVisible();
  await expect(app.preview.getByText("代わりの文")).toBeVisible();
  const box = (await app.preview.locator(".wf-slot").first().boundingBox())!;
  expect(box.height).toBeGreaterThan(20);
});

test("set の name に、渡せる値を補完で選べる", async ({ app, page }) => {
  await app.paste(`<project version="1" name="値">
    <component name="確認">
        <param name="title" default="情報" description="見出し" />
        <param name="subname" default="情報" />
        <param name="content" />
        <dialog name="確認_{subname}" title="{title}"><text>{content}</text></dialog>
    </component>
    <screen name="一覧" width="400" height="300">
        <use component="確認">
            <set name="title" value="例" />
${" ".repeat(12)}
        </use>
    </screen>
</project>`);
  const options = page.locator(".cm-tooltip-autocomplete li");
  await app.code.getByText('value="例"').click();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("End");
  await page.keyboard.type('<set name="');
  await expect(options).toHaveText([/subname.*既定：情報/, /content.*必須/]);

  // 出た直後のキーは、誤操作を防ぐため候補に渡らない（CodeMirror の interactionDelay、75ミリ秒）
  await page.waitForTimeout(200);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");
  await page.keyboard.type(' value="本文" />');
  await expect(app.code).toContainText('<set name="content" value="本文" />');
  await expect(app.problems).toContainText("問題はありません");
});

test("{ を書くと使える名前を補完し、置き換わる所に色を付ける", async ({ app, page }) => {
  await app.write(`<screen version="1" name="番号" width="400" height="300">
    <for count="2" counter="番号">
        <text text="" />
        <text>{なし}</text>
    </for>
</screen>`);
  const options = page.locator(".cm-tooltip-autocomplete li");
  const colored = app.code.locator(".cm-filledName");
  await expect(colored).toHaveCount(0);

  await app.code.getByText('text=""').click();
  await page.keyboard.press("End");
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("商品{");
  await expect(options).toHaveText([/番号.*通し番号/]);
  // 出た直後のキーは、候補に渡らない（上のテストと同じ）
  await page.waitForTimeout(200);
  await page.keyboard.press("Tab");
  await expect(app.code).toContainText('<text text="商品{番号}" />');
  await expect(colored).toHaveText(["{番号}"]);
  await expect(app.preview.getByText("商品2", { exact: true })).toBeVisible();
});

test.describe("コードの貼り付け", () => {
  test("前後に文章があっても、コードだけを新しいファイルとして開く", async ({ app }) => {
    await app.paste(`次のコードです。\n\n\`\`\`xml\n${screenWith("貼った文字")}\`\`\`\n\n以上です。`);
    await expect(app.preview.getByText("貼った文字")).toBeVisible();
    await expect(app.code).not.toContainText("次のコードです");
    await expect(app.unsaved).toBeVisible();
    await expect(app.files).toContainText("新規ファイル");
  });

  test("開けないものは、理由を出して断る", async ({ app }) => {
    const dialog = await app.openPaste();
    const open = dialog.getByRole("button", { name: "開く", exact: true });
    await expect(open).toBeDisabled();
    await dialog.getByRole("textbox", { name: "コード" }).fill("コードではない文章");
    await expect(dialog.getByRole("status")).toContainText("コードが見つかりません");
    await expect(open).toBeDisabled();
  });

  test("未保存の内容があっても、確かめずに別のタブで始める", async ({ app }) => {
    await app.write(screenWith("残したい文字"));
    await expect(app.unsaved).toBeVisible();
    await app.paste(screenWith("貼った文字"));
    await expect(app.preview.getByText("貼った文字")).toBeVisible();
    await app.file("新規ファイル").first().click();
    await expect(app.preview.getByText("残したい文字")).toBeVisible();
    await expect(app.unsaved).toBeVisible();
  });
});

test.describe("新規作成", () => {
  test("始め方をタブで選び、切り替えても入力とボタンの位置が変わらない", async ({ app }) => {
    await app.button("新規").click();
    const pane = app.newFile;
    const tab = (name: string) => pane.getByRole("tab", { name, exact: true });
    const name = pane.getByRole("textbox", { name: "名前" });
    const code = pane.getByRole("textbox", { name: "コード" });
    await expect(tab("新しく作る")).toHaveAttribute("aria-selected", "true");
    await expect(name).toBeFocused();
    await name.fill("下書き");
    // 下のボタンの位置は、どのタブでも同じにする
    const bottom = async () => {
      const box = (await pane.getByRole("button", { name: /^(作成|開く)$/ }).boundingBox())!;
      return Math.round(box.x + box.width) + "," + Math.round(box.y);
    };
    const before = await bottom();

    await tab("コードを貼り付け").click();
    await expect(code).toBeFocused();
    await code.fill(screenWith("貼った文字"));
    expect(await bottom()).toBe(before);
    await tab("サンプル").click();
    await expect(pane.getByRole("option", { name: "一覧画面" })).toBeVisible();
    expect(await bottom()).toBe(before);
    await tab("コードを貼り付け").click();
    await expect(code).toHaveValue(screenWith("貼った文字"));
    await tab("新しく作る").click();
    await expect(name).toHaveValue("下書き");

    // 作ると、そのタブがファイルに変わる。次は最初から始める
    await name.press("Enter");
    await expect(pane).toHaveCount(0);
    await expect(app.file("新規ファイル")).toHaveCount(1);
    await app.button("新規").click();
    await expect(name).toHaveValue("無題");

    // ほかのファイルを見ても入力は残り、「新規」では増えない。閉じると消える
    await name.fill("書きかけ");
    await app.file("新規ファイル").click();
    await expect(pane).toBeHidden();
    await app.button("新規").click();
    await expect(name).toHaveValue("書きかけ");
    await expect(name).toBeFocused();
    await app.files.getByRole("button", { name: "「新規作成」を閉じる" }).click();
    await expect(pane).toHaveCount(0);
    await app.button("新規").click();
    await expect(name).toHaveValue("無題");
    await name.press("Enter");
    await expect(pane).toHaveCount(0);
    await expect(app.code).toContainText('name="無題"');
  });

  test("高いウィンドウでも、下のボタンが入力欄から離れすぎない", async ({ app, page }) => {
    await page.setViewportSize({ width: 1920, height: 1040 });
    const height = () => app.newFile.evaluate((element) => element.getBoundingClientRect().height);
    await expect.poll(height).toBe(720);
    // 低いウィンドウでは、ボタンが隠れないように縮む
    await page.setViewportSize({ width: 1000, height: 500 });
    await expect(app.newFile.getByRole("button", { name: "作成" })).toBeInViewport({ ratio: 1 });
  });

  test("JavaScript の click() でも、タブを切り替えられる", async ({ app }) => {
    await app.button("新規").click();
    const pane = app.newFile;
    const tab = pane.getByRole("tab", { name: "コードを貼り付け" });
    await tab.evaluate((element: HTMLElement) => element.click());
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await expect(pane.getByRole("textbox", { name: "コード" })).toBeFocused();
  });

  test("矢印キーで移り、Enter で選ぶ", async ({ app, page }) => {
    await app.button("新規").click();
    const pane = app.newFile;
    await pane.getByRole("tab", { name: "新しく作る" }).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    const paste = pane.getByRole("tab", { name: "コードを貼り付け" });
    await expect(paste).toBeFocused();
    await expect(paste).toHaveAttribute("aria-selected", "false");
    await page.keyboard.press("Enter");
    await expect(pane.getByRole("textbox", { name: "コード" })).toBeFocused();
  });

  test("種類の2つの説明を、どちらを選んでいても出す", async ({ app }) => {
    await app.button("新規").click();
    const pane = app.newFile;
    for (const name of ["画面1つ", "プロジェクト"]) {
      await pane.getByRole("radio", { name }).click();
      await expect(pane.getByText("後からプロジェクトに変えられます")).toBeVisible();
      await expect(pane.getByText("画面が1つだけでも、共通部品を作って使いたいときは")).toBeVisible();
    }
  });

  test("サンプルを、ダブルクリックで開く", async ({ app }) => {
    const pane = app.newFile;
    await pane.getByRole("tab", { name: "サンプル" }).click();
    await expect(pane.getByRole("tab", { name: "サンプル" })).toHaveAttribute("aria-selected", "true");
    await expect(pane.getByText("ダブルクリックでも開けます")).toBeVisible();
    await pane.getByRole("option", { name: "複数の画面と共通部品" }).dblclick();
    await expect(current(app)).toHaveText("ホーム");
    await expect(app.problems).toContainText("問題はありません");
  });

  test("サンプルの中身を見て選び、開く", async ({ app }) => {
    await app.button("新規").click();
    const pane = app.newFile;
    await pane.getByRole("tab", { name: "サンプル" }).click();
    const option = (name: string) => pane.getByRole("option", { name, exact: true });
    const shown = pane.getByRole("region", { name: "サンプルの表示" });
    await expect(option("一覧画面")).toHaveAttribute("aria-selected", "true");
    await expect(shown.getByText("ユーザー一覧").first()).toBeVisible();

    // 3つの画面が同じに見えるサンプルだけ、違いの見方を添える
    const note = pane.getByText("ここでは、3つとも同じに見えます");
    await expect(note).toHaveCount(0);
    await option("中身が収まらない画面").click();
    await expect(note).toBeVisible();

    // 押しただけでは開かない。プロジェクトは、画面を切り替えられる
    await option("値を渡す共通部品とくり返し").click();
    const second = pane.getByRole("button", { name: "商品一覧", exact: true });
    await expect(second).toHaveAttribute("aria-pressed", "false");
    await expect(note).toHaveCount(0);
    await expect(shown.getByText("商品5", { exact: true })).toHaveCount(0);
    await second.click();
    await expect(shown.getByText("商品5", { exact: true })).toBeAttached();
    // 幅640の画面も、横にはみ出さない
    expect(await shown.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

    await pane.getByRole("button", { name: "開く", exact: true }).click();
    await expect(pane).toHaveCount(0);
    await expect(entries(app).first()).toHaveText("おすすめ");
  });

  test("サンプルを、矢印キーで選んで Enter で開く", async ({ app, page }) => {
    const pane = app.newFile;
    await pane.getByRole("tab", { name: "サンプル" }).click();
    await expect(pane.getByRole("listbox", { name: "サンプル" })).toBeFocused();
    // 一番上より前には動かない
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowDown");
    await expect(pane.getByRole("option", { name: "スマートフォンの画面" })).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Enter");
    await expect(pane).toHaveCount(0);
    await expect(app.code).toContainText('name="ホーム"');
  });
});

test("ダイアログのボタンは、主なものを左、キャンセルを右端に並べる", async ({ app, page }) => {
  await app.paste(PROJECT);
  const check = async (title: string, labels: string[]) => {
    const dialog = app.dialog(title);
    await expect(dialog).toBeVisible();
    const buttons = dialog.locator("[data-slot=footer] button");
    await expect(buttons).toHaveText(labels);
    const lefts = await buttons.evaluateAll((all) => all.map((button) => button.getBoundingClientRect().left));
    expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  };
  await app.choose("カードの操作", "名前の変更");
  await check("共通部品の名前の変更", ["変更", "キャンセル"]);
  await app.choose("画面を追加", "新しい画面");
  await check("画面の追加", ["追加", "キャンセル"]);
  await app.choose("詳細の操作", "削除");
  await check("画面「詳細」を削除しますか？", ["削除する", "キャンセル"]);
  await app.choose("プロジェクトの操作", "コードを貼り付け");
  await check("コードを貼り付け", ["入れる", "キャンセル"]);
  await app.button("書き出し").click();
  await check("PNG に書き出す", ["画像をコピー", "書き出す", "キャンセル"]);
  await app.files.getByRole("button", { name: "「新規ファイル」を閉じる" }).click();
  await check("未保存の変更があります", ["保存する", "保存しない", "キャンセル"]);
});

/** 閉じる途中の表示を1コマずつ控える。閉じ終わったら、開いていたときの表示と一緒に返す */
async function recordClosing(page: Page, close: () => Promise<void>) {
  const opened = await page.evaluateHandle(() => {
    const dialog = document.querySelector("[role=dialog][data-state=open]")!;
    const record = { before: dialog.textContent, closing: [] as (string | null)[], done: false };
    const watch = () => {
      if (!dialog.isConnected) {
        record.done = true;
        return;
      }
      if (dialog.getAttribute("data-state") === "closed") record.closing.push(dialog.textContent);
      requestAnimationFrame(watch);
    };
    watch();
    return record;
  });
  await close();
  await expect.poll(() => opened.evaluate(({ done }) => done)).toBe(true);
  return opened.jsonValue();
}

test.describe("ダイアログは、閉じる途中で表示が変わらない", () => {
  const cases: { title: string; open: (app: App) => Promise<unknown> }[] = [
    { title: "画面の追加", open: (app) => app.choose("画面を追加", "新しい画面") },
    { title: "画面の名前の変更", open: (app) => app.choose("詳細の操作", "名前の変更") },
    { title: "画面「詳細」を削除しますか？", open: (app) => app.choose("詳細の操作", "削除") },
    { title: "コードを貼り付け", open: (app) => app.choose("プロジェクトの操作", "コードを貼り付け") },
  ];
  for (const { title, open } of cases) {
    test(title, async ({ app, page }) => {
      await app.paste(PROJECT);
      await open(app);
      const dialog = app.dialog(title);
      await expect(dialog).toBeVisible();
      const { before, closing } = await recordClosing(page, () =>
        dialog.getByRole("button", { name: "キャンセル" }).click(),
      );
      expect(before).toContain(title);
      expect(closing.length, "閉じる途中のコマ数").toBeGreaterThan(0);
      expect([...new Set(closing)]).toEqual([before]);
    });
  }
});

const WITH_VARS = `<project version="1" name="会員サイト">
    <vars>
        <var name="アプリ名" value="はじめの名前" />
        <var name="サイト" value="https://example.com" description="アドレスの前半" />
    </vars>
    <screen name="一覧" width="400" height="200" frame="browser" url="%サイト%/users">
        <heading>%アプリ名%</heading>
        <use component="下部" />
    </screen>
    <component name="下部"><text>%アプリ名%の下部</text></component>
</project>`;

test.describe("全体の値", () => {
  test("値を変えると、画面と共通部品が変わる。宣言へ移って戻れる", async ({ app, page }) => {
    await app.paste(WITH_VARS);
    await expect(app.preview).toContainText("はじめの名前の下部");
    await expect(app.preview).toContainText("https://example.com/users");

    await app.list.getByRole("button", { name: "全体の値", exact: true }).click();
    await expect(app.preview.getByRole("row", { name: "サイト https://example.com アドレスの前半" })).toBeVisible();
    await app.write('<vars>\n    <var name="アプリ名" value="次の名前" />\n</vars>');
    await expect(app.preview.getByRole("row", { name: /^アプリ名 次の名前/ })).toBeVisible();
    await expect(app.problems).toContainText("「%サイト%」という全体の値はありません");

    await app.list.locator("button[aria-current]", { hasText: "一覧" }).click();
    await expect(app.preview).toContainText("次の名前の下部");
    await app.code.getByText("%アプリ名%").click();
    await page.keyboard.press("F12");
    await expect(app.code.locator(".cm-activeLine")).toContainText('<var name="アプリ名"');
    await page.keyboard.press("Shift+F12");
    await expect(app.code).toContainText("<heading>");
  });

  test("一覧から加え、補完で使い、消すと元の文字に戻る", async ({ app, page }) => {
    await app.paste('<project version="1" name="確認"><screen name="画面" width="400" height="200"><text>文字</text></screen></project>');
    await app.choose("プロジェクトの操作", "全体の値を追加");
    await expect(app.code).toContainText('<var name="名前" value="値" />');
    await app.list.getByRole("button", { name: "プロジェクトの操作" }).click();
    await expect(page.getByRole("menuitem", { name: "コードを貼り付け" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "全体の値を追加" })).toHaveCount(0);
    await page.keyboard.press("Escape");

    await app.list.getByRole("button", { name: "画面", exact: true }).click();
    await app.code.click();
    await page.keyboard.press("Control+End");
    for (let i = 0; i < "</text></screen>".length; i++) await page.keyboard.press("ArrowLeft");
    await page.keyboard.type("%");
    await page.locator(".cm-tooltip-autocomplete li", { hasText: "%名前%" }).click();
    await expect(app.code.locator(".cm-filledName").first()).toBeVisible();
    await expect(app.preview.locator(".wf-text")).toHaveText("文字値");

    await app.choose("全体の値の操作", "削除");
    await expect(app.dialog("「全体の値」を削除しますか？")).toContainText("1か所で使われていて");
    await page.getByRole("button", { name: "削除する" }).click();
    await expect(app.preview.locator(".wf-text")).toHaveText("文字%名前%");
    await expect(app.problems).toContainText("問題はありません");
  });

  test("選んでいる間も、画像は画面を選んで書き出せる", async ({ app }) => {
    await app.paste(WITH_VARS);
    await app.list.getByRole("button", { name: "全体の値", exact: true }).click();
    await app.button("書き出し").click();
    const dialog = app.page.getByRole("dialog");
    await expect(dialog.getByRole("checkbox", { name: "一覧" })).toBeChecked();
    await expect(dialog).not.toContainText("表示中の1枚");
  });

  test("取り込むときに、値が違えば今の値を使うと知らせる", async ({ app, page }) => {
    await app.paste('<project version="1" name="先"><vars><var name="アプリ名" value="今の名前" /></vars><screen name="画面" width="400" height="200" /></project>');
    await app.choose("プロジェクトの操作", "コードを貼り付け");
    const paste = page.getByRole("dialog");
    await paste.getByRole("textbox", { name: "コード" }).fill(WITH_VARS);
    await paste.getByText("選んで取り込む").click();
    await paste.getByRole("button", { name: /^(入れる|追加|次へ|選ぶ)/ }).click();
    const dialog = app.dialog("取り込むものを選ぶ");
    await expect(dialog).toContainText("値が違うため、今ある値「今の名前」を使う");
    await expect(dialog).toContainText("一緒に追加");
    await dialog.getByRole("button", { name: /取り込む$/ }).click();
    await expect(app.preview).toContainText("今の名前の下部");
    await expect(app.preview).toContainText("https://example.com/users");
  });
});
