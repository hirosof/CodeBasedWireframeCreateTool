import type { CalendarDay, ScheduleItem, WfNode } from "./model";
import { layWeeks } from "./scheduleItems";

/** 部品のすぐ中にある部品。表のセル、カレンダーの日、表示していないタブの中身も含める */
export function innerNodes(node: WfNode): WfNode[] {
  if (node.type === "table") return node.rows.flat().flatMap(({ children }) => children);
  if (node.type === "tabs") return node.panels?.flatMap((panel) => panel?.children ?? []) ?? [];
  if (node.type === "calendar") {
    return node.weeks.flat().flatMap((day) => day?.children.filter((child) => child.type !== "event") ?? []);
  }
  return "children" in node ? node.children : [];
}

/** すぐ中の部品を置き換えた、新しい部品を作る。1つを、いくつかの部品に置き換えてもよい */
export function mapInner(node: WfNode, change: (inner: WfNode) => WfNode | WfNode[]): WfNode {
  const inside = <T extends { children: WfNode[] }>(target: T): T => ({ ...target, children: target.children.flatMap(change) });
  if (node.type === "table") return { ...node, rows: node.rows.map((row) => row.map(inside)) };
  if (node.type === "tabs") return { ...node, panels: node.panels?.map((panel) => panel && inside(panel)) ?? null };
  if (node.type === "calendar") {
    const changeDay = <T extends Pick<CalendarDay, "children">>(day: T): T => ({
      ...day,
      children: day.children.flatMap((child) => (child.type === "event" ? child : change(child))),
    });
    if (node.open) {
      const changeItem = (item: ScheduleItem): ScheduleItem =>
        item.type === "slot" ? { ...item, items: item.items.map(changeItem) } : item.type === "day" ? changeDay(item) : item;
      const open = { ...node.open, items: node.open.items.map(changeItem) };
      return { ...node, open, weeks: layWeeks(open) };
    }
    return { ...node, weeks: node.weeks.map((week) => week.map((day) => day && changeDay(day))) };
  }
  return "children" in node ? inside(node) : node;
}
