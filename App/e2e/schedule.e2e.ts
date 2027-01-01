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
  expect(line.y - body.y).toBeCloseTo(60, 1);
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

test("日を跨ぐ予定は、続く日の上に1本で描き、週の変わり目で切り、ほかの予定をその下に置く", async ({ app }) => {
  await app.write(`<screen version="1" name="月" width="703" height="auto">
    <calendar month="2027-04" cellHeight="80">
        <day date="9"><event to="12">研修</event></day>
        <day date="10"><event>会議</event></day>
    </calendar>
    <timetable date="2027-04-12" days="3" end="11:00"><day date="13"><event toOffset="1">出張</event></day></timetable>
</screen>`);
  await expect(app.problems).toContainText("問題はありません");
  const cells = app.preview.locator(".wf-day");
  const bars = app.preview.locator(".wf-event-bar");
  await expect(bars).toHaveText(["研修", "研修", "出張"]);
  /** 始まりと終わりの枠からの、左右のすき間 */
  const gaps = async (bar: Locator, first: Locator, last: Locator) => {
    const [own, from, to] = await Promise.all([bar, first, last].map(boxOf));
    return [own.x - from.x, to.x + to.width - own.x - own.width].map(Math.round);
  };
  // 4月は木曜に始まるため、9日は13番目のマス
  expect(await gaps(bars.nth(0), cells.nth(12), cells.nth(13))).toEqual([4, 5]);
  expect(await gaps(bars.nth(1), cells.nth(14), cells.nth(15))).toEqual([4, 5]);
  const lanes = app.preview.locator(".wf-lane-all");
  expect(await gaps(bars.nth(2), lanes.nth(1), lanes.nth(2))).toEqual([4, 3]);
  const meeting = await boxOf(cells.nth(13).locator(".wf-event"));
  expect(meeting.y - (await boxOf(bars.nth(0))).y).toBeCloseTo(23, 0);
  // 続く日の線やマスより手前に描く
  for (const [bar, next] of [[bars.nth(0), cells.nth(13)], [bars.nth(2), lanes.nth(2)]]) {
    const { x } = await boxOf(next);
    const { y } = await boxOf(bar);
    expect(await bar.evaluate((element, [left, top]) => (element.getRootNode() as ShadowRoot).elementFromPoint(left, top) === element, [x, y + 10])).toBe(true);
  }
});

test("時刻のある予定は、次の日の列に続けて描き、切れた側の角を丸くしない", async ({ app }) => {
  await app.write(`<screen version="1" name="夜勤" width="648" height="auto">
    <timetable date="2027-04-12" days="3" start="0:00" end="24:00" hourHeight="24"><day date="12"><event start="22:00" end="6:00" toOffset="1">夜勤</event></day></timetable>
</screen>`);
  await expect(app.problems).toContainText("問題はありません");
  const body = await boxOf(app.preview.locator(".wf-timetable-body"));
  const events = app.preview.locator(".wf-event-timed");
  await expect(events).toHaveText(["夜勤", "夜勤"]);
  const [night, morning] = [await boxOf(events.nth(0)), await boxOf(events.nth(1))];
  expect([night.y - body.y, night.height]).toEqual([22 * 24 + 1, 45]);
  expect([morning.y - body.y, morning.height]).toEqual([1, 6 * 24 - 3]);
  // 枠線2と時刻の欄48を除いて、3等分する
  expect(morning.x - night.x).toBeCloseTo(598 / 3, 0);
  const radius = (index: number) => events.nth(index).evaluate((element) => getComputedStyle(element).borderRadius);
  expect([await radius(0), await radius(1)]).toEqual(["3px 3px 0px 0px", "0px 0px 3px 3px"]);
});

test("lineStep の点線は、1時間の線の間だけに引く", async ({ app }) => {
  await app.write(`<screen version="1" name="予約" width="648" height="auto">
    <timetable start="9:15" end="11:00" hourHeight="60" lineStep="15"><lane /></timetable>
</screen>`);
  await expect(app.problems).toContainText("問題はありません");
  const body = await boxOf(app.preview.locator(".wf-timetable-body"));
  const tops = async (name: string) =>
    (await app.preview.locator(name).evaluateAll((all) => all.map((line) => line.getBoundingClientRect().y))).map((y) => Math.round(y - body.y));
  expect(await tops(".wf-hour-line")).toEqual([45]);
  expect(await tops(".wf-step-line")).toEqual([15, 30, 60, 75, 90]);
});
