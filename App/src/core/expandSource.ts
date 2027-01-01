import type { Span } from "./model";
import {
  acceptsGrid,
  acceptsRepeat,
  childrenNamed,
  fill,
  fillAttr,
  ignore,
  isCdata,
  isOutsideRepeat,
  joinTexts,
  readRepeat,
  runRepeat,
} from "./template";
import type { Budget, Values } from "./template";
import type { Vars } from "./vars";
import { parseXml } from "./xml";
import type { XmlElement } from "./xml";

/*
 * 書き出しのために、{名前} と <for> をコードの上で展開する。
 * 表示のための展開（template.ts の expandElement）と、同じ結果になるようにする。
 */

type Edit = Span & { text: string };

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

/** 開始タグと終了タグの間。中身がなければ空 */
export function innerSpan(source: string, { span }: XmlElement): Span {
  const raw = source.slice(span.from, span.to);
  // 引用符の中の > は、タグの終わりではない
  const open = /^<(?:"[^"]*"|'[^']*'|[^>"'])*>/.exec(raw)![0];
  const from = span.from + open.length;
  return { from, to: open.endsWith("/>") ? from : span.from + raw.lastIndexOf("</") };
}

export function innerOf(source: string, element: XmlElement): string {
  const { from, to } = innerSpan(source, element);
  return source.slice(from, to);
}

/** 2行目以降の字下げを、最初の行に合わせて減らす */
export function trimLines(inner: string): string {
  const indent = /^[ \t]*(?=\S)/m.exec(inner)?.[0] ?? "";
  return inner
    .split("\n")
    .map((line) => (line.startsWith(indent) ? line.slice(indent.length) : line))
    .join("\n")
    .trim();
}

/** もとの場所の字下げを、2行目以降に付ける */
export function indentLike(text: string, source: string, position: number): string {
  const line = source.slice(source.lastIndexOf("\n", position - 1) + 1, position);
  const indent = /^[ \t]*/.exec(line)![0];
  return text.replace(/\n(?=[^\n])/g, `\n${indent}`);
}

/** 後ろから書き換え、前の位置をずらさない */
function applyEdits(source: string, { from, to }: Span, edits: Edit[]): string {
  return edits
    .sort((a, b) => b.from - a.from)
    .reduce((text, edit) => text.slice(0, edit.from - from) + edit.text + text.slice(edit.to - from), source.slice(from, to));
}

const INDENT = "    ";
const wrap = (tag: string, inner: string) => `<${tag}>\n${inner.replace(/^(?=[^\n])/gm, INDENT)}\n</${/^\w+/.exec(tag)![0]}>`;

const usesComponent = (element: XmlElement): boolean =>
  element.children.some((child) => child.kind === "element" && (child.name === "use" || usesComponent(child)));

const usesBrace = (vars: Vars | null) => [...(vars?.values() ?? [])].some(({ value }) => value.includes("{"));

/** くり返しの中の use に付ける、書き出しの途中だけの印 */
export const REPEATED = "_repeated";

/**
 * コードに値を入れ、<param> を除き、<for> を展開する。
 * 画面では、<for> は .wfdata でも使えるため、中に use のあるものだけを展開する。
 */
export function expandSource(
  source: string,
  kind: "screen" | "component",
  values: Values = new Map(),
  vars: Vars | null = null,
): { code: string; turns: number } {
  const budget: Budget = { used: 0 };

  /** 前の空白ごと除く */
  const remove = ({ from, to }: Span): Edit => {
    const space = /[ \t\r\n]*$/.exec(source.slice(0, from))![0];
    return { from: from - space.length, to, text: "" };
  };

  function editTag(element: XmlElement, scope: Values): Edit[] {
    return element.attrs.flatMap((original) => {
      const { attr } = fillAttr(element.name, original, scope, vars);
      if (!attr) return [remove(original.span)];
      return attr === original ? [] : [{ ...original.valueSpan, text: escapeValue(attr.value) }];
    });
  }

  function editChildren(children: XmlElement["children"], parent: string, scope: Values, repeated: boolean): Edit[] {
    return joinTexts(source, children).flatMap((child): Edit[] => {
      if (child.kind === "text") {
        const { text, changed } = fill(child.text, scope, vars);
        if (!changed) return [];
        const cdata = `<![CDATA[${text.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
        return [{ ...child.span, text: isCdata(source, child.span) ? cdata : escapeText(text) }];
      }
      // <for> の中の <slot> は、画面でも表示しない
      if (repeated && child.name === "slot") return [remove(child.span)];
      if (child.name === "for" && acceptsRepeat(parent)) {
        // 全体の値に「{」があれば、残した <for> の番号と読まれるおそれがあるため、展開する
        if (kind === "screen" && !repeated && !usesComponent(child) && !usesBrace(vars)) {
          return vars ? [...editTag(child, scope), ...editChildren(child.children, parent, scope, false)] : [];
        }
        const text = expandRepeat(child, parent, scope);
        return [text === "" ? remove(child.span) : { ...child.span, text }];
      }
      const edits = [...editTag(child, scope), ...editChildren(child.children, child.name, scope, repeated)];
      if (repeated && child.name === "use") {
        edits.push({ from: child.nameSpan.to, to: child.nameSpan.to, text: ` ${REPEATED}="true"` });
      }
      return edits;
    });
  }

  function expandRepeat(element: XmlElement, parent: string, scope: Values): string {
    const attrs = element.attrs.flatMap((attr) => fillAttr(element.name, attr, scope, vars).attr ?? []);
    const repeat = readRepeat({ ...element, attrs }, element, parent, ignore);
    const { grid, gap } = repeat;
    if (grid && !acceptsGrid(parent)) return "";

    const span = innerSpan(source, element);
    const isExcluded = (child: XmlElement["children"][number]) => child.kind === "element" && isOutsideRepeat(child.name, parent);
    const children = element.children.filter((child) => !isExcluded(child));
    const excluded = element.children.filter(isExcluded).map((child) => remove(child.span));
    const { rows, blanks } = runRepeat(repeat, budget, (counters) => {
      const inner = new Map([...scope, ...counters]);
      return applyEdits(source, span, [...editChildren(children, grid ? "column" : parent, inner, true), ...excluded]);
    });
    if (!grid) {
      // 1行に書かれていれば、文字の間に空白が増えないよう、そのままつなげる
      const isBlock = /^[ \t]*\n/.test(source.slice(span.from, span.to));
      const texts = rows.flat();
      const joined = isBlock ? texts.map(trimLines).filter(Boolean).join("\n") : texts.join("");
      if (gap === null || joined === "") return indentLike(joined, source, element.span.from);
      // 並べた部品どうしの間隔を残すため、1回だけの <for> で囲む
      const tag = `for count="1" gap="${gap}"`;
      return indentLike(isBlock ? wrap(tag, joined) : `<${tag}>${joined}</for>`, source, element.span.from);
    }
    if (rows.length === 0) return "";
    const gapAttr = gap === null ? "" : ` gap="${gap}"`;
    const blank = '<column width="fill" />';
    const lines = rows.map((cells, i) => {
      const filled = cells.map((cell) => (cell.trim() === "" ? blank : wrap('column width="fill"', trimLines(cell))));
      const empty = Array.from({ length: i === rows.length - 1 ? blanks : 0 }, () => blank);
      return wrap(`row${gapAttr}`, [...filled, ...empty].join("\n"));
    });
    return indentLike(wrap(`column width="fill"${gapAttr}`, lines.join("\n")), source, element.span.from);
  }

  const root = parseXml(source, kind).root!;
  const params = kind === "component" ? childrenNamed(root, "param") : [];
  const children = root.children.filter((child) => !params.includes(child as XmlElement));
  const edits = [
    ...params.map(({ span }) => remove(span)),
    ...editTag(root, values),
    ...editChildren(children, root.name, values, false),
  ];
  return { code: applyEdits(source, { from: 0, to: source.length }, edits), turns: budget.used };
}
