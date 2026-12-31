import type { Screen } from "../core/model";

export interface ScreenSize {
  text: string;
  /** 高さの補足。なければ空文字 */
  detail: string;
  /** 超えて伸びた高さの目印。伸びていなければ null */
  exceeded: {
    /** 目印の位置（px） */
    height: number;
    /** 基準の高さではなく、maxHeight で決めた上限か */
    isLimit: boolean;
    /** 超えた分（px） */
    extra: number;
  } | null;
}

/** 高さを超えた理由。破線は、部品のものと区別できるように書く */
export const explainExceeded = ({ height, isLimit, extra }: NonNullable<ScreenSize["exceeded"]>): string[] => [
  `${isLimit ? "高さの上限" : "指定した高さ"}：${height}`,
  `実際の高さ：${height + extra}（${extra} 超えています）`,
  `画面の端から端まで通る、太い破線が${height}の位置です。`,
];

/** プレビューに出す画面の大きさ。actual は描画された高さ（px） */
export function describeScreenSize(
  { width, height, maxHeight }: Pick<Screen, "width" | "height" | "maxHeight">,
  actual: number,
): ScreenSize {
  const base = height ?? maxHeight;
  const extra = base === null ? 0 : Math.round(actual - base);
  if (base !== null && extra > 0) {
    const isLimit = height === null;
    return {
      text: `${width} × ${base + extra}`,
      detail: `（${isLimit ? "上限" : "指定"} ${base}、+${extra}）`,
      exceeded: { height: base, isLimit, extra },
    };
  }
  if (height !== null) return { text: `${width} × ${height}`, detail: "", exceeded: null };
  return { text: `${width} × ${Math.round(actual)}`, detail: "（高さ自動）", exceeded: null };
}

/** 大きさの補足に、縮めて表示している割合を足す */
export function addScale(detail: string, scale: number) {
  if (scale >= 1) return detail;
  const percent = `${Math.round(scale * 100)}%`;
  return detail ? detail.replace(/）$/, `、${percent}）`) : `（${percent}）`;
}
