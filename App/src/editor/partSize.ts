import { fitHourHeight } from "../renderer/guides";
import type { DrawnPart } from "../renderer/parts";

/** 端数は、等分した列の合計が合わないように見えないよう、小数第1位まで出す */
const round = (value: number) => Math.round(value * 10) / 10;

const nameOf = (part: DrawnPart) => {
  if (!("type" in part)) return "dialog";
  return "component" in part && part.component !== undefined ? `use「${part.component}」` : "slot" in part && part.slot !== undefined ? "slot" : part.type;
};

/**
 * 部品を調べるときに出す文。width と height は、描かれた大きさ（px）。
 * count は、コードの同じ場所から描いた部品の数。
 * measured は、別に測った値。カレンダーの日と文字が切れた予定では、中身に必要な高さ、時間割では1時間の高さ。
 */
export function describePart(part: DrawnPart, width: number, height: number, count = 1, measured = 0): string {
  const actual = { width: round(width), height: round(height) };
  const notes: string[] = [];
  // 画面の幅まで縮むのは dialog だけ
  const shrunk = !("type" in part) && part.width.kind === "px" && part.width.value > actual.width + 0.5;
  if (shrunk && part.width.kind === "px") notes.push(`幅の指定 ${part.width.value}`);
  if ("type" in part && part.type === "day") {
    // 同じ週のほかの日に合わせて伸びただけなら、添えない
    const { cellHeight } = part;
    if (cellHeight !== null && measured > cellHeight + 0.5) {
      notes.push(`cellHeight ${cellHeight}`, `+${round(actual.height - cellHeight)}`);
    }
  } else if ("type" in part && part.type === "event") {
    if (measured > 0) notes.push(`文字の高さ ${round(measured)}`, `+${round(measured - height)}`, `hourHeight ${fitHourHeight(measured, part.minutes)} で収まる`);
  } else if (part.height.kind === "px" && actual.height > part.height.value + 0.5) {
    const { value } = part.height;
    notes.push(`${shrunk ? "高さの指定" : "指定"} ${value}`, `+${round(actual.height - value)}`);
  }
  if ("type" in part && part.type === "timetable" && part.hourHeight === "auto") notes.push(`hourHeight ${round(measured)}`);
  if (count > 1) notes.push(`${count}個の1つ目`);
  const detail = notes.length > 0 ? `（${notes.join("、")}）` : "";
  return `${nameOf(part)} ${actual.width} × ${actual.height}${detail}`;
}
