/** 左右それぞれの最小の幅（px） */
export const MIN_PANE = 320;
export const EVEN = 0.5;

/** 左側の割合を、左右とも最小の幅を下回らない範囲に収める。両方は収まらない幅なら半分ずつにする */
export function clampRatio(ratio: number, width: number): number {
  if (!Number.isFinite(ratio)) return EVEN;
  const min = width > 0 ? Math.min(MIN_PANE / width, EVEN) : 0;
  return Math.min(Math.max(ratio, min), 1 - min);
}
