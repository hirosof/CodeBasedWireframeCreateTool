import type { LongEvent, PlainColumn, WeekStart } from "./schedule";

/** 元の XML での位置（先頭からの文字数） */
export interface Span {
  from: number;
  to: number;
}

/** `fill` は `fr` の 1 として扱う */
export type Size =
  | { kind: "auto" }
  | { kind: "px"; value: number }
  | { kind: "fr"; value: number };

export type Align = "start" | "center" | "end" | "stretch";
export type Justify = "start" | "center" | "end" | "between";

/** 上下左右の余白（px） */
export interface Edges {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Layout {
  gap: number;
  padding: Edges;
  align: Align;
  justify: Justify;
}

interface NodeBase {
  span: Span;
  width: Size;
  height: Size;
  margin: Edges;
  /** 前の部品との間隔（px）。`for` の `gap` があるときだけ、親の `gap` の代わりに使う */
  gapBefore?: number;
  /** `use` で呼び出した共通部品の名前。中の部品の位置は、共通部品のコードのもの */
  component?: string;
  /** 差し込み口なら、その名前。なければ空文字。中身は、何も渡されなかったときに表示するもの */
  slot?: string;
  /** 差し込んだ部品なら、囲んでいる `use` を何段さかのぼった所のコードに書いたものか */
  slotted?: number;
  /** 格子のくり返しやセルの文字のために補った部品。コードには書かれていない */
  generated?: true;
}

export interface ContainerNode extends NodeBase, Layout {
  type: "row" | "column" | "header" | "footer" | "main" | "sidebar";
  /** 中の部品の並び */
  direction: "row" | "column";
  children: WfNode[];
}

/** 中の部品を、左上から右へ、同じ幅の列に並べる */
export interface GridNode extends NodeBase {
  type: "grid";
  columns: number;
  gap: number;
  padding: Edges;
  children: WfNode[];
}

/** 文字を寄せる向き */
export type TextAlign = "start" | "center" | "end";
/** 見出しを置く位置 */
export type TitleAlign = "start" | "center";

export interface BoxNode extends NodeBase, Layout {
  type: "box";
  title?: string;
  /** 見出しを上の枠線に重ねるか */
  titleOnBorder: boolean;
  titleAlign: TitleAlign;
  /** 折りたためる box の開閉。折りたためない box では null */
  open: boolean | null;
  children: WfNode[];
}

export interface HeadingNode extends NodeBase {
  type: "heading";
  level: 1 | 2 | 3;
  /** 省略すると、表のセルの中ではセルの向きに従う */
  textAlign?: TextAlign;
  text: string;
}

export interface TextNode extends NodeBase {
  type: "text" | "link";
  /** 小さく薄い、補足の文字か。text だけで使う */
  note?: boolean;
  /** text だけで使う。省略したときは heading と同じ */
  textAlign?: TextAlign;
  text: string;
}

export interface BlankNode extends NodeBase {
  type: "spacer" | "divider";
}

export interface InputNode extends NodeBase {
  type: "input" | "textarea";
  label: string;
  placeholder: string;
  /** textarea では、中の改行をそのまま表示する */
  value: string;
  /** 欄の中の文字を寄せる向き。textarea では常に start */
  textAlign: TextAlign;
  disabled: boolean;
}

export interface CheckNode extends NodeBase {
  type: "checkbox" | "radio" | "switch";
  checked: boolean;
  disabled: boolean;
  text: string;
}

export interface SliderNode extends NodeBase {
  type: "slider";
  label: string;
  direction: "row" | "column";
  /** つまみの位置。左端か下端が0、右端か上端が100 */
  position: number;
  disabled: boolean;
}

export interface ProgressNode extends NodeBase {
  type: "progress";
  label: string;
  /** 進んだ割合。0〜100 */
  percent: number;
}

/** 目立たせるかを選べる、文字だけの部品 */
export interface ButtonNode extends NodeBase {
  type: "button" | "badge";
  primary: boolean;
  /** badge では常に false */
  disabled: boolean;
  text: string;
}

export interface ImageNode extends NodeBase {
  type: "image";
  text: string;
}

export interface ListItem {
  text: string;
  /** 内側の list */
  nested: ListContent | null;
}

/** list の内容。内側の list も同じ形で持つ */
export interface ListContent {
  marker: "bullet" | "number";
  items: ListItem[];
}

export interface ListNode extends NodeBase, ListContent {
  type: "list";
}

/** 選択中の項目を持つ部品に共通の内容 */
export interface Choices {
  items: string[];
  /** `selected` で指定するときの、項目の名前 */
  names: string[];
  /** 選択中の項目の位置。選択なしは null */
  selected: number | null;
}

export interface SelectNode extends NodeBase, Choices {
  type: "select";
  label: string;
  textAlign: TextAlign;
  disabled: boolean;
}

/** `tabItem` の中身。縦に並べる */
export interface TabPanel extends Layout {
  children: WfNode[];
}

export interface TabsNode extends NodeBase, Choices {
  type: "tabs";
  variant: "default" | "box" | "pill";
  /** 項目ごとの中身。空の tabItem では null。見出しだけを書く `item` の tabs では、全体が null */
  panels: (TabPanel | null)[] | null;
  /** `selected` を書いているか。最初の項目を書き足したことにも気づけるようにする */
  selectedWritten: boolean;
  /** プレビューで切り替えられるときの、画面の中での目印 */
  viewKey?: string;
}

export interface MenuItem {
  /** `selected` で指定するときの名前 */
  name: string;
  text: string;
  /** 内側の menu */
  nested: MenuContent | null;
  /** 内側の menu を描くか */
  open: boolean;
}

/** menu の内容。内側の menu も同じ形で持つ */
export interface MenuContent {
  direction: "column" | "row";
  items: MenuItem[];
  /** 選択中の項目の位置。選択なしは null */
  selected: number | null;
}

export interface MenuNode extends NodeBase, MenuContent {
  type: "menu";
}

export interface TableCell {
  header: boolean;
  width?: number;
  /** 一番上の行の th から引き継いだものを含む */
  textAlign: TextAlign;
  children: WfNode[];
}

export interface TableNode extends NodeBase {
  type: "table";
  rows: TableCell[][];
}

/** calendar と timetable の中に書く予定 */
export interface EventContent {
  text: string;
  primary: boolean;
}

/** 日を跨ぐ予定を、週の変わり目と表示の端で切ったもの。通る日のすべてに、同じ段で置く */
export interface EventBar extends EventContent {
  /** 始まりの日の <day> の位置 */
  span: Span;
  /** 差し込んだ日の予定なら、NodeBase の slotted と同じ */
  slotted?: number;
  /** この日から描くマスの数。前の日から続いていれば0 */
  length: number;
  /** 切れた先に、まだ続きがあるか */
  cutStart: boolean;
  cutEnd: boolean;
}

/** 日付のすぐ下の、帯の段。空いた段は null */
export type BarRows = (EventBar | null)[];

export interface CalendarEvent extends EventContent {
  type: "event";
}

export interface CalendarDay {
  date: number;
  selected: boolean;
  /** <day> の位置。書いていない日は null */
  span: Span | null;
  /** 差し込んだ日なら、NodeBase の slotted と同じ */
  slotted?: number;
  bars: BarRows;
  children: (CalendarEvent | WfNode)[];
}

export interface CalendarNode extends NodeBase {
  type: "calendar";
  /** 曜日の行。書かなければ空 */
  weekdays: string[];
  /** 週ごとの日。ほかの月の日は null。月が分からなければ空 */
  weeks: (CalendarDay | null)[][];
  /** マスの高さ（px）。省略した小さなカレンダーでは null */
  cellHeight: number | "fill" | null;
  /** 差し込み口が残っている間だけ持つ、日を並べ直すための元 */
  open?: OpenCalendar;
}

export interface TimetableEvent extends EventContent {
  span: Span;
  /** 差し込んだ日や列の予定なら、NodeBase の slotted と同じ */
  slotted?: number;
  /** 日の変わり目で切れた先に、まだ続きがあるか */
  cutStart: boolean;
  cutEnd: boolean;
  /** 0:00 からの分。表示する範囲で切ったもの */
  from: number;
  to: number;
  /** 時間が重なる予定を横に並べるときの、左からの位置と、並べる数 */
  index: number;
  count: number;
}

export interface TimetableLane {
  title: string;
  /** 終日の欄の、日を跨ぐ予定 */
  bars: BarRows;
  allDay: EventContent[];
  events: TimetableEvent[];
}

export interface TimetableNode extends NodeBase {
  type: "timetable";
  /** 0:00 からの分 */
  from: number;
  to: number;
  /** 1時間の高さ（px）。auto は、予定の文字がすべて収まる高さ */
  hourHeight: number | "auto";
  /** 1時間の線の間に引く点線の間隔（分）。引かなければ null */
  lineStep: number | null;
  lanes: TimetableLane[];
  /** 差し込み口が残っている間だけ持つ、列を並べ直すための元 */
  open?: OpenTimetable;
}

/** 差し込み口に入るもの。calendar と timetable の直下では、部品でなく日や列 */
export type SlotKind = "part" | "calendar" | "timetable";

/** 横に並べる前の、時刻のある予定。day は、書いた日の何日後の分か */
export type TimedEvent = Omit<TimetableEvent, "index" | "count"> & { day: number };

/** 読み取った `<day>` */
export interface WrittenDay {
  type: "day";
  /** calendar では日、timetable では列の位置 */
  at: number;
  date: number;
  span: Span;
  /** 日を書いた属性の位置 */
  dateSpan: Span;
  slotted?: number;
  /** calendar の日の中身 */
  children: CalendarDay["children"];
  long: LongEvent[];
  /** timetable の予定 */
  allDay: EventContent[];
  timed: TimedEvent[];
}

/** 読み取った `<lane>` */
export interface WrittenLane {
  type: "lane";
  title: string;
  slotted?: number;
  allDay: EventContent[];
  timed: TimedEvent[];
}

/** calendar か timetable の直下の差し込み口。items は、何も渡されなかったときのもの */
export interface ScheduleSlot {
  type: "slot";
  slot: string;
  slotted?: number;
  items: ScheduleItem[];
}

export type ScheduleItem = WrittenDay | WrittenLane | ScheduleSlot;

export interface OpenCalendar {
  month: { year: number; month: number } | null;
  weekStart: WeekStart;
  selected: number | null;
  items: ScheduleItem[];
}

export interface OpenTimetable {
  /** 日付の列。date がなければ null */
  dates: PlainColumn[] | null;
  /** 書ける要素の名前 */
  allowed: readonly ("day" | "lane")[];
  items: ScheduleItem[];
}

export type WfNode =
  | ContainerNode
  | GridNode
  | BoxNode
  | HeadingNode
  | TextNode
  | BlankNode
  | InputNode
  | CheckNode
  | SliderNode
  | ProgressNode
  | ButtonNode
  | ImageNode
  | ListNode
  | SelectNode
  | TabsNode
  | MenuNode
  | TableNode
  | CalendarNode
  | TimetableNode;

/** 画面の中央か端に重ねる部品 */
export interface Dialog extends Layout {
  position: "center" | "left" | "right" | "top" | "bottom";
  span: Span;
  /** 共通部品に入れたものなら、呼び出した `use` の位置。span は共通部品のコードのもの */
  use?: Span;
  /** 何段の `use` を通って呼び出したか */
  useDepth?: number;
  /** プレビューで選ぶときの名前。省略時は空文字 */
  name: string;
  /** 書き出すファイル名に、名前の代わりに使う文字。省略時は空文字 */
  exportName: string;
  title: string;
  titleAlign: TitleAlign;
  width: Size;
  height: Size;
  children: WfNode[];
  /** この dialog の上に重ねるもの */
  dialogs: Dialog[];
}

/** 画面の外側に付ける枠 */
export interface ScreenFrame {
  type: "window" | "browser";
  title: string;
  /** browser のアドレス欄に出す文字 */
  url: string;
}

export interface Screen extends Layout {
  span: Span;
  name: string;
  /** 枠を付けないときは null */
  frame: ScreenFrame | null;
  /** `device` を解決した後の値（px）。大きさは枠を含まない */
  width: number;
  /** null は `auto`（中身に合わせる） */
  height: number | null;
  /** 高さを中身に合わせるときの下限。なければ null */
  minHeight: number | null;
  /** 高さを中身に合わせるときの上限。超えても切らず、プレビューで示す。なければ null */
  maxHeight: number | null;
  children: WfNode[];
  dialogs: Dialog[];
}

/** 共通部品だけを表示するときの大きさ（px） */
export interface PreviewSize {
  /** 省略すると null */
  width: number | null;
  /** null は `auto`（中身に合わせる） */
  height: number | null;
}

/** 共通部品の中身。普通の部品か dialog の、どちらか一方だけを持つ */
export interface ComponentContent extends Layout {
  children: WfNode[];
  dialogs: Dialog[];
}

export interface Diagnostic extends Span {
  severity: "error" | "warning";
  message: string;
}

export interface ParseResult {
  /** XML として壊れている場合は null */
  screen: Screen | null;
  diagnostics: Diagnostic[];
}
