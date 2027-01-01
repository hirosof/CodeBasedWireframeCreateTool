import type { WfNode } from "./model";

/**
 * 使える要素と属性の定義。検査とコード補完の両方で使う。
 */
export type AttrSpec =
  | { kind: "string" }
  | { kind: "number" }
  /** 負の数も使える数値 */
  | { kind: "signed" }
  /** 大きさ（px）ではない、0以上の数値 */
  | { kind: "amount" }
  /** min 以上、max 以下の整数。max がなければ上限はない */
  | { kind: "integer"; min: 0 | 1; max?: number }
  | { kind: "size" }
  /** 画面の高さ。数値か auto */
  | { kind: "screenHeight" }
  | { kind: "edges" }
  /** 年と月（例: 2027-04） */
  | { kind: "month" }
  /** 年月日（例: 2027-04-12） */
  | { kind: "fullDate" }
  /** 月の中の日 */
  | { kind: "date" }
  /** 時刻（例: 9:00） */
  | { kind: "time" }
  /** カレンダーのマスの高さ。数値か fill */
  | { kind: "cellHeight" }
  /** 時間と分で書く長さ。「1:30」 */
  | { kind: "duration" }
  /** 1時間の高さ。1以上の整数か auto */
  | { kind: "hourHeight" }
  | { kind: "enum"; values: readonly string[] };

export interface ElementSpec {
  attrs: Record<string, AttrSpec>;
  /** 中に書ける要素 */
  children: readonly string[];
}

const STRING: AttrSpec = { kind: "string" };
const NUMBER: AttrSpec = { kind: "number" };
const SIGNED: AttrSpec = { kind: "signed" };
const AMOUNT: AttrSpec = { kind: "amount" };

const SIZE = {
  width: { kind: "size" },
  height: { kind: "size" },
} satisfies Record<string, AttrSpec>;

/** 中の部品の並べ方 */
export const LAYOUT = {
  gap: NUMBER,
  padding: { kind: "edges" },
  align: { kind: "enum", values: ["start", "center", "end", "stretch"] },
  justify: { kind: "enum", values: ["start", "center", "end", "between"] },
} satisfies Record<string, AttrSpec>;

/** 部品に共通の属性 */
const COMMON = {
  ...SIZE,
  margin: { kind: "edges" },
} satisfies Record<string, AttrSpec>;

const DIRECTION = { kind: "enum", values: ["column", "row"] } satisfies AttrSpec;
const VARIANT = { kind: "enum", values: ["default", "primary"] } satisfies AttrSpec;
const TEXT_ALIGN = { kind: "enum", values: ["start", "center", "end"] } satisfies AttrSpec;
const TITLE_ALIGN = { kind: "enum", values: ["start", "center"] } satisfies AttrSpec;
const TITLE_POSITION = { kind: "enum", values: ["inside", "border"] } satisfies AttrSpec;
const WEEKDAY = { kind: "enum", values: ["short", "long", "none"] } satisfies AttrSpec;
const BOOLEAN = { kind: "enum", values: ["true", "false"] } satisfies AttrSpec;

/** 部品ごとの属性。共通の属性は PART_SPECS で足す */
const PART_ATTRS: Record<WfNode["type"], Record<string, AttrSpec>> = {
  row: LAYOUT,
  column: LAYOUT,
  grid: { columns: { kind: "integer", min: 1 }, gap: LAYOUT.gap, padding: LAYOUT.padding },
  header: LAYOUT,
  footer: LAYOUT,
  main: LAYOUT,
  sidebar: LAYOUT,
  box: { title: STRING, titlePosition: TITLE_POSITION, titleAlign: TITLE_ALIGN, open: BOOLEAN, ...LAYOUT },
  spacer: {},
  divider: {},
  heading: { level: { kind: "enum", values: ["1", "2", "3"] }, textAlign: TEXT_ALIGN, text: STRING },
  text: { variant: { kind: "enum", values: ["default", "note"] }, textAlign: TEXT_ALIGN, text: STRING },
  link: { text: STRING },
  input: { label: STRING, placeholder: STRING, value: STRING, textAlign: TEXT_ALIGN, disabled: BOOLEAN },
  textarea: { label: STRING, placeholder: STRING, value: STRING, disabled: BOOLEAN },
  select: { label: STRING, selected: STRING, textAlign: TEXT_ALIGN, disabled: BOOLEAN },
  checkbox: { checked: BOOLEAN, text: STRING, disabled: BOOLEAN },
  radio: { checked: BOOLEAN, text: STRING, disabled: BOOLEAN },
  switch: { checked: BOOLEAN, text: STRING, disabled: BOOLEAN },
  slider: { direction: DIRECTION, label: STRING, min: SIGNED, max: SIGNED, value: SIGNED, disabled: BOOLEAN },
  button: { variant: VARIANT, text: STRING, disabled: BOOLEAN },
  image: { text: STRING },
  badge: { variant: VARIANT, text: STRING },
  progress: { label: STRING, value: AMOUNT, max: AMOUNT },
  list: { marker: { kind: "enum", values: ["bullet", "number"] } },
  table: {},
  menu: { direction: DIRECTION, selected: STRING },
  tabs: { variant: { kind: "enum", values: ["default", "box", "pill"] }, selected: STRING },
  calendar: {
    month: { kind: "month" },
    selected: { kind: "date" },
    weekStart: { kind: "enum", values: ["sunday", "monday"] },
    weekday: WEEKDAY,
    cellHeight: { kind: "cellHeight" },
  },
  timetable: {
    date: { kind: "fullDate" },
    // 日だけを書いた <day> が、どの月のものかを1つに決められる長さまで
    days: { kind: "integer", min: 1, max: 28 },
    weekday: WEEKDAY,
    start: { kind: "time" },
    end: { kind: "time" },
    hourHeight: { kind: "hourHeight" },
    lineStep: { kind: "enum", values: ["30", "20", "15", "10"] },
  },
};

export const PART_NAMES = Object.keys(PART_ATTRS) as WfNode["type"][];

/** 文字の中に書ける要素 */
const IN_TEXT = ["br"];

const PART_CHILDREN: Partial<Record<WfNode["type"], readonly string[]>> = {
  heading: IN_TEXT,
  text: IN_TEXT,
  link: IN_TEXT,
  checkbox: IN_TEXT,
  radio: IN_TEXT,
  switch: IN_TEXT,
  button: IN_TEXT,
  image: IN_TEXT,
  badge: IN_TEXT,
  row: [...PART_NAMES, "for"],
  column: [...PART_NAMES, "for"],
  grid: [...PART_NAMES, "for"],
  header: [...PART_NAMES, "for"],
  footer: [...PART_NAMES, "for"],
  main: [...PART_NAMES, "for"],
  sidebar: [...PART_NAMES, "for"],
  box: [...PART_NAMES, "for"],
  select: ["item", "for"],
  list: ["item", "for"],
  menu: ["item", "for"],
  tabs: ["item", "tabItem", "for"],
  table: ["tr", "for"],
  calendar: ["day", "for"],
  timetable: ["day", "lane", "for"],
};

export const PART_SPECS = Object.fromEntries(
  PART_NAMES.map((name): [string, ElementSpec] => [
    name,
    { attrs: { ...PART_ATTRS[name], ...COMMON }, children: PART_CHILDREN[name] ?? [] },
  ]),
) as Record<WfNode["type"], ElementSpec>;

export const DEVICES = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1280, height: 800 },
} as const;

const CELL: ElementSpec = { attrs: { width: NUMBER, textAlign: TEXT_ALIGN }, children: [...PART_NAMES, "for", ...IN_TEXT] };

/** 部品以外の要素 */
export const STRUCTURE_SPECS = {
  screen: {
    attrs: {
      version: { kind: "enum", values: ["1"] },
      name: STRING,
      folder: STRING,
      exportName: STRING,
      device: { kind: "enum", values: Object.keys(DEVICES) },
      width: NUMBER,
      height: { kind: "screenHeight" },
      minHeight: NUMBER,
      maxHeight: NUMBER,
      frame: { kind: "enum", values: ["none", "window", "browser"] },
      title: STRING,
      url: STRING,
      ...LAYOUT,
    },
    children: [...PART_NAMES, "dialog", "for"],
  },
  dialog: {
    attrs: {
      name: STRING,
      exportName: STRING,
      title: STRING,
      titleAlign: TITLE_ALIGN,
      position: { kind: "enum", values: ["center", "left", "right", "top", "bottom"] },
      ...SIZE,
      ...LAYOUT,
    },
    children: [...PART_NAMES, "dialog", "for"],
  },
  // 内側に書けるのは、項目を持つ部品と同じものだけ。解析で確かめる
  item: { attrs: { name: STRING, text: STRING, open: BOOLEAN }, children: ["list", "menu", ...IN_TEXT] },
  tabItem: { attrs: { title: STRING, name: STRING, ...LAYOUT }, children: [...PART_NAMES, "for"] },
  br: { attrs: {}, children: [] },
  // timetable の中に書けるのは event だけ。解析で確かめる
  day: { attrs: { date: { kind: "date" }, dateOffset: { kind: "integer", min: 0 } }, children: ["event", ...PART_NAMES, "for"] },
  lane: { attrs: { title: STRING }, children: ["event", "for"] },
  event: {
    attrs: {
      start: { kind: "time" },
      end: { kind: "time" },
      endOffset: { kind: "duration" },
      to: { kind: "date" },
      toOffset: { kind: "integer", min: 0 },
      variant: VARIANT,
      text: STRING,
    },
    children: IN_TEXT,
  },
  tr: { attrs: {}, children: ["th", "td", "for"] },
  th: CELL,
  td: CELL,
  // 中に書けるのは、外側の要素に書けるものだけ。展開した後に、外側の要素として確かめる
  for: {
    attrs: {
      count: { kind: "integer", min: 0 },
      columns: { kind: "integer", min: 1 },
      rows: { kind: "integer", min: 1 },
      lastColumns: { kind: "integer", min: 1 },
      gap: NUMBER,
      counter: STRING,
      start: { kind: "integer", min: 0 },
      rowCounter: STRING,
      columnCounter: STRING,
    },
    children: [...PART_NAMES, "item", "tabItem", "tr", "th", "td", "day", "lane", "event", "for", ...IN_TEXT],
  },
} satisfies Record<string, ElementSpec>;

export const ELEMENTS: Record<string, ElementSpec> = { ...STRUCTURE_SPECS, ...PART_SPECS };

/** .wfproj だけで使える要素 */
export const PROJECT_SPECS = {
  project: {
    attrs: { version: { kind: "enum", values: ["1"] }, name: STRING, exportName: STRING },
    children: ["vars", "screen", "component"],
  },
  vars: { attrs: {}, children: ["var"] },
  var: { attrs: { name: STRING, value: STRING, description: STRING }, children: [] },
  component: {
    attrs: {
      name: STRING,
      folder: STRING,
      exportName: STRING,
      previewWidth: NUMBER,
      previewHeight: { kind: "screenHeight" },
      ...LAYOUT,
    },
    children: ["param", ...PART_NAMES, "dialog", "use", "for"],
  },
  // day と lane は、calendar か timetable の直下にある差し込み口へ渡すもの。解析で確かめる
  use: { attrs: { component: STRING, selected: STRING, ...COMMON }, children: ["set", "content", ...PART_NAMES, "day", "lane", "for"] },
  /** 差し込み口。中には、何も渡されなかったときに表示するものを書く */
  slot: { attrs: { name: STRING }, children: [...PART_NAMES, "day", "lane", "for"] },
  content: { attrs: { name: STRING }, children: [...PART_NAMES, "day", "lane", "for"] },
  param: { attrs: { name: STRING, default: STRING, description: STRING }, children: [] },
  set: { attrs: { name: STRING, value: STRING }, children: [] },
} satisfies Record<string, ElementSpec>;

/** 普通の部品を置ける場所には、use と slot も書ける。日や列を並べる場所には、slot だけを書ける */
const withUse = (name: string, { attrs, children }: ElementSpec): ElementSpec => {
  if (name === "calendar" || name === "timetable") return { attrs, children: [...children, "slot"] };
  if (!children.includes(PART_NAMES[0])) return { attrs, children };
  const added = ["screen", "for", "slot"].includes(name) ? ["use"] : ["use", "slot"];
  return { attrs, children: [...new Set([...children, ...added])] };
};

/** .wfproj で使えるすべての要素。補完とリファレンスで使う */
export const ALL_ELEMENTS: Record<string, ElementSpec> = Object.fromEntries(
  Object.entries({ ...ELEMENTS, ...PROJECT_SPECS }).map(([name, spec]) => [name, withUse(name, spec)]),
);
