import { describe, expect, it } from "vitest";
import type { CalendarNode, TimetableNode } from "./model";
import { innerNodes } from "./nodes";
import { parseScreen } from "./parse";
import { commonUnit, countDays, listDates, listWeekdays, listWeeks, parseDate, parseMonth, parseTime, placeSideBySide } from "./schedule";

function read<T>(xml: string) {
  const { screen, diagnostics } = parseScreen(`<screen>${xml}</screen>`);
  return { node: screen!.children[0] as T, messages: diagnostics.map(({ message }) => message) };
}

describe("日付と時刻", () => {
  it("年と月は、- と / のどちらでも、0を省いても読む", () => {
    for (const value of ["2027-04", "2027/04", "2027-4", "2027/4"]) expect(parseMonth(value)).toEqual({ year: 2027, month: 4 });
    for (const value of ["", "2027", "2027-13", "2027-00", "04/2027", "2027年4月", "2027-04-05"]) expect(parseMonth(value)).toBeNull();
  });

  it("時刻は、時の前の0があってもなくても読む", () => {
    expect(["9:00", "09:00", "0:00", "23:59", "24:00"].map(parseTime)).toEqual([540, 540, 0, 1439, 1440]);
    for (const value of ["9", "9:0", "9:60", "24:01", "25:00", "9時", "-1:00"]) expect(parseTime(value)).toBeNull();
  });

  it("うるう年と、週の数と、始まりの曜日が合う", () => {
    expect([2024, 2027, 2000, 2100, 24].map((year) => countDays({ year, month: 2 }))).toEqual([29, 28, 29, 28, 29]);
    expect(listWeeks({ year: 2027, month: 4 }, "sunday").map((week) => week[0])).toEqual([null, 4, 11, 18, 25]);
    expect(listWeeks({ year: 2027, month: 4 }, "monday")[0]).toEqual([null, null, null, 1, 2, 3, 4]);
    // 2027年2月は月曜に始まる
    expect(listWeeks({ year: 2027, month: 2 }, "monday")).toHaveLength(4);
    expect(listWeeks({ year: 2027, month: 5 }, "sunday")).toHaveLength(6);
    expect(listWeekdays("monday").join("")).toBe("月火水木金土日");
  });

  it("続く日の見出しを作り、月の変わり目だけ月を書く", () => {
    for (const value of ["2027-04-29", "2027/4/29"]) expect(parseDate(value)).toEqual({ year: 2027, month: 4, date: 29 });
    for (const value of ["2027-04", "2027-04-31", "2027-02-29", "4/12"]) expect(parseDate(value)).toBeNull();
    const titles = (style: "short" | "long" | "none") => listDates({ year: 2027, month: 4, date: 29 }, 4, style).map(({ title }) => title);
    expect(titles("short")).toEqual(["29（木）", "30（金）", "5/1（土）", "2（日）"]);
    expect(titles("long")[2]).toBe("5/1（土曜日）");
    expect(titles("none")).toEqual(["29", "30", "5/1", "2"]);
    expect(listDates({ year: 2027, month: 12, date: 31 }, 2, "none").map(({ title }) => title)).toEqual(["31", "1/1"]);
  });

  it("長さを割り切れる単位を求める", () => {
    expect(commonUnit([540])).toBe(540);
    expect(commonUnit([540, 0, 90, 30])).toBe(30);
    expect(commonUnit([540, 7])).toBe(1);
  });

  it("重なる予定だけを並べ、空いた列を使い、続けて重なるものは同じ幅にする", () => {
    const place = (...events: [number, number][]) =>
      placeSideBySide(events.map(([from, to]) => ({ from, to }))).map(({ from, index, count }) => [from, index, count]);
    expect(place([0, 10], [10, 20])).toEqual([[0, 0, 1], [10, 0, 1]]);
    expect(place([5, 15], [0, 10], [10, 20], [30, 40])).toEqual([[0, 0, 2], [5, 1, 2], [10, 0, 2], [30, 0, 1]]);
    expect(place([0, 9], [0, 9], [0, 9])).toEqual([[0, 0, 3], [0, 1, 3], [0, 2, 3]]);
  });
});

describe("calendar", () => {
  const days = (node: CalendarNode) => node.weeks.flat().filter((day) => day !== null);

  it("書いた日に中身を入れ、選んだ日を示す", () => {
    const { node, messages } = read<CalendarNode>(
      '<calendar month="2027/4" selected="05" cellHeight="fill"><day date="5"><event variant="primary">a<br/>b</event><text>c</text></day></calendar>',
    );
    expect(messages).toEqual([]);
    expect(node.cellHeight).toBe("fill");
    expect(days(node)).toHaveLength(30);
    expect(days(node).filter(({ selected }) => selected)).toMatchObject([
      { date: 5, children: [{ type: "event", text: "a\nb", primary: true }, { type: "text", text: "c" }] },
    ]);
    // 予定は部品ではない
    expect(innerNodes(node)).toMatchObject([{ type: "text" }]);
  });

  it("for で、続く日に同じ中身を書ける", () => {
    const { node, messages } = read<CalendarNode>(
      '<calendar month="2027-04"><for count="3" counter="n" start="5"><day date="{n}"><for count="2"><event>{n}</event></for></day></for></calendar>',
    );
    expect(messages).toEqual([]);
    expect(days(node).filter(({ children }) => children.length === 2).map(({ date }) => date)).toEqual([5, 6, 7]);
  });

  it.each([
    ["<calendar/>", "「month」に"],
    ['<calendar month="2027年4月"/>', "「2027-04」のように"],
    ['<calendar month="2027-04" selected="31"/>', "2027年4月に、31日はありません"],
    ['<calendar month="2027-04"><day date="31"/></calendar>', "31日はありません"],
    ['<calendar month="2027-04"><day date="0"/></calendar>', "1〜31の日"],
    ['<calendar month="2027-04"><day date="2027/04/05"/></calendar>', "1〜31の日"],
    ['<calendar month="2027-04"><day/></calendar>', "「date」に"],
    ['<calendar month="2027-04"><day date="1"/><day date="01"/></calendar>', "複数あります"],
    ['<calendar month="2027-04"><day date="1">a</day></calendar>', "<event> か <text> で囲んで"],
    ['<calendar month="2027-04"><day date="1"><event start="9:00">a</event></day></calendar>', "<timetable> の <event> でだけ"],
    ['<calendar month="2027-04"><event>a</event></calendar>', "<day> だけです"],
    ['<calendar month="2027-04"><day date="1"><lane/></day></calendar>', "<timetable> の中にだけ"],
    ['<calendar><day date="31"><itm/></day></calendar>', "という要素はありません"],
    ['<row><day date="1"/></row>', "<calendar> と <timetable> の中にだけ"],
    ['<calendar month="2027-04"><day dateOffset="1"/></calendar>', "<timetable> の <day> でだけ"],
    ["<row><event>a</event></row>", "<day> と <lane> の中にだけ"],
  ])("%s を警告する", (xml, message) => {
    expect(read(xml).messages.join("\n")).toContain(message);
  });

  it("曜日の行の形を選べる", () => {
    const weekdays = (attr: string) => read<CalendarNode>(`<calendar month="2027-04"${attr}/>`).node.weekdays;
    expect(weekdays("")).toEqual(weekdays(' weekday="short"'));
    expect(weekdays(' weekday="long" weekStart="monday"')[0]).toBe("月曜日");
    expect(weekdays(' weekday="none"')).toEqual([]);
  });

  it("月の値が誤っていれば、その警告だけを出し、曜日だけを描く", () => {
    const { node, messages } = read<CalendarNode>('<calendar month="4月"><day date="1"/></calendar>');
    expect(messages).toHaveLength(1);
    expect(node).toMatchObject({ weeks: [], cellHeight: null });
  });
});

describe("timetable", () => {
  it("終日の予定を分け、範囲の外は切る", () => {
    const { node, messages } = read<TimetableNode>(
      '<timetable start="09:00" end="12:00"><lane title="月"><event>出張</event><event start="8:00" end="9:30">a</event><event start="11:00" end="13:00">b</event></lane><lane/></timetable>',
    );
    expect(node).toMatchObject({ from: 540, to: 720, hourHeight: 48 });
    expect(node.lanes).toMatchObject([
      { title: "月", allDay: [{ text: "出張" }], events: [{ from: 540, to: 570 }, { from: 660, to: 720 }] },
      { title: "", allDay: [], events: [] },
    ]);
    expect(messages).toEqual([expect.stringContaining("9:00〜12:00 の中だけ"), expect.stringContaining("の中だけ")]);
  });

  it.each([
    ['<event start="9:00">a</event>', "「end」に時刻を"],
    ['<event end="9:00">a</event>', "「start」に時刻を"],
    ['<event start="10:00" end="10:00">a</event>', "より前にしてください"],
    ['<event start="7:00" end="9:00">a</event>', "の外にあるため"],
    ['<event start="18:00" end="19:00">a</event>', "の外にあるため"],
    ['<event start="9" end="10">a</event>', "「9:00」のように"],
  ])("%s は警告し、描かない", (event, message) => {
    const { node, messages } = read<TimetableNode>(`<timetable><lane>${event}</lane></timetable>`);
    expect(messages[0]).toContain(message);
    expect(node.lanes).toEqual([{ title: "", allDay: [], events: [] }]);
  });

  it("date から列を作り、日か位置で書いた予定を入れる", () => {
    const { node, messages } = read<TimetableNode>(
      '<timetable date="2027-04-29" days="4"><day dateOffset="0"><event>a</event></day><day date="1"><event start="9:00" end="10:00">b</event></day></timetable>',
    );
    expect(messages).toEqual([]);
    expect(node.lanes).toMatchObject([
      { title: "29（木）", allDay: [{ text: "a" }] },
      { title: "30（金）", allDay: [], events: [] },
      { title: "5/1（土）", events: [{ text: "b" }] },
      { title: "2（日）" },
    ]);
    expect(read<TimetableNode>('<timetable date="2027/4/12"/>').node.lanes).toHaveLength(7);
  });

  it.each([
    ['<timetable date="2027-04-31"><day date="1"/></timetable>', "「2027-04-12」のように", 0],
    ['<timetable days="5"/>', "「date」のある <timetable> でだけ", 0],
    ['<timetable weekday="none"/>', "「date」のある <timetable> でだけ", 0],
    ['<timetable><day date="1"/></timetable>', "最初の日を書いてください", 0],
    ['<timetable date="2027-04-12" days="29"/>', "1〜28の整数", 7],
    ['<timetable date="2027-04-12" days="2"><lane title="a"/></timetable>', "<lane> を使えません", 2],
    ['<timetable date="2027-04-12" days="2"><day date="14"/></timetable>', "4/12〜4/13 の中にありません", 2],
    ['<timetable date="2027-04-12" days="2"><day dateOffset="2"/></timetable>', "0〜1で指定", 2],
    ['<timetable date="2027-04-12" days="2"><day/></timetable>', "「dateOffset」に", 2],
    ['<timetable date="2027-04-12" days="2"><day date="12" dateOffset="1"/></timetable>', "「date」を使います", 2],
    ['<timetable date="2027-04-12" days="2"><day date="13"/><day dateOffset="1"/></timetable>', "13日の <day> が複数", 2],
    ['<timetable date="2027-04-12" days="2"><day date="12"><text>a</text></day></timetable>', "<event> だけです", 2],
  ])("%s を、1回だけ警告する", (xml, message, count) => {
    const { node, messages } = read<TimetableNode>(xml);
    expect(messages).toEqual([expect.stringContaining(message)]);
    expect(node.lanes).toHaveLength(count);
  });

  it("hourHeight は、1以上の整数か auto を読む", () => {
    expect(read<TimetableNode>('<timetable hourHeight="auto"/>')).toMatchObject({ node: { hourHeight: "auto" }, messages: [] });
    for (const value of ["0", "1.5", "fill"]) {
      expect(read<TimetableNode>(`<timetable hourHeight="${value}"/>`)).toMatchObject({
        node: { hourHeight: 48 },
        messages: [expect.stringContaining("1以上の整数か auto")],
      });
    }
  });

  it("範囲の前後が逆なら、既定の範囲で描く", () => {
    const { node, messages } = read<TimetableNode>('<timetable start="20:00"/>');
    expect(node).toMatchObject({ from: 540, to: 1080 });
    expect(messages).toEqual(["「start」（20:00）は「end」（18:00）より前にしてください。9:00〜18:00として扱います"]);
  });
});
