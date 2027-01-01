import type { SyntaxNode } from "@lezer/common";
import { parser } from "@lezer/xml";
import type { Diagnostic, Span } from "./model";
import { ELEMENTS } from "./spec";
import { parseXml } from "./xml";

export interface Edit extends Span {
  insert: string;
}

export type FormatResult = { edits: Edit[] } | { error: Diagnostic };

const INDENT = " ".repeat(4);
/** 表の行やセル、<br> のある文字を1行にまとめる上限（字下げを含む文字数） */
const MAX_LINE = 100;
/** 短くても改行して書く、<br> の数 */
const MANY_BREAKS = 2;
const ONE_LINE_ELEMENTS = ["tr", "th", "td"];

// 全角空白は文字として扱うため、\s は使わない
const SPACE = /[ \t\r\n]+/g;
const EDGE_SPACE = /^[ \t\r\n]+|[ \t\r\n]+$/g;
const isSpace = (char: string | undefined) => char !== undefined && " \t\r\n".includes(char);
const collapse = (text: string) => text.replace(SPACE, " ");

/** 要素、コメント、またはひと続きの文字 */
interface Item {
  kind: "element" | "comment" | "text";
  node: SyntaxNode;
  /** 文字のときの、空白をまとめた内容 */
  text: string;
  /** 直前の空白 */
  before: string;
}

/** 文字だけを読む要素か。中の空白を増やすと、表示する文字が変わりうる */
const readsText = (name: string) =>
  Object.hasOwn(ELEMENTS, name) && Object.hasOwn(ELEMENTS[name].attrs, "text");

/** 項目の中に入れ子で書ける部品 */
const NESTED_ELEMENTS = ELEMENTS.item.children;

/** 文字の中に <br> を書ける要素か */
const takesBreak = (name: string) => Object.hasOwn(ELEMENTS, name) && ELEMENTS[name].children.includes("br");
/** 長いときに改行できる位置として、<br> の後に付ける印。XML の文字には使えない */
const BREAK = "\0";
const joinLines = (text: string) => text.replaceAll(BREAK, "");

const countLines = (space: string) => space.split("\n").length - 1;

function render(source: string): string {
  const slice = (node: Span) => source.slice(node.from, node.to);

  function readItems(parent: SyntaxNode): { items: Item[]; after: string } {
    const hasBreaks = takesBreak(elementName(parent));
    const items: Item[] = [];
    let space = "";
    /** <br> の前後の空白は表示に影響しないため、除く */
    const dropAfterBreak = () => {
      if (items.at(-1)?.text.endsWith(BREAK)) space = "";
    };
    const add = (kind: Item["kind"], node: SyntaxNode, text = "") => {
      dropAfterBreak();
      items.push({ kind, node, text, before: space });
      space = "";
    };
    /** 続いている文字につなげる。間のコメントも含め、元になかった空白は足さない */
    const addText = (node: SyntaxNode, text: string) => {
      dropAfterBreak();
      let start = items.length;
      while (items[start - 1]?.kind === "comment") start--;
      const previous = items[start - 1];
      if (previous?.kind !== "text") {
        add("text", node, text);
        return;
      }
      const comments = items.splice(start).map((item) => collapse(item.before) + slice(item.node));
      previous.text += comments.join("") + collapse(space) + text;
      space = "";
    };

    for (let node = parent.firstChild; node; node = node.nextSibling) {
      switch (node.name) {
        case "Element":
          if (hasBreaks && elementName(node) === "br") {
            if (items.length > 0) space = "";
            addText(node, renderFlat({ kind: "element", node, text: "", before: "" }) + BREAK);
          } else {
            add("element", node);
          }
          break;
        case "Comment":
        case "ProcessingInst":
        case "DoctypeDecl":
          add("comment", node);
          break;
        case "Cdata":
          // CDATA の中は変えない
          addText(node, slice(node));
          break;
        case "OpenTag":
        case "CloseTag":
          break;
        default: {
          const raw = slice(node);
          const body = raw.replace(EDGE_SPACE, "");
          if (body === "") {
            space += raw;
            break;
          }
          const lead = raw.indexOf(body);
          space += raw.slice(0, lead);
          addText(node, collapse(body));
          space = raw.slice(lead + body.length);
        }
      }
    }
    dropAfterBreak();
    return { items, after: space };
  }

  function renderTag(tag: SyntaxNode): string {
    const attrs = tag.getChildren("Attribute").map((attr) => {
      const value = slice(attr.getChild("AttributeValue")!).slice(1, -1);
      return ` ${slice(attr.getChild("AttributeName")!)}="${value.replace(/"/g, "&quot;")}"`;
    });
    const end = tag.name === "SelfClosingTag" ? " />" : ">";
    return `<${slice(tag.getChild("TagName")!)}${attrs.join("")}${end}`;
  }

  /** 改行を入れずに書く */
  function renderFlat(item: Item): string {
    if (item.kind === "text") return joinLines(item.text);
    if (item.kind === "comment") return slice(item.node);
    const open = item.node.getChild("OpenTag");
    if (!open) return renderTag(item.node.getChild("SelfClosingTag")!);
    const name = slice(open.getChild("TagName")!);
    const { items } = readItems(item.node);
    if (readsText(name) && items.some((child) => child.kind === "element")) {
      return `${renderTag(open)}${source.slice(open.to, item.node.getChild("CloseTag")!.from)}</${name}>`;
    }
    const inner = items.map((child, i) => {
      const nextToText = child.kind === "text" || items[i - 1]?.kind === "text";
      return (i > 0 && nextToText && child.before ? " " : "") + renderFlat(child);
    });
    return `${renderTag(open)}${inner.join("")}</${name}>`;
  }

  const elementName = (node: SyntaxNode) => {
    const tag = node.getChild("OpenTag") ?? node.getChild("SelfClosingTag");
    return tag ? slice(tag.getChild("TagName")!) : "";
  };

  /**
   * 入れ子の list か menu を持つ item か。
   * 文字が後ろにもあると、改行を足したときに文字の間の空白が増えるため、先頭だけにある場合に限る
   */
  const isNestedItem = (name: string, items: readonly Item[]) =>
    name === "item" &&
    items.every((child, i) => child.kind !== "text" || i === 0) &&
    items.every((child) => child.kind !== "element" || NESTED_ELEMENTS.includes(elementName(child.node)));

  /** <br> の後で改行して書く */
  const renderLines = (item: Item, depth: number) =>
    item.text.replace(/\0$/, "").replaceAll(BREAK, `\n${INDENT.repeat(depth)}`);

  function renderItem(item: Item, depth: number): string {
    const isLong = (flat: string) => depth * INDENT.length + flat.length > MAX_LINE;
    if (item.kind === "text" && isLong(renderFlat(item))) return renderLines(item, depth);
    const open = item.node.getChild("OpenTag");
    if (item.kind !== "element" || !open) return renderFlat(item);
    const name = slice(open.getChild("TagName")!);
    const { items, after } = readItems(item.node);
    const hasElement = items.some((child) => child.kind === "element");
    const hasText = items.some((child) => child.kind === "text");
    const closing = (space: string) =>
      `\n${countLines(space) > 1 ? "\n" : ""}${INDENT.repeat(depth)}</${name}>`;
    if (hasElement && isNestedItem(name, items)) {
      const label = hasText ? renderFlat(items[0]) : "";
      const rest = hasText ? items.slice(1) : items;
      return `${renderTag(open)}${label}${renderBlock(rest, after, depth + 1)}${closing(after)}`;
    }
    if (items.length === 0 || (hasText && !hasElement) || (hasElement && readsText(name))) {
      const flat = renderFlat(item);
      const breaks = items.reduce((count, { text }) => count + text.split(BREAK).length - 1, 0);
      // 表は行が並んでいるほうが読みやすいため、セルは長いときだけ分ける
      const splits = breaks >= MANY_BREAKS && !ONE_LINE_ELEMENTS.includes(name);
      if (hasElement || breaks === 0 || !(splits || isLong(flat))) return flat;
      const lines = items.map((child) =>
        child.kind === "text" ? renderLines(child, depth + 1) : renderFlat(child),
      );
      const indent = `\n${INDENT.repeat(depth + 1)}`;
      return `${renderTag(open)}${indent}${lines.join(indent)}${closing("")}`;
    }
    if (ONE_LINE_ELEMENTS.includes(name)) {
      const flat = renderFlat(item);
      if (!flat.includes("\n") && !isLong(flat)) return flat;
    }
    return `${renderTag(open)}${renderBlock(items, after, depth + 1)}${closing(after)}`;
  }

  /** 1行に1つずつ書く。それぞれの前に改行を付ける */
  function renderBlock(items: Item[], after: string, depth: number): string {
    return items
      .map((item, i) => {
        const next = items[i + 1]?.before ?? after;
        // 行末のコメントは、次の行へ動かさない
        if (item.kind === "comment" && countLines(item.before) === 0 && countLines(next) > 0) {
          return ` ${renderItem(item, depth)}`;
        }
        const blank = countLines(item.before) > 1 ? "\n" : "";
        return `\n${blank}${INDENT.repeat(depth)}${renderItem(item, depth)}`;
      })
      .join("");
  }

  const { items, after } = readItems(parser.parse(source).topNode);
  return renderBlock(items, after, 0).trim() + (after.includes("\n") ? "\n" : "");
}

/** 整形前後の違いを、空白と引用符の小さな変更に分ける。カーソルを同じ内容の位置に残すため */
function diff(before: string, after: string): Edit[] {
  const edits: Edit[] = [];
  let i = 0;
  let j = 0;
  while (i < before.length || j < after.length) {
    if (before[i] === after[j]) {
      i++;
      j++;
      continue;
    }
    // 違いが空白の途中にあれば、その空白の残りをまとめて置き換える
    let from = i;
    let start = j;
    while (isSpace(before[i])) i++;
    while (isSpace(after[j])) j++;
    if (i === from && j === start) {
      const quote = before[i] === '"' ? "&quot;" : '"';
      if (!`'"`.includes(before[i] ?? " ") || !after.startsWith(quote, j)) {
        return [{ from: 0, to: before.length, insert: after }];
      }
      i++;
      j += quote.length;
    }
    edits.push({ from, to: i, insert: after.slice(start, j) });
  }
  return edits;
}

/** 字下げや改行を整えるための変更を求める。XML として壊れていれば、最初の誤りを返す */
export function formatXml(source: string): FormatResult {
  const { root, errors } = parseXml(source);
  return root ? { edits: diff(source, render(source)) } : { error: errors[0] };
}
