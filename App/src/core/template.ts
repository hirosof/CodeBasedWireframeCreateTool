import { checkAttrs } from "./attrs";
import type { Warn } from "./attrs";
import type { Diagnostic, Span } from "./model";
import { ALL_ELEMENTS, LAYOUT, STRUCTURE_SPECS } from "./spec";
import { looksEncoded, readVarUse } from "./vars";
import type { Vars } from "./vars";
import type { XmlAttr, XmlElement, XmlText } from "./xml";

/*
 * 共通部品に渡す値と、くり返し。
 * <param> と <for> で宣言した名前を、{名前} と書いた所に入れ、<for> を普通の部品の並びに展開する。
 * ここでは表示のために要素の木を書き換える。書き出しでは expandSource.ts がコードを書き換える。
 */

/** 入れる値。渡されず、既定の値もなければ decided は false で、{名前} のまま表示する */
export interface Value {
  text: string;
  decided: boolean;
}
export type Values = ReadonlyMap<string, Value>;

/** <param> で宣言した値 */
export interface Param {
  /** 既定の値。省略されていれば null */
  initial: string | null;
  /** 既定の値に、宣言のない %名前% があるか */
  undecided?: true;
  /** 補完に出す説明。省略時は空文字 */
  description: string;
}
/** 名前ごとの、宣言した値。書いた順に並べる */
export type Params = ReadonlyMap<string, Param>;

export const ignore: Warn = () => {};

/** 値と番号の名前に使える文字 */
export const NAME = /^[^\s{}]+$/;
const PLACEHOLDER = /\{([^\s{}]+)\}/y;

const findAttr = (element: XmlElement, name: string) => element.attrs.find((attr) => attr.name === name);

export const childrenNamed = (element: XmlElement, name: string) =>
  element.children.filter((child): child is XmlElement => child.kind === "element" && child.name === name);

/** 共通部品の <param> を読む。使えないものは警告して除く */
export function readParams(component: XmlElement, vars: Vars | null, warn: Warn = ignore): Params {
  const params = new Map<string, Param>();
  for (const param of childrenNamed(component, "param")) {
    const attr = findAttr(param, "name");
    const name = attr?.value.trim() ?? "";
    const span = attr?.span ?? param.nameSpan;
    if (name === "") warn(span, "「name」に、値の名前を書いてください");
    else if (!NAME.test(name)) warn(span, "値の名前に、空白と「{」「}」は使えません");
    else if (params.has(name)) warn(span, `「${name}」という <param> が、ほかにもあります。最初のものを使います`);
    else {
      const description = findAttr(param, "description")?.value.trim() ?? "";
      const written = findAttr(param, "default");
      if (!written) params.set(name, { initial: null, description });
      else {
        const { text, decided, unknownVars } = fill(written.value, null, vars);
        for (const unknown of unknownVars) warn(written.valueSpan, describeUnknownVar(unknown));
        params.set(name, { initial: text, description, ...(decided ? {} : { undecided: true }) });
      }
    }
  }
  return params;
}

/** <use> の中の <set> を読む。使えないものは警告して除く */
export function readSets(use: XmlElement, component: string, params: Params, warn: Warn = ignore): Values {
  const values = new Map<string, Value>();
  for (const set of childrenNamed(use, "set")) {
    const attr = findAttr(set, "name");
    const name = attr?.value.trim() ?? "";
    const span = attr?.span ?? set.nameSpan;
    const value = findAttr(set, "value");
    if (name === "") warn(span, "「name」に、渡す値の名前を書いてください");
    else if (!params.has(name)) warn(span, `「${component}」に「${name}」という <param> はありません`);
    else if (!value) warn(set.nameSpan, "「value」に、渡す値を書いてください。空の値を渡すには、value=\"\" と書きます");
    else if (values.has(name)) warn(span, `「${name}」に渡す <set> が、ほかにもあります。最初のものを使います`);
    else values.set(name, { text: value.value, decided: !value.undecided });
  }
  return values;
}

/** 渡された値と既定の値から、入れる値を決める */
export const bindValues = (params: Params, passed: Values): Values =>
  new Map(
    [...params].map(([name, { initial, undecided }]): [string, Value] => [
      name,
      passed.get(name) ?? { text: initial ?? `{${name}}`, decided: initial !== null && !undecided },
    ]),
  );

const describeUnknownVar = (name: string) => `「%${name}%」という全体の値はありません。そのまま表示します`;

/**
 * {名前} と %名前% を値に置き換える。入れた値の中は、もう一度は置き換えない。
 * values が null なら {名前} を、vars が null なら %名前% を、普通の文字として扱う。
 */
export function fill(text: string, values: Values | null, vars: Vars | null) {
  const unknown = new Set<string>();
  const unknownVars = new Set<string>();
  let changed = false;
  let decided = true;
  let filled = "";
  let position = 0;
  const replace = (from: number, to: number, value: string) => {
    filled += text.slice(position, from) + value;
    position = to;
    changed = true;
  };
  for (const { index, 0: mark } of text.matchAll(/[{%]/g)) {
    if (index < position) continue;
    if (mark === "{" && values) {
      PLACEHOLDER.lastIndex = index;
      const name = PLACEHOLDER.exec(text)?.[1];
      if (name === undefined) continue;
      const value = values.get(name);
      if (value) {
        replace(index, index + name.length + 2, value.text);
        decided &&= value.decided;
      } else {
        unknown.add(name);
        decided = false;
      }
    } else if (mark === "%" && vars) {
      const name = readVarUse(text, index);
      if (name === null) continue;
      const value = vars.get(name);
      if (value) replace(index, index + name.length + 2, value.value);
      else if (!looksEncoded(text, index, name)) {
        unknownVars.add(name);
        decided = false;
      }
    }
  }
  return { text: filled + text.slice(position), changed, decided, unknown, unknownVars };
}

const COUNTERS: readonly string[] = ["counter", "rowCounter", "columnCounter"];

/** 値を入れない属性。名前など、固定で書くもの */
export function isFixed(element: string, attr: string): boolean {
  if (element === "component") return !Object.hasOwn(LAYOUT, attr);
  if (element === "for") return COUNTERS.includes(attr);
  return element === "param" || (element === "use" && attr === "component") || (attr === "name" && ["set", "slot", "content"].includes(element));
}

/** %名前% を入れない属性。一覧や書き出しで使う名前と、固定で書くもの */
export function isVarFixed(element: string, attr: string): boolean {
  if (element === "vars" || element === "var" || element === "project") return true;
  if (element === "screen") return ["version", "name", "folder", "exportName"].includes(attr);
  if (element === "param") return attr !== "default";
  return isFixed(element, attr);
}

/** 書いた文字をそのまま表示する属性ではなく、値が決まらなければ使えないもの */
function needsDecided(element: string, attr: string): boolean {
  const kind = ALL_ELEMENTS[element]?.attrs[attr]?.kind;
  return attr === "selected" || (kind !== undefined && kind !== "string");
}

/** 値を入れた属性。省略したのと同じになるときは null */
export function fillAttr(
  element: string,
  attr: XmlAttr,
  values: Values | null,
  vars: Vars | null,
): { attr: XmlAttr | null; unknown: Set<string>; unknownVars: Set<string> } {
  const { text, changed, decided, unknown, unknownVars } = fill(
    attr.value,
    isFixed(element, attr.name) ? null : values,
    isVarFixed(element, attr.name) ? null : vars,
  );
  const found = { unknown, unknownVars };
  if (!changed && decided) return { attr, ...found };
  const filled = changed ? { ...attr, value: text, undecided: !decided } : attr;
  // 渡す値としては、空にも意味がある
  if (element === "set") return { attr: filled, ...found };
  const omitted = text === "" || (!decided && needsDecided(element, attr.name));
  return { attr: omitted ? null : filled, ...found };
}

export const isCdata = (source: string, { from }: Span) => source.startsWith("<![CDATA[", from);

/** `&amp;` などで分かれた、ひと続きの文字をつなげる。名前に記号があっても見つけられるようにする */
export function joinTexts(source: string, children: XmlElement["children"]): XmlElement["children"] {
  const joined: XmlElement["children"] = [];
  for (const child of children) {
    const last = joined.at(-1);
    if (
      child.kind === "text" &&
      last?.kind === "text" &&
      last.span.to === child.span.from &&
      !isCdata(source, last.span) &&
      !isCdata(source, child.span)
    ) {
      joined[joined.length - 1] = {
        ...last,
        text: last.text + child.text,
        span: { from: last.span.from, to: child.span.to },
      };
    } else {
      joined.push(child);
    }
  }
  return joined;
}

/** 1画面でくり返せる回数の合計 */
export const MAX_TURNS = 1000;

/** くり返した回数 */
export interface Budget {
  used: number;
}

/** <for> の並べ方 */
export interface Repeat {
  /** 格子で並べるときの形。count で並べるときは null */
  grid: { columns: number; rows: number; lastColumns: number } | null;
  /** 格子では列と段の間隔、count では並べた部品どうしの間隔。省略すると null */
  gap: string | null;
  count: number;
  start: number;
  counter: string | null;
  rowCounter: string | null;
  columnCounter: string | null;
}

/** 値を入れた後の <for> を読む。original は値を入れる前のもの、parent は外側の要素の名前 */
export function readRepeat(element: XmlElement, original: XmlElement, parent: string, warn: Warn = ignore): Repeat {
  const attrs = checkAttrs(element, STRUCTURE_SPECS.for, warn);
  const spanOf = (name: string) => findAttr(element, name)?.span ?? element.nameSpan;
  const isWritten = (name: string) => findAttr(original, name) !== undefined;
  const number = (name: string) => (attrs.has(name) ? Number(attrs.get(name)) : null);

  const names = new Set<string>();
  const readName = (attr: string) => {
    const name = attrs.get(attr)?.trim();
    if (name === undefined) return null;
    if (!NAME.test(name)) warn(spanOf(attr), "番号の名前は、空白と「{」「}」を使わずに書いてください");
    else if (names.has(name)) warn(spanOf(attr), `「${name}」という番号が、ほかにもあります。最初のものを使います`);
    else {
      names.add(name);
      return name;
    }
    return null;
  };
  const common = { counter: readName("counter"), start: number("start") ?? 1 };
  if (isWritten("start") && !isWritten("counter")) warn(spanOf("start"), "「start」は、「counter」を書いたときだけ使えます");

  const count = number("count");
  const columns = number("columns");
  const rows = number("rows");
  const gap = attrs.get("gap") ?? null;
  if (count !== null || (columns === null && rows === null)) {
    const shape = ["columns", "rows"].find((name) => attrs.has(name));
    if (shape) warn(spanOf(shape), "「columns」と「rows」は、「count」と一緒には使えません。「count」だけを使います");
    for (const name of ["lastColumns", "rowCounter", "columnCounter"]) {
      if (attrs.has(name)) warn(spanOf(name), `「${name}」は、「columns」と「rows」で並べるときだけ使えます`);
    }
    const usesGap = gap === null || acceptsGap(parent);
    if (!usesGap) {
      const reason = parent === "grid" ? "。間隔は、<grid> の「gap」で決めます" : "";
      warn(spanOf("gap"), `<${parent}> の直下では、「count」で並べる <for> に「gap」を使えません${reason}`);
    }
    // 値の誤りか、値が決まらないために使えないときは、重ねて警告しない
    if (!["count", "columns", "rows"].some(isWritten)) {
      warn(element.nameSpan, "「count」か、「columns」と「rows」を書いてください。1回だけ描きます");
    }
    return { ...common, grid: null, gap: usesGap ? gap : null, count: count ?? 1, rowCounter: null, columnCounter: null };
  }

  for (const [name, value, unit] of [["columns", columns, "列"], ["rows", rows, "段"]] as const) {
    if (value === null && !isWritten(name)) warn(element.nameSpan, `「${name}」がないため、1${unit}として描きます`);
  }
  const width = columns ?? 1;
  let lastColumns = number("lastColumns") ?? width;
  if (lastColumns > width) {
    warn(spanOf("lastColumns"), `「lastColumns」に「${lastColumns}」は指定できません。1〜${width}の整数で指定してください`);
    lastColumns = width;
  }
  return {
    ...common,
    grid: { columns: width, rows: rows ?? 1, lastColumns },
    gap,
    count: width * ((rows ?? 1) - 1) + lastColumns,
    rowCounter: readName("rowCounter"),
    columnCounter: readName("columnCounter"),
  };
}

/**
 * くり返しを実行し、段ごとに並べる。格子でなければ1段にまとめる。blanks は、最後の段の右側に空けるマスの数。
 * 空けるマスも描くため、回数に数える。上限に達したら、そこで止めて cut を true にする。
 */
export function runRepeat<T>(
  { grid, count, start, counter, rowCounter, columnCounter }: Repeat,
  budget: Budget,
  turn: (counters: Values, index: number) => T,
): { rows: T[][]; blanks: number; cut: boolean } {
  const rows: T[][] = [];
  for (let i = 0; i < count; i++) {
    if (budget.used >= MAX_TURNS) return { rows, blanks: 0, cut: true };
    const column = grid ? i % grid.columns : i;
    if (column === 0) rows.push([]);
    const counters = new Map<string, Value>();
    const add = (name: string | null, value: number) => {
      if (name !== null) counters.set(name, { text: String(value), decided: true });
    };
    add(counter, start + i);
    add(rowCounter, rows.length);
    add(columnCounter, column + 1);
    const { used } = budget;
    rows.at(-1)!.push(turn(counters, i + 1));
    // 入れ子は掛け合わせて数える。内側でくり返していれば、外側の分は足さない
    if (budget.used === used) budget.used++;
  }
  const wanted = grid ? grid.columns - grid.lastColumns : 0;
  const blanks = Math.min(wanted, MAX_TURNS - budget.used);
  budget.used += blanks;
  return { rows, blanks, cut: blanks < wanted };
}

const childrenOf = (name: string): readonly string[] => ALL_ELEMENTS[name]?.children ?? [];
/** <for> を書ける要素か */
export const acceptsRepeat = (parent: string) => childrenOf(parent).includes("for");
/** 格子で並べられる要素か */
export const acceptsGrid = (parent: string) => childrenOf(parent).includes("column");
/** count で並べる <for> の gap で、中の部品の間隔を変えられる要素か。grid は、自身の gap だけでマスを並べる */
const acceptsGap = (parent: string) =>
  // 差し込む中身の間隔は、差し込んだ先の部品どうしの間隔になる
  ["use", "slot", "content"].includes(parent) || (parent !== "grid" && Object.hasOwn(ALL_ELEMENTS[parent]?.attrs ?? {}, "gap"));

/** くり返しの中に書けない要素か。parent は、くり返しの外側の要素の名前 */
export const isOutsideRepeat = (name: string, parent: string) =>
  name === "dialog" || (parent === "use" && (name === "set" || name === "content"));

/** <for> の gap。同じ <for> から並べた部品どうしの間に使う */
export interface Spacing {
  gap: number;
  /** 外側の <for> の gap */
  outer: Spacing | null;
}
const withSpacing = (element: XmlElement, spacing: Spacing | null): XmlElement =>
  spacing ? ({ ...element, spacing } as XmlElement) : element;
export const spacingOf = (element: XmlElement) => (element as XmlElement & { spacing?: Spacing }).spacing ?? null;

/** 格子のくり返しのために補った要素か */
export const isGenerated = (element: XmlElement) => (element as XmlElement & { generated?: true }).generated === true;

/** 隣り合う2つの部品の間に使う <for> の gap。同じ <for> から並べたものでなければ null */
export function sharedGap(before: Spacing | null, after: Spacing | null): number | null {
  for (let a = before; a; a = a.outer) {
    for (let b = after; b; b = b.outer) if (a === b) return a.gap;
  }
  return null;
}

/** 何回目のくり返しか */
export interface Turn {
  /** 何番目か。入れ子では、外側から順に並べる */
  path: readonly number[];
  /** 同じ場所を、全部で何回描いたか */
  visits: { count: number };
}
/** くり返しの中の要素の位置には、何回目かを添える */
export const turnOf = (span: Span): Turn | undefined => (span as Span & { turn?: Turn }).turn;

/** くり返しのために同じ場所に出た指摘を、1つにまとめる */
export function mergeTurns(found: readonly (Diagnostic & { turn?: Turn })[]): Diagnostic[] {
  const merged: { diagnostic: Diagnostic; turn?: Turn; times: number }[] = [];
  const groups = new Map<string, (typeof merged)[number]>();
  /** 同じ回の、同じ場所での何個目か */
  const seen = new Map<string, number>();
  for (const { turn, ...diagnostic } of found) {
    const place = `${diagnostic.from}-${diagnostic.to}`;
    const own = `${place} ${turn?.path.join("-")}`;
    const order = seen.get(own) ?? 0;
    seen.set(own, order + 1);
    const group = turn && groups.get(`${place} ${order}`);
    if (group) {
      group.times++;
      continue;
    }
    const added = { diagnostic, turn, times: 1 };
    merged.push(added);
    if (turn) groups.set(`${place} ${order}`, added);
  }
  return merged.map(({ diagnostic, turn, times }) => {
    if (!turn || times === turn.visits.count) return diagnostic;
    const first = turn.path.map((index) => `${index}番目`).join("の");
    const note = times > 1 ? `${first}など、${times}回` : first;
    return { ...diagnostic, message: `${diagnostic.message}（${note}）` };
  });
}

interface Scope {
  values: Values;
  /** 使える名前の種類。見つからないときの説明に使う */
  kinds: readonly string[];
  path: readonly number[];
  spacing: Spacing | null;
}

/**
 * 要素の中のすべての {名前} に値を入れ、<for> を展開する。
 * 位置は元のコードのまま変えず、くり返しの中では、何回目かを添える。
 */
export function expandElement(
  source: string,
  root: XmlElement,
  values: Values,
  vars: Vars | null,
  warn: Warn,
): { root: XmlElement; turns: number } {
  const budget: Budget = { used: 0 };
  const visits = new Map<number, Turn["visits"]>();
  let cutReported = false;

  /** くり返しの中なら、位置に何回目かを添える関数を作る */
  function marker({ from }: Span, { path }: Scope) {
    if (path.length === 0) return (span: Span) => span;
    const visit = visits.get(from) ?? { count: 0 };
    visit.count++;
    visits.set(from, visit);
    const turn: Turn = { path, visits: visit };
    return (span: Span): Span => ({ ...span, turn }) as Span;
  }

  /** {名前} は、使える名前のない所では普通の文字にする */
  const valuesOf = (scope: Scope) => (scope.values.size > 0 ? scope.values : null);
  const fills = (scope: Scope) => scope.values.size > 0 || vars !== null;

  function report({ unknown, unknownVars }: Record<"unknown" | "unknownVars", Set<string>>, span: Span, { kinds }: Scope) {
    const warnAt = (raw: string, message: string) => {
      const from = source.indexOf(raw, span.from);
      const found = from >= 0 && from < span.to;
      warn(found ? { ...span, from, to: from + raw.length } : span, message);
    };
    for (const name of unknown) warnAt(`{${name}}`, `「{${name}}」に当たる${kinds.join("や")}はありません。そのまま表示します`);
    for (const name of unknownVars) warnAt(`%${name}%`, describeUnknownVar(name));
  }

  function visitText(text: XmlText, scope: Scope): XmlText {
    const span = marker(text.span, scope)(text.span);
    if (!fills(scope)) return { ...text, span };
    const filled = fill(text.text, valuesOf(scope), vars);
    report(filled, span, scope);
    return { ...text, span, text: filled.text };
  }

  /** 要素自身の属性に値を入れる。中はまだ変えない */
  function visitTag(element: XmlElement, scope: Scope): XmlElement {
    const mark = marker(element.span, scope);
    return {
      ...element,
      span: mark(element.span),
      nameSpan: mark(element.nameSpan),
      attrs: element.attrs.flatMap((original) => {
        const marked = { ...original, span: mark(original.span), valueSpan: mark(original.valueSpan) };
        if (!fills(scope)) return [marked];
        const filled = fillAttr(element.name, marked, valuesOf(scope), vars);
        report(filled, marked.valueSpan, scope);
        return filled.attr ? [filled.attr] : [];
      }),
    };
  }

  /** parent は、展開した後に外側になる要素の名前 */
  function visitChildren(children: XmlElement["children"], parent: string, scope: Scope): XmlElement["children"] {
    const joined = fills(scope) ? joinTexts(source, children) : children;
    return joined.flatMap((child): XmlElement["children"] => {
      if (child.kind === "text") return [visitText(child, scope)];
      const tag = visitTag(child, scope);
      if (child.name === "for" && acceptsRepeat(parent)) return visitRepeat(child, tag, parent, scope);
      const children = visitChildren(child.children, child.name, { ...scope, spacing: null });
      return [withSpacing({ ...tag, children }, scope.spacing)];
    });
  }

  function visitRepeat(original: XmlElement, tag: XmlElement, parent: string, scope: Scope): XmlElement["children"] {
    const repeat = readRepeat(tag, original, parent, warn);
    const { grid, gap } = repeat;
    if (grid && !acceptsGrid(parent)) {
      warn(tag.nameSpan, `<${parent}> の中では、「columns」と「rows」で並べられません。「count」を使ってください`);
      return [];
    }
    for (const attr of COUNTERS) {
      const name = repeat[attr as "counter" | "rowCounter" | "columnCounter"];
      if (name === null || !scope.values.has(name)) continue;
      const { span } = findAttr(tag, attr)!;
      warn(span, `「${name}」は、外側の番号か <param> と同じ名前です。この <for> の中では、内側の番号を使います`);
    }

    const own = gap === null ? scope.spacing : { gap: Number(gap), outer: scope.spacing };
    const { rows, blanks, cut } = runRepeat(repeat, budget, (counters, index) => {
      const inner: Scope = {
        values: counters.size > 0 ? new Map([...scope.values, ...counters]) : scope.values,
        kinds: counters.size > 0 ? [...new Set([...scope.kinds, "番号"])] : scope.kinds,
        path: [...scope.path, index],
        spacing: grid ? null : own,
      };
      return visitChildren(original.children, grid ? "column" : parent, inner).filter((child) => {
        if (child.kind === "text" || !isOutsideRepeat(child.name, parent)) return true;
        warn(child.nameSpan, `<for> の中に <${child.name}> は書けません`);
        return false;
      });
    });
    if (cut && !cutReported) {
      cutReported = true;
      warn(tag.nameSpan, `くり返しは、1画面で合計${MAX_TURNS}回までです。超えた分は表示されません`);
    }
    if (!grid) return rows.flat(2);

    const build = (name: string, attrs: Record<string, string | null>, children: XmlElement["children"]) => ({
      ...tag,
      name,
      attrs: Object.entries(attrs).flatMap(([attr, value]) =>
        value === null ? [] : [{ name: attr, value, span: tag.nameSpan, valueSpan: tag.nameSpan }],
      ),
      children,
      generated: true,
    }) as XmlElement;
    const cell = (children: XmlElement["children"]) => build("column", { width: "fill" }, children);
    const lines = rows.map((cells, i) => {
      const empty = Array.from({ length: i === rows.length - 1 ? blanks : 0 }, () => cell([]));
      return build("row", { gap }, [...cells.map(cell), ...empty]);
    });
    return [withSpacing(build("column", { width: "fill", gap }, lines), scope.spacing)];
  }

  const scope: Scope = { values, kinds: values.size > 0 ? [" <param> "] : [], path: [], spacing: null };
  const tag = visitTag(root, scope);
  return { root: { ...tag, children: visitChildren(root.children, root.name, scope) }, turns: budget.used };
}
