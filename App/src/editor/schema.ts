import type { ElementSpec as CompletionElement } from "@codemirror/lang-xml";
import { ELEMENT_DOCS, findAttrDoc, isElementName, plainText } from "../core/reference";
import { ELEMENTS } from "../core/spec";

const describe = (summary: string | undefined) =>
  summary ? { detail: plainText(summary) } : undefined;

/** 要素と属性の定義を、コード補完用の形に変換する */
export const completionElements: CompletionElement[] = Object.entries(ELEMENTS).map(
  ([name, spec]) => ({
    name,
    top: name === "screen",
    completion: isElementName(name) ? describe(ELEMENT_DOCS[name].summary) : undefined,
    children: spec.children,
    attributes: Object.entries(spec.attrs).map(([attr, attrSpec]) => ({
      name: attr,
      completion: isElementName(name) ? describe(findAttrDoc(name, attr)?.summary) : undefined,
      values: attrSpec.kind === "enum" ? attrSpec.values : undefined,
    })),
  }),
);
