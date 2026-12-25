import type { WfNode } from "./model";

/**
 * 使える要素と属性の定義。検査とコード補完の両方で使う。
 */
export type AttrSpec =
  | { kind: "string" }
  | { kind: "number" }
  | { kind: "size" }
  | { kind: "enum"; values: readonly string[] };

export interface ElementSpec {
  attrs: Record<string, AttrSpec>;
  /** children: 部品を入れられる / text: 文字だけ / empty: 中身なし */
  content: "children" | "text" | "empty";
}

const SIZE_ATTRS: Record<string, AttrSpec> = {
  width: { kind: "size" },
  height: { kind: "size" },
};

const LAYOUT_ATTRS: Record<string, AttrSpec> = {
  gap: { kind: "number" },
  padding: { kind: "number" },
  align: { kind: "enum", values: ["start", "center", "end", "stretch"] },
  justify: { kind: "enum", values: ["start", "center", "end", "between"] },
};

export const DEVICES = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1280, height: 800 },
} as const;

export const SCREEN_SPEC: ElementSpec = {
  attrs: {
    version: { kind: "enum", values: ["1"] },
    name: { kind: "string" },
    device: { kind: "enum", values: Object.keys(DEVICES) },
    width: { kind: "number" },
    height: { kind: "number" },
    ...LAYOUT_ATTRS,
  },
  content: "children",
};

export const PART_SPECS: Record<WfNode["type"], ElementSpec> = {
  row: { attrs: { ...SIZE_ATTRS, ...LAYOUT_ATTRS }, content: "children" },
  column: { attrs: { ...SIZE_ATTRS, ...LAYOUT_ATTRS }, content: "children" },
  box: {
    attrs: { title: { kind: "string" }, ...SIZE_ATTRS, ...LAYOUT_ATTRS },
    content: "children",
  },
  spacer: { attrs: SIZE_ATTRS, content: "empty" },
  divider: { attrs: SIZE_ATTRS, content: "empty" },
  heading: {
    attrs: { level: { kind: "enum", values: ["1", "2", "3"] }, ...SIZE_ATTRS },
    content: "text",
  },
  text: { attrs: SIZE_ATTRS, content: "text" },
  link: { attrs: SIZE_ATTRS, content: "text" },
};

/** 仕様にはあるが、まだ描画できない要素 */
export const PLANNED_ELEMENTS: ReadonlySet<string> = new Set([
  "input", "textarea", "select", "checkbox", "radio", "button",
  "image", "list", "table", "menu", "tabs", "dialog", "use",
]);
