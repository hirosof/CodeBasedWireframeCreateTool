import type { EditorState } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";
import { parseXml } from "../core/xml";

/*
 * コード欄の構文木を読む。入力の途中で XML が壊れていても使える。
 */

export function closest(from: SyntaxNode | null, matches: (node: SyntaxNode) => boolean): SyntaxNode | null {
  let node = from;
  while (node && !matches(node)) node = node.parent;
  return node;
}

export const isElement = ({ name }: SyntaxNode) => name === "Element";

const tagOf = (element: SyntaxNode) => element.getChild("OpenTag") ?? element.getChild("SelfClosingTag");

/** 要素の名前。書きかけなら空文字 */
export function nameOf(state: EditorState, element: SyntaxNode): string {
  const name = tagOf(element)?.getChild("TagName");
  return name ? state.sliceDoc(name.from, name.to) : "";
}

/** 「&amp;」などを文字に戻す */
export const unescapeXml = (text: string): string =>
  text.includes("&") ? (parseXml(`<a b="${text.replaceAll('"', "&quot;")}" />`).root?.attrs[0].value ?? "") : text;

/** 要素の属性の値。書かれていなければ null、書きかけなら空文字 */
export function readAttr(state: EditorState, element: SyntaxNode, name: string): string | null {
  for (const attr of tagOf(element)?.getChildren("Attribute") ?? []) {
    const key = attr.getChild("AttributeName");
    if (!key || state.sliceDoc(key.from, key.to) !== name) continue;
    const value = attr.getChild("AttributeValue");
    const quoted = value ? /^(["'])([^]*)\1$/.exec(state.sliceDoc(value.from, value.to)) : null;
    return unescapeXml(quoted?.[2] ?? "");
  }
  return null;
}
