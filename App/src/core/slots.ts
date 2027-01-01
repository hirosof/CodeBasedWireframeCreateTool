import type { CalendarNode, ComponentContent, Dialog, ScheduleItem, ScheduleSlot, TimetableNode, WfNode } from "./model";
import { innerNodes, mapInner } from "./nodes";
import { layLanes, layWeeks } from "./scheduleItems";

/*
 * 差し込み口。共通部品の内容には、<slot> の場所を目印の部品（slot のある column）として残し、
 * 呼び出した側で読んだ中身と入れ替える。calendar と timetable の直下では、open の中に残す。
 */

/** 差し込む中身。部品を並べる所では nodes、calendar と timetable の直下では items を使う */
export interface SlotContent {
  nodes: WfNode[];
  items: ScheduleItem[];
}
export type GivenSlots = ReadonlyMap<string, SlotContent>;

interface Layer {
  children: WfNode[];
  dialogs: Dialog[];
}

/** 差し込み口の残る calendar と timetable */
export type OpenNode = (CalendarNode & Required<Pick<CalendarNode, "open">>) | (TimetableNode & Required<Pick<TimetableNode, "open">>);

/** 差し込み口の残る calendar と timetable を、すべて集める */
export function findOpenNodes({ children, dialogs }: Layer): OpenNode[] {
  const visit = (node: WfNode): OpenNode[] => [
    ...((node.type === "calendar" || node.type === "timetable") && node.open ? [node as OpenNode] : []),
    ...innerNodes(node).flatMap(visit),
  ];
  return [...children.flatMap(visit), ...dialogs.flatMap(findOpenNodes)];
}

/** 直下の差し込み口を入れ替え、日や列を並べ直す */
function replaceItems(node: WfNode, change: (slot: ScheduleSlot) => ScheduleItem[]): WfNode {
  if ((node.type !== "calendar" && node.type !== "timetable") || !node.open) return node;
  const items = node.open.items.flatMap((item) => (item.type === "slot" ? change(item) : [item]));
  const isOpen = items.some(({ type }) => type === "slot");
  if (node.type === "calendar") {
    const open = { ...node.open, items };
    return { ...node, weeks: layWeeks(open), open: isOpen ? open : undefined };
  }
  const open = { ...node.open, items };
  return { ...node, lanes: layLanes(open), open: isOpen ? open : undefined };
}

interface Change {
  nodes(slot: WfNode, name: string): WfNode[];
  items(slot: ScheduleSlot): ScheduleItem[];
}

/** 差し込み口を入れ替える。入れ替えたものの中は、ほかの共通部品の差し込み口があっても変えない */
function replaceSlots<T extends Layer>(layer: T, change: Change): T {
  const visit = (node: WfNode): WfNode[] =>
    node.slot === undefined ? [replaceItems(mapInner(node, visit), change.items)] : change.nodes(node, node.slot);
  const visitLayer = <L extends Layer>(target: L): L => ({
    ...target,
    children: target.children.flatMap(visit),
    dialogs: target.dialogs.map(visitLayer),
  });
  return visitLayer(layer);
}

/** slot の場所に置くもの。levels は、slot を書いたコードから、置くものを書いたコードまでの段数 */
const place = <T extends { slotted?: number }>(made: readonly T[], slot: { slotted?: number }, levels: number): T[] =>
  made.map((item) => ({ ...item, slotted: (slot.slotted ?? 0) + (item.slotted ?? 0) + levels }));

const fallback = (slot: WfNode) => ("children" in slot ? place(slot.children, slot, 0) : []);

/** 渡されなかった差し込み口を、代わりの中身にする。渡されたものは、中を空にして残す */
export const closeSlots = (content: ComponentContent, given: GivenSlots): ComponentContent =>
  replaceSlots(content, {
    nodes: (slot, name) => (given.has(name) ? [{ ...slot, children: [] } as WfNode] : fallback(slot)),
    items: (slot) => (given.has(slot.slot) ? [{ ...slot, items: [] }] : place(slot.items, slot, 0)),
  });

/** closeSlots で残した差し込み口に、渡された中身を入れる */
export const fillSlots = (content: ComponentContent, given: GivenSlots): ComponentContent =>
  replaceSlots(content, {
    nodes: (slot, name) => place(given.get(name)?.nodes ?? [], slot, 1),
    items: (slot) => place(given.get(slot.slot)?.items ?? [], slot, 1),
  });

/** 共通部品だけの表示。代わりの中身のない差し込み口は、場所が分かる枠として残す。日や列では残さない */
export const showSlots = (content: ComponentContent): ComponentContent =>
  replaceSlots(content, {
    nodes: (slot) => {
      const nodes = fallback(slot);
      return nodes.length > 0 ? nodes : [slot];
    },
    items: (slot) => place(slot.items, slot, 0),
  });
