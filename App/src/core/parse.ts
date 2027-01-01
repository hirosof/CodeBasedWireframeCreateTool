import { AUTO, NO_EDGES, checkAttrs, parseEdges, parseSize } from "./attrs";
import type { Attrs } from "./attrs";
import type {
  Align,
  CalendarDay,
  CalendarNode,
  Choices,
  ComponentContent,
  Diagnostic,
  Dialog,
  EventContent,
  Justify,
  Layout,
  ListContent,
  MenuContent,
  OpenCalendar,
  OpenTimetable,
  ParseResult,
  PreviewSize,
  ScheduleItem,
  Screen,
  ScreenFrame,
  SlotKind,
  Span,
  TableCell,
  TabPanel,
  TabsNode,
  TextAlign,
  TimedEvent,
  TimetableLane,
  TimetableNode,
  TitleAlign,
  WfNode,
  WrittenDay,
} from "./model";
import { countDays, formatTime, DEFAULT_HOUR_HEIGHT, listDates, listWeekdays, parseDate, parseMonth, parseTime, splitByDay, DAY_MINUTES } from "./schedule";
import type { LongEvent, Period, PlainColumn, WeekStart, WeekdayStyle } from "./schedule";
import { flattenItems, layLanes, layWeeks } from "./scheduleItems";
import { findItems, hasSelectable, selectItem } from "./selectItem";
import { closeSlots, fillSlots, findOpenNodes } from "./slots";
import type { GivenSlots, OpenNode, SlotContent } from "./slots";
import { DEVICES, ELEMENTS, PART_SPECS, PROJECT_SPECS, STRUCTURE_SPECS } from "./spec";
import type { ElementSpec } from "./spec";
import {
  MAX_TURNS,
  bindValues,
  childrenNamed,
  expandElement,
  isGenerated,
  mergeTurns,
  readParams,
  readSets,
  sharedGap,
  spacingOf,
  turnOf,
} from "./template";
import type { Params, Spacing, Turn, Values } from "./template";
import type { Vars } from "./vars";
import { parseXml } from "./xml";
import type { XmlElement } from "./xml";

type PartName = WfNode["type"];

/** 大きさを省略したときの、auto ではない値 */
const OMITTED_SIZE: Partial<Record<PartName, { width?: string; height?: string }>> = {
  // 親の残りの領域を埋める
  main: { width: "fill", height: "fill" },
  sidebar: { width: "200" },
};
function isPart(name: string): name is PartName {
  return Object.hasOwn(PART_SPECS, name);
}

/** 本来の場所以外に書かれた要素への説明 */
function describeMisplaced(name: string): string {
  if (name === "use") return "<use> はここには書けません";
  if (name === "param") return "<param> は <component> の直下にだけ書けます";
  if (name === "set") return "<set> は <use> の中にだけ書けます";
  if (name === "slot") return "<slot> は、<component> の中の、部品を並べられる所と、<calendar>、<timetable> の直下にだけ書けます";
  if (name === "content") return "<content> は <use> の直下にだけ書けます";
  if (name === "project") return "<project> は .wfproj の最上位にだけ書けます";
  if (name === "vars") return "<vars> は <project> の直下にだけ書けます";
  if (name === "var") return "<var> は <vars> の中にだけ書けます";
  if (name === "component") return "<component> は <project> の直下にだけ書けます";
  if (!Object.hasOwn(ELEMENTS, name)) return `<${name}> という要素はありません`;
  switch (name) {
    case "screen":
      return "<screen> は最上位にだけ書けます";
    case "dialog":
      return "<dialog> は <screen> か <dialog> の直下にだけ書けます";
    case "item":
      return "<item> は <list>、<menu>、<tabs>、<select> の中にだけ書けます";
    case "tabItem":
      return "<tabItem> は <tabs> の中にだけ書けます";
    case "day":
      return "<day> は、<calendar> と <timetable> の中にだけ書けます";
    case "lane":
      return "<lane> は <timetable> の中にだけ書けます";
    case "event":
      return "<event> は、<day> と <lane> の中にだけ書けます";
    case "tr":
      return "<tr> は <table> の中にだけ書けます";
    case "th":
    case "td":
      return `<${name}> は <tr> の中にだけ書けます`;
    case "br":
      return "<br> は文字の中にだけ書けます。間を空けるには、gap か <spacer> を使ってください";
    case "for":
      return "<for> は、部品を並べられる所と、<list>、<menu>、<tabs>、<select>、<table>、<tr>、<calendar>、<timetable>、<lane> の中にだけ書けます";
    default:
      return `<${name}> はここには書けません`;
  }
}

/** 桁を打ち間違えても画面が固まらないよう、列の数に上限を設ける */
const MAX_COLUMNS = 100;

const normalize = (text: string) => text.replace(/[ \t\r\n]+/g, " ").trim();

/** 読み込みの途中で <br> の位置を示す。XML の文字には使えないため、書いた文字と重ならない */
const BREAK = "\0";
/** <br> の所だけを改行にする。前後の空白と、先頭と末尾の改行は除く */
const joinLines = (text: string) =>
  text.split(BREAK).map(normalize).join("\n").replace(/^\n+|\n+$/g, "");

/** 書いた要素から作った部品を順に足す。同じ <for> から並べた部品どうしには、その gap を持たせる */
function collectNodes() {
  const nodes: WfNode[] = [];
  let previous: Spacing | null = null;
  const add = (element: XmlElement, made: readonly WfNode[]) => {
    for (const node of made) {
      const spacing = spacingOf(element);
      const gapBefore = sharedGap(previous, spacing);
      nodes.push(gapBefore === null ? node : { ...node, gapBefore });
      previous = spacing;
    }
  };
  return { nodes, add };
}

/**
 * 共通部品を名前で探す。使えないときは理由を返す。
 * unknown は定義がない、broken は XML が壊れている、cycle は呼び出しが循環する。
 */
export type FindComponent = (name: string) => CallableComponent | "unknown" | "broken" | "cycle";

export interface CallableComponent {
  params: Params;
  /** 差し込み口の名前と、入るもの。名前のないものは空文字 */
  slots: ReadonlyMap<string, SlotKind>;
  /** 値を渡したときの中身、中のくり返しの回数、渡したために出る誤り */
  call(passed: Values): { content: ComponentContent; turns: number; problems: Diagnostic[] };
}

export const COMPONENT_PROBLEMS = {
  unknown: "という共通部品はありません",
  broken: "は XML に誤りがあるため、表示できません",
  cycle: "は、この共通部品を呼び出しています。循環する呼び出しは表示できません",
};

/** 1画面の XML を画面データに変換する */
export function parseScreen(source: string, find: FindComponent = () => "unknown", vars: Vars | null = null): ParseResult {
  const { root, attrs, content, diagnostics } = parseRoot(source, "screen", find, new Map(), vars);
  if (!root) return { screen: null, diagnostics };
  const device = DEVICES[(attrs.get("device") ?? "desktop") as keyof typeof DEVICES];
  const name = attrs.get("name") ?? "";
  const screen: Screen = {
    span: root.span,
    name,
    frame: readFrame(root, attrs, name, diagnostics),
    width: Number(attrs.get("width") ?? device.width),
    ...readHeights(root, attrs, device.height, diagnostics),
    ...content,
  };
  return { screen, diagnostics };
}

/** 画面の高さを読む。minHeight と maxHeight は、高さを中身に合わせるときだけ使う */
function readHeights(
  root: XmlElement,
  attrs: Attrs,
  deviceHeight: number,
  diagnostics: Diagnostic[],
): Pick<Screen, "height" | "minHeight" | "maxHeight"> {
  const warn = (attr: string, message: string) => {
    const span = root.attrs.find((item) => item.name === attr)!.span;
    diagnostics.push({ from: span.from, to: span.to, severity: "warning", message });
  };
  const limits = ["minHeight", "maxHeight"].filter((name) => attrs.has(name));
  const height = attrs.get("height") ?? (limits.length > 0 ? "auto" : String(deviceHeight));
  if (height !== "auto") {
    for (const name of limits) warn(name, `「${name}」は、数値の「height」と一緒には使えません。「height」だけを使います`);
    return { height: Number(height), minHeight: null, maxHeight: null };
  }
  const read = (name: string) => (attrs.has(name) ? Number(attrs.get(name)) : null);
  const minHeight = read("minHeight");
  const maxHeight = read("maxHeight");
  if (minHeight !== null && maxHeight !== null && minHeight > maxHeight) {
    warn("maxHeight", "「maxHeight」が「minHeight」より小さいため、「minHeight」だけを使います");
    return { height: null, minHeight, maxHeight: null };
  }
  return { height: null, minHeight, maxHeight };
}

/** 画面の枠を読む。効果のない title と url は警告する */
function readFrame(
  root: XmlElement,
  attrs: Attrs,
  name: string,
  diagnostics: Diagnostic[],
): ScreenFrame | null {
  const frame = attrs.get("frame") as ScreenFrame["type"] | "none" | undefined;
  const type = frame === "none" ? undefined : frame;
  const warn = (attr: string, message: string) => {
    const span = root.attrs.find((item) => item.name === attr)!.span;
    diagnostics.push({ from: span.from, to: span.to, severity: "warning", message });
  };
  // frame の値が誤っていれば、その警告だけを出す
  if (frame || !root.attrs.some((attr) => attr.name === "frame")) {
    if (attrs.has("title") && !type) warn("title", "「title」は、「frame」で枠を付けた <screen> でだけ使えます");
    if (attrs.has("url") && type !== "browser") {
      warn("url", "「url」は、「frame」が「browser」の <screen> でだけ使えます");
    }
  }
  return type ? { type, title: attrs.get("title") ?? name, url: attrs.get("url") ?? "" } : null;
}

/** 共通部品の XML を、呼び出した場所に入れる内容に変換する */
export function parseComponent(
  source: string,
  find: FindComponent,
  passed: Values = new Map(),
  vars: Vars | null = null,
): {
  content: ComponentContent | null;
  params: Params;
  slots: ReadonlyMap<string, SlotKind>;
  turns: number;
  preview: PreviewSize;
  diagnostics: Diagnostic[];
} {
  const { root, attrs, content, params, slots, turns, diagnostics } = parseRoot(source, "component", find, passed, vars);
  const width = attrs?.get("previewWidth");
  const height = attrs?.get("previewHeight") ?? "auto";
  const preview = {
    width: width === undefined ? null : Number(width),
    height: height === "auto" ? null : Number(height),
  };
  return { content: root && content, params, slots, turns, preview, diagnostics };
}

/** 読み取った <item> */
interface ItemSource {
  name: string;
  text: string;
  /** 内側の list か menu */
  nested: XmlElement | null;
  open: boolean;
}

type RootResult = { params: Params; slots: ReadonlyMap<string, SlotKind>; turns: number; diagnostics: Diagnostic[] } & (
  | { root: null; attrs: null; content: null }
  | { root: XmlElement; attrs: Attrs; content: ComponentContent }
);

function parseRoot(
  source: string,
  rootName: "screen" | "component",
  find: FindComponent,
  passed: Values,
  vars: Vars | null,
): RootResult {
  const { root: written, errors } = parseXml(source, rootName);
  const failed = (diagnostics: Diagnostic[]) =>
    ({ root: null, attrs: null, content: null, params: new Map(), slots: new Map<string, SlotKind>(), turns: 0, diagnostics }) as const;
  if (!written) return failed(errors);
  if (written.name !== rootName) {
    const message = `最上位の要素は <${rootName}> にしてください（現在は <${written.name}>）`;
    return failed([{ ...written.nameSpan, severity: "error", message }]);
  }

  const found: (Diagnostic & { turn?: Turn })[] = [];
  const add = (severity: Diagnostic["severity"]) => (span: Span, message: string) => {
    found.push({ from: span.from, to: span.to, severity, message, turn: turnOf(span) });
  };
  const warn = add("warning");
  const fail = add("error");
  /** くり返した回数。呼び出した共通部品の中の分も足す */
  let turns = 0;
  /** 読み取った差し込み口の名前と、入るもの。書いた順に並ぶ */
  const slots = new Map<string, SlotKind>();
  let insideSlot = false;

  /** 共通部品の param を読む。param は部品ではないため除く */
  function takeParams(component: XmlElement): { root: XmlElement; params: Params } {
    const elements = childrenNamed(component, "param");
    for (const param of elements) {
      readAttrs(param, PROJECT_SPECS.param);
      warnContent(param);
    }
    const children = component.children.filter((child) => !elements.includes(child as XmlElement));
    return { root: { ...component, children }, params: readParams(component, vars, warn) };
  }

  const readAttrs = (element: XmlElement, spec: ElementSpec): Attrs => checkAttrs(element, spec, warn);

  const attrSpan = (element: XmlElement, name: string): Span =>
    element.attrs.find((attr) => attr.name === name)?.span ?? element.nameSpan;

  function readLayout(attrs: Attrs, defaultAlign: Align = "stretch"): Layout {
    return {
      gap: Number(attrs.get("gap") ?? 0),
      padding: parseEdges(attrs.get("padding") ?? "0")!,
      align: (attrs.get("align") ?? defaultAlign) as Align,
      justify: (attrs.get("justify") ?? "start") as Justify,
    };
  }

  function readColumns(element: XmlElement, attrs: Attrs): number {
    const columns = attrs.get("columns");
    if (columns === undefined) {
      // 値の誤りは、属性の検査で警告している
      if (!element.attrs.some(({ name }) => name === "columns")) {
        warn(element.nameSpan, "「columns」に列の数を書いてください。1列で描きます");
      }
      return 1;
    }
    if (Number(columns) <= MAX_COLUMNS) return Number(columns);
    warn(attrSpan(element, "columns"), `「columns」は${MAX_COLUMNS}までです。${MAX_COLUMNS}列で描きます`);
    return MAX_COLUMNS;
  }

  const readSize = (attrs: Attrs, omitted: { width?: string; height?: string } = {}) => ({
    width: parseSize(attrs.get("width") ?? omitted.width ?? "auto")!,
    height: parseSize(attrs.get("height") ?? omitted.height ?? "auto")!,
  });

  function readChildren(element: XmlElement): WfNode[] {
    const { nodes, add } = collectNodes();
    for (const child of element.children) {
      if (child.kind === "text") {
        if (child.text.trim() !== "") {
          warn(child.span, `<${element.name}> に直接書いた文字は表示されません。<text> で囲んでください`);
        }
      } else if (isPart(child.name)) {
        add(child, [readPart(child, child.name)]);
      } else if (child.name === "use") {
        add(child, placeUse(child));
      } else if (child.name === "slot" && rootName === "component") {
        add(child, readSlot(child));
      } else {
        warn(child.nameSpan, describeMisplaced(child.name));
      }
    }
    return nodes;
  }

  /** 差し込み口の名前を確かめ、代わりの中身を read で読む。使えない差し込み口なら null */
  function openSlot<T>(element: XmlElement, kind: SlotKind, read: () => T): { slot: string; inner: T } | null {
    const attrs = readAttrs(element, PROJECT_SPECS.slot);
    if (turnOf(element.span) || insideSlot) {
      warn(element.nameSpan, `<${insideSlot ? "slot" : "for"}> の中に <slot> は書けません`);
      return null;
    }
    const slot = normalize(attrs.get("name") ?? "");
    if (slots.has(slot)) {
      warn(attrSpan(element, "name"), `${slot === "" ? "名前のない" : `「${slot}」という`} <slot> が、ほかにもあります。最初のものを使います`);
      return null;
    }
    slots.set(slot, kind);
    insideSlot = true;
    const inner = read();
    insideSlot = false;
    return { slot, inner };
  }

  /** 差し込み口を、呼び出した側で中身と入れ替えるための目印にする */
  function readSlot(element: XmlElement): WfNode[] {
    const opened = openSlot(element, "part", () => readParts(element, "<slot>"));
    if (!opened) return [];
    return [
      {
        type: "column",
        direction: "column",
        span: element.span,
        slot: opened.slot,
        ...readSize(new Map(), { width: "fill" }),
        margin: parseEdges("0")!,
        ...readLayout(new Map()),
        children: opened.inner,
      },
    ];
  }

  const isScheduleChild = (child: XmlElement["children"][number]) => child.kind === "element" && (child.name === "day" || child.name === "lane");

  /** 部品を並べる差し込み口の中身を読む。owner は警告に出す名前で、null なら、渡す先が分からないため日と列を警告しない */
  function readParts(element: XmlElement, owner: string | null): WfNode[] {
    for (const child of element.children) {
      if (owner === null || child.kind === "text" || !isScheduleChild(child)) continue;
      warn(child.nameSpan, `${owner} は、部品を並べる所にあるため、<${child.name}> は使えません。<calendar> か <timetable> の直下の差し込み口でだけ使えます`);
    }
    return readChildren({ ...element, children: element.children.filter((child) => !isScheduleChild(child)) });
  }

  /** calendar か timetable の直下の差し込み口に渡した、日や列を読む */
  function readGivenItems(element: XmlElement, owner: string, node: OpenNode): ScheduleItem[] {
    const allowed: readonly string[] = node.type === "calendar" ? ["day"] : node.open.allowed;
    const names = allowed.map((name) => `<${name}>`).join(" か ");
    const written = element.children.filter((child): child is XmlElement => {
      if (child.kind === "text") {
        if (child.text.trim() !== "") warn(child.span, `<${element.name}> に直接書いた文字は表示されません。${names} で囲んでください`);
        return false;
      }
      if (allowed.includes(child.name) || (child.name === "slot" && rootName === "component")) return true;
      const known = Object.hasOwn(ELEMENTS, child.name) || child.name === "use";
      warn(child.nameSpan, known ? `${owner} は <${node.type}> の中にあるため、渡せるのは ${names} だけです` : describeMisplaced(child.name));
      return false;
    });
    return node.type === "calendar"
      ? readCalendarDays(written, node.open.month)
      : readLaneItems(written, { from: node.from, to: node.to }, node.open.dates);
  }

  /** 差し込む中身を、名前ごとに読む。名前のない差し込み口には、use に直接書いたものを入れる。called がなければ、渡す先が分からない */
  function readContents(
    element: XmlElement,
    called?: { name: string; slots: ReadonlyMap<string, SlotKind>; content: ComponentContent },
  ): Map<string, SlotContent> {
    const opens = called ? findOpenNodes(called.content) : [];
    const given = new Map<string, SlotContent>();
    const used = new Set<string>();
    const read = (from: XmlElement, slot: string): SlotContent => {
      const kind = called?.slots.get(slot);
      const label = slot === "" ? "名前のない <slot>" : `「${slot}」という <slot>`;
      const owner = `「${called?.name}」の${label}`;
      const open = opens.find((node) => node.open.items.some((item) => item.type === "slot" && item.slot === slot));
      if (kind === "part") return { nodes: readParts(from, owner), items: [] };
      if (kind && open) return { nodes: [], items: readGivenItems(from, owner, open) };
      return { nodes: readParts(from, null), items: [] };
    };
    const direct = element.children.filter((child) => child.kind === "text" || (child.name !== "set" && child.name !== "content"));
    const first = direct.find((child) => child.kind === "element");
    const content = read({ ...element, children: direct }, "");
    if (first && called && !called.slots.has("")) {
      warn(first.nameSpan, `「${called.name}」に名前のない <slot> がないため、<use> に直接書いた部品は表示されません`);
    } else if (first) given.set("", content);
    for (const child of childrenNamed(element, "content")) {
      const slot = normalize(readAttrs(child, PROJECT_SPECS.content).get("name") ?? "");
      const content = slot === "" ? { nodes: readParts(child, null), items: [] } : read(child, slot);
      const span = attrSpan(child, "name");
      if (slot === "") warn(span, "「name」に、<slot> の名前を書いてください。名前のない <slot> には、<use> に直接書いた部品が入ります");
      else if (used.has(slot)) warn(span, `「${slot}」に渡す <content> が、ほかにもあります。最初のものを使います`);
      else if (called && !called.slots.has(slot)) warn(span, `「${called.name}」に「${slot}」という <slot> はありません`);
      else given.set(slot, content);
      used.add(slot);
    }
    for (const { open } of opens) warnSharedDays(open.items, given, called!.name);
    return given;
  }

  /** 差し込んだ日が、共通部品に書いた日や、ほかに差し込んだ日と重なれば警告する */
  function warnSharedDays(items: readonly ScheduleItem[], given: GivenSlots, component: string) {
    /** 日の位置と、差し込んだものか */
    const seen = new Map<number, { isGiven: boolean; day: WrittenDay }>();
    for (const item of items) {
      const own = item.type === "slot" ? given.get(item.slot)?.items : undefined;
      for (const day of flattenItems(own ?? [item])) {
        if (day.type !== "day") continue;
        const first = seen.get(day.at);
        if (!first) {
          seen.set(day.at, { isGiven: own !== undefined, day });
          continue;
        }
        if (own && first.isGiven) warn(day.dateSpan, `${day.date}日の <day> が複数あります。最初のものを使います`);
        else if (own) warn(day.dateSpan, `${day.date}日の <day> は、「${component}」にもあるため、表示されません`);
        else if (first.isGiven) warn(first.day.dateSpan, `${day.date}日の <day> は、「${component}」にもあります。ここに書いたほうを使います`);
      }
    }
  }

  /** use が呼び出す共通部品。使えなければ null */
  function readUse(element: XmlElement) {
    const attrs = readAttrs(element, PROJECT_SPECS.use);
    for (const set of childrenNamed(element, "set")) {
      readAttrs(set, PROJECT_SPECS.set);
      warnContent(set);
    }
    const name = normalize(attrs.get("component") ?? "");
    if (name === "") {
      fail(element.nameSpan, "「component」に、共通部品の名前を書いてください");
      readContents(element);
      return null;
    }
    const span = attrSpan(element, "component");
    const component = find(name);
    if (typeof component === "string") {
      fail(span, `「${name}」${COMPONENT_PROBLEMS[component]}`);
      readContents(element);
      return null;
    }
    const passed = readSets(element, name, component.params, warn);
    for (const [param, { initial }] of component.params) {
      if (initial === null && !passed.has(param)) {
        warn(span, `「${name}」の「${param}」に、<set> で値を渡してください`);
      }
    }
    const { content, problems, ...called } = component.call(passed);
    const given = readContents(element, { name, slots: component.slots, content });
    if (called.turns > 0 && turns + called.turns > MAX_TURNS) {
      warn(span, `くり返しが、1画面の上限（合計${MAX_TURNS}回）を超えるため、「${name}」は表示されません`);
      return null;
    }
    turns += called.turns;
    if (problems.length > 0) {
      const rest = problems.length > 1 ? `（ほか${problems.length - 1}件）` : "";
      warn(span, `「${name}」に渡した値で、中に誤りが出ます。${problems[0].message}${rest}`);
    }
    if (component.slots.size === 0) return { name, attrs, content: applySelected(element, attrs, name, content) };
    // selected は、差し込んだ中身には効かない
    const selected = applySelected(element, attrs, name, closeSlots(content, given));
    return { name, attrs, content: fillSlots(selected, given) };
  }

  /** use の selected で名前を指定された項目を、共通部品の menu か tabs で選択中にする */
  function applySelected(
    element: XmlElement,
    attrs: Attrs,
    component: string,
    content: ComponentContent,
  ): ComponentContent {
    const selected = attrs.get("selected");
    if (selected === undefined) return content;

    const name = normalize(selected);
    const [place, ...others] = findItems(content, name);
    const span = attrSpan(element, "selected");
    if (!place) {
      warn(
        span,
        hasSelectable(content)
          ? `「${component}」に「${name}」という名前の項目はありません`
          : `「${component}」には <menu> も <tabs> もないため、「selected」は使えません`,
      );
      return content;
    }
    if (others.length > 0) {
      warn(span, `「${component}」に「${name}」という名前の項目が複数あります。最初の項目を選択中にします`);
    }
    return selectItem(content, place);
  }

  /** 普通の部品として置く。中身を入れた column と同じ扱いにする */
  function placeParts(element: XmlElement, { name: component, attrs, content }: NonNullable<ReturnType<typeof readUse>>): WfNode {
    const { dialogs: _, ...parts } = content;
    return {
      type: "column",
      direction: "column",
      span: element.span,
      component,
      ...readSize(attrs),
      margin: parseEdges(attrs.get("margin") ?? "0")!,
      ...parts,
    };
  }

  function placeUse(element: XmlElement): WfNode[] {
    const use = readUse(element);
    if (!use) return [];
    if (use.content.dialogs.length === 0) return [placeParts(element, use)];
    warn(
      attrSpan(element, "component"),
      `「${use.name}」は <dialog> を入れた共通部品のため、<screen> か <dialog> の直下にだけ書けます`,
    );
    return [];
  }

  function readBreak(element: XmlElement): string {
    readAttrs(element, STRUCTURE_SPECS.br);
    warnContent(element);
    return BREAK;
  }

  /** 要素の中の文字か text 属性を読む。両方あれば中の文字を優先する */
  function readText(
    element: XmlElement,
    attrs: Attrs,
    onElement = (child: XmlElement) =>
      warn(child.nameSpan, `<${element.name}> の中に書ける要素は <br> だけです`),
  ): string {
    let inner = "";
    for (const child of element.children) {
      if (child.kind === "text") inner += child.text;
      else if (child.name === "br") inner += readBreak(child);
      else onElement(child);
    }
    inner = joinLines(inner);
    const attr = attrs.get("text");
    if (attr === undefined) return inner;
    if (inner === "") return normalize(attr);
    warn(attrSpan(element, "text"), "文字が要素の中にも書かれているため、「text」は使われません");
    return inner;
  }

  /** 決まった名前の子要素だけを取り出す。others も取り出すが、警告では案内しない */
  function pickChildren(element: XmlElement, names: readonly string[], others: readonly string[] = []): XmlElement[] {
    const allowed = names.map((name) => `<${name}>`).join(" か ");
    return element.children.filter((child): child is XmlElement => {
      if (child.kind === "element" && (names.includes(child.name) || others.includes(child.name))) return true;
      if (child.kind === "element") {
        const known = Object.hasOwn(ELEMENTS, child.name);
        warn(
          child.nameSpan,
          known
            ? `<${element.name}> の中に直接書けるのは ${allowed} だけです`
            : describeMisplaced(child.name),
        );
      } else if (child.text.trim() !== "") {
        warn(child.span, `<${element.name}> に直接書いた文字は表示されません。${allowed} で囲んでください`);
      }
      return false;
    });
  }

  function readItems(element: XmlElement, written = pickChildren(element, ["item"])): ItemSource[] {
    const nestable = element.name === "list" || element.name === "menu";
    return written.map((item) => {
      const attrs = readAttrs(item, STRUCTURE_SPECS.item);
      let nested: XmlElement | null = null;
      const text = readText(
        item,
        attrs,
        nestable
          ? (child) => {
              if (child.name !== element.name) {
                const known = Object.hasOwn(ELEMENTS, child.name);
                warn(
                  child.nameSpan,
                  known
                    ? `<${element.name}> の <item> の中に書ける要素は <${element.name}> と <br> だけです`
                    : describeMisplaced(child.name),
                );
              } else if (nested) {
                warn(child.nameSpan, `1つの <item> の中に書ける <${child.name}> は1つだけです`);
              } else {
                nested = child;
              }
            }
          : undefined,
      );
      if (attrs.has("open") && !(element.name === "menu" && nested)) {
        warn(attrSpan(item, "open"), "「open」は、中に <menu> を書いた <menu> の項目でだけ使えます");
      }
      // 名前では、<br> の改行も空白1つとして扱う
      return { name: normalize(attrs.get("name") ?? text), text, nested, open: attrs.get("open") !== "false" };
    });
  }

  /** 内側の list と menu の属性を読む。大きさと余白は、外側に合わせるため使えない */
  function readNestedAttrs(element: XmlElement, type: "list" | "menu"): Attrs {
    const attrs = readAttrs(element, PART_SPECS[type]);
    for (const name of ["width", "height", "margin"]) {
      if (attrs.has(name)) warn(attrSpan(element, name), `内側の <${type}> では「${name}」を使えません`);
    }
    return attrs;
  }

  function readList(element: XmlElement, attrs: Attrs): ListContent {
    return {
      marker: (attrs.get("marker") ?? "bullet") as ListContent["marker"],
      items: readItems(element).map(({ text, nested }) => ({
        text,
        nested: nested && readList(nested, readNestedAttrs(nested, "list")),
      })),
    };
  }

  function readMenu(element: XmlElement, attrs: Attrs): MenuContent {
    const items = readItems(element);
    const direction = (attrs.get("direction") ?? "column") as MenuContent["direction"];
    const readNested = (nested: XmlElement): MenuContent | null => {
      if (direction === "row") {
        warn(nested.nameSpan, "横に並べる <menu> は入れ子にできないため、内側は表示されません");
        return null;
      }
      const inner = readNestedAttrs(nested, "menu");
      if (inner.get("direction") === "row") {
        warn(attrSpan(nested, "direction"), "内側の <menu> は横に並べられません。縦に並べます");
        inner.delete("direction");
      }
      return readMenu(nested, inner);
    };
    return {
      direction,
      items: items.map(({ name, text, nested, open }) => ({ name, text, nested: nested && readNested(nested), open })),
      selected: findSelected(element, attrs, items, null),
    };
  }

  /** 最初の項目を既定とする部品の、項目と選択中の項目を読む */
  function readChoices(element: XmlElement, attrs: Attrs, items = readItems(element)): Choices {
    return {
      items: items.map((item) => item.text),
      names: items.map((item) => item.name),
      selected: findSelected(element, attrs, items, items.length > 0 ? 0 : null),
    };
  }

  function readTabs(element: XmlElement, attrs: Attrs): Choices & Pick<TabsNode, "panels"> {
    const written = pickChildren(element, ["item", "tabItem"]);
    if (!written.some(({ name }) => name === "tabItem")) {
      return { ...readChoices(element, attrs, readItems(element, written)), panels: null };
    }
    const mixed = written.find(({ name }) => name === "item");
    if (mixed) {
      warn(mixed.nameSpan, "<item> と <tabItem> は混ぜて書けません。<item> は、中身のないタブになります");
    }
    const tabs = written.map((tab) => (tab.name === "item" ? { ...readItems(element, [tab])[0], panel: null } : readTab(tab)));
    return { ...readChoices(element, attrs, tabs), panels: tabs.map(({ panel }) => panel) };
  }

  /** 表示しないタブの中身も、誤りを調べるために読む */
  function readTab(element: XmlElement): ItemSource & { panel: TabPanel | null } {
    const attrs = readAttrs(element, STRUCTURE_SPECS.tabItem);
    const text = normalize(attrs.get("title") ?? "");
    if (text === "") warn(element.nameSpan, "「title」に、タブの見出しを書いてください");
    const children = readChildren(element);
    return {
      name: normalize(attrs.get("name") ?? text),
      text,
      nested: null,
      open: true,
      panel: children.length > 0 ? { ...readLayout(attrs), children } : null,
    };
  }

  /** 親の selected で名前を指定された項目の位置。指定がないか、見つからなければ initial を返す */
  function findSelected(
    element: XmlElement,
    attrs: Attrs,
    items: readonly ItemSource[],
    initial: number | null,
  ): number | null {
    const selected = attrs.get("selected");
    if (selected === undefined) return initial;

    const name = normalize(selected);
    const matches = items.filter((item) => item.name === name);
    const span = attrSpan(element, "selected");
    if (matches.length === 0) {
      warn(span, `「${name}」という名前の項目はありません`);
      return initial;
    }
    if (matches.length > 1) {
      warn(span, `「${name}」という名前の項目が複数あります。最初の項目を選択中にします`);
    }
    return items.indexOf(matches[0]);
  }

  /** 一番上の行の th に書いた textAlign は、その列の下のセルにも使う */
  function readRows(table: XmlElement): TableCell[][] {
    const inherited: (TextAlign | undefined)[] = [];
    return pickChildren(table, ["tr"]).map((row, r) => {
      readAttrs(row, STRUCTURE_SPECS.tr);
      return pickChildren(row, ["th", "td"]).map((element, c) => {
        const { textAlign, ...cell } = readCell(element);
        if (r === 0 && cell.header) inherited[c] = textAlign;
        return { ...cell, textAlign: textAlign ?? inherited[c] ?? "start" };
      });
    });
  }

  function readCell(element: XmlElement): Omit<TableCell, "textAlign"> & { textAlign?: TextAlign } {
    const header = element.name === "th";
    const attrs = readAttrs(element, STRUCTURE_SPECS[header ? "th" : "td"]);
    const width = attrs.get("width");
    const children: WfNode[] = [];
    let pending: { text: string; span: Span } | null = null;
    let firstBreak: XmlElement | null = null;
    let lastBreak: XmlElement | null = null;
    // 文字は text 部品として扱う。コメントなどで分かれた文字は1つにつなげる
    const flush = (beforePart: boolean) => {
      const raw = normalize(pending?.text ?? "");
      const beside =
        (children.length > 0 && raw.startsWith(BREAK) && firstBreak) ||
        (beforePart && raw.endsWith(BREAK) && lastBreak);
      if (beside) {
        warn(beside.nameSpan, "<br> は部品の隣では使えません。縦に並べるには <column> で囲んでください");
      }
      firstBreak = lastBreak = null;
      if (pending && joinLines(pending.text) !== "") {
        children.push({
          type: "text",
          span: pending.span,
          width: AUTO,
          height: AUTO,
          margin: NO_EDGES,
          text: joinLines(pending.text),
          generated: true,
        });
      }
      pending = null;
    };
    for (const child of element.children) {
      if (child.kind === "text" || child.name === "br") {
        if (child.kind === "element") {
          firstBreak ??= child;
          lastBreak = child;
        }
        const text = child.kind === "text" ? child.text : readBreak(child);
        pending = pending
          ? { text: pending.text + text, span: { from: pending.span.from, to: child.span.to } }
          : { text, span: child.span };
        continue;
      }
      const isSlot = child.name === "slot" && rootName === "component";
      flush(isPart(child.name) || child.name === "use" || isSlot);
      if (isPart(child.name)) children.push(readPart(child, child.name));
      else if (child.name === "use") children.push(...placeUse(child));
      else if (isSlot) children.push(...readSlot(child));
      else warn(child.nameSpan, describeMisplaced(child.name));
    }
    flush(false);
    return {
      header,
      width: width === undefined ? undefined : Number(width),
      textAlign: attrs.get("textAlign") as TextAlign | undefined,
      children,
    };
  }

  /** calendar と timetable の予定。時刻は、書いた所で確かめる */
  function readEvent(element: XmlElement): EventContent & { attrs: Attrs } {
    const attrs = readAttrs(element, STRUCTURE_SPECS.event);
    return { attrs, text: readText(element, attrs), primary: attrs.get("variant") === "primary" };
  }

  /** 予定が終わる日の番号。from は始まりの日の番号、find は、表示する範囲にない日なら警告して最後の次を返す */
  function readLastDay(element: XmlElement, attrs: Attrs, from: number, find: (date: number) => number): number {
    const to = attrs.get("to");
    const offset = attrs.get("toOffset");
    if (to !== undefined && offset !== undefined) {
      warn(attrSpan(element, "toOffset"), "「toOffset」は「to」と一緒には使えません。「to」を使います");
    }
    if (to === undefined) return from + Number(offset ?? 0);
    const last = find(Number(to));
    if (last >= from) return last;
    warn(attrSpan(element, "to"), "「to」には、始まりの日より後の日を書いてください。1日の予定として描きます");
    return from;
  }

  /** date は、表示できない日なら null。日を跨ぐ予定は long に分ける */
  function readDay(
    element: XmlElement,
    date: number | null,
    findLast: (owner: XmlElement) => (date: number) => number,
  ): Pick<CalendarDay, "children"> & { long: LongEvent[] } {
    const long: LongEvent[] = [];
    const children = element.children.flatMap((child): CalendarDay["children"] => {
      if (child.kind === "text" && child.text.trim() !== "") {
        warn(child.span, "<day> に直接書いた文字は表示されません。<event> か <text> で囲んでください");
        return [];
      }
      if (child.kind === "text" || child.name !== "event") return readChildren({ ...element, children: [child] });
      const { attrs, ...event } = readEvent(child);
      const time = child.attrs.find(({ name }) => ["start", "end", "endOffset"].includes(name));
      if (time) warn(time.span, `「${time.name}」は、<timetable> の <event> でだけ使えます`);
      const last = date === null ? null : readLastDay(child, attrs, date, findLast(child));
      if (date === null || last === null || last === date) return [{ type: "event", ...event }];
      long.push({ ...event, span: element.span, from: date, to: last });
      return [];
    });
    return { children, long };
  }

  /** 同じ日の <day> が複数あれば警告する */
  function warnRepeatedDays(items: readonly ScheduleItem[]) {
    const seen = new Set<number>();
    for (const item of flattenItems(items)) {
      if (item.type !== "day") continue;
      if (seen.has(item.at)) warn(item.dateSpan, `${item.date}日の <day> が複数あります。最初のものを使います`);
      seen.add(item.at);
    }
  }

  /** 直下の <slot> も一緒に取り出す */
  const pickScheduleChildren = (element: XmlElement, names: readonly string[]) =>
    pickChildren(element, names, rootName === "component" ? ["slot"] : []);

  function readCalendar(
    element: XmlElement,
    attrs: Attrs,
  ): Pick<CalendarNode, "weekdays" | "weeks" | "cellHeight" | "open"> {
    const month = parseMonth(attrs.get("month") ?? "");
    // 値の誤りは、属性の検査で警告している
    if (!month && !element.attrs.some(({ name }) => name === "month")) {
      warn(element.nameSpan, "「month」に、「2027-04」のように年と月を書いてください。曜日だけを描きます");
    }
    const items = readCalendarDays(pickScheduleChildren(element, ["day"]), month);
    warnRepeatedDays(items);

    const selected = attrs.has("selected") ? Number(attrs.get("selected")) : null;
    if (selected !== null) checkMonthDate(element, "selected", selected, month);
    const weekStart = (attrs.get("weekStart") ?? "sunday") as WeekStart;
    const cellHeight = attrs.get("cellHeight");
    const open = { month, weekStart, selected, items };
    return {
      weekdays: listWeekdays(weekStart, (attrs.get("weekday") ?? "short") as WeekdayStyle),
      weeks: layWeeks(open),
      cellHeight: cellHeight === undefined ? null : cellHeight === "fill" ? "fill" : Number(cellHeight),
      ...(items.some(({ type }) => type === "slot") ? { open } : {}),
    };
  }

  const lastDateOf = (month: OpenCalendar["month"]) => (month ? countDays(month) : 31);
  function checkMonthDate(owner: XmlElement, name: string, date: number, month: OpenCalendar["month"]) {
    if (date > lastDateOf(month)) warn(attrSpan(owner, name), `${month!.year}年${month!.month}月に、${date}日はありません`);
  }

  /** calendar の直下に書いた <day> と <slot> を読む */
  function readCalendarDays(elements: readonly XmlElement[], month: OpenCalendar["month"]): ScheduleItem[] {
    const last = lastDateOf(month);
    const findLast = (owner: XmlElement) => (date: number) => {
      if (date <= last) return date;
      warn(attrSpan(owner, "to"), `${month!.year}年${month!.month}月に、${date}日はありません。月末まで描きます`);
      return last + 1;
    };
    return elements.flatMap((day): ScheduleItem[] => {
      if (day.name === "slot") {
        const opened = openSlot(day, "calendar", () => readCalendarDays(pickScheduleChildren(day, ["day"]), month));
        return opened ? [{ type: "slot", slot: opened.slot, items: opened.inner }] : [];
      }
      const value = readAttrs(day, STRUCTURE_SPECS.day).get("date");
      const offset = day.attrs.find(({ name }) => name === "dateOffset");
      if (offset) warn(offset.span, "「dateOffset」は、<timetable> の <day> でだけ使えます。「date」に日を書いてください");
      const date = Number(value ?? NaN);
      const own = readDay(day, date <= last ? date : null, findLast);
      if (value === undefined) {
        if (!offset && !day.attrs.some(({ name }) => name === "date")) warn(day.nameSpan, "「date」に、日を書いてください");
        return [];
      }
      checkMonthDate(day, "date", date, month);
      return [{ type: "day", at: date, date, span: day.span, dateSpan: attrSpan(day, "date"), ...own, allDay: [], timed: [] }];
    });
  }

  function readTimetable(element: XmlElement, attrs: Attrs): Pick<TimetableNode, "from" | "to" | "hourHeight" | "lineStep" | "lanes" | "open"> {
    const range = { from: parseTime(attrs.get("start") ?? "9:00")!, to: parseTime(attrs.get("end") ?? "18:00")! };
    if (range.from >= range.to) {
      const span = attrSpan(element, attrs.has("start") ? "start" : "end");
      const written = `「start」（${formatTime(range.from)}）は「end」（${formatTime(range.to)}）より前にしてください`;
      warn(span, `${written}。9:00〜18:00として扱います`);
      Object.assign(range, { from: 9 * 60, to: 18 * 60 });
    }
    const hourHeight = attrs.get("hourHeight") ?? DEFAULT_HOUR_HEIGHT;
    return {
      ...range,
      hourHeight: hourHeight === "auto" ? "auto" : Number(hourHeight),
      lineStep: attrs.has("lineStep") ? Number(attrs.get("lineStep")) : null,
      ...readLanes(element, attrs, range),
    };
  }

  function readLanes(element: XmlElement, attrs: Attrs, range: Period): Pick<TimetableNode, "lanes" | "open"> {
    const first = parseDate(attrs.get("date") ?? "");
    // 値の誤りは、属性の検査で警告している
    const missing = !first && !element.attrs.some(({ name }) => name === "date");
    if (missing) {
      for (const name of ["days", "weekday"]) {
        if (attrs.has(name)) warn(attrSpan(element, name), `「${name}」は、「date」のある <timetable> でだけ使えます`);
      }
    }
    const written = pickScheduleChildren(element, ["day", "lane"]);
    const inSlots = written.filter(({ name }) => name === "slot").flatMap((slot) => slot.children);
    const wrong = [...written, ...inSlots].find((child): child is XmlElement => child.kind === "element" && child.name === (first ? "lane" : "day"));
    if (wrong && first) {
      warn(wrong.nameSpan, "「date」のある <timetable> では、<lane> を使えません。<day> で書いてください");
    } else if (wrong && missing) {
      warn(wrong.nameSpan, "<day> を使うには、<timetable> の「date」に最初の日を書いてください");
    }

    const dates = first ? listDates(first, Number(attrs.get("days") ?? 7), (attrs.get("weekday") ?? "short") as WeekdayStyle) : null;
    const items = readLaneItems(written, range, dates);
    warnRepeatedDays(items);
    const allowed: OpenTimetable["allowed"] = first ? ["day"] : missing ? ["lane"] : ["day", "lane"];
    const open = { dates, allowed, items };
    return { lanes: layLanes(open), ...(items.some(({ type }) => type === "slot") ? { open } : {}) };
  }

  /** timetable の直下に書いた <day>、<lane>、<slot> を読む。dates がなければ、<day> は表示しない */
  function readLaneItems(elements: readonly XmlElement[], range: Period, dates: PlainColumn[] | null): ScheduleItem[] {
    return elements.flatMap((child): ScheduleItem[] => {
      if (child.name === "slot") {
        const opened = openSlot(child, "timetable", () => readLaneItems(pickScheduleChildren(child, ["day", "lane"]), range, dates));
        return opened ? [{ type: "slot", slot: opened.slot, items: opened.inner }] : [];
      }
      const own = readAttrs(child, STRUCTURE_SPECS[child.name as "day" | "lane"]);
      if (child.name === "lane") {
        const { allDay, timed } = readEvents(child, range, null, dates ?? []);
        return [{ type: "lane", title: normalize(own.get("title") ?? ""), allDay, timed }];
      }
      const index = dates && findColumn(child, own, dates);
      const events = readEvents(child, range, index, dates ?? []);
      if (index === null) return [];
      const dateSpan = attrSpan(child, own.has("date") ? "date" : "dateOffset");
      return [{ type: "day", at: index, date: dates![index].date, span: child.span, dateSpan, children: [], ...events }];
    });
  }

  const nameRange = (dates: PlainColumn[]) =>
    [dates[0], dates.at(-1)!].map((column) => `${column.month}/${column.date}`).join("〜");

  /** <day> を入れる列の位置。なければ null */
  function findColumn(day: XmlElement, attrs: Attrs, dates: PlainColumn[]): number | null {
    const date = attrs.get("date");
    const offset = attrs.get("dateOffset");
    if (date === undefined && offset === undefined) {
      if (!day.attrs.some(({ name }) => name === "date" || name === "dateOffset")) {
        warn(day.nameSpan, "「date」に日を書くか、「dateOffset」に、最初の列を0として数えた位置を書いてください");
      }
      return null;
    }
    if (date !== undefined && offset !== undefined) {
      warn(attrSpan(day, "dateOffset"), "「dateOffset」は「date」と一緒には使えません。「date」を使います");
    }
    if (date !== undefined) {
      const index = dates.findIndex((column) => column.date === Number(date));
      if (index >= 0) return index;
      warn(attrSpan(day, "date"), `${Number(date)}日は、<timetable> で表示する ${nameRange(dates)} の中にありません`);
      return null;
    }
    if (Number(offset) < dates.length) return Number(offset);
    warn(attrSpan(day, "dateOffset"), `列は${dates.length}つなので、「dateOffset」は0〜${dates.length - 1}で指定してください`);
    return null;
  }

  /** index は日付の列の位置。<lane> か、表示できない <day> なら null。終日の、日を跨ぐ予定は long に分ける */
  function readEvents(
    element: XmlElement,
    range: Period,
    index: number | null,
    dates: PlainColumn[],
  ): Pick<TimetableLane, "allDay"> & { long: LongEvent[]; timed: TimedEvent[] } {
    const allDay: EventContent[] = [];
    const long: LongEvent[] = [];
    const timed: TimedEvent[] = [];
    const isLane = element.name === "lane";
    const shown = `<timetable> で表示する ${formatTime(range.from)}〜${formatTime(range.to)}`;
    for (const child of pickChildren(element, ["event"])) {
      const { attrs, ...content } = readEvent(child);
      const isWritten = (name: string) => child.attrs.some((attr) => attr.name === name);
      const warnUnused = (names: string[], reason: string) => {
        for (const name of names) if (attrs.has(name)) warn(attrSpan(child, name), `「${name}」は、${reason}`);
      };
      const byLength = isWritten("endOffset") && !isWritten("end");
      if (isLane) warnUnused(["to", "toOffset"], "日付の列の <day> に書いた予定でだけ使えます");
      else if (byLength) warnUnused(["to", "toOffset"], "「endOffset」と一緒には使えません。「endOffset」を使います");
      if (isWritten("end")) warnUnused(["endOffset"], "「end」と一緒には使えません。「end」を使います");

      /** 何日後に終わるか */
      const days =
        isLane || byLength || index === null
          ? 0
          : readLastDay(child, attrs, index, (date) => {
              const found = dates.findIndex((column) => column.date === date);
              if (found >= 0) return found;
              warn(attrSpan(child, "to"), `${date}日は、<timetable> で表示する ${nameRange(dates)} の中にありません。最後の列まで描きます`);
              return dates.length;
            }) - index;
      if (!isWritten("start") && !isWritten("end") && !byLength) {
        if (days === 0) allDay.push(content);
        else long.push({ ...content, span: element.span, from: index!, to: index! + days });
        continue;
      }

      const from = parseTime(attrs.get("start") ?? "");
      const end = parseTime(attrs.get(byLength ? "endOffset" : "end") ?? "");
      if (from === null || end === null) {
        const missing = ["start", ...(byLength ? [] : ["end"])].find((name) => !isWritten(name));
        if (missing) {
          warn(child.nameSpan, `「${missing}」に時刻を書いてください。終日の予定なら、「start」「end」「endOffset」を書きません`);
        }
        continue;
      }
      const to = byLength ? from + end : days * DAY_MINUTES + end;
      if (from >= to) {
        const hint = isLane ? "" : "。次の日まで続くなら、「toOffset」に1を書いてください";
        warn(attrSpan(child, "start"), `「start」は「end」より前にしてください。この予定は表示されません${hint}`);
        continue;
      }
      const columns = isLane ? 1 : dates.length - (index ?? 0);
      const parts = splitByDay({ from, to }).filter((part) => part.day < columns && part.from < range.to && part.to > range.from);
      if (parts.length === 0) {
        warn(attrSpan(child, "start"), `${shown} の外にあるため、この予定は表示されません`);
        continue;
      }
      // 長さで書いた予定と日を跨ぐ予定は、範囲を超えることがふつうに起きるため、知らせない
      if (!byLength && days === 0) {
        if (from < range.from) warn(attrSpan(child, "start"), `${shown} の中だけを描きます`);
        if (to > range.to) warn(attrSpan(child, "end"), `${shown} の中だけを描きます`);
      }
      for (const part of parts) {
        timed.push({ ...content, span: child.span, ...part, from: Math.max(part.from, range.from), to: Math.min(part.to, range.to) });
      }
    }
    return { allDay, long, timed };
  }

  const isDisabled = (attrs: Attrs) => attrs.get("disabled") === "true";
  const readTextAlign = (attrs: Attrs) => (attrs.get("textAlign") ?? "start") as TextAlign;

  function readTitleAlign(element: XmlElement, attrs: Attrs): TitleAlign {
    if (attrs.has("titleAlign") && !attrs.get("title")) {
      warn(attrSpan(element, "titleAlign"), `「titleAlign」は、「title」のある <${element.name}> でだけ使えます`);
    }
    return (attrs.get("titleAlign") ?? "start") as TitleAlign;
  }

  function warnContent(element: XmlElement) {
    if (element.children.some((c) => c.kind === "element" || c.text.trim() !== "")) {
      warn(element.nameSpan, `<${element.name}> の中には何も書けません`);
    }
  }

  /** slider のつまみの位置を、左端か下端を0、右端か上端を100として求める */
  function readSliderPosition(element: XmlElement, attrs: Attrs): number {
    let min = Number(attrs.get("min") ?? 0);
    let max = Number(attrs.get("max") ?? 100);
    if (min >= max) {
      const span = attrSpan(element, attrs.has("min") ? "min" : "max");
      warn(span, `「min」（${min}）は「max」（${max}）より小さくしてください。0〜100として扱います`);
      min = 0;
      max = 100;
    }
    const value = attrs.get("value");
    if (value === undefined) return 50;
    if (Number(value) < min || Number(value) > max) {
      warn(
        attrSpan(element, "value"),
        `「value」に「${value}」は指定できません。${min}〜${max}の数値で指定してください`,
      );
      return 50;
    }
    return ((Number(value) - min) / (max - min)) * 100;
  }

  /** progress の進んだ割合を、0〜100で求める */
  function readPercent(element: XmlElement, attrs: Attrs): number {
    let max = Number(attrs.get("max") ?? 100);
    if (max === 0) {
      warn(attrSpan(element, "max"), "「max」は0より大きくしてください。100として扱います");
      max = 100;
    }
    const value = Number(attrs.get("value") ?? 0);
    if (value > max) {
      warn(
        attrSpan(element, "value"),
        `「value」に「${attrs.get("value")}」は指定できません。0〜${max}の数値で指定してください`,
      );
      return 100;
    }
    return (value / max) * 100;
  }

  function readPart(element: XmlElement, type: PartName): WfNode {
    const attrs = readAttrs(element, PART_SPECS[type]);
    const label = attrs.get("label") ?? "";
    const base = {
      span: element.span,
      ...readSize(attrs, OMITTED_SIZE[type]),
      margin: parseEdges(attrs.get("margin") ?? "0")!,
      ...(isGenerated(element) ? { generated: true as const } : {}),
    };
    switch (type) {
      case "row":
      case "column":
        return {
          ...base,
          type,
          direction: type,
          ...readLayout(attrs),
          children: readChildren(element),
        };
      case "grid": {
        const { gap, padding } = readLayout(attrs);
        return { ...base, type, columns: readColumns(element, attrs), gap, padding, children: readChildren(element) };
      }
      case "header":
      case "footer":
        return {
          ...base,
          type,
          direction: "row",
          ...readLayout(attrs, "center"),
          children: readChildren(element),
        };
      case "main":
      case "sidebar":
        return {
          ...base,
          type,
          direction: "column",
          ...readLayout(attrs),
          children: readChildren(element),
        };
      case "box": {
        const title = attrs.get("title");
        const open = attrs.get("open");
        if (open !== undefined && !title) {
          warn(attrSpan(element, "open"), "「open」は、「title」のある <box> でだけ使えます");
        }
        const foldable = open !== undefined && Boolean(title);
        const titlePosition = attrs.get("titlePosition");
        if (titlePosition !== undefined && !title) {
          warn(attrSpan(element, "titlePosition"), "「titlePosition」は、「title」のある <box> でだけ使えます");
        } else if (titlePosition === "border" && foldable) {
          warn(
            attrSpan(element, "titlePosition"),
            "折りたためる <box> の見出しは、枠線に重ねられません。「titlePosition」か「open」のどちらかを消してください",
          );
        }
        return {
          ...base,
          // 閉じていれば、見出しだけの高さにする
          ...(foldable && open === "false" ? { height: AUTO } : {}),
          type,
          title,
          titleOnBorder: titlePosition === "border" && Boolean(title) && !foldable,
          titleAlign: readTitleAlign(element, attrs),
          open: foldable ? open === "true" : null,
          ...readLayout(attrs),
          children: readChildren(element),
        };
      }
      case "heading":
        return {
          ...base,
          type,
          level: Number(attrs.get("level") ?? 1) as 1 | 2 | 3,
          textAlign: attrs.get("textAlign") as TextAlign | undefined,
          text: readText(element, attrs),
        };
      case "text":
        return {
          ...base,
          type,
          note: attrs.get("variant") === "note",
          textAlign: attrs.get("textAlign") as TextAlign | undefined,
          text: readText(element, attrs),
        };
      case "link":
      case "image":
        return { ...base, type, text: readText(element, attrs) };
      case "spacer":
      case "divider":
        warnContent(element);
        return { ...base, type };
      case "input":
      case "textarea":
        warnContent(element);
        return {
          ...base,
          type,
          label,
          placeholder: attrs.get("placeholder") ?? "",
          value: attrs.get("value") ?? "",
          textAlign: readTextAlign(attrs),
          disabled: isDisabled(attrs),
        };
      case "checkbox":
      case "radio":
      case "switch":
        return {
          ...base,
          type,
          checked: attrs.get("checked") === "true",
          disabled: isDisabled(attrs),
          text: readText(element, attrs),
        };
      case "slider":
        warnContent(element);
        return {
          ...base,
          type,
          direction: attrs.get("direction") === "column" ? "column" : "row",
          label,
          position: readSliderPosition(element, attrs),
          disabled: isDisabled(attrs),
        };
      case "progress":
        warnContent(element);
        return { ...base, type, label, percent: readPercent(element, attrs) };
      case "button":
      case "badge":
        return {
          ...base,
          type,
          primary: attrs.get("variant") === "primary",
          disabled: isDisabled(attrs),
          text: readText(element, attrs),
        };
      case "list":
        return { ...base, type, ...readList(element, attrs) };
      case "select": {
        const choices = readChoices(element, attrs);
        return {
          ...base,
          type,
          label,
          textAlign: readTextAlign(attrs),
          disabled: isDisabled(attrs),
          ...choices,
          // 閉じた欄だけを描くため、改行しない
          items: choices.items.map(normalize),
        };
      }
      case "tabs":
        return {
          ...base,
          type,
          variant: (attrs.get("variant") ?? "default") as TabsNode["variant"],
          selectedWritten: attrs.has("selected"),
          ...readTabs(element, attrs),
        };
      case "menu":
        return { ...base, type, ...readMenu(element, attrs) };
      case "table":
        return {
          ...base,
          type,
          rows: readRows(element),
        };
      case "calendar":
        return { ...base, type, ...readCalendar(element, attrs) };
      case "timetable":
        return { ...base, type, ...readTimetable(element, attrs) };
    }
  }

  /** 中の部品と、上に重ねる dialog を分けて読む。dialog は書いた順に並べる */
  function readLayers(element: XmlElement) {
    const { nodes: children, add } = collectNodes();
    const dialogs: Dialog[] = [];
    /** dialog を書いた場所 */
    const places: Span[] = [];
    for (const child of element.children) {
      if (child.kind === "element" && child.name === "dialog") {
        dialogs.push(readDialog(child));
        places.push(child.nameSpan);
      } else if (child.kind === "element" && child.name === "use") {
        const use = readUse(child);
        if (use && use.content.dialogs.length > 0 && turnOf(child.span)) {
          warn(attrSpan(child, "component"), `「${use.name}」は <dialog> を入れた共通部品のため、<for> の中には書けません`);
        } else if (use && use.content.dialogs.length > 0) {
          for (const name of ["width", "height", "margin"]) {
            if (!use.attrs.has(name)) continue;
            warn(attrSpan(child, name), `<dialog> を入れた共通部品の呼び出しでは、「${name}」は使えません`);
          }
          dialogs.push(...use.content.dialogs.map((dialog) => ({ ...dialog, use: child.span, useDepth: (dialog.useDepth ?? 0) + 1 })));
          places.push(child.nameSpan);
        } else if (use) {
          add(child, [placeParts(child, use)]);
        }
      } else {
        const made = readChildren({ ...element, children: [child] });
        if (child.kind === "element") add(child, made);
      }
    }
    return { children, dialogs, places };
  }

  function readDialog(element: XmlElement): Dialog {
    const attrs = readAttrs(element, STRUCTURE_SPECS.dialog);
    const position = (attrs.get("position") ?? "center") as Dialog["position"];
    // 端に置くときは、その辺の長さいっぱいに広げる
    if (position !== "center") {
      const [filled, label] =
        position === "left" || position === "right" ? ["height", "高さ"] : ["width", "幅"];
      if (attrs.has(filled)) {
        const message = `「position」が「${position}」の <dialog> では「${filled}」を使えません。画面の${label}いっぱいに表示します`;
        warn(attrSpan(element, filled), message);
        attrs.delete(filled);
      }
    }
    const { children, dialogs } = readLayers(element);
    return {
      span: element.span,
      position,
      name: normalize(attrs.get("name") ?? ""),
      exportName: normalize(attrs.get("exportName") ?? ""),
      title: attrs.get("title") ?? "",
      titleAlign: readTitleAlign(element, attrs),
      ...readSize(attrs),
      ...readLayout(attrs),
      children,
      dialogs,
    };
  }

  const { root: body, params } =
    rootName === "component" ? takeParams(written) : { root: written, params: new Map() };
  const expanded = expandElement(source, body, bindValues(params, passed), vars, warn);
  const { root } = expanded;
  turns = expanded.turns;
  const attrs = readAttrs(root, { ...STRUCTURE_SPECS, ...PROJECT_SPECS }[rootName]);
  const { children, places, ...layers } = readLayers(root);
  let { dialogs } = layers;
  if (rootName === "component" && children.length > 0 && dialogs.length > 0) {
    for (const place of places) {
      warn(place, "1つの共通部品に、<dialog> とほかの部品は混ぜられません。<dialog> は表示されません");
    }
    dialogs = [];
  }
  const content = { ...readLayout(attrs), children, dialogs };
  const diagnostics = mergeTurns(found).sort((a, b) => a.from - b.from);
  return { root, attrs, content, params, slots, turns, diagnostics };
}
