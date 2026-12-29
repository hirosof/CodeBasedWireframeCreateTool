import type { Locator } from "@playwright/test";
import type { WfNode } from "../src/core/model";
import { expect, screenWith, test } from "./app";

/** すべての部品の例。部品を増やすと、ここに足すまで型チェックが通らない */
const PARTS: Record<WfNode["type"], string> = {
  row: "<row><text>横並び</text></row>",
  column: "<column><text>縦並び</text></column>",
  header: "<header><text>ヘッダー</text></header>",
  footer: "<footer><text>フッター</text></footer>",
  main: "<main><text>メイン</text></main>",
  sidebar: "<sidebar><text>サイドバー</text></sidebar>",
  box: '<box title="枠の見出し"><text>枠の中</text></box>',
  spacer: '<spacer height="20" />',
  divider: "<divider />",
  heading: "<heading>見出し</heading>",
  text: "<text>文字</text>",
  link: "<link>リンク</link>",
  input: '<input label="入力欄" value="入力した値" />',
  textarea: '<textarea label="複数行" value="複数行の値" />',
  select: '<select label="選択欄" selected="選択肢2"><item>選択肢1</item><item>選択肢2</item></select>',
  checkbox: '<checkbox checked="true">チェック</checkbox>',
  radio: "<radio>ラジオ</radio>",
  switch: "<switch>スイッチ</switch>",
  slider: '<slider label="スライダー" value="30" />',
  button: "<button>ボタン</button>",
  image: "<image>画像の説明</image>",
  badge: "<badge>バッジ</badge>",
  progress: '<progress label="進み具合" value="30" />',
  list: "<list><item>項目</item></list>",
  table: "<table><tr><th>列</th></tr><tr><td>セル</td></tr></table>",
  menu: "<menu><item>メニュー</item></menu>",
  tabs: "<tabs><item>タブ</item></tabs>",
};

const boxOf = async (target: Locator) => {
  const box = await target.boundingBox();
  if (!box) throw new Error("表示されていません");
  return box;
};

test("すべての部品を、書いた順に大きさを持って描く", async ({ app }) => {
  const names = Object.keys(PARTS);
  // 誤りがあると、残りの部品も描かれずに気づけるよう、1つの画面に並べる
  await app.write(
    `<screen version="1" name="部品" width="400" height="auto" gap="8">\n${Object.values(PARTS).join("\n")}\n</screen>`,
  );
  const cells = app.preview.locator(".wf-screen-body > .wf-cell");
  await expect(cells).toHaveCount(names.length);
  await expect(app.problems).toContainText("問題はありません");

  let bottom = -Infinity;
  for (const [i, name] of names.entries()) {
    const box = await boxOf(cells.nth(i));
    expect(box.height, `${name} の高さ`).toBeGreaterThan(0);
    if (name !== "spacer") expect(box.width, `${name} の幅`).toBeGreaterThan(0);
    expect(box.y, `${name} の位置`).toBeGreaterThanOrEqual(bottom);
    bottom = box.y + box.height;

    // 例に書いた文字と属性の文字が、その部品の中に見える
    const written = PARTS[name as WfNode["type"]];
    const texts = [
      ...[...written.matchAll(/>([^<>\s]+)</g)].map(([, text]) => text),
      ...[...written.matchAll(/(?:label|title)="([^"]+)"/g)].map(([, text]) => text),
    ].filter((text) => !(name === "select" && text === "選択肢1"));
    for (const text of texts) await expect(cells.nth(i).getByText(text, { exact: true })).toBeVisible();
  }
});

test("並べ方、比率、余白、固定の大きさが、位置と大きさに合う", async ({ app }) => {
  await app.write(`<screen version="1" name="配置" width="400" height="300" padding="20" gap="10">
    <row gap="10" width="fill">
        <button width="1fr">左</button>
        <button width="2fr">右</button>
    </row>
    <image width="120" height="60">下</image>
</screen>`);
  // 描き直す前の画面を測らないよう、先に待つ
  const cells = app.preview.locator(".wf-cell");
  await expect(cells).toHaveCount(4);
  const screen = await boxOf(app.preview.locator(".wf-screen"));
  const [row, left, right, image] = await Promise.all([0, 1, 2, 3].map((i) => boxOf(cells.nth(i))));

  expect([screen.width, screen.height]).toEqual([400, 300]);
  // 余白は上下左右とも20
  expect([row.x - screen.x, row.y - screen.y, row.width]).toEqual([20, 20, 360]);
  // 間隔の10を除いた350を、1対2に分ける
  expect(left.width).toBeCloseTo(350 / 3, 0);
  expect(right.width).toBeCloseTo((350 / 3) * 2, 0);
  expect(right.y).toBe(left.y);
  expect(right.x - (left.x + left.width)).toBeCloseTo(10, 0);
  expect(image.y - (row.y + row.height)).toBeCloseTo(10, 0);
  expect([image.width, image.height]).toEqual([120, 60]);
});

test("選択欄で選んだ dialog だけを重ねる", async ({ app, page }) => {
  await app.paste(`<screen version="1" name="確認" width="400" height="300">
    <text>背景の文字</text>
    <dialog name="削除" title="削除の見出し"><text>削除の文字</text></dialog>
    <dialog name="編集" title="編集の見出し">
        <text>編集の文字</text>
        <dialog name="破棄"><text>破棄の文字</text></dialog>
    </dialog>
</screen>`);
  const select = app.preview.getByRole("combobox", { name: "表示するダイアログ" });
  const shows = async (texts: string[]) => {
    await expect(app.preview.getByText("背景の文字")).toBeVisible();
    for (const text of ["削除の文字", "編集の文字", "破棄の文字"]) {
      await expect(app.preview.getByText(text)).toHaveCount(texts.includes(text) ? 1 : 0);
    }
  };
  const choose = async (name: string) => {
    await select.click();
    await page.getByRole("option", { name, exact: true }).click();
  };

  await expect(select).toHaveText("なし");
  await shows([]);
  await choose("削除");
  await shows(["削除の文字"]);
  await choose("編集 › 破棄");
  await shows(["編集の文字", "破棄の文字"]);
  // 中央に置く
  const screen = await boxOf(app.preview.locator(".wf-screen"));
  const dialog = await boxOf(app.preview.locator(".wf-dialog").first());
  expect(dialog.x + dialog.width / 2).toBeCloseTo(screen.x + screen.width / 2, 0);
  expect(dialog.y + dialog.height / 2).toBeCloseTo(screen.y + screen.height / 2, 0);
  await choose("なし");
  await shows([]);
});

test("書き足した dialog は、すぐに表示する", async ({ app }) => {
  await app.write(screenWith("背景の文字"));
  await expect(app.preview.getByText("背景の文字")).toBeVisible();
  await app.write(
    screenWith("背景の文字").replace("</screen>", `    <dialog name="追加"><text>書き足した文字</text></dialog>\n</screen>`),
  );
  await expect(app.preview.getByText("書き足した文字")).toBeVisible();
  await expect(app.preview.getByRole("combobox", { name: "表示するダイアログ" })).toHaveText("追加");
});
