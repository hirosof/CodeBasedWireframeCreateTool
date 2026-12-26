import { describe, expect, it } from "vitest";
import { decodeText, encodeText, suggestFileName } from "./textFile";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("文字コードと改行", () => {
  it.each(["", "a\nあ\n", "a\r\nあ\r\n", "\uFEFFa\r\n", "\uFEFFa\n", "改行なし"])(
    "読んで書くと元に戻る: %j",
    (raw) => {
      const { text, format } = decodeText(bytes(raw))!;
      expect(text).not.toContain("\r");
      expect(text.startsWith("\uFEFF")).toBe(false);
      expect(encodeText(text, format)).toEqual(bytes(raw));
    },
  );

  it("改行が混ざっていれば多いほうに揃える", () => {
    expect(decodeText(bytes("a\r\nb\r\nc\nd"))!.format.eol).toBe("\r\n");
    expect(decodeText(bytes("a\r\nb\nc\nd"))!.format.eol).toBe("\n");
  });

  it("UTF-8 以外は読まない", () => {
    expect(decodeText(new Uint8Array([0x82, 0xa0]))).toBeNull(); // Shift_JIS の「あ」
    expect(decodeText(new Uint8Array([0x3c, 0x00, 0x73, 0x00]))).toBeNull(); // UTF-16LE
  });
});

it.each([
  ["ユーザー一覧", "ユーザー一覧.wfdata"],
  ['a/b:c*"<>|?', "a_b_c______.wfdata"],
  ["", "無題.wfdata"],
  [" . ", "無題.wfdata"],
  ["末尾. ", "末尾.wfdata"],
  ["con", "_con.wfdata"],
  ["contact", "contact.wfdata"],
])("画面名 %j のファイル名", (name, expected) => {
  expect(suggestFileName(name, "wfdata")).toBe(expected);
  expect(suggestFileName(name, "wfproj")).toBe(expected.replace("wfdata", "wfproj"));
});
