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

export interface Layout {
  gap: number;
  padding: number;
  align: Align;
  justify: Justify;
}

interface NodeBase {
  span: Span;
  width: Size;
  height: Size;
}

export interface ContainerNode extends NodeBase, Layout {
  type: "row" | "column";
  children: WfNode[];
}

export interface BoxNode extends NodeBase, Layout {
  type: "box";
  title?: string;
  children: WfNode[];
}

export interface HeadingNode extends NodeBase {
  type: "heading";
  level: 1 | 2 | 3;
  text: string;
}

export interface TextNode extends NodeBase {
  type: "text" | "link";
  text: string;
}

export interface BlankNode extends NodeBase {
  type: "spacer" | "divider";
}

export type WfNode = ContainerNode | BoxNode | HeadingNode | TextNode | BlankNode;

export interface Screen extends Layout {
  span: Span;
  name: string;
  /** `device` を解決した後の値（px） */
  width: number;
  height: number;
  children: WfNode[];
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
