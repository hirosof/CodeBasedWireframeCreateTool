import type { Locator } from "@playwright/test";
import { expect, test } from "./app";

const boxOf = async (target: Locator) => (await target.boundingBox())!;

test("calendar は、幅を等分し、マスの高さをそろえ、長い予定で広がらない", async ({ app }) => {
  await app.write(`<screen version="1" name="月" width="703" height="600">
    <calendar month="2027-04" height="fill" cellHeight="fill">
        <day date="5"><event>とても長い名前の予定は、マスの幅で省いて、次の行には続けない</event></day>
    </calendar>
</screen>`);
  await expect(app.problems).toContainText("問題はありません");
  const cells = app.preview.locator(".wf-day");
  await expect(cells).toHaveCount(35);
  const sizes = await cells.evaluateAll((all) => all.map((cell) => [cell.getBoundingClientRect().width, cell.getBoundingClientRect().height]));
  for (const index of [0, 1]) {
    const values = sizes.map((size) => size[index]);
    expect(Math.max(...values) - Math.min(...values)).toBeLessThan(1);
  }
  const all = await boxOf(app.preview.locator(".wf-calendar"));
  expect(all.height).toBe(600);
  expect((await boxOf(app.preview.locator(".wf-event"))).height).toBe(20);
});

test("calendar の中身が cellHeight を超えたら、その週だけ伸ばし、原因の日に印を出す", async ({ app }) => {
  await app.write(`<screen version="1" name="月" width="400" height="600">
    <calendar month="2027-04" cellHeight="60"><day date="5"><for count="4"><event>a</event></for></day><day date="6"><box height="fill" /></day></calendar>
</screen>`);
  const cells = app.preview.locator(".wf-day");
  await expect(cells).toHaveCount(35);
  expect((await boxOf(cells.nth(0))).height).toBe(60);
  expect((await boxOf(cells.nth(8))).height).toBeGreaterThan(100);
  // 残りを埋める部品は、週が伸びた分だけ広がっていても、原因ではない
  expect((await boxOf(app.preview.locator(".wf-box"))).height).toBeGreaterThan(60);
  await expect(app.preview.locator("[data-stretched]")).toHaveCount(1);
  await expect(cells.nth(8)).toHaveAttribute("data-stretched");
});

test("timetable の日付の列は、見出しを並べ、書いた日に予定を置く", async ({ app }) => {
  await app.write(`<screen version="1" name="週" width="700" height="400">
    <timetable date="2027-04-30" days="3" end="12:00"><day dateOffset="1"><event start="9:00" end="10:00">予定</event></day></timetable>
</screen>`);
  await expect(app.problems).toContainText("問題はありません");
  const titles = app.preview.locator(".wf-lane-titles > .wf-lane");
  await expect(titles).toHaveText(["30（金）", "5/1（土）", "2（日）"]);
  const [title, event] = [await boxOf(titles.nth(1)), await boxOf(app.preview.locator(".wf-event"))];
  expect(event.x).toBeGreaterThan(title.x);
  expect(event.x + event.width).toBeLessThan(title.x + title.width);
});

test("timetable の予定は、時刻の位置に置き、重なれば横に並べる", async ({ app }) => {
  await app.write(`<screen version="1" name="週" width="648" height="600">
    <timetable start="9:00" end="13:00" hourHeight="60">
        <lane title="a"><event>終日</event><event start="10:00" end="11:30">1</event></lane>
        <lane title="b"><event start="9:00" end="11:00">2</event><event start="10:00" end="12:00">3</event><event start="12:00" end="12:15">4<br />5</event></lane>
    </timetable>
</screen>`);
  await expect(app.problems).toContainText("問題はありません");
  const body = await boxOf(app.preview.locator(".wf-timetable-body"));
  expect(body.height).toBe(240);
  const events = app.preview.locator(".wf-event-timed");
  await expect(events).toHaveCount(4);
  const [first, second, third] = await Promise.all([0, 1, 2].map((i) => boxOf(events.nth(i))));
  expect(first.y - body.y).toBe(61);
  expect(first.height).toBe(87);
  expect(third.x).toBeGreaterThanOrEqual(second.x + second.width);
  expect(second.width).toBeCloseTo(third.width, 0);
  expect(first.width).toBeGreaterThan(second.width * 1.9);
  // 時刻の文字と横線が、予定の始まりに合う
  const line = await boxOf(app.preview.locator(".wf-hour-line").first());
  expect(line.y - body.y).toBe(60);
  // 収まらない文字は切り、印を出す
  await expect(app.preview.locator("[data-clipped]")).toHaveText(["4\n5"], { useInnerText: false });
});

test("hourHeight が auto の timetable は、一番収まりにくい予定に合わせて、全体を同じ割合で高くする", async ({ app }) => {
  const write = (hourHeight: string, text: string) =>
    app.write(`<screen version="1" name="週" width="648" height="auto">
    <timetable start="9:00" end="15:00" hourHeight="${hourHeight}">
        <lane title="a"><event start="9:00" end="10:00">朝会</event></lane>
        <lane title="b"><event start="13:30" end="14:00">${text}</event></lane>
    </timetable>
</screen>`);
  const body = app.preview.locator(".wf-timetable-body");
  const heightOf = async () => (await boxOf(body)).height;
  await write("48", "aaa<br /><br />444<br />666");
  await expect(app.preview.locator("[data-clipped]")).toHaveCount(1);
  expect(await heightOf()).toBe(288);

  // 文字に68と、前後の予定との間隔に3が要る
  await write("auto", "aaa<br /><br />444<br />666");
  await expect.poll(heightOf).toBeCloseTo(142 * 6, 0);
  await expect(app.problems).toContainText("問題はありません");
  await expect(app.preview.locator("[data-clipped]")).toHaveCount(0);
  const events = app.preview.locator(".wf-event-timed");
  expect((await boxOf(events.nth(0))).height).toBeCloseTo(139, 0);
  expect((await boxOf(events.nth(1))).y - (await boxOf(body)).y).toBeCloseTo(142 * 4.5 + 1, 0);
  await app.preview.getByRole("button", { name: "調べる", exact: true }).click();
  await body.hover({ position: { x: 10, y: 5 } });
  await expect(app.preview.locator(".inspection .label")).toHaveText(/^timetable 648 × \d+(\.\d)?（hourHeight 142）$/);

  // 短い予定だけなら、省略したときと同じ
  await write("auto", "来客");
  await expect.poll(heightOf).toBe(288);
});
