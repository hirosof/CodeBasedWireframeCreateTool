import type { CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import { completeFromSchema } from "@codemirror/lang-xml";
import type { ElementSpec as CompletionElement } from "@codemirror/lang-xml";
import { escapeAttr } from "../core/newFile";
import { ELEMENT_DOCS, findAttrDoc, isElementName, plainText } from "../core/reference";
import { ALL_ELEMENTS, ELEMENTS } from "../core/spec";
import type { AttrSpec } from "../core/spec";

/** 補完の候補を決めるための、コード欄に表示しているものの情報 */
export interface CompletionScope {
  /** 最上位に書く要素 */
  root: "screen" | "component" | "project";
  /** 呼び出せる共通部品の名前。1画面のファイルでは null にし、use を候補に出さない */
  components: readonly string[] | null;
}

const describe = (summary: string | undefined) =>
  summary ? { detail: plainText(summary) } : undefined;

/** 要素と属性の定義から、コード補完の候補を作る */
export function createCompletionSource({ root, components }: CompletionScope): CompletionSource {
  const listValues = (name: string, attr: string, spec: AttrSpec) => {
    if (name === "use" && attr === "component") return components?.map(escapeAttr);
    return spec.kind === "enum" ? spec.values : undefined;
  };
  const elements = Object.entries(components === null ? ELEMENTS : ALL_ELEMENTS).map(
    ([name, spec]): CompletionElement => ({
      name,
      top: name === root,
      completion: isElementName(name) ? describe(ELEMENT_DOCS[name].summary) : undefined,
      children: spec.children,
      attributes: Object.entries(spec.attrs).map(([attr, attrSpec]) => ({
        name: attr,
        completion: isElementName(name) ? describe(findAttrDoc(name, attr)?.summary) : undefined,
        values: listValues(name, attr, attrSpec),
      })),
    }),
  );
  const complete = completeFromSchema(elements, []);
  return (context) => {
    const result = complete(context) as CompletionResult | null;
    if (!result || context.state.sliceDoc(result.from, result.to) !== '""') return result;
    // 自動で閉じた引用符まで絞り込みに使われ、候補がすべて外れるのを防ぐ。
    // 続けて入力したら絞り込めるよう、validFor を外して候補を作り直させる
    return { ...result, filter: false, validFor: undefined };
  };
}
