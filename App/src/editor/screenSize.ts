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
  } | null;
}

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
      exceeded: { height: base, isLimit },
    };
  }
  if (height !== null) return { text: `${width} × ${height}`, detail: "", exceeded: null };
  return { text: `${width} × ${Math.round(actual)}`, detail: "（高さ自動）", exceeded: null };
}
