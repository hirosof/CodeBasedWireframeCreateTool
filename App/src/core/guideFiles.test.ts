/// <reference types="vite/client" />
import { expect, it } from "vitest";
import { createGuideFile } from "./guideFiles";
import { guideFileName } from "./guideName";

const saved = import.meta.glob(["../../../skills/**/*.md", "../../public/ai-guide.md"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const toLf = (text: string) => text.replace(/\r\n/g, "\n");
const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

/** 圧縮していない ZIP の、ファイル名と中身 */
function readZip(zip: Uint8Array<ArrayBuffer>): Record<string, string> {
  const view = new DataView(zip.buffer);
  const files: Record<string, string> = {};
  let at = 0;
  while (view.getUint32(at, true) === 0x04034b50) {
    const [size, nameLength, extraLength] = [view.getUint32(at + 18, true), view.getUint16(at + 26, true), view.getUint16(at + 28, true)];
    const body = at + 30 + nameLength + extraLength;
    files[decode(zip.subarray(at + 30, at + 30 + nameLength))] = decode(zip.subarray(body, body + size));
    at = body + size;
  }
  return files;
}

it("スキルの中身が、配布するものと同じ", () => {
  const skill = Object.entries(saved)
    .filter(([path]) => path.includes("/skills/"))
    .map(([path, text]) => [path.replace(/^.*\/skills\//, ""), toLf(text)]);
  expect(skill.length).toBeGreaterThan(1);
  expect(readZip(createGuideFile("skill"))).toEqual(Object.fromEntries(skill));
});

it("ガイドの中身が、配布するものと同じ", () => {
  expect(decode(createGuideFile("guide"))).toBe(toLf(saved["../../public/ai-guide.md"]));
});

it("名前に、アプリのバージョンを入れる", () => {
  expect(guideFileName("skill")).toBe(`CodeBasedWireframeCreateTool_${__APP_VERSION__}_ai-skill.zip`);
  expect(guideFileName("guide")).toBe(`CodeBasedWireframeCreateTool_${__APP_VERSION__}_ai-guide.md`);
});
