import type { CSSProperties } from "vue";
import type { Layout, WfNode } from "../core/model";

export type Direction = "row" | "column";

const FLEX_POSITION = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch",
  between: "space-between",
} as const;

/** 子の並べ方 */
export function layoutStyle(layout: Layout): CSSProperties {
  return {
    gap: `${layout.gap}px`,
    padding: `${layout.padding}px`,
    alignItems: FLEX_POSITION[layout.align],
    justifyContent: FLEX_POSITION[layout.justify],
  };
}

/** 親の並び方向に応じた、部品自身のサイズ */
export function sizeStyle(node: WfNode, direction: Direction): CSSProperties {
  const horizontal = direction === "row";
  const main = horizontal ? node.width : node.height;
  const cross = horizontal ? node.height : node.width;
  const crossName = horizontal ? "height" : "width";
  const style: CSSProperties = {};

  if (main.kind === "px") {
    style.flex = `0 0 ${main.value}px`;
  } else if (main.kind === "fr") {
    style.flex = `${main.value} 1 0px`;
    // 横は比率を優先して中身を折り返す。縦は中身の高さを下回らせない
    if (horizontal) style.minWidth = "0";
  } else {
    // 横は本文を折り返せるように縮め、縦は縮めない
    style.flex = horizontal ? "0 1 auto" : "0 0 auto";
  }

  if (cross.kind === "px") style[crossName] = `${cross.value}px`;
  else if (cross.kind === "fr") style.alignSelf = "stretch";

  if (node.type === "spacer" && main.kind === "auto" && cross.kind === "auto") {
    style.flex = "1 1 0px";
  }
  if (node.type === "divider") {
    if (main.kind === "auto") style.flex = "0 0 1px";
    if (cross.kind === "auto") style.alignSelf = "stretch";
  }
  return style;
}
