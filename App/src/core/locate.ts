import type { SyntaxNode } from "@lezer/common";
import { parser } from "@lezer/xml";

export interface Location {
  element: string;
  /** カーソルが属性の上にあるときの属性名 */
  attr: string | null;
}

/** 指定した位置を囲む最も内側の要素を調べる。XML が書きかけでもよい */
export function locate(source: string, position: number): Location | null {
  const top = parser.parse(source).topNode;

  function look(side: -1 | 1) {
    let attr: string | null = null;
    let found: SyntaxNode | null = null;
    let depth = 0;
    for (let node: SyntaxNode | null = top.resolveInner(position, side); node; node = node.parent) {
      if (node.name === "Attribute" && !found) {
        const name = node.getChild("AttributeName");
        if (name) attr = source.slice(name.from, name.to);
      }
      if (node.name === "Element") {
        found ??= node;
        depth++;
      }
    }
    const tag = found?.getChild("OpenTag") ?? found?.getChild("SelfClosingTag");
    const name = tag?.getChild("TagName");
    if (!name) return null;
    return { element: source.slice(name.from, name.to), attr, depth };
  }

  // 要素や属性の端では、内側にあるほうを選ぶ
  const [left, right] = [look(-1), look(1)];
  const score = (side: typeof left) => (side ? side.depth * 2 + (side.attr ? 1 : 0) : -1);
  const best = score(left) > score(right) ? left : right;
  return best && { element: best.element, attr: best.attr };
}
