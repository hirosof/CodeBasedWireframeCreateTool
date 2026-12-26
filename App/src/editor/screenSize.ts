import type { Screen } from "../core/model";

export interface ScreenSize {
  text: string;
  /** 本来の高さを超えて伸びているか */
  extended: boolean;
}

/** プレビューに出す画面の大きさ。actual は描画された高さ（px） */
export function describeScreenSize(
  { width, height }: Pick<Screen, "width" | "height">,
  actual: number,
): ScreenSize {
  if (height === null) {
    return { text: `${width} × ${Math.round(actual)}（高さ自動）`, extended: false };
  }
  const extra = Math.round(actual - height);
  if (extra <= 0) return { text: `${width} × ${height}`, extended: false };
  return { text: `${width} × ${height + extra}（指定 ${height}、+${extra}）`, extended: true };
}
