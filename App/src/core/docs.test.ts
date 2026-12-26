/// <reference types="vite/client" />
import { expect, it } from "vitest";
import requirements from "../../../docs/requirements.md?raw";
import { parseScreen } from "./parse";

const examples = [...requirements.matchAll(/```xml\r?\n([\s\S]*?)```/g)]
  .map((match) => match[1])
  // 共通部品は未実装のため、プロジェクトの例は対象外
  .filter((xml) => !xml.startsWith("<project"));

it.each(examples)("要件定義書の記述例に指摘が出ない: %s", (xml) => {
  const source = xml.startsWith("<screen") ? xml : `<screen>${xml}</screen>`;
  expect(parseScreen(source).diagnostics).toEqual([]);
});
