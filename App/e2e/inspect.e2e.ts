import type { Locator } from "@playwright/test";
import { expect, test } from "./app";
import type { App } from "./app";

const labelOf = (app: App) => app.preview.locator(".inspection .label");
const framesOf = (app: App) => app.preview.locator(".inspection .frame");
const toggle = (app: App) => app.preview.getByRole("button", { name: "調べる", exact: true });

/** コードの行の先頭にカーソルを置く。1行目を1とする */
async function goToLine(app: App, line: number) {
  await app.code.press("Control+Home");
  for (let i = 1; i < line; i++) await app.code.press("ArrowDown");
  await app.code.press("Home");
}

async function sameBox(a: Locator, b: Locator) {
  const [first, second] = [(await a.boundingBox())!, (await b.boundingBox())!];
  for (const key of ["x", "y", "width", "height"] as const) expect(first[key]).toBeCloseTo(second[key], 0);
}

test("マウスを重ねた部品の大きさを出し、超えた高さを添える", async ({ app, page }) => {
  await app.write(
    `<screen version="1" name="大きさ" width="400" height="400" padding="20" gap="20">
    <box title="伸びる" height="60" padding="10"><text height="100">伸びる中の文</text></box>
    <box title="ふつう" width="200" height="80" margin="5" />
</screen>`,
  );
  const stretched = app.preview.locator(".wf-box", { hasText: "伸びる" });
  await stretched.hover({ position: { x: 5, y: 5 } });
  await expect(labelOf(app)).toHaveCount(0);

  await toggle(app).click();
  await expect(toggle(app)).toHaveAttribute("aria-pressed", "true");
  await stretched.hover({ position: { x: 5, y: 5 } });
  await expect(labelOf(app)).toHaveText(/^box 360 × [\d.]+（指定 60、\+[\d.]+）$/);
  await sameBox(framesOf(app), stretched);
  await app.preview.getByText("伸びる中の文").hover();
  await expect(labelOf(app)).toHaveText("text 338 × 100");
  await app.preview.locator(".wf-box", { hasText: "ふつう" }).hover();
  await expect(labelOf(app)).toHaveText("box 200 × 80");

  // 部品の外では消え、Esc で抜ける
  await app.code.hover();
  await expect(labelOf(app)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(toggle(app)).toHaveAttribute("aria-pressed", "false");
});

test("カーソルがある部品の大きさを出し、書き換えると変わる", async ({ app }) => {
  await app.write(
    `<screen version="1" name="カーソル" width="600" height="400">
    <row>
        <box title="左" width="fill" />
        <box title="右" width="100" />
    </row>
    <list>
        <item>項目</item>
    </list>
    <row gap="10">
        <for count="3">
            <box title="同じ" width="50" />
        </for>
    </row>
</screen>`,
  );
  await toggle(app).click();
  await goToLine(app, 1);
  await expect(labelOf(app)).toHaveCount(0);
  // 隙間がなく、マウスでは選べない
  await goToLine(app, 2);
  await expect(labelOf(app)).toHaveText(/^row 600 × /);
  await goToLine(app, 3);
  await expect(labelOf(app)).toHaveText(/^box 500 × /);
  await goToLine(app, 7);
  await expect(labelOf(app)).toHaveText(/^list 600 × /);
  await goToLine(app, 10);
  await expect(labelOf(app)).toHaveText(/^row 600 × /);
  await goToLine(app, 11);
  await expect(labelOf(app)).toHaveText(/^box 50 × [\d.]+（3個の1つ目）$/);
  await expect(framesOf(app)).toHaveCount(3);

  // 重ねている間はその部品、外すとカーソルの部品
  await app.preview.locator(".wf-box", { hasText: "右" }).hover();
  await expect(labelOf(app)).toHaveText(/^box 100 × /);
  await app.code.hover();
  await expect(framesOf(app)).toHaveCount(3);

  await goToLine(app, 4);
  await app.code.press("End");
  for (let i = 0; i < 5; i++) await app.code.press("ArrowLeft");
  await app.code.press("Backspace");
  await app.code.press("5");
  await expect(labelOf(app)).toHaveText(/^box 150 × /);
  await expect(app.problems).toContainText("問題はありません");
  // XML が壊れている間は、位置が合わないため出さない
  await app.code.press("Control+End");
  await app.code.pressSequentially("<a");
  await expect(labelOf(app)).toHaveCount(0);
});

test("共通部品は名前を出し、dialog は一番手前だけを調べる", async ({ app }) => {
  await app.paste(`<project version="1" name="確認">
    <screen name="一覧" width="390" height="300" padding="10">
        <use component="カード" />
        <dialog title="編集" width="480" padding="20"><text>編集の中身</text></dialog>
        <use component="確認" />
    </screen>
    <component name="カード" padding="15"><text>カードの中身</text></component>
    <component name="確認"><dialog title="確認" width="200" padding="20"><text>確認の中身</text></dialog></component>
</project>`);
  await toggle(app).click();
  await app.preview.locator(".wf-column", { hasText: "カードの中身" }).hover({ position: { x: 3, y: 3 } });
  await expect(labelOf(app)).toHaveText(/^use「カード」 370 × /);
  await app.preview.getByText("カードの中身").hover();
  await expect(labelOf(app)).toHaveText(/^text 340 × /);
  await app.code.hover();
  await goToLine(app, 2);
  await expect(labelOf(app)).toHaveText(/^use「カード」 370 × /);
  await goToLine(app, 3);
  await expect(labelOf(app)).toHaveCount(0);

  const select = async (name: string) => {
    await app.preview.getByRole("combobox", { name: "表示するダイアログ" }).click();
    await app.page.getByRole("option", { name, exact: true }).click();
  };
  await select("編集");
  await app.code.hover();
  await expect(labelOf(app)).toHaveText(/^dialog 390 × [\d.]+（幅の指定 480）$/);
  await goToLine(app, 2);
  await expect(labelOf(app)).toHaveCount(0);
  await select("確認");
  await app.code.hover();
  await goToLine(app, 4);
  await expect(labelOf(app)).toHaveText(/^dialog 200 × /);
});

test("表は全体で1つとし、セルに置いた部品は調べられる", async ({ app }) => {
  await app.write(
    `<screen version="1" name="表" width="400" height="300">
    <table><tr><td width="200">セルの文</td><td><button width="80">直すボタン</button></td></tr></table>
    <for columns="2" rows="1" gap="20"><text>格子の文</text></for>
</screen>`,
  );
  await toggle(app).click();
  await app.preview.getByText("セルの文").hover();
  await expect(labelOf(app)).toHaveText(/^table 400 × /);
  await app.preview.getByText("直すボタン").hover();
  await expect(labelOf(app)).toHaveText(/^button 80 × /);
  await app.preview.getByText("格子の文").first().hover();
  await expect(labelOf(app)).toHaveText(/^text 190 × /);
});

test("マウスで押すと、コードのその部品へ移る", async ({ app, page }) => {
  await app.paste(`<project version="1" name="確認">
    <screen name="一覧" width="400" height="300" padding="10" gap="10">
        <use component="カード" />
        <table><tr><td>セルの文</td></tr></table>
        <for count="2" counter="n"><box title="くり返し{n}" /></for>
        <use component="確認" />
    </screen>
    <component name="カード"><box title="カードの枠"><text>カードの中身</text></box></component>
    <component name="確認"><dialog title="確認" width="200" padding="20"><text>確認の中身</text></dialog></component>
</project>`);
  /** 移った先に1文字足して、カーソルの場所を確かめ、元に戻す */
  const jumped = async (expected: string) => {
    await expect(app.code).toBeFocused();
    await page.keyboard.press("Q");
    await expect(app.code).toContainText(expected);
    await page.keyboard.press("Backspace");
    await expect(app.code).not.toContainText("Q");
    await expect(app.problems).toContainText("問題はありません");
  };
  const repeated = app.preview.locator(".wf-box", { hasText: "くり返し2" });
  await repeated.click();
  await expect(app.code).not.toBeFocused();

  await toggle(app).click();
  await repeated.click();
  await jumped("<boxQ title=");
  await app.preview.getByText("カードの中身").click();
  await jumped('<useQ component="カード"');
  await app.preview.getByText("セルの文").click();
  await jumped("<td>Qセルの文</td>");

  // 部品のない所と、XML が壊れている間は移らない
  await app.preview.locator(".wf-screen-body").click({ position: { x: 200, y: 290 } });
  await expect(app.code).not.toBeFocused();
  await app.code.press("Control+End");
  await app.code.pressSequentially("<a");
  await expect(app.preview.getByText("XML に誤りがあるため")).toBeVisible();
  await repeated.click();
  await expect(app.code).not.toBeFocused();
  await app.code.press("Backspace");
  await app.code.press("Backspace");
  await expect(app.problems).toContainText("問題はありません");

  // コードを隠していても、表示して移る
  await app.preview.getByRole("combobox", { name: "表示するダイアログ" }).click();
  await page.getByRole("option", { name: "確認", exact: true }).click();
  await page.getByRole("button", { name: "コードを隠す" }).click();
  await expect(app.code).toBeHidden();
  await app.preview.getByText("確認の中身").click();
  await expect(app.code).toBeVisible();
  await jumped('<useQ component="確認"');
});

test("差し込んだ部品は、画面の部品として調べられ、コードのその場所へ移る", async ({ app, page }) => {
  await app.paste(`<project version="1" name="確認">
    <screen name="一覧" width="400" height="300">
        <use component="枠" height="fill">
            <box title="本文"><text>差し込んだ文</text></box>
            <content name="左">
                <button>左のボタン</button>
            </content>
        </use>
        <use component="確認"><text>ダイアログの文</text></use>
    </screen>
    <component name="枠"><text>枠の文</text><row height="fill"><column width="100"><slot name="左" /></column><main padding="10"><slot /></main></row></component>
    <component name="確認"><dialog title="確認" width="200" padding="20"><slot /><text>決まった文</text></dialog></component>
</project>`);
  const jumped = async (expected: string) => {
    await expect(app.code).toBeFocused();
    await page.keyboard.press("Q");
    await expect(app.code).toContainText(expected);
    await page.keyboard.press("Backspace");
    await expect(app.code).not.toContainText("Q");
    await expect(app.problems).toContainText("問題はありません");
  };
  await toggle(app).click();
  await app.preview.getByText("差し込んだ文").click();
  await jumped("<textQ>差し込んだ文</text>");
  await app.preview.getByText("左のボタン").click();
  await jumped("<buttonQ>左のボタン</button>");
  await app.preview.getByText("枠の文").click();
  await jumped('<useQ component="枠"');

  await app.code.hover();
  await goToLine(app, 2);
  await expect(labelOf(app)).toHaveText(/^use「枠」 400 × 300/);
  await goToLine(app, 3);
  await expect(labelOf(app)).toHaveText(/^box 280 × /);
  await goToLine(app, 4);
  await expect(labelOf(app)).toHaveText(/^use「枠」 /);
  await goToLine(app, 5);
  await expect(labelOf(app)).toHaveText(/^button /);

  await app.preview.getByRole("combobox", { name: "表示するダイアログ" }).click();
  await page.getByRole("option", { name: "確認", exact: true }).click();
  await app.preview.getByText("ダイアログの文").click();
  await jumped("<textQ>ダイアログの文</text>");
  await app.preview.getByText("決まった文").click();
  await jumped('<useQ component="確認"');
});

test("カレンダーに差し込んだ日と予定は、画面のコードへ移る", async ({ app }) => {
  await app.paste(`<project version="1" name="確認">
    <screen name="一覧" width="700" height="auto">
        <use component="月">
            <day date="5"><event>朝会</event><button>追加</button></day>
            <day date="20"><event to="22">出張</event></day>
        </use>
        <use component="週"><day date="13"><event start="9:00" end="11:00">面談</event></day></use>
    </screen>
    <component name="月"><box title="4月"><calendar month="2027-04" cellHeight="60"><day date="1"><event>元からの予定</event></day><slot /></calendar></box></component>
    <component name="週"><timetable date="2027-04-12" days="2"><slot /></timetable></component>
</project>`);
  await expect(app.problems).toContainText("問題はありません");
  const active = app.code.locator(".cm-activeLine");
  await toggle(app).click();
  await app.preview.getByText("面談").click();
  await expect(active).toContainText("面談");
  await app.preview.getByText("朝会").click();
  await expect(active).toContainText('date="5"');
  await app.preview.getByText("元からの予定").click();
  await expect(active).toContainText('<use component="月">');
  // 跨ぐ予定が通る日からも、始まりの日へ移る
  await app.preview.locator(".wf-day", { hasText: /^22$/ }).click({ position: { x: 5, y: 5 } });
  await expect(active).toContainText('date="20"');
  await app.preview.getByRole("button", { name: "追加" }).or(app.preview.getByText("追加", { exact: true })).first().click();
  await expect(active).toContainText("追加");

  await app.code.hover();
  await goToLine(app, 3);
  await expect(labelOf(app)).toHaveText(/^day /);
  await goToLine(app, 2);
  await expect(labelOf(app)).toHaveText(/^use「月」 700 × /);
});

test.describe("狭い画面", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("押した部品の、縮める前の大きさを出し、空いた所を押すとカーソルの部品に戻す", async ({ app, page }) => {
    await app.write(
      `<screen version="1" name="狭い" width="800" height="600">
    <row><box title="左" width="fill" height="100" /></row>
    <box title="下" width="300" height="100" margin="100 0 0 0" />
</screen>`,
    );
    await goToLine(app, 2);
    const nav = page.getByRole("navigation", { name: "表示の切り替え" });
    await nav.getByRole("button", { name: "プレビュー", exact: true }).tap();
    await toggle(app).tap();
    await expect(labelOf(app)).toHaveText("row 800 × 100");
    await app.preview.locator(".wf-box", { hasText: "下" }).tap();
    await expect(labelOf(app)).toHaveText("box 300 × 100");
    const label = (await labelOf(app).boundingBox())!;
    expect(label.height).toBeGreaterThan(15);
    expect(label.x + label.width).toBeLessThanOrEqual(390);
    // 縮小のまま変わらない
    await expect(app.preview.getByRole("button", { name: "等倍で表示" })).toBeVisible();
    await app.preview.locator(".wf-screen-body").tap({ position: { x: 5, y: 150 } });
    await expect(labelOf(app)).toHaveText("row 800 × 100");

    // 等倍にしても、同じ大きさを出す
    await app.preview.getByRole("button", { name: "等倍で表示" }).tap();
    await expect(labelOf(app)).toHaveText("row 800 × 100");
    await toggle(app).tap();
    await expect(labelOf(app)).toHaveCount(0);
  });

  test("「コードへ」で移り、入力は始めない", async ({ app, page }) => {
    await app.write(
      `<screen version="1" name="狭い" width="800" height="600">
    <box title="上" height="100" />
    <box title="下" height="100" />
</screen>`,
    );
    await page.getByRole("navigation", { name: "表示の切り替え" }).getByRole("button", { name: "プレビュー", exact: true }).tap();
    await toggle(app).tap();
    await app.preview.locator(".wf-box", { hasText: "下" }).tap();
    await expect(app.code).toBeHidden();
    const jump = app.preview.getByRole("button", { name: "コードへ", exact: true });
    expect((await jump.boundingBox())!.height).toBeGreaterThanOrEqual(40);
    await jump.tap();
    await expect(app.code).toBeVisible();
    await expect(app.code).not.toBeFocused();
    await expect(app.code.locator(".cm-activeLine")).toContainText('title="下"');
    // 戻ると、モードもそのまま
    await page.getByRole("navigation", { name: "表示の切り替え" }).getByRole("button", { name: "プレビュー", exact: true }).tap();
    await expect(labelOf(app)).toHaveText("box 800 × 100");
  });
});

test("破線の出たカレンダーの日と時間割の予定は、理由を出し、コードへ移れる", async ({ app }) => {
  const xml = `<screen version="1" name="予定" width="703" height="700">
<calendar month="2027-04" cellHeight="80">
<day date="5"><event>会議</event></day>
<day date="13"><text>短い</text></day>
<day date="14"><box height="100" /></day>
<day date="19"><event toOffset="1">1</event><event toOffset="1">2</event><event toOffset="1">3</event></day>
</calendar>
<timetable start="9:00" end="11:00" hourHeight="40">
<lane><event start="9:00" end="9:30">1<br />2</event></lane>
</timetable>
</screen>`;
  await app.write(xml);
  await toggle(app).click();
  const cells = app.preview.locator(".wf-day");
  const at = { position: { x: 60, y: 10 } };
  await cells.nth(17).hover(at);
  await expect(labelOf(app)).toHaveText("day 100.3 × 132（cellHeight 80、+52）");
  await sameBox(framesOf(app), cells.nth(17));
  // 同じ週の、原因でない日と、書いていない日
  await cells.nth(16).hover(at);
  await expect(labelOf(app)).toHaveText("day 100.3 × 132");
  await cells.nth(15).hover(at);
  await expect(labelOf(app)).toHaveText(/^calendar 703 × /);
  // 書いていない日も、前の日から続く予定で伸びていれば理由を出す
  await cells.nth(23).hover(at);
  await expect(labelOf(app)).toHaveText("day 100.3 × 98（cellHeight 80、+18）");
  await sameBox(framesOf(app), cells.nth(23));
  await app.preview.locator(".wf-day .wf-box").hover();
  await expect(labelOf(app)).toHaveText(/^box [\d.]+ × 100$/);

  const event = app.preview.locator(".wf-event-timed");
  await event.hover();
  await expect(labelOf(app)).toHaveText("event 648 × 17（文字の高さ 36、+19、hourHeight 78 で収まる）");
  await app.write(xml.replace('hourHeight="40"', 'hourHeight="78"'));
  await event.hover();
  await expect(labelOf(app)).toHaveText("event 648 × 36");
  await expect(app.preview.locator("[data-clipped]")).toHaveCount(0);
  await event.click();
  await expect(app.preview.locator(".inspection .label")).toHaveText(/^event /);
  await cells.nth(17).click(at);
  await app.code.hover();
  await expect(labelOf(app)).toHaveText(/^day .*cellHeight 80/);

  // 日を書き換えると、前の日には残らない
  await app.write(`<screen version="1" name="予定" width="703" height="700"><calendar month="2027-04" cellHeight="80"><day date="15" /></calendar></screen>`);
  await cells.nth(17).hover(at);
  await expect(labelOf(app)).toHaveText(/^calendar 703 × /);
});
