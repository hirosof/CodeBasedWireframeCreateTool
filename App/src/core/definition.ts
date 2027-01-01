import type { SyntaxNode } from "@lezer/common";
import { parser } from "@lezer/xml";
import type { Span } from "./model";
import { normalize } from "./project";
import { unescapeAttr } from "./projectEdit";
import { isVarFixed } from "./template";
import { findVarUses } from "./vars";
import type { Vars } from "./vars";

/** コードの <use> が呼び出している共通部品か、%名前% で使っている全体の値 */
export interface Reference {
  component: string;
  /** %名前% の上なら、全体の値の名前。component は空文字になる */
  variable: string | null;
  /** <set> の中なら、渡している値の名前 */
  param: string | null;
  /** <content> のタグなら、渡す先の差し込み口の名前 */
  slot: string | null;
  /** その <use> か <set>、<content> の開始タグ。全体の値なら %名前% */
  tag: Span;
}

const tagOf = (element: SyntaxNode) => element.getChild("OpenTag") ?? element.getChild("SelfClosingTag");

function readTagName(source: string, element: SyntaxNode): string | null {
  const name = tagOf(element)?.getChild("TagName");
  return name ? source.slice(name.from, name.to) : null;
}

function readAttr(source: string, element: SyntaxNode, name: string): string {
  for (const attr of tagOf(element)?.getChildren("Attribute") ?? []) {
    const key = attr.getChild("AttributeName");
    const value = attr.getChild("AttributeValue");
    if (key && value && source.slice(key.from, key.to) === name) {
      return normalize(unescapeAttr(source.slice(value.from + 1, value.to - 1)));
    }
  }
  return "";
}

function closest(node: SyntaxNode | null): SyntaxNode | null {
  while (node && node.name !== "Element") node = node.parent;
  return node;
}

function depthOf(node: SyntaxNode | null | undefined): number {
  let depth = 0;
  for (; node; node = node.parent) depth++;
  return depth;
}

/** 指定した位置にある、置き換わる %名前% */
function findVarUse(source: string, position: number, vars: Vars): Reference | null {
  const top = parser.parse(source).topNode;
  for (const side of [-1, 1] as const) {
    const place = top.resolveInner(position, side);
    if (!["AttributeValue", "Text", "Cdata"].includes(place.name)) continue;
    const element = closest(place);
    const attr = place.name === "AttributeValue" ? place.parent?.getChild("AttributeName") : null;
    if (!element || (attr && isVarFixed(readTagName(source, element) ?? "", source.slice(attr.from, attr.to)))) continue;
    for (const { from, to, name } of findVarUses(source.slice(place.from, place.to), vars)) {
      const tag = { from: place.from + from, to: place.from + to };
      if (tag.from <= position && position <= tag.to) return { component: "", variable: name, param: null, slot: null, tag };
    }
  }
  return null;
}

/**
 * 指定した位置が置き換わる %名前% か、<use> か、その中の <set> か <content> にあれば、呼び出している共通部品を調べる。
 * XML が書きかけでもよい。onTag なら、タグの上だけを対象にする。
 */
export function findReference(source: string, position: number, vars: Vars | null, onTag = false): Reference | null {
  const used = vars && findVarUse(source, position, vars);
  if (used) return used;
  const top = parser.parse(source).topNode;
  const [left, right] = ([-1, 1] as const).map((side) => closest(top.resolveInner(position, side)));
  // 要素の端では、内側にあるほうを選ぶ
  const element = depthOf(left) > depthOf(right) ? left : right;
  if (!element) return null;

  if (onTag) {
    const tags = [tagOf(element), element.getChild("CloseTag")];
    if (!tags.some((tag) => tag && tag.from <= position && position <= tag.to)) return null;
  }
  const name = readTagName(source, element);
  const open = tagOf(element);
  if (!open) return null;
  const tag = { from: open.from, to: open.to };
  if (name === "use") return { component: readAttr(source, element, "component"), variable: null, param: null, slot: null, tag };
  const parent = name === "set" || name === "content" ? closest(element.parent) : null;
  if (!parent || readTagName(source, parent) !== "use") return null;
  const target = readAttr(source, element, "name") || null;
  const component = readAttr(source, parent, "component");
  return { component, variable: null, param: name === "set" ? target : null, slot: name === "content" ? target : null, tag };
}

/** 共通部品のコードで、値を宣言している <param> の、名前の直後の位置。なければ null */
export const findParam = (source: string, name: string) => findDeclared(source, "param", name);
/** <vars> のコードで、値を決めている <var> の、名前の直後の位置。なければ null */
export const findVar = (source: string, name: string) => findDeclared(source, "var", name);

function findDeclared(source: string, element: "param" | "var", name: string): number | null {
  const root = parser.parse(source).topNode.getChild("Element");
  for (const child of root?.getChildren("Element") ?? []) {
    if (readTagName(source, child) === element && readAttr(source, child, "name") === name) {
      return tagOf(child)!.getChild("TagName")!.to;
    }
  }
  return null;
}

/** 共通部品のコードで、その名前の <slot> の、名前の直後の位置。なければ null */
export function findSlot(source: string, name: string): number | null {
  let found: number | null = null;
  parser.parse(source).iterate({
    enter: ({ node }) => {
      if (found !== null || node.name !== "Element" || readTagName(source, node) !== "slot") return;
      if (readAttr(source, node, "name") === name) found = tagOf(node)!.getChild("TagName")!.to;
    },
  });
  return found;
}
