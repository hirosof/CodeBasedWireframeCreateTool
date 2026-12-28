import { describe, expect, it } from "vitest";
import { readPasted } from "./pasted";

const SCREEN = '<screen name="a">\n    <text>1</text>\n</screen>';
const PROJECT = '<project><component name="c"><text>1</text></component><screen/><screen/></project>';
const F = "```";

describe("コードの部分を取り出す", () => {
  it.each([
    ["そのまま", SCREEN],
    ["前後の空行と CRLF", `\uFEFF\r\n\r\n${SCREEN.replaceAll("\n", "\r\n")}\r\n\r\n`],
    ["コードブロック", `作りました。\n\n${F}xml\n${SCREEN}\n${F}\n\n**仮に決めたこと**\n- <text> の文字`],
    ["~~~ のコードブロック", `~~~\n${SCREEN}\n~~~`],
    ["箇条書きの中", `1. コード\n   ${F}xml\n${SCREEN.replace(/^/gm, "   ")}\n   ${F}`],
    ["囲みの始まりだけ", `${F}xml\n${SCREEN}\n`],
    ["囲みの終わりだけ", `${SCREEN}\n${F}\n\n説明です。`],
    ["囲みのない説明文", `\`<screen>\` を使ったコードです。\n\n${SCREEN}\n\n最後の \`</screen>\` まで貼ってください。`],
    ["同じ行の説明文", `コード：${SCREEN} 以上です。`],
  ])("%s", (_, source) => {
    expect(readPasted(source)).toEqual({ kind: "screen", code: `${SCREEN}\n`, problem: null, mixed: false });
  });

  it("説明文に画面の要素名があっても、貼った部品の種類を見分ける", () => {
    const source = "`<screen>` と `</screen>` の間に貼ってください。\n\n<main>\n</main>";
    expect(readPasted(source)).toMatchObject({ kind: "other", name: "main" });
  });

  it("XML 宣言と、前後のコメントを残す", () => {
    const code = `<?xml version="1.0"?>\n<!-- 前 -->\n${SCREEN}\n<!-- 後 -->`;
    expect(readPasted(code)).toMatchObject({ kind: "screen", code: `${code}\n`, problem: null });
  });

  it("書きかけのコードは、途中で切らない", () => {
    const code = '<screen name="a">\n    <text>1</text>\n    <but';
    expect(readPasted(`説明\n${code}`)).toMatchObject({ kind: "screen", code: `${code}\n`, problem: { line: 1 } });
  });

  it("複数並んだ画面は、1つにせず XML の誤りとして残す", () => {
    const code = `${SCREEN}\n${SCREEN}`;
    expect(readPasted(code)).toMatchObject({ kind: "screen", code: `${code}\n`, problem: { message: expect.any(String) } });
    expect(readPasted(`${SCREEN}\n<component name="c"/>`)).toMatchObject({ kind: "screen", problem: { message: expect.any(String) } });
  });
});

describe("種類", () => {
  it("プロジェクトでは、画面と共通部品を数える", () => {
    expect(readPasted(PROJECT)).toMatchObject({ kind: "project", problem: null, entries: [{ kind: "component" }, { kind: "screen" }, { kind: "screen" }] });
    expect(readPasted("<project/>")).toMatchObject({ problem: null, entries: [] });
    expect(readPasted("<project><screen></project>")).toMatchObject({ kind: "project", problem: { line: 1 } });
    expect(readPasted("<project><text/></project>")).toMatchObject({ kind: "project", problem: { line: 1 } });
  });

  it.each([
    ["", { kind: "empty" }],
    [" \n ", { kind: "empty" }],
    ["こんにちは", { kind: "none" }],
    [`${F}\n${F}`, { kind: "none" }],
    [`${F}xml\n${SCREEN}\n${F}\n${F}xml\n${SCREEN}\n${F}`, { kind: "blocks" }],
    ['<component name="a"/>', { kind: "component", problem: null }],
    ['<component name="a"/>\n<!-- b -->\n<component name="b"/>', { kind: "component", problem: null, mixed: false, entries: [{}, {}] }],
    ['<component name="a"/>\n<screen/>', { kind: "component", mixed: true }],
    ['<component name="a"/>\n\n<component name="b">\n<row></component>', { kind: "component", problem: { line: 4 } }],
    ['<component name="a"/>\n<main/>', { kind: "component", problem: { line: 2 } }],
    ["<main><text>a</text></main>", { kind: "other", name: "main", known: true }],
    ["<!DOCTYPE html>\n<html></html>", { kind: "other", name: "html", known: false }],
  ])("%j", (source, expected) => {
    expect(readPasted(source)).toMatchObject(expected);
  });
});
