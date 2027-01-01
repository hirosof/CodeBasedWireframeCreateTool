import type { Locator } from "@playwright/test";
// @ts-expect-error type error without @types/node package
import { readFile } from "node:fs/promises";
import type { WfNode } from "../src/core/model";
import { expect, screenWith, test } from "./app";

/** すべての部品の例。部品を増やすと、ここに足すまで型チェックが通らない */
const PARTS: Record<WfNode["type"], string> = {
  row: "<row><text>横並び</text></row>",
  column: "<column><text>縦並び</text></column>",
  grid: '<grid columns="2"><text>格子</text></grid>',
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
  calendar: '<calendar month="2027-04" />',
  timetable: '<timetable start="9:00" end="10:00"><lane><event start="9:00" end="10:00">予定</event></lane></timetable>',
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

test("textarea は、行頭の字下げだけを残す", async ({ app }) => {
  await app.write(`<screen version="1" name="字下げ" width="400" height="auto" gap="8">
    <textarea value="a&#10;b" />
    <textarea value="  a  b&#10;    c   d&#10;
        e" />
    <textarea placeholder="a&#10;    b" />
    <input value="a  b" />
</screen>`);
  const values = app.preview.locator(".wf-value");
  await expect(values).toHaveCount(4);
  // 空白が見た目に残るかを、行ごとの文字の左端で確かめる
  const lines = (i: number) =>
    values.nth(i).evaluate((element) => {
      const text = element.firstChild as Text;
      const origin = element.getBoundingClientRect().left;
      return [...text.data.matchAll(/^ *(?=[^ \n])/gm)].map(({ 0: indent, index }) => {
        const range = document.createRange();
        range.setStart(text, index + indent.length);
        range.setEnd(text, index + indent.length + 1);
        return range.getBoundingClientRect().left - origin;
      });
    });
  const plain = await lines(0);
  const [first, indented, next] = await lines(1);
  expect(first).toBeCloseTo(plain[0], 0);
  expect(indented).toBeGreaterThan(plain[1] + 8);
  expect(next).toBeCloseTo(plain[1], 0);
  expect(await values.nth(1).textContent()).toBe("a b\n    c d\ne");
  expect((await lines(2))[1]).toBeGreaterThan(plain[1] + 8);
});

test("AI 用の説明の「高さの目安」が、実際の高さに合う", async ({ app }) => {
  const guide: string = await readFile(new URL("../scripts/ai-guide.md", import.meta.url), "utf8");
  const section = guide.split("### 高さの目安")[1].split("\n## ")[0];
  const rows = [...section.matchAll(/^\| `(<.+>)`.* \| (\d+) \|\r?$/gm)].map(([, xml, height]) => ({ xml, height: Number(height) }));
  // 書き方を変えて読み取れなくなった行に気づけるよう、表の行数と比べる
  expect(rows).toHaveLength(section.split("\n").filter((line) => line.startsWith("| ")).length - 1);

  const parts = rows.map(({ xml }) => (xml.startsWith("<tr>") ? `<table>${xml}</table>` : xml));
  await app.write(`<screen version="1" name="高さ" width="400" height="auto">\n${parts.join("\n")}\n</screen>`);
  const cells = app.preview.locator(".wf-screen-body > .wf-cell");
  await expect(cells).toHaveCount(rows.length);
  await expect(app.problems).toContainText("問題はありません");
  for (const [i, { xml, height }] of rows.entries()) {
    const actual = (await boxOf(cells.nth(i))).height;
    expect(Math.abs(actual - height), `${xml} の高さは ${actual}`).toBeLessThanOrEqual(1.5);
  }
});

test("AI 用の説明の、カレンダーと時間割の高さの計算が、実際に合う", async ({ app }) => {
  const guide: string = await readFile(new URL("../scripts/ai-guide.md", import.meta.url), "utf8");
  const numbersOf = (start: string) =>
    [...guide.split("\n").find((text) => text.startsWith(start))!.matchAll(/\d+/g)].map(([value]) => Number(value));
  const [date, event, , three] = numbersOf("- 予定が収まる");
  const [, text, note] = numbersOf("- 日に `<text>`");
  const [base, extra, , allDay] = numbersOf("- 日か見出しのある時間割");
  expect(date + event * 3).toBe(three);
  const events = (count: number) => "<event>予定</event>".repeat(count);
  await app.write(`<screen version="1" name="予定" width="703" height="auto">
    <calendar month="2027-04" cellHeight="1"><day date="5">${events(1)}</day><day date="12">${events(3)}</day><day date="19"><text>○</text></day><day date="26"><text variant="note">休</text></day></calendar>
    <timetable date="2027-04-12" days="2" end="12:00" hourHeight="40" />
    <timetable date="2027-04-12" days="2" end="12:00"><day date="12">${events(1)}</day><day date="13">${events(2)}</day></timetable>
</screen>`);
  const days = app.preview.locator(".wf-day");
  await expect(days).toHaveCount(35);
  expect((await boxOf(days.nth(7))).height).toBe(date + event);
  expect((await boxOf(days.nth(14))).height).toBe(three);
  expect((await boxOf(days.nth(21))).height).toBe(text);
  expect((await boxOf(days.nth(28))).height).toBe(note);
  const tables = app.preview.locator(".wf-screen-body > .wf-cell");
  expect(Math.abs((await boxOf(tables.nth(1))).height - (base + 3 * 40))).toBeLessThanOrEqual(1);
  expect(Math.abs((await boxOf(tables.nth(2))).height - (base + 3 * 48 + extra + 2 * allDay))).toBeLessThanOrEqual(1);
});

test("AI 用の説明の、文字の幅と、セルとバッジの余白が、実際に合う", async ({ app }) => {
  const guide: string = await readFile(new URL("../scripts/ai-guide.md", import.meta.url), "utf8");
  const line = guide.split("\n").find((text) => text.startsWith("幅を見積もるときは"))!;
  const [char, cell, badge, small, digit, smallDigit] = [...line.matchAll(/(\d+)px/g)].map(([, value]) => Number(value));
  await app.write(`<screen version="1" name="幅" width="400" height="200">
    <table><tr><td width="200"><text>一二三四五</text></td><td>あ</td></tr></table>
    <badge>一二三四五</badge>
    <text>0123456789</text>
    <badge>0123456789</badge>
    <text variant="note">0123456789</text>
</screen>`);
  const td = app.preview.locator("td").first();
  await expect(td).toHaveCSS("padding-left", `${cell}px`);
  await expect(td).toHaveCSS("padding-right", `${cell}px`);
  await expect(app.preview.locator(".wf-text").first()).toHaveCSS("font-size", `${char}px`);
  const mark = app.preview.locator(".wf-badge").first();
  await expect(mark).toHaveCSS("padding-left", `${badge}px`);
  await expect(mark).toHaveCSS("padding-right", `${badge}px`);
  await expect(mark).toHaveCSS("font-size", `${small}px`);
  await expect(app.preview.locator(".wf-note")).toHaveCSS("font-size", `${small}px`);
  const digits = app.preview.getByText("0123456789", { exact: true });
  for (const [i, width] of [digit, smallDigit, smallDigit].entries()) {
    const actual = await digits.nth(i).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect().width / 10;
    });
    expect(Math.abs(actual - width), `数字1字の幅は ${actual}`).toBeLessThanOrEqual(1);
  }
});

test("表のすべての列に幅を書くと、ほぼ同じ比率で広がり、縮む", async ({ app }) => {
  const table = (width: number) => `<table width="${width}">
        <tr><th width="100">短い</th><th width="200">長い</th><th width="100">短い</th></tr>
        <tr><td>1</td><td>2</td><td>列の幅に収まらない、とても長い文章</td></tr>
    </table>`;
  await app.write(`<screen version="1" name="表" width="900" height="400">${table(800)}${table(300)}</screen>`);
  const heads = app.preview.getByRole("columnheader");
  await expect(heads).toHaveCount(6);
  for (const [i, width] of [200, 400, 200, 75, 150, 75].entries()) {
    expect(Math.abs((await boxOf(heads.nth(i))).width - width), `${i + 1}番目の列`).toBeLessThanOrEqual(5);
  }
});

test("表の列の幅は余白を含み、セルの中の部品は8空けて並ぶ", async ({ app }) => {
  await app.write(`<screen version="1" name="表" width="400" height="300">
    <table>
        <tr><th width="150">操作</th><th>名前</th></tr>
        <tr><td><button>左</button><button>右</button></td><td>山田</td></tr>
    </table>
</screen>`);
  const head = await boxOf(app.preview.getByRole("columnheader").first());
  expect(Math.abs(head.width - 150)).toBeLessThanOrEqual(1);
  const cells = app.preview.locator("td").first().locator(".wf-cell");
  const [left, right] = [await boxOf(cells.nth(0)), await boxOf(cells.nth(1))];
  expect(right.x - (left.x + left.width)).toBeCloseTo(8, 0);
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

test("並びを入れ子にしても、部品が決まった幅になる", async ({ app }) => {
  await app.write(`<screen version="1" name="入れ子" width="800" height="200" padding="20">
    <row justify="between">
        <text>左</text>
        <row gap="10">
            <input />
            <select width="160" />
            <image />
        </row>
    </row>
</screen>`);
  const cells = app.preview.locator(".wf-cell");
  await expect(cells).toHaveCount(6);
  const [inner, input, select, image] = await Promise.all([2, 3, 4, 5].map((i) => boxOf(cells.nth(i))));
  expect([input.width, select.width, image.width]).toEqual([200, 160, 160]);
  expect(inner.width).toBe(540);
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

  // JavaScript の click() でも選べる
  const click = (element: HTMLElement) => element.click();
  await select.evaluate(click);
  await page.getByRole("option", { name: "編集", exact: true }).evaluate(click);
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(select).toHaveText("編集");
  await shows(["編集の文字"]);
});

test("画面の幅を超える dialog は、画面の幅まで縮める", async ({ app }) => {
  const widthOf = async (attrs: string) => {
    await app.write(
      `<screen version="1" name="幅" width="390" height="300"><dialog ${attrs}><text>${attrs.replaceAll('"', "")}</text></dialog></screen>`,
    );
    await expect(app.preview.getByText(attrs.replaceAll('"', ""))).toBeVisible();
    const screen = await boxOf(app.preview.locator(".wf-screen"));
    const dialog = await boxOf(app.preview.locator(".wf-dialog"));
    expect(dialog.x, attrs).toBeGreaterThanOrEqual(screen.x - 0.5);
    expect(dialog.x + dialog.width, attrs).toBeLessThanOrEqual(screen.x + screen.width + 0.5);
    return dialog.width;
  };
  expect(await widthOf('width="400"')).toBeCloseTo(390, 0);
  expect(await widthOf('width="600" position="left"')).toBeCloseTo(390, 0);
  expect(await widthOf('width="600" position="right"')).toBeCloseTo(390, 0);
  // 収まる幅は変えない
  expect(await widthOf('width="280"')).toBeCloseTo(280, 0);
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

test("minHeight は高さを確保し、maxHeight を超えると赤い破線を出す", async ({ app, page }) => {
  const screenOf = (attrs: string, height: number) =>
    `<screen version="1" name="高さ" width="300" ${attrs}><image width="100" height="${height}">図</image><column height="fill"><text>残り</text></column></screen>`;
  const line = page.locator(".fold");
  const size = page.locator(".screen-size");
  const bodyHeight = async () => (await boxOf(app.preview.locator(".wf-screen-body"))).height;

  await app.write(screenOf('minHeight="240"', 100));
  await expect(size).toHaveText("300 × 240（高さ自動）");
  expect(await bodyHeight()).toBeCloseTo(240, 0);
  // 直下の fill は、確保した高さまで広がる
  expect((await boxOf(app.preview.locator(".wf-screen-body > .wf-cell").nth(1))).height).toBeCloseTo(140, 0);

  await app.write(screenOf('maxHeight="240"', 200));
  await expect(size).toHaveText(/（高さ自動）$/);
  await expect(line).toHaveCount(0);

  await app.write(screenOf('maxHeight="240"', 300));
  await expect(size).toHaveText(/（上限 240、\+\d+）$/);
  await expect(line).toHaveCSS("border-top-color", "rgb(220, 38, 38)");
  expect(await bodyHeight()).toBeGreaterThan(300);
  const [body, mark] = [await boxOf(app.preview.locator(".wf-screen-body")), await boxOf(line)];
  expect(mark.y - body.y).toBeCloseTo(240, 0);

  await app.write(screenOf('height="240"', 300));
  await expect(size).toHaveText(/（指定 240、\+\d+）$/);
  await expect(line).toHaveCSS("border-top-color", "rgb(217, 119, 6)");
});

test("for の格子は、文字の長さによらず列の幅をそろえ、最後の段の右側を空ける", async ({ app }) => {
  await app.write(
    `<screen version="1" name="格子" width="620" height="auto">
    <for columns="3" rows="2" lastColumns="2" gap="10" counter="n">
        <box title="商品{n}" padding="8"><text>説明{n}</text></box>
    </for>
    <for columns="2" rows="1" counter="n"><text>とても長い文字とても長い文字とても長い文字とても長い文字とても長い文字とても長い文字{n}</text></for>
</screen>`,
  );
  await expect(app.problems).toContainText("問題はありません");
  const boxes = [];
  for (const n of [1, 2, 3, 4, 5]) boxes.push(await boxOf(app.preview.getByText(`説明${n}`, { exact: true })));
  await expect(app.preview.getByText("説明6")).toHaveCount(0);

  const step = boxes[1].x - boxes[0].x;
  expect(step).toBeGreaterThan(100);
  expect(boxes[2].x - boxes[1].x).toBeCloseTo(step, 0);
  expect(boxes[1].y).toBeCloseTo(boxes[0].y, 0);
  // 2段目は、1段目の1列目と2列目の真下に並ぶ
  expect(boxes[3].x).toBeCloseTo(boxes[0].x, 0);
  expect(boxes[4].x).toBeCloseTo(boxes[1].x, 0);
  expect(boxes[3].y).toBeGreaterThan(boxes[0].y + boxes[0].height);
});

test("for の count の gap は、並べた部品どうしの間隔だけを変え、幅の分け方は変えない", async ({ app }) => {
  await app.write(
    `<screen version="1" name="間隔" width="600" height="auto" gap="24">
    <box title="前" />
    <for count="2" counter="n" gap="8"><box title="縦{n}" /></for>
    <box title="後" />
    <row gap="20">
        <box title="左" width="fill" />
        <for count="2" counter="n" gap="4"><box title="横{n}" width="fill" /></for>
    </row>
</screen>`,
  );
  await expect(app.problems).toContainText("問題はありません");
  const box = (title: string) => boxOf(app.preview.locator(".wf-box", { hasText: title }));
  const [before, v1, v2, after] = [await box("前"), await box("縦1"), await box("縦2"), await box("後")];
  // プレビューの縮小に左右されないよう、比で比べる
  const scale = before.width / 600;
  expect((v1.y - before.y - before.height) / scale).toBeCloseTo(24, 0);
  expect((v2.y - v1.y - v1.height) / scale).toBeCloseTo(8, 0);
  expect((after.y - v2.y - v2.height) / scale).toBeCloseTo(24, 0);

  const [left, h1, h2] = [await box("左"), await box("横1"), await box("横2")];
  expect((h1.x - left.x - left.width) / scale).toBeCloseTo(20, 0);
  expect((h2.x - h1.x - h1.width) / scale).toBeCloseTo(4, 0);
  expect(h1.width).toBeCloseTo(left.width, 0);
  expect(h2.width).toBeCloseTo(left.width, 0);
  expect(h2.x + h2.width).toBeCloseTo(before.x + before.width, 0);
});

test("grid は、同じ幅の列に折り返して並べ、段の高さを一番高い部品に合わせる", async ({ app }) => {
  await app.write(
    `<screen version="1" name="格子" width="400" height="400">
    <grid columns="2" gap="10" padding="5" height="fill">
        <box title="a" height="fill"><text>とても長い文字とても長い文字とても長い文字とても長い文字</text></box>
        <box title="b" height="fill" />
        <box title="c" height="90" />
        <column><box title="d" /></column>
        <button>e</button>
    </grid>
</screen>`,
  );
  await expect(app.problems).toContainText("問題はありません");
  const cells = app.preview.locator(".wf-grid > .wf-cell");
  await expect(cells).toHaveCount(5);
  const [a, b, c, d, e] = await Promise.all([0, 1, 2, 3, 4].map((i) => boxOf(cells.nth(i))));
  const grid = await boxOf(app.preview.locator(".wf-grid"));
  expect(a.x - grid.x).toBeCloseTo(5, 0);
  for (const { width } of [a, b, c, d]) expect(width).toBeCloseTo(190, 0);
  expect(b.x - a.x).toBeCloseTo(200, 0);
  expect(b.height).toBeCloseTo(a.height, 0);
  expect(c.x).toBeCloseTo(a.x, 0);
  expect(c.y).toBeCloseTo(a.y + a.height + 10, 0);
  expect(c.height).toBeCloseTo(90, 0);
  // 高さを書かなければ、中身のまま
  expect(d.height).toBeLessThan(60);
  // 残りの高さがあっても、段は広げない。ボタンは文字の幅のまま
  expect(e.y).toBeCloseTo(c.y + 90 + 10, 0);
  expect(e.width).toBeLessThan(100);
});

test("狭い所でも、バッジの数字は途中で折れず、日本語は折り返す", async ({ app }) => {
  await app.write(
    `<screen version="1" name="バッジ" width="390" height="auto" gap="8">
    <row><badge>12</badge></row>
    <table><tr>${'<th width="50">月</th>'.repeat(7)}</tr><tr><td><badge>34</badge></td>${"<td>5</td>".repeat(6)}</tr></table>
    <row><column width="60"><badge>とても長いバッジ</badge></column></row>
</screen>`,
  );
  await expect(app.problems).toContainText("問題はありません");
  const heightOf = async (text: string) => (await boxOf(app.preview.locator(".wf-badge", { hasText: text }))).height;
  const single = await heightOf("12");
  expect(await heightOf("34")).toBeCloseTo(single, 0);
  expect(await heightOf("とても長いバッジ")).toBeGreaterThan(single * 1.5);
});

test("for で、一覧の項目と表の行をくり返す", async ({ app }) => {
  await app.write(
    `<screen version="1" name="項目" width="400" height="auto">
    <list><for count="3" counter="n"><item>お知らせ{n}</item></for></list>
    <table><tr><th>番号</th></tr><for count="2" counter="n" start="101"><tr><td>{n}</td></tr></for></table>
</screen>`,
  );
  await expect(app.problems).toContainText("問題はありません");
  for (const text of ["お知らせ1", "お知らせ3", "101", "102"]) {
    await expect(app.preview.getByText(text, { exact: true })).toBeVisible();
  }
});

test("文章を寄せると、折り返した行もそろう。セルの中では、書いた向きを優先する", async ({ app }) => {
  const long = "条件に合う本が見つかりませんでした。言葉を短くしてください。";
  await app.write(`<screen version="1" name="向き" width="300" height="auto">
    <text>${long}</text>
    <text textAlign="center">${long}</text>
    <text textAlign="end">${long}</text>
    <heading level="3" textAlign="center">${long}</heading>
    <table><tr><td width="200" textAlign="center">${long}</td><td textAlign="center"><text textAlign="start">${long}</text></td></tr></table>
</screen>`);
  await expect(app.problems).toContainText("問題はありません");
  const parts = app.preview.locator(".wf-text, .wf-heading");
  await expect(parts).toHaveCount(6);
  // 最後の行の、左右の空き
  const aligns = await parts.evaluateAll((elements) =>
    elements.map((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const line = [...range.getClientRects()].at(-1)!;
      const box = element.getBoundingClientRect();
      const [left, right] = [line.left - box.left, box.right - line.right];
      if (Math.abs(left - right) < 2) return "center";
      return left < right ? "start" : "end";
    }),
  );
  expect(aligns).toEqual(["start", "center", "end", "center", "center", "start"]);
});

test("br の所で改行する。ボタンは自動では折り返さず、行を中央にそろえる", async ({ app }) => {
  await app.write(`<screen version="1" name="改行" width="400" height="auto" gap="8">
    <button>1行</button>
    <button>長い1行目<br />2行目</button>
    <button width="60">幅に収まらない文字</button>
    <text>a<br />b<br /><br />c</text>
    <table><tr><td width="200" textAlign="end">単価<br />（税込）</td><td>a</td></tr></table>
</screen>`);
  await expect(app.problems).toContainText("問題はありません");
  const buttons = app.preview.locator(".wf-button");
  await expect(buttons).toHaveCount(3);
  const [one, two, narrow] = await Promise.all([0, 1, 2].map((i) => boxOf(buttons.nth(i))));
  expect(two.height - one.height).toBeCloseTo(20, 0);
  expect(narrow.height).toBe(one.height);
  // 文字の左右の余白だけを足した幅になり、テンプレートの空白を含まない
  const lines = await buttons.nth(1).evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const box = element.getBoundingClientRect();
    return [...range.getClientRects()].filter(({ width }) => width > 0).map(({ left, right }) => [left - box.left, box.right - right]);
  });
  expect(lines).toHaveLength(2);
  expect(lines[0][0]).toBeCloseTo(17, 0);
  for (const [left, right] of lines) expect(Math.abs(left - right)).toBeLessThan(1);
  await expect(app.preview.locator(".wf-text").first()).toHaveCSS("height", "84px");
  await expect(app.preview.locator("td .wf-text").first()).toHaveCSS("height", "42px");
});

test("box のタブは、中身の枠とつながる。選んだタブの中身だけを描く", async ({ app }) => {
  await app.write(`<screen version="1" name="タブ" width="400" height="300" gap="8">
    <tabs variant="box" selected="b" height="120">
        <tabItem title="a" padding="8"><text>中身1</text></tabItem>
        <tabItem title="b" padding="8"><text>中身2</text></tabItem>
    </tabs>
    <row><tabs variant="pill"><item>日</item><item>週</item></tabs></row>
    <tabs variant="pill"><item>日</item><item>週</item></tabs>
</screen>`);
  await expect(app.problems).toContainText("問題はありません");
  await expect(app.preview.locator(".wf-text")).toHaveText(["中身2"]);
  const area = await boxOf(app.preview.locator(".wf-tabs-area").first());
  const chosen = await boxOf(app.preview.locator(".wf-choice-on").first());
  const other = await boxOf(app.preview.locator(".wf-choice").first());
  const body = await boxOf(app.preview.locator(".wf-tab-body"));
  expect(area.height).toBe(120);
  expect(body.y + body.height).toBe(area.y + 120);
  // 選んだタブだけが、枠の上の線を隠す
  expect(chosen.y + chosen.height).toBe(body.y + 1);
  expect(other.y + other.height).toBe(body.y);
  const pills = app.preview.locator(".wf-tabs-pill");
  expect((await boxOf(pills.nth(0))).width).toBeLessThan(120);
  expect((await boxOf(pills.nth(1))).width).toBe(400);
});

test("高さを決めたタブで空のタブを選んでも、見出しの高さは変わらない", async ({ app }) => {
  const variants = ["default", "box", "pill"];
  await app.write(`<screen version="1" name="タブ" width="400" height="900" gap="8">${variants
    .map((variant) => `<tabs variant="${variant}" height="120"><tabItem title="a"><text>x</text></tabItem><tabItem title="b" /></tabs>`)
    .join("")}<tabs height="120"><item>a</item></tabs><tabs variant="box" selected="b"><tabItem title="a" /><tabItem title="b" /></tabs></screen>`);
  await expect(app.preview.locator(".wf-text")).toHaveCount(3);
  const heights = () => app.preview.locator(".wf-tabs").evaluateAll((all) => all.map((tabs) => (tabs as HTMLElement).offsetHeight));
  const before = await heights();
  expect(Math.max(...before.slice(0, 3))).toBeLessThan(50);
  expect(before[3]).toBe(120);
  for (let i = 0; i < 3; i += 1) await app.preview.locator(".wf-tabs").nth(i).locator(".wf-choice").nth(1).click();
  await expect(app.preview.locator(".wf-text")).toHaveCount(0);
  expect(await heights()).toEqual(before);
  // 高さを書いた box だけは、空の枠を下まで残す
  const frame = app.preview.locator(".wf-tab-body");
  await expect(frame).toHaveCount(1);
  const area = await boxOf(app.preview.locator(".wf-tabs-area").nth(1));
  const body = await boxOf(frame);
  expect(body.y + body.height).toBe(area.y + 120);
});
