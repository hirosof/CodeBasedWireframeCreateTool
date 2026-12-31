import type { DrawnPart } from "../renderer/parts";

/** 端数は、等分した列の合計が合わないように見えないよう、小数第1位まで出す */
const round = (value: number) => Math.round(value * 10) / 10;

const nameOf = (part: DrawnPart) => {
  if (!("type" in part)) return "dialog";
  return part.component === undefined ? part.type : `use「${part.component}」`;
};

/**
 * 部品を調べるときに出す文。width と height は、描かれた大きさ（px）。
 * count は、コードの同じ場所から描いた部品の数。
 */
export function describePart(part: DrawnPart, width: number, height: number, count = 1): string {
  const actual = { width: round(width), height: round(height) };
  const notes: string[] = [];
  // 画面の幅まで縮むのは dialog だけ
  const shrunk = !("type" in part) && part.width.kind === "px" && part.width.value > actual.width + 0.5;
  if (shrunk && part.width.kind === "px") notes.push(`幅の指定 ${part.width.value}`);
  if (part.height.kind === "px" && actual.height > part.height.value + 0.5) {
    const { value } = part.height;
    notes.push(`${shrunk ? "高さの指定" : "指定"} ${value}`, `+${round(actual.height - value)}`);
  }
  if (count > 1) notes.push(`${count}個の1つ目`);
  const detail = notes.length > 0 ? `（${notes.join("、")}）` : "";
  return `${nameOf(part)} ${actual.width} × ${actual.height}${detail}`;
}
