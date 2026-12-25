import type {
  Align,
  Diagnostic,
  Justify,
  Layout,
  ParseResult,
  Screen,
  Size,
  Span,
  WfNode,
} from "./model";
import { DEVICES, PART_SPECS, PLANNED_ELEMENTS, SCREEN_SPEC } from "./spec";
import type { AttrSpec, ElementSpec } from "./spec";
import { parseXml } from "./xml";
import type { XmlElement } from "./xml";

const NUMBER = /^\d+(?:\.\d+)?$/;

function parseSize(value: string): Size | null {
  if (value === "auto") return { kind: "auto" };
  if (value === "fill") return { kind: "fr", value: 1 };
  if (NUMBER.test(value)) return { kind: "px", value: Number(value) };
  const ratio = /^(\d+(?:\.\d+)?)fr$/.exec(value);
  return ratio && Number(ratio[1]) > 0 ? { kind: "fr", value: Number(ratio[1]) } : null;
}

function describeProblem(spec: AttrSpec, value: string): string | null {
  switch (spec.kind) {
    case "string":
      return null;
    case "number":
      return NUMBER.test(value) ? null : "0以上の数値で指定してください";
    case "size":
      return parseSize(value) ? null : "数値、auto、fill、2fr のような比率のいずれかで指定してください";
    case "enum":
      return spec.values.includes(value) ? null : `使える値は ${spec.values.join("、")} です`;
  }
}

function isPart(name: string): name is WfNode["type"] {
  return Object.hasOwn(PART_SPECS, name);
}

/** 1画面の XML を画面データに変換する */
export function parseScreen(source: string): ParseResult {
  const { root, errors } = parseXml(source);
  if (!root) return { screen: null, diagnostics: errors };
  if (root.name !== "screen") {
    const message = `最上位の要素は <screen> にしてください（現在は <${root.name}>）`;
    return {
      screen: null,
      diagnostics: [{ ...root.nameSpan, severity: "error", message }],
    };
  }

  const diagnostics: Diagnostic[] = [];
  const warn = (span: Span, message: string) => {
    diagnostics.push({ from: span.from, to: span.to, severity: "warning", message });
  };

  /** 正しい属性だけを取り出す。誤りは警告し、省略と同じ扱いにする */
  function readAttrs(element: XmlElement, spec: ElementSpec): Map<string, string> {
    const values = new Map<string, string>();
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

  function readLayout(attrs: Map<string, string>): Layout {
    return {
      gap: Number(attrs.get("gap") ?? 0),
      padding: Number(attrs.get("padding") ?? 0),
      align: (attrs.get("align") ?? "stretch") as Align,
      justify: (attrs.get("justify") ?? "start") as Justify,
    };
  }

  function readChildren(element: XmlElement): WfNode[] {
    const nodes: WfNode[] = [];
    for (const child of element.children) {
      if (child.kind === "text") {
        if (child.text.trim() !== "") {
          warn(child.span, `<${element.name}> に直接書いた文字は表示されません。<text> で囲んでください`);
        }
      } else if (isPart(child.name)) {
        nodes.push(readPart(child, child.name));
      } else if (PLANNED_ELEMENTS.has(child.name)) {
        warn(child.nameSpan, `<${child.name}> はまだ表示できません`);
      } else if (child.name === "screen") {
        warn(child.nameSpan, "<screen> は最上位にだけ書けます");
      } else {
        warn(child.nameSpan, `<${child.name}> という要素はありません`);
      }
    }
    return nodes;
  }

  function readText(element: XmlElement): string {
    let text = "";
    for (const child of element.children) {
      if (child.kind === "text") text += child.text;
      else warn(child.nameSpan, `<${element.name}> の中に要素は書けません`);
    }
    return text.replace(/[ \t\r\n]+/g, " ").trim();
  }

  function readPart(element: XmlElement, type: WfNode["type"]): WfNode {
    const attrs = readAttrs(element, PART_SPECS[type]);
    const base = {
      span: element.span,
      width: parseSize(attrs.get("width") ?? "auto")!,
      height: parseSize(attrs.get("height") ?? "auto")!,
    };
    switch (type) {
      case "row":
      case "column":
        return { ...base, type, ...readLayout(attrs), children: readChildren(element) };
      case "box":
        return {
          ...base,
          type,
          title: attrs.get("title"),
          ...readLayout(attrs),
          children: readChildren(element),
        };
      case "heading":
        return {
          ...base,
          type,
          level: Number(attrs.get("level") ?? 1) as 1 | 2 | 3,
          text: readText(element),
        };
      case "text":
      case "link":
        return { ...base, type, text: readText(element) };
      case "spacer":
      case "divider":
        if (element.children.some((c) => c.kind === "element" || c.text.trim() !== "")) {
          warn(element.nameSpan, `<${type}> の中には何も書けません`);
        }
        return { ...base, type };
    }
  }

  const attrs = readAttrs(root, SCREEN_SPEC);
  const device = DEVICES[(attrs.get("device") ?? "desktop") as keyof typeof DEVICES];
  const screen: Screen = {
    span: root.span,
    name: attrs.get("name") ?? "",
    width: Number(attrs.get("width") ?? device.width),
    height: Number(attrs.get("height") ?? device.height),
    ...readLayout(attrs),
    children: readChildren(root),
  };
  diagnostics.sort((a, b) => a.from - b.from);
  return { screen, diagnostics };
}
