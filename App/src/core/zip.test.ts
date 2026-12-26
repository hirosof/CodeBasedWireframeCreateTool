import { expect, it } from "vitest";
import { createZip } from "./zip";

it("決められた並びで、ファイル名と内容を書く", () => {
  const files = [
    // CRC-32 の検算によく使われる値
    { name: "一覧.png", bytes: new TextEncoder().encode("123456789"), crc: 0xcbf43926 },
    { name: "空.png", bytes: new Uint8Array(), crc: 0 },
  ];
  const zip = createZip(files, new Date(2026, 11, 27, 13, 45, 30));
  const view = new DataView(zip.buffer);
  const text = (from: number, length: number) => new TextDecoder().decode(zip.subarray(from, from + length));

  const end = zip.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  expect(view.getUint16(end + 10, true)).toBe(2);
  let entry = view.getUint32(end + 16, true);
  for (const { name, bytes, crc } of files) {
    expect(view.getUint32(entry, true)).toBe(0x02014b50);
    expect(view.getUint16(entry + 8, true)).toBe(0x0800);
    expect(view.getUint16(entry + 12, true)).toBe((13 << 11) | (45 << 5) | 15);
    expect(view.getUint16(entry + 14, true)).toBe((46 << 9) | (12 << 5) | 27);
    expect(view.getUint32(entry + 16, true)).toBe(crc);
    const nameLength = view.getUint16(entry + 28, true);
    expect(text(entry + 46, nameLength)).toBe(name);

    const local = view.getUint32(entry + 42, true);
    expect(view.getUint32(local, true)).toBe(0x04034b50);
    expect(view.getUint32(local + 18, true)).toBe(bytes.length);
    expect(text(local + 30, nameLength)).toBe(name);
    expect(zip.subarray(local + 30 + nameLength, local + 30 + nameLength + bytes.length)).toEqual(bytes);
    entry += 46 + nameLength;
  }
  expect(entry).toBe(end);
});
