import type { Completion, CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import { completeFromSchema } from "@codemirror/lang-xml";
import type { ElementSpec as CompletionElement } from "@codemirror/lang-xml";
import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import { escapeAttr } from "../core/newFile";
import { ELEMENT_DOCS, findAttrDoc, isElementName, plainText } from "../core/reference";
import type { SlotKind } from "../core/model";
import { ALL_ELEMENTS, ELEMENTS, PART_NAMES } from "../core/spec";
import type { AttrSpec } from "../core/spec";
import type { Params } from "../core/template";
import type { Vars } from "../core/vars";
import type { SyntaxNode } from "@lezer/common";
import { describeParam } from "./describeParam";
import { closest, isElement, nameOf, readAttr } from "./xmlNodes";

/** 補完の候補を決めるための、コード欄に表示しているものの情報 */
export interface CompletionScope {
  /** 最上位に書く要素 */
  root: "screen" | "component" | "vars" | "project";
  /** 呼び出せる共通部品の名前と、渡せる値。1画面のファイルでは null にし、use を候補に出さない */
  components: ReadonlyMap<string, Params> | null;
  /** 共通部品の名前と、その差し込み口の名前と入るもの */
  slots?: ReadonlyMap<string, ReadonlyMap<string, SlotKind>>;
  /** 全体で使える値。なければ null */
  vars?: Vars | null;
  /** 今あるフォルダーの名前。root と同じ種類のもの */
  folders: readonly string[];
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

const readName = (state: EditorState, node: SyntaxNode, attr: string) => (readAttr(state, node, attr) ?? "").replace(/\s+/g, " ").trim();

/** 差し込む中身を書く所の候補のうち、その差し込み口に入らないもの */
function unusableInSlot(state: EditorState, pos: number, { slots }: CompletionScope): string[] {
  const names = enclosingNames(state, pos);
  const owner = names.find((name) => name !== "for");
  if (owner !== "use" && owner !== "content" && owner !== "slot") return [];
  const element = closest(syntaxTree(state).resolveInner(pos, -1), (node) => isElement(node) && nameOf(state, node) === owner);
  let kind: SlotKind | undefined;
  if (owner === "slot") {
    const parent = names[names.indexOf("slot") + 1];
    if (parent === "calendar" || parent === "timetable") kind = parent;
  } else if (element) {
    const use = owner === "use" ? element : closest(element.parent, (node) => isElement(node) && nameOf(state, node) === "use");
    const slot = owner === "use" ? "" : readName(state, element, "name");
    kind = use ? slots?.get(readName(state, use, "component"))?.get(slot) : undefined;
  }
  const usable: readonly string[] = kind === "calendar" ? ["day"] : kind === "timetable" ? ["day", "lane"] : [...PART_NAMES, "use"];
  return [...PART_NAMES, "use", "day", "lane"].filter((name) => !usable.includes(name)).flatMap((name) => [name, `<${name}`]);
}

/** カーソルが set か content の name の値にあるときの、渡す先の候補。ほかの場所では null */
function listTargetNames(state: EditorState, pos: number, { components, slots }: CompletionScope): Completion[] | null {
  const isUse = (node: SyntaxNode) => isElement(node) && nameOf(state, node) === "use";

  const inner = syntaxTree(state).resolveInner(pos, -1);
  const attr = closest(inner, ({ name }) => name === "Attribute")?.getChild("AttributeName");
  const target = closest(inner, isElement);
  const element = target && nameOf(state, target);
  if (!attr || state.sliceDoc(attr.from, attr.to) !== "name" || (element !== "set" && element !== "content")) return null;
  const use = closest(target!.parent, isUse);
  if (!use) return [];
  const component = readName(state, use, "component");
  const names: [name: string, detail?: string][] =
    element === "set"
      ? [...(components?.get(component) ?? [])].map(([name, param]) => [name, describeParam(param)])
      : [...(slots?.get(component)?.keys() ?? [])].filter((name) => name !== "").map((name) => [name]);

  // 書きかけの要素が閉じていないと、後ろの要素はその中にあるように読まれるため、深さによらず集める
  const written = new Set<string>();
  use.cursor().iterate(({ node }) => {
    if (!isElement(node) || node.from === target!.from || nameOf(state, node) !== element) return;
    if (closest(node.parent, isUse)?.from === use.from) written.add(readName(state, node, "name"));
  });
  return names
    .filter(([name]) => !written.has(name))
    .map(([name, detail], i) => ({
      label: `"${escapeAttr(name)}"`,
      type: "constant",
      detail,
      // 宣言した順に並べる
      boost: -Math.min(i, 99),
    }));
}

/** 要素と属性の定義から、コード補完の候補を作る */
export function createCompletionSource(scope: CompletionScope): CompletionSource {
  const { root, components, folders } = scope;
  const listValues = (name: string, attr: string, spec: AttrSpec) => {
    if (name === "use" && attr === "component") return components ? [...components.keys()].map(escapeAttr) : [];
    // 実際の候補は、呼び出している共通部品から listTargetNames で作る
    if ((name === "set" || name === "content") && attr === "name") return [""];
    if (name === root && attr === "folder") return folders.map(escapeAttr);
    return spec.kind === "enum" ? spec.values : undefined;
  };
  const elements = Object.entries(components === null ? ELEMENTS : ALL_ELEMENTS).map(
    ([name, spec]): CompletionElement => ({
      name,
      top: name === root,
      completion: isElementName(name) ? describe(ELEMENT_DOCS[name].summary) : undefined,
      // 画面には差し込み口を書けない
      children: root === "screen" ? spec.children.filter((child) => child !== "slot") : spec.children,
      attributes: Object.entries(spec.attrs)
        // 1画面のファイルでは、フォルダーに分けない
        .filter(([attr]) => components !== null || attr !== "folder")
        .map(([attr, attrSpec]) => ({
          name: attr,
          completion: isElementName(name) ? describe(findAttrDoc(name, attr)?.summary) : undefined,
          values: listValues(name, attr, attrSpec),
        })),
    }),
  );
  const complete = completeFromSchema(elements, []);
  return (context) => {
    let found = complete(context) as CompletionResult | null;
    const names = found && components && listTargetNames(context.state, context.pos, scope);
    if (found && names) {
      if (names.length === 0) return null;
      found = { ...found, options: names };
    }
    const { state, pos } = context;
    const unusable = [...unusableInItem(state, pos), ...unusableInFor(state, pos), ...unusableInSlot(state, pos, scope)];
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
