import type { CSSProperties } from "vue";
import type { Align, Dialog, Edges, GridNode, Layout, Screen, Size, WfNode } from "../core/model";

/** 部品が置かれている親の並べ方 */
export interface Placement {
  /** grid は、同じ幅の列に並べる格子。align は使わない */
  direction: "row" | "column" | "grid";
  align: Align;
  /** 親の gap（px）。省略すると0 */
  gap?: number;
}

const FLEX_POSITION = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch",
  between: "space-between",
} as const;

/** 広げる指定がないときに使う幅。中身から幅が決まらない部品だけに設ける */
const DEFAULT_WIDTH: Partial<Record<WfNode["type"], number>> = {
  input: 200,
  textarea: 200,
  select: 200,
  slider: 200,
  progress: 200,
  image: 160,
  calendar: 280,
  timetable: 400,
};

const edges = ({ top, right, bottom, left }: Edges) =>
  `${top}px ${right}px ${bottom}px ${left}px`;

/** 子の並べ方 */
export function layoutStyle(layout: Layout): CSSProperties {
  return {
    gap: `${layout.gap}px`,
    padding: edges(layout.padding),
    alignItems: FLEX_POSITION[layout.align],
    justifyContent: FLEX_POSITION[layout.justify],
  };
}

/** 格子の並べ方。段の高さは、残りの高さまで広げず、中の部品に合わせる */
export function gridStyle({ columns, gap, padding }: GridNode): CSSProperties {
  return {
    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
    alignContent: "start",
    gap: `${gap}px`,
    padding: edges(padding),
  };
}

/** 数値で指定された高さ。中身が収まらなければ伸ばすため、最小値として扱う */
function fixedHeight(value: number): CSSProperties {
  return { minHeight: `${value}px`, "--wf-height": `${value}px` };
}

/**
 * 横並びの中での幅。flex-basis で決めると、Safari は、並びを入れ子にしたときに
 * 外側の並びの幅を中身の文字から計算し、部品がはみ出したり潰れたりする
 */
function rowWidth(value: number, shrink: 0 | 1): CSSProperties {
  return { flex: `0 ${shrink} auto`, width: `${value}px`, minWidth: "0" };
}

/** 格子のマスの中での、部品自身のサイズと外側の余白 */
function gridItemStyle(node: WfNode): CSSProperties {
  const { width, height, margin } = node;
  const style: CSSProperties = { margin: edges(margin), minWidth: "0" };
  if (width.kind === "px") {
    style.width = `${width.value}px`;
  } else if (width.kind === "auto") {
    const verticalSlider = node.type === "slider" && node.direction === "column";
    // 広げる指定がない限り、文字やつまみの大きさに合わせる
    if (node.type === "button" || node.type === "badge" || verticalSlider) style.justifySelf = "start";
  }
  if (height.kind !== "fr") style.alignSelf = "start";
  if (height.kind === "px") Object.assign(style, fixedHeight(height.value));
  else if (node.type === "divider" && height.kind === "auto") style.height = "1px";
  return style;
}

/** 親の並べ方に応じた、部品自身のサイズと外側の余白 */
export function sizeStyle(node: WfNode, { direction, align, gap = 0 }: Placement): CSSProperties {
  if (direction === "grid") return gridItemStyle(node);
  const horizontal = direction === "row";
  const main = horizontal ? node.width : node.height;
  const cross = horizontal ? node.height : node.width;
  const verticalSlider = node.type === "slider" && node.direction === "column";
  const defaultWidth = verticalSlider ? undefined : DEFAULT_WIDTH[node.type];
  const margin = { ...node.margin };
  // 親の gap との差を、前の余白で足し引きする
  if (node.gapBefore !== undefined) margin[horizontal ? "left" : "top"] += node.gapBefore - gap;
  const style: CSSProperties = { margin: edges(margin) };

  if (main.kind === "px") {
    if (horizontal) {
      Object.assign(style, rowWidth(main.value, 0));
    } else {
      style.flex = "0 0 auto";
      Object.assign(style, fixedHeight(main.value));
    }
  } else if (main.kind === "fr") {
    style.flex = `${main.value} 1 0px`;
    // 横は比率を優先して中身を折り返す。縦は中身の高さを下回らせない
    if (horizontal) style.minWidth = "0";
  } else if (horizontal) {
    // 本文を折り返せるように縮める
    if (defaultWidth === undefined) style.flex = "0 1 auto";
    else Object.assign(style, rowWidth(defaultWidth, 1));
  } else {
    style.flex = "0 0 auto";
  }

  if (cross.kind === "px") {
    if (horizontal) {
      Object.assign(style, fixedHeight(cross.value));
      // 最小値だけでは、並びの高さまで広がってしまう
      if (align === "stretch") style.alignSelf = "flex-start";
    } else {
      style.width = `${cross.value}px`;
    }
  } else if (cross.kind === "fr") {
    style.alignSelf = "stretch";
  } else if ((node.type === "button" || node.type === "badge") && align === "stretch") {
    // 広げる指定がない限り、文字の大きさに合わせる
    style.alignSelf = "flex-start";
  } else if (node.type === "box" && node.open === false && horizontal && align === "stretch") {
    // 閉じた box は、並びの高さまで広げない
    style.alignSelf = "flex-start";
  } else if (verticalSlider && !horizontal && align === "stretch") {
    // 縦置きの slider は、横には広げない
    style.alignSelf = "flex-start";
  } else if (!horizontal && align !== "stretch" && defaultWidth !== undefined) {
    style.width = `${defaultWidth}px`;
  }

  if (node.type === "spacer" && main.kind === "auto" && cross.kind === "auto") {
    style.flex = "1 1 0px";
  }
  if (node.type === "divider") {
    if (main.kind === "auto") style.flex = "0 0 1px";
    if (cross.kind === "auto") style.alignSelf = "stretch";
  }
  return style;
}

/** 画面を超える分は縮め、1つの dialog を大きさの違う画面で使い回せるようにする */
function dialogWidth(size: Size, auto: number): string {
  if (size.kind === "fr") return "100%";
  return `min(${size.kind === "px" ? size.value : auto}px, 100%)`;
}

function dialogHeight(size: Size): CSSProperties {
  if (size.kind === "px") return fixedHeight(size.value);
  return { height: size.kind === "fr" ? "100%" : "auto" };
}

/** 画面の枠が、上とそれ以外の辺に足す大きさ（px）。枠線を含む */
export function frameInsets({ frame }: Screen): { top: number; side: number } {
  if (!frame) return { top: 0, side: 0 };
  return { top: frame.type === "window" ? 32 : 80, side: 1 };
}

/** 重ねる dialog の場所とサイズ */
export function dialogStyle({ position, width, height }: Dialog): CSSProperties {
  if (position === "left" || position === "right") {
    return {
      alignSelf: "stretch",
      justifySelf: position === "left" ? "start" : "end",
      width: dialogWidth(width, 320),
    };
  }
  const edge = position !== "center";
  return {
    ...(edge && { alignSelf: position === "top" ? "start" : "end" }),
    width: edge ? "100%" : dialogWidth(width, 480),
    ...dialogHeight(height),
  };
}
