import type { Span } from "./model";
import { ALL_ELEMENTS, LAYOUT } from "./spec";
import { parseXml } from "./xml";
import type { XmlAttr, XmlElement } from "./xml";

/*
 * 共通部品に渡す値。<param> で宣言した名前を、{名前} と書いた所に入れる。
 * 表示では要素の木を、書き出しではコードの文字を書き換える。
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
  /** 補完に出す説明。省略時は空文字 */
  description: string;
}
/** 名前ごとの、宣言した値。書いた順に並べる */
export type Params = ReadonlyMap<string, Param>;

type Warn = (span: Span, message: string) => void;
const ignore: Warn = () => {};

const NAME = /^[^\s{}]+$/;
const PLACEHOLDER = /\{([^\s{}]+)\}/g;

const findAttr = (element: XmlElement, name: string) => element.attrs.find((attr) => attr.name === name);

export const childrenNamed = (element: XmlElement, name: string) =>
  element.children.filter((child): child is XmlElement => child.kind === "element" && child.name === name);

/** 共通部品の <param> を読む。使えないものは警告して除く */
export function readParams(component: XmlElement, warn: Warn = ignore): Params {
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
      params.set(name, { initial: findAttr(param, "default")?.value ?? null, description });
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
    [...params].map(([name, { initial }]): [string, Value] => [
      name,
      passed.get(name) ?? { text: initial ?? `{${name}}`, decided: initial !== null },
    ]),
  );

/** {名前} を値に置き換える。入れた値の中は、もう一度は置き換えない */
function fill(text: string, values: Values) {
  const unknown = new Set<string>();
  let changed = false;
  let decided = true;
  const filled = text.replace(PLACEHOLDER, (raw, name: string) => {
    const value = values.get(name);
    if (!value) {
      unknown.add(name);
      decided = false;
      return raw;
    }
    changed = true;
    decided &&= value.decided;
    return value.text;
  });
  return { text: filled, changed, decided, unknown };
}

/** 値を入れない属性。名前など、固定で書くもの */
function isFixed(element: string, attr: string): boolean {
  if (element === "component") return !Object.hasOwn(LAYOUT, attr);
  return element === "param" || (element === "use" && attr === "component") || (element === "set" && attr === "name");
}

/** 書いた文字をそのまま表示する属性ではなく、値が決まらなければ使えないもの */
function needsDecided(element: string, attr: string): boolean {
  const kind = ALL_ELEMENTS[element]?.attrs[attr]?.kind;
  return attr === "selected" || (kind !== undefined && kind !== "string");
}

/** 値を入れた属性。省略したのと同じになるときは null */
function fillAttr(element: string, attr: XmlAttr, values: Values): { attr: XmlAttr | null; unknown: Set<string> } {
  if (isFixed(element, attr.name)) return { attr, unknown: new Set() };
  const { text, changed, decided, unknown } = fill(attr.value, values);
  if (!changed && decided) return { attr, unknown };
  const filled = changed ? { ...attr, value: text, undecided: !decided } : attr;
  // 渡す値としては、空にも意味がある
  if (element === "set") return { attr: filled, unknown };
  const omitted = text === "" || (!decided && needsDecided(element, attr.name));
  return { attr: omitted ? null : filled, unknown };
}

const isCdata = (source: string, { from }: Span) => source.startsWith("<![CDATA[", from);

/** `&amp;` などで分かれた、ひと続きの文字をつなげる。名前に記号があっても見つけられるようにする */
function joinTexts(source: string, children: XmlElement["children"]): XmlElement["children"] {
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

/** 要素の中のすべての {名前} に値を入れる。位置は、元のコードのまま変えない */
export function fillElement(source: string, root: XmlElement, values: Values, warn: Warn): XmlElement {
  const report = (names: Set<string>, span: Span) => {
    for (const name of names) {
      const from = source.indexOf(`{${name}}`, span.from);
      const found = from >= 0 && from < span.to;
      const at = found ? { from, to: from + name.length + 2 } : span;
      warn(at, `「{${name}}」に当たる <param> はありません。そのまま表示します`);
    }
  };
  const visit = (element: XmlElement): XmlElement => ({
    ...element,
    attrs: element.attrs.flatMap((original) => {
      const { attr, unknown } = fillAttr(element.name, original, values);
      report(unknown, original.valueSpan);
      return attr ? [attr] : [];
    }),
    children: joinTexts(source, element.children).map((child) => {
      if (child.kind === "element") return visit(child);
      const { text, unknown } = fill(child.text, values);
      report(unknown, child.span);
      return { ...child, text };
    }),
  });
  return visit(root);
}

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
  "\n": "&#10;",
  "\r": "&#13;",
  "\t": "&#9;",
};
const escapeWith = (pattern: RegExp) => (text: string) => text.replace(pattern, (char) => ESCAPES[char]);
const escapeValue = escapeWith(/[&<>"'\n\r\t]/g);
const escapeText = escapeWith(/[&<>]/g);

/** 共通部品のコードに値を入れ、<param> を除く */
export function fillSource(source: string, values: Values): string {
  const edits: (Span & { text: string })[] = [];
  /** 前の空白ごと除く */
  const remove = ({ from, to }: Span) => {
    const space = /[ \t\r\n]*$/.exec(source.slice(0, from))![0];
    edits.push({ from: from - space.length, to, text: "" });
  };
  const visit = (element: XmlElement) => {
    for (const original of element.attrs) {
      const { attr } = fillAttr(element.name, original, values);
      if (!attr) remove(original.span);
      else if (attr !== original) edits.push({ ...original.valueSpan, text: escapeValue(attr.value) });
    }
    for (const child of joinTexts(source, element.children)) {
      if (child.kind === "element") {
        visit(child);
        continue;
      }
      const { text, changed } = fill(child.text, values);
      if (!changed) continue;
      const cdata = `<![CDATA[${text.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
      edits.push({ ...child.span, text: isCdata(source, child.span) ? cdata : escapeText(text) });
    }
  };
  const root = parseXml(source, "component").root!;
  const params = childrenNamed(root, "param");
  for (const { span } of params) remove(span);
  visit({ ...root, children: root.children.filter((child) => !params.includes(child as XmlElement)) });

  // 後ろから書き換え、前の位置をずらさない
  edits.sort((a, b) => b.from - a.from);
  return edits.reduce((text, edit) => text.slice(0, edit.from) + edit.text + text.slice(edit.to), source);
}
