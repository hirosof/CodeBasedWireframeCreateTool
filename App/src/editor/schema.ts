import type { ElementSpec as CompletionElement } from "@codemirror/lang-xml";
import { ELEMENTS } from "../core/spec";

/** 要素と属性の定義を、コード補完用の形に変換する */
export const completionElements: CompletionElement[] = Object.entries(ELEMENTS).map(
  ([name, spec]) => ({
    name,
    top: name === "screen",
    children: spec.children,
    attributes: Object.entries(spec.attrs).map(([attr, attrSpec]) => ({
      name: attr,
      values: attrSpec.kind === "enum" ? attrSpec.values : undefined,
    })),
  }),
);
