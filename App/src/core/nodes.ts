import type { WfNode } from "./model";

/** 部品のすぐ中にある部品。表のセルと、表示していないタブの中身も含める */
export function innerNodes(node: WfNode): WfNode[] {
  if (node.type === "table") return node.rows.flat().flatMap(({ children }) => children);
  if (node.type === "tabs") return node.panels?.flatMap((panel) => panel?.children ?? []) ?? [];
  return "children" in node ? node.children : [];
}

/** すぐ中の部品を置き換えた、新しい部品を作る */
export function mapInner(node: WfNode, change: (inner: WfNode) => WfNode): WfNode {
  const inside = <T extends { children: WfNode[] }>(target: T): T => ({ ...target, children: target.children.map(change) });
  if (node.type === "table") return { ...node, rows: node.rows.map((row) => row.map(inside)) };
  if (node.type === "tabs") return { ...node, panels: node.panels?.map((panel) => panel && inside(panel)) ?? null };
  return "children" in node ? inside(node) : node;
}
