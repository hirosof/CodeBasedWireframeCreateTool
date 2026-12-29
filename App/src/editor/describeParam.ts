import type { Param } from "../core/template";

/** 補完に添える、param の説明。長い既定の値は途中までにする */
export function describeParam({ initial, description }: Param): string {
  const value = initial?.replace(/\s+/g, " ").trim() ?? "";
  const short = value.length > 20 ? `${value.slice(0, 20)}…` : value;
  const usage = initial === null ? "必須" : `既定：${short || "空"}`;
  return description ? `${description}（${usage}）` : usage;
}
