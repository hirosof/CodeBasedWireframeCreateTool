import type { SyntaxNode } from "@lezer/common";
import { parser } from "@lezer/xml";
import type { Diagnostic, Span } from "./model";

export interface XmlAttr {
  name: string;
  value: string;
  span: Span;
  valueSpan: Span;
  /** 入れる値が決まっていない {名前} を含むか。template.ts で付ける */
  undecided?: boolean;
}

export interface XmlText {
  kind: "text";
  text: string;
  span: Span;
}

export interface XmlElement {
  kind: "element";
  name: string;
  /** 開始タグの要素名の位置 */
  nameSpan: Span;
  span: Span;
  attrs: XmlAttr[];
  children: (XmlElement | XmlText)[];
}

const NAMED_ENTITIES: Record<string, string> = {
  lt: "<",
  gt: ">",
  amp: "&",
  quot: '"',
  apos: "'",
};

function decodeEntity(raw: string): string | null {
  const body = raw.slice(1, -1);
  if (Object.hasOwn(NAMED_ENTITIES, body)) return NAMED_ENTITIES[body];
  const match = /^#(?:x([0-9a-f]+)|([0-9]+))$/i.exec(body);
  if (!match) return null;
  const code = match[1] ? parseInt(match[1], 16) : parseInt(match[2], 10);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : null;
}

/** 最初の要素の名前。XML に誤りがあっても読む。要素がなければ null */
export function firstElementName(source: string): string | null {
  const element = parser.parse(source).topNode.getChild("Element");
  const tag = element?.getChild("OpenTag") ?? element?.getChild("SelfClosingTag") ?? element;
  const name = tag?.getChild("TagName");
  return name ? source.slice(name.from, name.to) : null;
}

/** 最上位に並んでいる要素の数。XML に誤りがあっても数える */
export const countRoots = (source: string): number => parser.parse(source).topNode.getChildren("Element").length;

const spanOf = (node: Span): Span => ({ from: node.from, to: node.to });

/**
 * XML を要素の木に変換する。誤りが1つでもあれば root は null になる。
 * expected は、何も書かれていないときの説明に使う最上位の要素名。
 * several なら、最上位に要素を並べて書いても誤りにしない。
 */
export function parseXml(source: string, expected = "screen", several = false): {
  root: XmlElement | null;
  errors: Diagnostic[];
} {
  const errors: Diagnostic[] = [];
  const slice = (span: Span) => source.slice(span.from, span.to);
  const error = (span: Span, message: string) => {
    errors.push({ ...spanOf(span), severity: "error", message });
  };

  /**
   * `&lt;` などを文字に戻す。単独の `&` は誤りとして記録する。
   * 属性値では、XML の決まりに合わせて、直接書いた改行とタブを空白にする。`&#10;` は改行として残る。
   * `&#10;` の後で直接改行したときの空白は、行頭の字下げと区別できるよう、ここで除く。
   */
  function decode(span: Span, inAttr = false): string {
    const pattern = inAttr
      ? /&#(?:10|x0*[aA]);[ \t]*[\r\n][ \t\r\n]*|&(?:[^\s&;<]*;)?|\r\n?|[\n\t]/g
      : /&(?:[^\s&;<]*;)?/g;
    return slice(span).replace(pattern, (raw, offset: number) => {
      if (!raw.startsWith("&")) return " ";
      if (/[\r\n]/.test(raw)) return "\n";
      const at = { from: span.from + offset, to: span.from + offset + raw.length };
      if (raw === "&") {
        error(at, "「&」は「&amp;」と書いてください");
        return raw;
      }
      const decoded = decodeEntity(raw);
      if (decoded === null) error(at, `「${raw}」という文字参照は使えません`);
      return decoded ?? raw;
    });
  }

  function readAttrs(tag: SyntaxNode): XmlAttr[] {
    const attrs: XmlAttr[] = [];
    for (const node of tag.getChildren("Attribute")) {
      const nameNode = node.getChild("AttributeName");
      const valueNode = node.getChild("AttributeValue");
      const name = nameNode ? slice(nameNode) : "";
      if (!valueNode) {
        error(node, `属性「${name}」の値を引用符で囲んで書いてください`);
        continue;
      }
      if (attrs.some((attr) => attr.name === name)) {
        error(node, `属性「${name}」が重複しています`);
        continue;
      }
      const valueSpan = { from: valueNode.from + 1, to: valueNode.to - 1 };
      if (slice(valueSpan).includes("<")) {
        error(valueSpan, "属性値の中の「<」は「&lt;」と書いてください");
      }
      attrs.push({ name, value: decode(valueSpan, true), span: spanOf(node), valueSpan });
    }
    return attrs;
  }

  function readElement(node: SyntaxNode): XmlElement {
    const open = node.getChild("OpenTag");
    const tag = open ?? node.getChild("SelfClosingTag") ?? node;
    const nameNode = tag.getChild("TagName");
    const name = nameNode ? slice(nameNode) : "";
    const element: XmlElement = {
      kind: "element",
      name,
      nameSpan: spanOf(nameNode ?? tag),
      span: spanOf(node),
      attrs: readAttrs(tag),
      children: [],
    };

    const complete = tag.getChild("EndTag") ?? tag.getChild("SelfCloseEndTag");
    if (!nameNode || !complete) {
      error(tag, "タグの書き方が正しくありません。文字としての「<」は「&lt;」と書いてください");
      return element;
    }
    for (let child = tag.firstChild; child; child = child.nextSibling) {
      if (child.type.isError) error(tag, `<${name}> の書き方が正しくありません`);
    }
    if (open) {
      const mismatched = node.getChild("MismatchedCloseTag");
      if (mismatched) {
        error(mismatched, `「${slice(mismatched)}」は <${name}> の閉じタグと一致しません`);
      } else if (!node.getChild("CloseTag")) {
        error(open, `<${name}> が閉じられていません${name === "br" ? "。「<br />」と書いてください" : ""}`);
      }
    }

    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (child.name === "Element") {
        element.children.push(readElement(child));
      } else if (child.name === "Cdata") {
        const text = slice(child).slice("<![CDATA[".length, -"]]>".length);
        element.children.push({ kind: "text", text, span: spanOf(child) });
      } else if (
        ["Text", "EntityReference", "CharacterReference"].includes(child.name) ||
        (child.type.isError && child.to > child.from)
      ) {
        element.children.push({ kind: "text", text: decode(child), span: spanOf(child) });
      }
    }
    return element;
  }

  const roots: XmlElement[] = [];
  const document = parser.parse(source).topNode;
  for (let child = document.firstChild; child; child = child.nextSibling) {
    if (child.name === "Element") {
      roots.push(readElement(child));
    } else if (child.name === "MismatchedCloseTag") {
      error(child, `「${slice(child)}」に対応する開始タグがありません`);
    } else if (
      !["Comment", "ProcessingInst", "DoctypeDecl"].includes(child.name) &&
      slice(child).trim() !== ""
    ) {
      error(child, "最上位の要素の外に文字は書けません");
    }
  }
  if (roots.length === 0 && errors.length === 0) {
    error({ from: 0, to: 0 }, `<${expected}> 要素がありません`);
  }
  for (const extra of several ? [] : roots.slice(1)) {
    error(extra.nameSpan, "最上位の要素は1つだけです");
  }

  errors.sort((a, b) => a.from - b.from);
  return { root: errors.length === 0 ? roots[0] : null, errors };
}
