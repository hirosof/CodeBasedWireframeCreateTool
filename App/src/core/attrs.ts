import type { Edges, Size, Span } from "./model";
import { parseDate, parseMonth, parseTime } from "./schedule";
import type { AttrSpec, ElementSpec } from "./spec";
import type { XmlElement } from "./xml";

export type Warn = (span: Span, message: string) => void;

/** 正しい値だけを集めた属性 */
export type Attrs = Map<string, string>;

const NUMBER = /^\d+(?:\.\d+)?$/;
const SIGNED_NUMBER = /^-?\d+(?:\.\d+)?$/;
export const AUTO: Size = { kind: "auto" };
export const NO_EDGES: Edges = { top: 0, right: 0, bottom: 0, left: 0 };

export function parseSize(value: string): Size | null {
  if (value === "auto") return AUTO;
  if (value === "fill") return { kind: "fr", value: 1 };
  if (NUMBER.test(value)) return { kind: "px", value: Number(value) };
  const ratio = /^(\d+(?:\.\d+)?)fr$/.exec(value);
  return ratio && Number(ratio[1]) > 0 ? { kind: "fr", value: Number(ratio[1]) } : null;
}

/** CSS と同じ順（上、右、下、左）で読む */
export function parseEdges(value: string): Edges | null {
  const parts = value.trim().split(/\s+/);
  if (![1, 2, 4].includes(parts.length) || !parts.every((part) => NUMBER.test(part))) return null;
  const [top, right = top, bottom = top, left = right] = parts.map(Number);
  return { top, right, bottom, left };
}

function describeProblem(spec: AttrSpec, value: string): string | null {
  switch (spec.kind) {
    case "string":
      return null;
    case "number":
      return NUMBER.test(value) ? null : "0以上の数値で指定してください";
    case "amount":
      return NUMBER.test(value) ? null : "0以上の数値で指定してください";
    case "signed":
      return SIGNED_NUMBER.test(value) ? null : "数値で指定してください";
    case "screenHeight":
      return value === "auto" || NUMBER.test(value) ? null : "0以上の数値か auto で指定してください";
    case "integer": {
      const { min, max = Infinity } = spec;
      if (/^\d+$/.test(value) && Number(value) >= min && Number(value) <= max) return null;
      return `${min}${max === Infinity ? "以上" : `〜${max}`}の整数で指定してください`;
    }
    case "size":
      return parseSize(value) ? null : "数値、auto、fill、2fr のような比率のいずれかで指定してください";
    case "edges":
      return parseEdges(value) ? null : "0以上の数値を、空白区切りで1つ、2つ、4つのいずれかで指定してください";
    case "month":
      return parseMonth(value) ? null : "「2027-04」のように、年と月を書いてください";
    case "fullDate":
      return parseDate(value) ? null : "「2027-04-12」のように、年、月、日を書いてください";
    case "date":
      return /^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 31 ? null : "1〜31の日を、数字だけで書いてください";
    case "time":
      return parseTime(value) === null ? "「9:00」のように、0:00〜24:00の時刻を書いてください" : null;
    case "duration":
      return parseTime(value) ? null : "「1:30」のように、0:01〜24:00の長さを「時間:分」で書いてください";
    case "cellHeight":
      return value === "fill" || NUMBER.test(value) ? null : "0以上の数値か fill で指定してください";
    case "hourHeight":
      return value === "auto" || (/^\d+$/.test(value) && Number(value) >= 1) ? null : "1以上の整数か auto で指定してください";
    case "enum":
      return spec.values.includes(value) ? null : `使える値は ${spec.values.join("、")} です`;
  }
}

/** 正しい属性だけを取り出す。誤りは警告し、省略と同じ扱いにする */
export function checkAttrs(element: XmlElement, spec: ElementSpec, warn: Warn): Attrs {
  const values: Attrs = new Map();
  for (const attr of element.attrs) {
    if (!Object.hasOwn(spec.attrs, attr.name)) {
      warn(attr.span, `<${element.name}> に「${attr.name}」という属性はありません`);
      continue;
    }
    const problem = describeProblem(spec.attrs[attr.name], attr.value);
    if (problem) {
      warn(attr.span, `「${attr.name}」に「${attr.value}」は指定できません。${problem}`);
    } else {
      values.set(attr.name, attr.value);
    }
  }
  return values;
}
