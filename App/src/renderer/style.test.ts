import { describe, expect, it } from "vitest";
import { parseScreen } from "../core/parse";
import { dialogStyle, sizeStyle } from "./style";

const screenOf = (xml: string) => parseScreen(`<screen version="1">${xml}</screen>`).screen!;
const boxOf = (attrs: string) => screenOf(`<box ${attrs} />`).children[0];

describe("数値で指定した高さは、中身に合わせて伸ばせる", () => {
  it("縦並びの中", () => {
    const style = sizeStyle(boxOf('height="200"'), { direction: "column", align: "stretch" });
    expect(style).toMatchObject({ flex: "0 0 auto", minHeight: "200px" });
    expect(style.height).toBeUndefined();
  });

  it("横並びの中では、並びの高さまで広げない", () => {
    const style = sizeStyle(boxOf('height="50"'), { direction: "row", align: "stretch" });
    expect(style).toMatchObject({ minHeight: "50px", alignSelf: "flex-start" });
    expect(style.height).toBeUndefined();
  });

  it("横並びの align は変えない", () => {
    const style = sizeStyle(boxOf('height="50"'), { direction: "row", align: "center" });
    expect(style.alignSelf).toBeUndefined();
  });

  it("dialog", () => {
    const style = dialogStyle(screenOf('<dialog height="100" />').dialogs[0]);
    expect(style.minHeight).toBe("100px");
    expect(style.height).toBeUndefined();
  });
});

it("端に置く dialog は、その辺の長さいっぱいに広げる", () => {
  const style = (attrs: string) => dialogStyle(screenOf(`<dialog ${attrs} />`).dialogs[0]);
  expect(style("")).toEqual({ width: "min(480px, 100%)", height: "auto" });
  expect(style('position="left"')).toEqual({ alignSelf: "stretch", justifySelf: "start", width: "min(320px, 100%)" });
  expect(style('position="right" width="200"')).toMatchObject({ justifySelf: "end", width: "min(200px, 100%)" });
  expect(style('position="top"')).toEqual({ alignSelf: "start", width: "100%", height: "auto" });
  expect(style('position="bottom" height="90"')).toMatchObject({ alignSelf: "end", width: "100%", minHeight: "90px" });
});

it("for の gap は、親の gap との差を、前の余白で足し引きする", () => {
  const second = (attrs: string) => screenOf(`<for count="2" gap="8"><text ${attrs}>a</text></for>`).children[1];
  const margin = (attrs: string, direction: "row" | "column", gap: number) =>
    sizeStyle(second(attrs), { direction, align: "stretch", gap }).margin;
  expect(margin("", "column", 24)).toBe("-16px 0px 0px 0px");
  expect(margin("", "row", 0)).toBe("0px 0px 0px 8px");
  expect(margin('margin="4"', "row", 16)).toBe("4px 4px 4px -4px");
});

it("閉じた box は、横並びの高さまで広げない", () => {
  const inRow = (attrs: string) => sizeStyle(boxOf(attrs), { direction: "row", align: "stretch" }).alignSelf;
  expect(inRow('title="a" open="false"')).toBe("flex-start");
  expect(inRow('title="a" open="true"')).toBeUndefined();
});

it("badge は、広げる指定がなければ文字の大きさに合わせる", () => {
  const badge = (attrs: string) => screenOf(`<badge ${attrs}>a</badge>`).children[0];
  for (const direction of ["row", "column"] as const) {
    expect(sizeStyle(badge(""), { direction, align: "stretch" }).alignSelf).toBe("flex-start");
  }
  expect(sizeStyle(badge('width="fill"'), { direction: "column", align: "stretch" }).alignSelf).toBe("stretch");
});

it.each(["slider", "progress"])("%s は、横いっぱいに広がらない場所では入力欄と同じ幅にする", (name) => {
  const [node, input] = screenOf(`<${name} /><input />`).children;
  for (const placement of [
    { direction: "row", align: "stretch" },
    { direction: "column", align: "start" },
    { direction: "column", align: "stretch" },
  ] as const) {
    expect(sizeStyle(node, placement)).toEqual(sizeStyle(input, placement));
  }
});

it("縦置きの slider は、横に広げず、横並びの中では並びの高さに揃える", () => {
  const slider = screenOf('<slider direction="column" />').children[0];
  const inColumn = sizeStyle(slider, { direction: "column", align: "stretch" });
  expect(inColumn).toMatchObject({ alignSelf: "flex-start" });
  expect(inColumn.width).toBeUndefined();
  expect(sizeStyle(slider, { direction: "column", align: "center" }).width).toBeUndefined();
  const inRow = sizeStyle(slider, { direction: "row", align: "stretch" });
  expect(inRow.flex).toBe("0 1 auto");
  expect(inRow.alignSelf).toBeUndefined();
});

it("幅を省略した入力欄は、横並びの中では標準の幅にし、足りなければ縮める", () => {
  const input = screenOf("<input />").children[0];
  expect(sizeStyle(input, { direction: "row", align: "stretch" })).toMatchObject({
    flex: "0 1 auto",
    width: "200px",
    minWidth: "0",
  });
});

it("数値で指定した幅は固定する", () => {
  const node = boxOf('width="80"');
  // 横並びでも width で決める。flex-basis では、並びを入れ子にしたとき Safari で崩れる
  expect(sizeStyle(node, { direction: "row", align: "stretch" })).toMatchObject({
    flex: "0 0 auto",
    width: "80px",
    minWidth: "0",
  });
  expect(sizeStyle(node, { direction: "column", align: "stretch" }).width).toBe("80px");
});
