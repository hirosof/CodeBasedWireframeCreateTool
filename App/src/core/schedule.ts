/*
 * カレンダーの日付の並びと、時間割の時刻の計算。
 */

import type { BarRows, EventBar, EventContent } from "./model";

/** `2027-04` か `2027/04`。月の前の0は省ける */
export function parseMonth(value: string): { year: number; month: number } | null {
  const found = /^(\d{4})[-/](\d{1,2})$/.exec(value);
  if (!found) return null;
  const [year, month] = [Number(found[1]), Number(found[2])];
  return month >= 1 && month <= 12 ? { year, month } : null;
}

export interface PlainDate {
  year: number;
  month: number;
  date: number;
}

/** `2027-04-12` か `2027/04/12`。月と日の前の0は省ける */
export function parseDate(value: string): PlainDate | null {
  const found = /^(\d{4}[-/]\d{1,2})[-/](\d{1,2})$/.exec(value);
  const month = found && parseMonth(found[1]);
  if (!month) return null;
  const date = Number(found[2]);
  return date >= 1 && date <= countDays(month) ? { ...month, date } : null;
}

/** 0:00 からの分。`9:00` と `09:00` のどちらも読む */
export function parseTime(value: string): number | null {
  const found = /^(\d{1,2}):([0-5]\d)$/.exec(value);
  if (!found) return null;
  const minutes = Number(found[1]) * 60 + Number(found[2]);
  return minutes <= 24 * 60 ? minutes : null;
}

export const formatTime = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

export type WeekStart = "sunday" | "monday";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** 曜日の書き方。none は書かない */
export type WeekdayStyle = "short" | "long" | "none";
const nameWeekday = (day: number, style: WeekdayStyle) => `${WEEKDAYS[day]}${style === "long" ? "曜日" : ""}`;

const shiftOf = (weekStart: WeekStart) => (weekStart === "monday" ? 1 : 0);

export const listWeekdays = (weekStart: WeekStart, style: WeekdayStyle = "short") =>
  style === "none" ? [] : WEEKDAYS.map((_, i) => nameWeekday((i + shiftOf(weekStart)) % 7, style));

export function countDays({ year, month }: { year: number; month: number }): number {
  const last = new Date(Date.UTC(2000, month, 0));
  // Date.UTC は、0〜99年を1900年代として扱う
  last.setUTCFullYear(year, month, 0);
  return last.getUTCDate();
}

/** 週ごとの日付。ほかの月の日は null */
export function listWeeks(target: { year: number; month: number }, weekStart: WeekStart): (number | null)[][] {
  const first = new Date(0);
  first.setUTCFullYear(target.year, target.month - 1, 1);
  const before = (first.getUTCDay() - shiftOf(weekStart) + 7) % 7;
  const days = countDays(target);
  return Array.from({ length: Math.ceil((before + days) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, i) => {
      const date = week * 7 + i - before + 1;
      return date >= 1 && date <= days ? date : null;
    }),
  );
}

/** 最初の日から続く日と、列の見出し。月の変わり目だけ、月も書く */
/** 日付から作る、timetable の列 */
export type PlainColumn = ReturnType<typeof listDates>[number];

export function listDates({ year, month, date }: PlainDate, count: number, style: WeekdayStyle) {
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(0);
    day.setUTCFullYear(year, month - 1, date + i);
    const own = { month: day.getUTCMonth() + 1, date: day.getUTCDate() };
    const written = i > 0 && own.date === 1 ? `${own.month}/1` : String(own.date);
    return { ...own, title: style === "none" ? written : `${written}（${nameWeekday(day.getUTCDay(), style)}）` };
  });
}

/** hourHeight を省略したときの値。auto でも、これより低くしない */
export const DEFAULT_HOUR_HEIGHT = 48;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
/** すべての長さを割り切れる、一番長い単位（分） */
export const commonUnit = (lengths: readonly number[]) => lengths.reduce(gcd);

export interface Period {
  /** 時刻では、0:00 からの分 */
  from: number;
  to: number;
}

/** 日を跨ぐ予定。from と to は日の番号で、to の日も含む */
export type LongEvent = EventContent & Period & Pick<EventBar, "span" | "slotted">;

/** 日を跨ぐ予定を、first から count 日分の中で切り、日ごとの段に置く。早く始まるもの、長いものほど上になる */
export function layBars(events: readonly LongEvent[], first: number, count: number): BarRows[] {
  // 空いた段は、要素のない穴のままにして見分ける
  const days = Array.from({ length: count }, (): BarRows => []);
  for (const { from, to, ...event } of [...events].sort((a, b) => a.from - b.from || b.to - a.to)) {
    const start = Math.max(from, first);
    const end = Math.min(to, first + count - 1);
    if (start > end) continue;
    const covered = days.slice(start - first, end - first + 1);
    let row = 0;
    while (covered.some((rows) => row in rows)) row++;
    covered.forEach((rows, i) => {
      rows[row] = { ...event, length: i === 0 ? covered.length : 0, cutStart: from < start, cutEnd: to > end };
    });
  }
  return days.map((rows) => Array.from(rows, (bar) => bar ?? null));
}

export const DAY_MINUTES = 24 * 60;

/** 始まりの日の 0:00 から数えた時間を、日ごとに分ける。day は始まりの日を0とする */
export function splitByDay({ from, to }: Period): (Period & { day: number; cutStart: boolean; cutEnd: boolean })[] {
  return Array.from({ length: Math.ceil(to / DAY_MINUTES) }, (_, day) => ({
    day,
    from: Math.max(from - day * DAY_MINUTES, 0),
    to: Math.min(to - day * DAY_MINUTES, DAY_MINUTES),
    cutStart: from < day * DAY_MINUTES,
    cutEnd: to > (day + 1) * DAY_MINUTES,
  })).filter((part) => part.from < part.to);
}

/** 時間が重なる予定を、横に並べる。続けて重なるものは、同じ幅にそろえる */
export function placeSideBySide<T extends Period>(events: readonly T[]): (T & { index: number; count: number })[] {
  const placed: (T & { index: number; count: number })[] = [];
  let group: typeof placed = [];
  /** 並べた列ごとの、最後の予定が終わる時刻 */
  let ends: number[] = [];
  const close = () => {
    for (const event of group) event.count = ends.length;
    placed.push(...group);
    group = [];
    ends = [];
  };
  for (const event of [...events].sort((a, b) => a.from - b.from || b.to - a.to)) {
    if (ends.every((end) => end <= event.from)) close();
    const free = ends.findIndex((end) => end <= event.from);
    const index = free < 0 ? ends.length : free;
    ends[index] = event.to;
    group.push({ ...event, index, count: 1 });
  }
  close();
  return placed;
}
