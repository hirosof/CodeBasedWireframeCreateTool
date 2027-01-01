import { expect, it } from "vitest";
import { parseScreen } from "../core/parse";
import { describePart } from "./partSize";

const screenOf = (xml: string) => parseScreen(`<screen version="1">${xml}</screen>`).screen!;
const part = (xml: string) => screenOf(xml).children[0];
const dialog = (attrs: string) => screenOf(`<dialog ${attrs} />`).dialogs[0];

it("大きさは、小数第1位まで出す", () => {
  expect(describePart(part("<box />"), 640, 200)).toBe("box 640 × 200");
  expect(describePart(part("<box />"), 213.333, 40.04)).toBe("box 213.3 × 40");
});

it("指定した高さを超えた分を添える", () => {
  const box = part('<box height="200" />');
  expect(describePart(box, 640, 200.3)).toBe("box 640 × 200.3");
  expect(describePart(box, 640, 232)).toBe("box 640 × 232（指定 200、+32）");
  expect(describePart(box, 640, 232.5)).toBe("box 640 × 232.5（指定 200、+32.5）");
});

it("縮んだ dialog は、指定した幅を添える", () => {
  expect(describePart(dialog('width="480"'), 390, 148)).toBe("dialog 390 × 148（幅の指定 480）");
  expect(describePart(dialog('width="480" height="200"'), 390, 232)).toBe("dialog 390 × 232（幅の指定 480、高さの指定 200、+32）");
  expect(describePart(dialog('height="200"'), 390, 232)).toBe("dialog 390 × 232（指定 200、+32）");
});

it("カレンダーの日は、中身が超えたときだけ cellHeight を添える", () => {
  const span = { from: 0, to: 0 };
  expect(describePart({ type: "day", passing: false, span, cellHeight: 80 }, 182.86, 132, 1, 132)).toBe("day 182.9 × 132（cellHeight 80、+52）");
  expect(describePart({ type: "day", passing: false, span, cellHeight: 80 }, 182.86, 132, 1, 80)).toBe("day 182.9 × 132");
  expect(describePart({ type: "day", passing: false, span, cellHeight: null }, 40, 30, 1, 30)).toBe("day 40 × 30");
});

it("時間割の予定は、文字が切れたときだけ足りない分を添える", () => {
  const event = { type: "event", span: { from: 0, to: 0 }, minutes: 30 } as const;
  expect(describePart(event, 200, 21)).toBe("event 200 × 21");
  expect(describePart(event, 200, 47, 1, 68)).toBe("event 200 × 47（文字の高さ 68、+21、hourHeight 142 で収まる）");
});

it("共通部品は名前を、くり返しは個数を添える", () => {
  expect(describePart({ ...part("<column />"), component: "カード" }, 200, 120)).toBe("use「カード」 200 × 120");
  expect(describePart(part('<box height="20" />'), 191, 40, 13)).toBe("box 191 × 40（指定 20、+20、13個の1つ目）");
});
