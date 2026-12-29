import type { Completion, CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import { completeFromSchema } from "@codemirror/lang-xml";
import type { ElementSpec as CompletionElement } from "@codemirror/lang-xml";
import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import { escapeAttr } from "../core/newFile";
import { ELEMENT_DOCS, findAttrDoc, isElementName, plainText } from "../core/reference";
import { ALL_ELEMENTS, ELEMENTS } from "../core/spec";
import type { AttrSpec } from "../core/spec";
import type { Param, Params } from "../core/template";
import { parseXml } from "../core/xml";
import type { SyntaxNode } from "@lezer/common";

/** 補完の候補を決めるための、コード欄に表示しているものの情報 */
export interface CompletionScope {
  /** 最上位に書く要素 */
  root: "screen" | "component" | "project";
  /** 呼び出せる共通部品の名前と、渡せる値。1画面のファイルでは null にし、use を候補に出さない */
  components: ReadonlyMap<string, Params> | null;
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

/** for の中の候補のうち、外側の要素に書けないもの */
function unusableInFor(state: EditorState, pos: number): string[] {
  const names = enclosingNames(state, pos);
  const owner = names.find((name) => name !== "for");
  if (names[0] !== "for" || owner === undefined || !Object.hasOwn(ALL_ELEMENTS, owner)) return [];
  const usable = ALL_ELEMENTS[owner].children;
  return ALL_ELEMENTS.for.children.filter((name) => !usable.includes(name)).flatMap((name) => [name, `<${name}`]);
}

const tagOf = (element: SyntaxNode) => element.getChild("OpenTag") ?? element.getChild("SelfClosingTag");

/** 要素の属性の値。書かれていないか、書きかけなら空文字 */
function readAttr(state: EditorState, element: SyntaxNode, name: string): string {
  const slice = ({ from, to }: SyntaxNode) => state.sliceDoc(from, to);
  for (const attr of tagOf(element)?.getChildren("Attribute") ?? []) {
    const key = attr.getChild("AttributeName");
    if (!key || slice(key) !== name) continue;
    // 「&amp;」などを文字に戻す
    return parseXml(`<a ${slice(attr)} />`).root?.attrs[0].value.trim() ?? "";
  }
  return "";
}

/** 補完に添える説明。長い既定の値は途中までにする */
function describeParam({ initial, description }: Param): string {
  const value = initial?.replace(/\s+/g, " ").trim() ?? "";
  const short = value.length > 20 ? `${value.slice(0, 20)}…` : value;
  const usage = initial === null ? "必須" : `既定：${short || "空"}`;
  return description ? `${description}（${usage}）` : usage;
}

/** カーソルが set の name の値にあるときの、渡せる値の候補。ほかの場所では null */
function listSetNames(
  state: EditorState,
  pos: number,
  components: ReadonlyMap<string, Params>,
): Completion[] | null {
  const nameOf = (element: SyntaxNode) => {
    const name = tagOf(element)?.getChild("TagName");
    return name ? state.sliceDoc(name.from, name.to) : "";
  };
  const closest = (from: SyntaxNode | null, matches: (node: SyntaxNode) => boolean) => {
    let node = from;
    while (node && !matches(node)) node = node.parent;
    return node;
  };
  const isUse = (node: SyntaxNode) => node.name === "Element" && nameOf(node) === "use";

  const inner = syntaxTree(state).resolveInner(pos, -1);
  const attr = closest(inner, ({ name }) => name === "Attribute")?.getChild("AttributeName");
  const set = closest(inner, ({ name }) => name === "Element");
  if (!attr || state.sliceDoc(attr.from, attr.to) !== "name" || !set || nameOf(set) !== "set") return null;
  const use = closest(set.parent, isUse);
  const params = use && components.get(readAttr(state, use, "component").replace(/\s+/g, " "));
  if (!params) return [];

  // 書きかけの set が閉じていないと、後ろの set はその中にあるように読まれるため、深さによらず集める
  const written = new Set<string>();
  use.cursor().iterate(({ node }) => {
    if (node.name !== "Element" || node.from === set.from || nameOf(node) !== "set") return;
    if (closest(node.parent, isUse)?.from === use.from) written.add(readAttr(state, node, "name"));
  });
  return [...params]
    .filter(([name]) => !written.has(name))
    .map(([name, param], i) => ({
      label: `"${escapeAttr(name)}"`,
      type: "constant",
      detail: describeParam(param),
      // 宣言した順に並べる
      boost: -Math.min(i, 99),
    }));
}

/** 要素と属性の定義から、コード補完の候補を作る */
export function createCompletionSource({ root, components }: CompletionScope): CompletionSource {
  const listValues = (name: string, attr: string, spec: AttrSpec) => {
    if (name === "use" && attr === "component") return components ? [...components.keys()].map(escapeAttr) : [];
    // 実際の候補は、呼び出している共通部品から listSetNames で作る
    if (name === "set" && attr === "name") return [""];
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
    let found = complete(context) as CompletionResult | null;
    const setNames = found && components && listSetNames(context.state, context.pos, components);
    if (found && setNames) {
      if (setNames.length === 0) return null;
      found = { ...found, options: setNames };
    }
    const unusable = [...unusableInItem(context.state, context.pos), ...unusableInFor(context.state, context.pos)];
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
