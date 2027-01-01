import type { ComponentContent, Span } from "./model";
import { REPEATED, expandSource, indentLike, innerOf, innerSpan, trimLines } from "./expandSource";
import { COMPONENT_PROBLEMS, parseComponent, parseScreen } from "./parse";
import type { EntryKind, EntrySource, ProjectEntry } from "./project";
import { nameOf, normalize, splitProject } from "./project";
import { setFolder, takeImported } from "./projectEdit";
import { findItems } from "./selectItem";
import type { ItemPlace } from "./selectItem";
import { ALL_ELEMENTS, LAYOUT, PROJECT_SPECS } from "./spec";
import { MAX_TURNS, bindValues, childrenNamed as childrenOf, readParams, readSets } from "./template";
import type { Values } from "./template";
import { VARS_LABEL, readVars } from "./vars";
import type { Vars } from "./vars";
import { parseXml } from "./xml";
import type { XmlElement } from "./xml";

type Failure = { error: string };

const lineOf = (source: string, position: number) => source.slice(0, position).split("\n").length;

/** 取り込むもの。both は、画面と共通部品の両方 */
export type ImportKind = EntryKind | "both";

/** 選んだファイルから、プロジェクトに加えられるものを取り出す。.wfdata なら、その画面のコード */
export function readImportFile(
  source: string,
  kind: ImportKind,
): { code: string } | { entries: ProjectEntry[] } | Failure {
  const { root, errors } = parseXml(source);
  if (!root) {
    const [{ from, message }] = errors;
    return { error: `XML に誤りがあります（${lineOf(source, from)}行目：${message}）` };
  }
  if (root.name === "project") {
    const result = splitProject(source);
    if ("errors" in result) {
      const [{ from, message }] = result.errors;
      return { error: `誤りがあります（${lineOf(source, from)}行目：${message}）` };
    }
    const { entries } = result.project;
    if (entries.some((entry) => entry.kind !== "vars" && (kind === "both" || entry.kind === kind))) return { entries };
    const missing = { screen: "画面がありません", component: "共通部品がありません", both: "画面も共通部品もありません" };
    return { error: missing[kind] };
  }
  if (root.name !== "screen") return { error: "最上位の要素が <screen> でも <project> でもありません" };
  if (kind === "component") return { error: "1画面のファイル（.wfdata）に、共通部品はありません" };
  return { code: takeImported(source) };
}

class ExpandError extends Error {}

const pickAttrs = (source: string, element: XmlElement, names: readonly string[]) =>
  element.attrs
    .filter(({ name }) => names.includes(name))
    .map(({ span }) => ` ${source.slice(span.from, span.to)}`)
    .join("");

const LAYOUT_ATTRS = Object.keys(LAYOUT);
const SIZE_ATTRS = Object.keys(PROJECT_SPECS.use.attrs).filter(
  (name) => name !== "component" && name !== "selected",
);

const nameAttr = (element: XmlElement) => normalize(element.attrs.find(({ name }) => name === "name")?.value ?? "");

/** 前の空白ごと除くか、字下げを合わせて入れ替える */
function replaceElement(source: string, { span }: XmlElement, text: string): string {
  const before = source.slice(0, span.from);
  return (text === "" ? before.trimEnd() : before + indentLike(text, source, span.from)) + source.slice(span.to);
}

/** 共通部品の差し込み口を、名前ごとに入れ替える。画面で表示しないものは除く */
function replaceSlots(source: string, change: (slot: XmlElement, source: string) => string): string {
  const seen = new Set<string>();
  const found: { slot: XmlElement; usable: boolean }[] = [];
  const visit = (parent: XmlElement) => {
    for (const child of parent.children) {
      if (child.kind === "text") continue;
      if (child.name !== "slot") {
        visit(child);
        continue;
      }
      const usable = ALL_ELEMENTS[parent.name]?.children.includes("slot") === true && !seen.has(nameAttr(child));
      if (usable) seen.add(nameAttr(child));
      found.push({ slot: child, usable });
    }
  };
  visit(parseXml(source, "component").root!);
  // 後ろから書き換え、前の位置をずらさない
  return found.reverse().reduce((code, { slot, usable }) => replaceElement(code, slot, usable ? change(slot, source) : ""), source);
}

/** 差し込み口の、代わりの中身。中に書いた <slot> は、画面でも表示しないため除く */
const fallbackOf = (slot: XmlElement, source: string) => {
  const { from, to } = innerSpan(source, slot);
  const text = childrenDeep(slot)
    .filter(({ name }) => name === "slot")
    .reverse()
    .reduce((code, { span }) => code.slice(0, span.from - from) + code.slice(span.to - from), source.slice(from, to));
  return trimLines(text);
};
const childrenDeep = (element: XmlElement): XmlElement[] =>
  element.children.flatMap((child) => (child.kind === "text" ? [] : child.name === "slot" ? [child] : [child, ...childrenDeep(child)]));

function findBySpan(element: XmlElement, { from, to }: Span): XmlElement | null {
  if (element.span.from === from && element.span.to === to) return element;
  for (const child of element.children) {
    const found = child.kind === "element" && findBySpan(child, { from, to });
    if (found) return found;
  }
  return null;
}

/** 項目を選択中にするよう、menu か tabs のコードを書き換える。attr は、書き加える selected 属性 */
function writeSelected(source: string, { part, path }: ItemPlace, attr: string): string {
  const edits: { from: number; to: number; text: string }[] = [];
  const removeAttr = (element: XmlElement, name: string) => {
    const span = element.attrs.find((item) => item.name === name)?.span;
    if (!span) return;
    const from = source.slice(0, span.from).trimEnd().length;
    edits.push({ from, to: span.to, text: "" });
  };
  const clear = (element: XmlElement) => {
    removeAttr(element, "selected");
    for (const item of childrenOf(element, "item")) childrenOf(item, "menu").forEach(clear);
  };

  let target = findBySpan(parseXml(source, "component").root!, part.span)!;
  clear(target);
  for (const index of path.slice(0, -1)) {
    const item = childrenOf(target, "item")[index];
    removeAttr(item, "open");
    target = childrenOf(item, "menu")[0];
  }
  edits.push({ from: target.nameSpan.to, to: target.nameSpan.to, text: attr });

  // 後ろから書き換え、前の位置をずらさない。同じ位置では、書き加えるほうを後にする
  edits.sort((a, b) => b.from - a.from || b.to - a.to);
  return edits.reduce((text, edit) => text.slice(0, edit.from) + edit.text + text.slice(edit.to), source);
}

/**
 * プロジェクトの1画面を、単独で表示できる .wfdata の内容にする。共通部品は中身を展開する。
 * 展開できないときは理由を返す。
 */
export function exportScreen(entries: readonly EntrySource[], id: number): { source: string } | Failure {
  const components = new Map<string, string>();
  for (const { kind, code } of entries) {
    if (kind !== "component") continue;
    const { root } = parseXml(code, "component");
    // 壊れた共通部品の名前は確かめられない。呼び出していれば、見つからないものとして扱う
    const name = nameOf(root);
    if (root && name !== "" && !components.has(name)) components.set(name, code);
  }

  const readResult = readVars(entries);
  if (readResult === "broken") return { error: `「${VARS_LABEL}」の XML に誤りがあります` };
  const vars: Vars | null = readResult;

  interface Component {
    /** use の代わりに置く部品の中身と属性。dialog なら、中身だけを置く */
    code: string;
    root: XmlElement;
    content: ComponentContent;
    /** 中でくり返した回数 */
    turns: number;
  }
  const cache = new Map<string, Component>();

  /** use が呼び出す共通部品に値を入れ、中の use も展開する */
  function resolve(name: string, use: XmlElement, callers: readonly string[]): Component {
    if (callers.includes(name)) throw new ExpandError(`「${name}」${COMPONENT_PROBLEMS.cycle}`);
    const original = components.get(name);
    if (original === undefined) {
      throw new ExpandError(`「${name}」という共通部品がないか、XML に誤りがあります`);
    }
    const params = readParams(parseXml(original, "component").root!, vars);
    const passed = readSets(use, name, params);
    const key = JSON.stringify([name, ...passed]);
    const cached = cache.get(key);
    if (cached) return cached;
    const { code, turns } = expand(original, "component", [...callers, name], bindValues(params, passed));
    const component: Component = {
      code,
      turns,
      root: parseXml(code, "component").root!,
      // 展開した後なので、ほかの共通部品は呼び出していない
      content: parseComponent(code, () => "unknown").content!,
    };
    cache.set(key, component);
    return component;
  }

  /** used は、これまでにくり返した回数 */
  function replaceUse(
    source: string,
    use: XmlElement,
    callers: readonly string[],
    used: number,
    given: ReadonlyMap<string, string>,
  ): { text: string; turns: number } {
    const name = normalize(use.attrs.find((attr) => attr.name === "component")?.value ?? "");
    if (name === "") throw new ExpandError("「component」のない <use> があります");
    const { turns, ...component } = resolve(name, use, callers);
    let { code, root, content } = component;
    const hasSlots = childrenDeep(root).some((element) => element.name === "slot");
    if (hasSlots) {
      // selected が差し込んだ中身に効かないよう、渡されたものは、項目を選んでから入れる
      code = replaceSlots(code, (slot, source) =>
        given.has(nameAttr(slot)) ? `<slot${pickAttrs(source, slot, ["name"])} />` : fallbackOf(slot, source),
      );
      root = parseXml(code, "component").root!;
      content = parseComponent(code, () => "unknown").content!;
    }
    const isRepeated = use.attrs.some((attr) => attr.name === REPEATED);
    // 画面でも表示しないもの
    if ((turns > 0 && used + turns > MAX_TURNS) || (isRepeated && content.dialogs.length > 0)) return { text: "", turns: 0 };
    const selected = use.attrs.find((attr) => attr.name === "selected");
    const place = selected && findItems(content, normalize(selected.value))[0];
    if (place) {
      code = writeSelected(code, place, pickAttrs(source, use, ["selected"]));
      root = parseXml(code, "component").root!;
    }
    if (hasSlots) {
      code = replaceSlots(code, (slot) => given.get(nameAttr(slot)) ?? "");
      root = parseXml(code, "component").root!;
    }
    const inner = innerOf(code, root);
    if (content.dialogs.length > 0) {
      return { text: indentLike(trimLines(inner), source, use.span.from), turns };
    }
    const tag = `<column${pickAttrs(source, use, SIZE_ATTRS)}${pickAttrs(code, root, LAYOUT_ATTRS)}`;
    const column = inner.trim() === "" ? `${tag} />` : `${tag}>${inner}</column>`;
    return { text: indentLike(column, source, use.span.from), turns };
  }

  /** 値を入れ、くり返しを展開してから、中の use をすべて置き換える */
  function expand(
    original: string,
    kind: "screen" | "component",
    callers: readonly string[],
    values?: Values,
  ): { code: string; turns: number } {
    const { code: source, ...expanded } = expandSource(original, kind, values, vars);
    let { turns } = expanded;
    /** from から to までの use を置き換える。skipped は、除く要素の名前 */
    const replaceIn = (elements: readonly XmlElement[], from: number, to: number, skipped: readonly string[] = []): string => {
      let result = "";
      let position = from;
      const visit = (element: XmlElement) => {
        if (element.name !== "use" && !skipped.includes(element.name)) {
          for (const child of element.children) if (child.kind === "element") visit(child);
          return;
        }
        const before = source.slice(position, element.span.from);
        if (element.name === "use") {
          const given = readGiven(element);
          const replaced = replaceUse(source, element, callers, turns, given);
          turns += replaced.turns;
          result += before + replaced.text;
        } else {
          result += before.trimEnd();
        }
        position = element.span.to;
      };
      elements.forEach(visit);
      return result + source.slice(position, to);
    };
    const elementsOf = (element: XmlElement) => element.children.filter((child) => child.kind === "element");
    /** 差し込む中身のコードを、名前ごとに読む */
    const readGiven = (use: XmlElement): Map<string, string> => {
      const given = new Map<string, string>();
      const inside = innerSpan(source, use);
      const outside = ["set", "content"];
      const direct = elementsOf(use);
      if (direct.some(({ name }) => !outside.includes(name))) {
        given.set("", trimLines(replaceIn(direct, inside.from, inside.to, outside)));
      }
      for (const content of childrenOf(use, "content")) {
        const { from, to } = innerSpan(source, content);
        const text = trimLines(replaceIn(elementsOf(content), from, to));
        const name = nameAttr(content);
        if (name !== "" && !given.has(name)) given.set(name, text);
      }
      return given;
    };
    const { root } = parseXml(source, kind);
    return { code: replaceIn([root!], 0, source.length), turns };
  }

  const { code } = entries.find((entry) => entry.id === id)!;
  if (!parseScreen(code).screen) return { error: "XML に誤りがあります" };
  try {
    // フォルダーは、プロジェクトの中だけの分類
    const { code: source } = expand(setFolder(code, ""), "screen", []);
    const root = parseXml(source).root!;
    const version = root.attrs.some(({ name }) => name === "version") ? "" : ' version="1"';
    const { to } = root.nameSpan;
    return { source: `${source.slice(0, to)}${version}${source.slice(to).trimEnd()}\n` };
  } catch (error) {
    if (error instanceof ExpandError) return { error: error.message };
    throw error;
  }
}
