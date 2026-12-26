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

it("数値で指定した幅は固定する", () => {
  const node = boxOf('width="80"');
  expect(sizeStyle(node, { direction: "row", align: "stretch" }).flex).toBe("0 0 80px");
  expect(sizeStyle(node, { direction: "column", align: "stretch" }).width).toBe("80px");
});
