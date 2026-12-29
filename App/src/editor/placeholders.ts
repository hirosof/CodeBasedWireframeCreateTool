import type { Completion, CompletionContext, CompletionResult } from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";
import { RangeSetBuilder } from "@codemirror/state";
import type { EditorState, Extension } from "@codemirror/state";
import { Decoration, EditorView, ViewPlugin } from "@codemirror/view";
import type { DecorationSet, ViewUpdate } from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";
import { escapeAttr } from "../core/newFile";
import { NAME, acceptsGrid, acceptsRepeat, isFixed } from "../core/template";
import { describeParam } from "./describeParam";
import { closest, isElement, nameOf, readAttr, unescapeXml } from "./xmlNodes";

/*
 * 値に置き換わる {名前} の、補完と色付け。
 */

/** 使える名前と、補完に添える説明。内側で宣言したものから並べる */
type Names = Map<string, string>;

const COUNTERS = [
  ["counter", "通し番号"],
  ["rowCounter", "段の番号"],
  ["columnCounter", "列の番号"],
] as const;

/** 要素が、中で使えるように宣言した名前 */
function readDeclared(state: EditorState, element: SyntaxNode): [string, string][] {
  const found: [string, string | null][] = [];
  const kind = nameOf(state, element);
  if (kind === "component") {
    for (const child of element.getChildren("Element")) {
      if (nameOf(state, child) !== "param") continue;
      const initial = readAttr(state, child, "default");
      const description = readAttr(state, child, "description")?.trim() ?? "";
      found.push([describeParam({ initial, description }), readAttr(state, child, "name")]);
    }
  } else if (kind === "for") {
    const owner = closest(element.parent, (node) => isElement(node) && nameOf(state, node) !== "for");
    const parent = owner ? nameOf(state, owner) : "";
    if (!acceptsRepeat(parent)) return [];
    // 段と列の番号は、格子で並べるときだけ使える
    const isGrid = readAttr(state, element, "count") === null && acceptsGrid(parent);
    for (const [attr, detail] of isGrid ? COUNTERS : COUNTERS.slice(0, 1)) {
      found.push([detail, readAttr(state, element, attr)]);
    }
  }
  return found.flatMap(([detail, name]) => {
    const trimmed = name?.trim() ?? "";
    return NAME.test(trimmed) ? [[trimmed, detail]] : [];
  });
}

/** その位置に書いた {名前} が置き換わるときの、使える名前を調べる関数を作る。同じ要素は、1回だけ読む */
function createLookup(state: EditorState) {
  const declared = new Map<number, [string, string][]>();
  const none: Names = new Map();

  return (pos: number): Names => {
    const place = closest(syntaxTree(state).resolveInner(pos, -1), ({ name }) =>
      ["AttributeValue", "Text", "Cdata", "Comment", "Element", "OpenTag", "SelfClosingTag", "CloseTag"].includes(name),
    );
    // Element になるのは、文字の中の「&amp;」などの上にあるとき
    if (!place || !["AttributeValue", "Text", "Cdata", "Element"].includes(place.name)) return none;
    const element = closest(place, isElement);
    if (!element) return none;
    const attr = place.name === "AttributeValue" ? place.parent?.getChild("AttributeName") : null;
    if (attr && isFixed(nameOf(state, element), state.sliceDoc(attr.from, attr.to))) return none;

    // タグが「>」で閉じていないと、タグの中に書いたものも文字として読まれる
    if (!attr && !element.getChild("OpenTag")?.getChild("EndTag")) return none;

    const names: Names = new Map();
    // for の番号は、その for 自身の属性では使えない。param は、component 自身の属性でも使える
    const isOwn = attr && nameOf(state, element) === "for";
    for (let node = isOwn ? element.parent : element; node; node = node.parent) {
      if (!isElement(node)) continue;
      const known = declared.get(node.from) ?? readDeclared(state, node);
      declared.set(node.from, known);
      for (const [name, detail] of known) if (!names.has(name)) names.set(name, detail);
    }
    return names;
  };
}

/** 「{」から書き始めたときに、使える名前を候補に出す */
export function completePlaceholder({ state, pos }: CompletionContext): CompletionResult | null {
  const line = state.doc.lineAt(pos);
  const start = /\{[^\s{}<"]*$/.exec(line.text.slice(0, pos - line.from));
  if (!start) return null;
  const from = line.from + start.index;
  const names = createLookup(state)(from + 1);
  if (names.size === 0) return null;
  return {
    from,
    options: [...names].map(([name, detail], i): Completion => {
      const label = `{${escapeAttr(name)}}`;
      return {
        label,
        detail,
        type: "variable",
        // 内側の番号、外側の番号、宣言した順の param と並べる
        boost: -Math.min(i, 99),
        apply(view, _completion, applyFrom, to) {
          // 書いてある名前の途中や、自動で閉じた「}」の前では、残りごと置き換える
          const { text, from: lineFrom } = view.state.doc.lineAt(to);
          const rest = /^[^\s{}<"]*\}/.exec(text.slice(to - lineFrom))?.[0] ?? "";
          view.dispatch({
            changes: { from: applyFrom, to: to + rest.length, insert: label },
            selection: { anchor: applyFrom + label.length },
            scrollIntoView: true,
            userEvent: "input.complete",
          });
        },
      };
    }),
    validFor: /^\{[^\s{}<"]*$/,
  };
}

/** 置き換わる {名前} の範囲 */
export function findPlaceholders(state: EditorState, from: number, to: number): { from: number; to: number }[] {
  const lookup = createLookup(state);
  return [...state.sliceDoc(from, to).matchAll(/\{([^\s{}<"]+)\}/g)]
    .map((match) => ({ name: unescapeXml(match[1]), from: from + match.index, to: from + match.index + match[0].length }))
    .filter((found) => lookup(found.from + 1).has(found.name))
    .map((found) => ({ from: found.from, to: found.to }));
}

const mark = Decoration.mark({ class: "cm-filledName" });

function markPlaceholders({ state, visibleRanges }: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  let last = -1;
  for (const range of visibleRanges) {
    // 長い行が途中で分かれても、名前が切れないようにする。同じ行を2回は調べない
    const from = Math.max(state.doc.lineAt(range.from).from, last);
    const { to } = state.doc.lineAt(range.to);
    if (from >= to) continue;
    last = to;
    for (const found of findPlaceholders(state, from, to)) builder.add(found.from, found.to, mark);
  }
  return builder.finish();
}

const marks = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = markPlaceholders(view);
    }

    update({ view, docChanged, viewportChanged, startState, state }: ViewUpdate) {
      // 長いコードでは、構文木が後から少しずつできる
      if (docChanged || viewportChanged || syntaxTree(startState) !== syntaxTree(state)) {
        this.decorations = markPlaceholders(view);
      }
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

/** 値に置き換わる {名前} に色を付ける。中の文字にも、XML の色分けより優先して付ける */
export const placeholderColors: Extension = [
  marks,
  EditorView.baseTheme({
    "&light .cm-filledName, &light .cm-filledName *": { color: "#7c3aed" },
    "&dark .cm-filledName, &dark .cm-filledName *": { color: "#61afef" },
  }),
];
