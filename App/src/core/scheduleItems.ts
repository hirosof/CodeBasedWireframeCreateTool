import type { CalendarDay, CalendarNode, OpenCalendar, OpenTimetable, ScheduleItem, TimedEvent, TimetableLane, WrittenDay, WrittenLane } from "./model";
import { layBars, listWeeks, placeSideBySide } from "./schedule";

/*
 * 読み取った <day> と <lane> を、月や列に並べる。
 * 差し込み口に日を入れると、跨ぐ予定や重なりが変わるため、読み取りと分けて、後から並べ直せるようにする。
 */

/** 差し込み口は、代わりの中身にする */
export const flattenItems = (items: readonly ScheduleItem[]): (WrittenDay | WrittenLane)[] =>
  items.flatMap((item) => (item.type === "slot" ? flattenItems(item.items) : [item]));

/** 日の位置ごとの <day>。同じ日が複数あれば、最初のもの */
function collectDays(items: readonly ScheduleItem[]): Map<number, WrittenDay> {
  const days = new Map<number, WrittenDay>();
  for (const item of flattenItems(items)) if (item.type === "day" && !days.has(item.at)) days.set(item.at, item);
  return days;
}

const slottedOf = ({ slotted }: { slotted?: number }) => (slotted === undefined ? {} : { slotted });
const longOf = (days: ReadonlyMap<number, WrittenDay>) =>
  [...days.values()].flatMap((day) => day.long.map((event) => ({ ...event, ...slottedOf(day) })));

export function layWeeks({ month, weekStart, selected, items }: OpenCalendar): CalendarNode["weeks"] {
  const written = collectDays(items);
  const long = longOf(written);
  return (month ? listWeeks(month, weekStart) : []).map((week) => {
    const dates = week.filter((date) => date !== null);
    const bars = layBars(long, dates[0], dates.length);
    return week.map((date): CalendarDay | null => {
      if (date === null) return null;
      const day = written.get(date);
      const own = day ? { span: day.span, ...slottedOf(day), children: day.children } : { span: null, children: [] };
      return { date, selected: date === selected, bars: bars[date - dates[0]], ...own };
    });
  });
}

/** 列は、日付があれば日付から作って <day> の予定を入れ、なければ <lane> で書いたとおりに並べる */
export function layLanes({ dates, items }: Pick<OpenTimetable, "dates" | "items">): TimetableLane[] {
  const placeTimed = (events: readonly TimedEvent[]) => placeSideBySide(events.map(({ day: _, ...event }) => event));
  if (!dates) {
    return flattenItems(items).flatMap((item) => {
      if (item.type !== "lane") return [];
      const timed = item.timed.map((event) => ({ ...event, ...slottedOf(item) }));
      return [{ title: item.title, bars: [], allDay: item.allDay, events: placeTimed(timed) }];
    });
  }
  const written = collectDays(items);
  /** 列ごとの、時刻のある予定。次の日に続く分は、後の列に入る */
  const timed = dates.map((): TimedEvent[] => []);
  for (const day of written.values()) {
    for (const event of day.timed) timed[day.at + event.day]?.push({ ...event, ...slottedOf(day) });
  }
  const bars = layBars(longOf(written), 0, dates.length);
  return dates.map(({ title }, i) => ({ title, bars: bars[i], allDay: written.get(i)?.allDay ?? [], events: placeTimed(timed[i]) }));
}
