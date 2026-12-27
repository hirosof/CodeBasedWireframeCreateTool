import type { CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import { completeFromSchema } from "@codemirror/lang-xml";
import type { ElementSpec as CompletionElement } from "@codemirror/lang-xml";
import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import { escapeAttr } from "../core/newFile";
import { ELEMENT_DOCS, findAttrDoc, isElementName, plainText } from "../core/reference";
import { ALL_ELEMENTS, ELEMENTS } from "../core/spec";
import type { AttrSpec } from "../core/spec";
import type { SyntaxNode } from "@lezer/common";

/** 補完の候補を決めるための、コード欄に表示しているものの情報 */
export interface CompletionScope {
  /** 最上位に書く要素 */
  root: "screen" | "component" | "project";
  /** 呼び出せる共通部品の名前。1画面のファイルでは null にし、use を候補に出さない */
  components: readonly string[] | null;
}

const describe = (summary: string | undefined) =>
  summary ? { detail: plainText(summary) } : undefined;

/** カーソルを囲む要素の名前。内側から順に並べる。書きかけの要素名は含めない */
function enclosingNames(state: EditorState, pos: number): string[] {
  const names: string[] = [];
  for (let node: SyntaxNode | null = syntaxTree(state).resolveInner(pos, -1); node; node = node.parent) {
    if (node.name !== "Element") continue;
    const tag = node.getChild("OpenTag") ?? node.getChild("SelfClosingTag");
    const name = tag?.getChild("TagName");
    if (name && name.to < pos) names.push(state.sliceDoc(name.from, name.to));
  }
  return names;
}

/** item の候補のうち、項目を持つ部品では使えないもの */
function unusableInItem(state: EditorState, pos: number): string[] {
  const [element, owner] = enclosingNames(state, pos);
  if (element !== "item") return [];
  if (owner === "menu") return ["list", "<list"];
  if (owner === "list") return ["menu", "<menu", "open"];
  return ["list", "<list", "menu", "<menu", "open"];
}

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
    const found = complete(context) as CompletionResult | null;
    const unusable = unusableInItem(context.state, context.pos);
    const result = found && {
      ...found,
      options: found.options.filter(({ label }) => !unusable.includes(label)),
    };
    if (!result || context.state.sliceDoc(result.from, result.to) !== '""') return result;
    // 自動で閉じた引用符まで絞り込みに使われ、候補がすべて外れるのを防ぐ。
    // 続けて入力したら絞り込めるよう、validFor を外して候補を作り直させる
    return { ...result, filter: false, validFor: undefined };
  };
}
