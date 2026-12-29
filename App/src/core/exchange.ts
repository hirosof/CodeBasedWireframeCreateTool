import type { ComponentContent, Span } from "./model";
import { COMPONENT_PROBLEMS, parseComponent, parseScreen } from "./parse";
import type { EntryKind, EntrySource, ProjectEntry } from "./project";
import { nameOf, normalize, splitProject } from "./project";
import { takeImported } from "./projectEdit";
import { findItems } from "./selectItem";
import type { ItemPlace } from "./selectItem";
import { LAYOUT, PROJECT_SPECS } from "./spec";
import { bindValues, childrenNamed as childrenOf, fillSource, readParams, readSets } from "./template";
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
    if (entries.some((entry) => kind === "both" || entry.kind === kind)) return { entries };
    const missing = { screen: "画面がありません", component: "共通部品がありません", both: "画面も共通部品もありません" };
    return { error: missing[kind] };
  }
  if (root.name !== "screen") return { error: "最上位の要素が <screen> でも <project> でもありません" };
  if (kind === "component") return { error: "1画面のファイル（.wfdata）に、共通部品はありません" };
  return { code: takeImported(source) };
}

class ExpandError extends Error {}

/** 開始タグと終了タグの間。中身がなければ空文字 */
function innerOf(source: string, element: XmlElement): string {
  const raw = source.slice(element.span.from, element.span.to);
  const end = raw.lastIndexOf("</");
  // 引用符の中の > は、タグの終わりではない
  const open = /^<(?:"[^"]*"|'[^']*'|[^>"'])*>/.exec(raw)![0];
  return open.endsWith("/>") ? "" : raw.slice(open.length, end);
}

/** 2行目以降の字下げを、最初の行に合わせて減らす */
function trimLines(inner: string): string {
  const indent = /^[ \t]*(?=\S)/m.exec(inner)?.[0] ?? "";
  return inner
    .split("\n")
    .map((line) => (line.startsWith(indent) ? line.slice(indent.length) : line))
    .join("\n")
    .trim();
}

/** もとの場所の字下げを、2行目以降に付ける */
function indentLike(text: string, source: string, position: number): string {
  const line = source.slice(source.lastIndexOf("\n", position - 1) + 1, position);
  const indent = /^[ \t]*/.exec(line)![0];
  return text.replace(/\n(?=[^\n])/g, `\n${indent}`);
}

const pickAttrs = (source: string, element: XmlElement, names: readonly string[]) =>
  element.attrs
    .filter(({ name }) => names.includes(name))
    .map(({ span }) => ` ${source.slice(span.from, span.to)}`)
    .join("");

const LAYOUT_ATTRS = Object.keys(LAYOUT);
const SIZE_ATTRS = Object.keys(PROJECT_SPECS.use.attrs).filter(
  (name) => name !== "component" && name !== "selected",
);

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

  interface Component {
    /** use の代わりに置く部品の中身と属性。dialog なら、中身だけを置く */
    code: string;
    root: XmlElement;
    content: ComponentContent;
  }
  const cache = new Map<string, Component>();

  /** use が呼び出す共通部品に値を入れ、中の use も展開する */
  function resolve(name: string, use: XmlElement, callers: readonly string[]): Component {
    if (callers.includes(name)) throw new ExpandError(`「${name}」${COMPONENT_PROBLEMS.cycle}`);
    const original = components.get(name);
    if (original === undefined) {
      throw new ExpandError(`「${name}」という共通部品がないか、XML に誤りがあります`);
    }
    const params = readParams(parseXml(original, "component").root!);
    const passed = readSets(use, name, params);
    const key = JSON.stringify([name, ...passed]);
    const cached = cache.get(key);
    if (cached) return cached;
    const code = expand(fillSource(original, bindValues(params, passed)), "component", [...callers, name]);
    const component: Component = {
      code,
      root: parseXml(code, "component").root!,
      // 展開した後なので、ほかの共通部品は呼び出していない
      content: parseComponent(code, () => "unknown").content!,
    };
    cache.set(key, component);
    return component;
  }

  function replaceUse(source: string, use: XmlElement, callers: readonly string[]): string {
    const name = normalize(use.attrs.find((attr) => attr.name === "component")?.value ?? "");
    if (name === "") throw new ExpandError("「component」のない <use> があります");
    const { content, ...component } = resolve(name, use, callers);
    let { code, root } = component;
    const selected = use.attrs.find((attr) => attr.name === "selected");
    const place = selected && findItems(content, normalize(selected.value))[0];
    if (place) {
      code = writeSelected(code, place, pickAttrs(source, use, ["selected"]));
      root = parseXml(code, "component").root!;
    }
    const inner = innerOf(code, root);
    if (content.dialogs.length > 0) return indentLike(trimLines(inner), source, use.span.from);
    const tag = `<column${pickAttrs(source, use, SIZE_ATTRS)}${pickAttrs(code, root, LAYOUT_ATTRS)}`;
    const column = inner.trim() === "" ? `${tag} />` : `${tag}>${inner}</column>`;
    return indentLike(column, source, use.span.from);
  }

  /** 中の use を、すべて置き換える */
  function expand(source: string, kind: "screen" | "component", callers: readonly string[]): string {
    let result = "";
    let position = 0;
    const visit = (element: XmlElement) => {
      if (element.name === "use") {
        result += source.slice(position, element.span.from) + replaceUse(source, element, callers);
        position = element.span.to;
        return;
      }
      for (const child of element.children) if (child.kind === "element") visit(child);
    };
    visit(parseXml(source, kind).root!);
    return result + source.slice(position);
  }

  const { code } = entries.find((entry) => entry.id === id)!;
  if (!parseScreen(code).screen) return { error: "XML に誤りがあります" };
  try {
    const source = expand(code, "screen", []);
    const root = parseXml(source).root!;
    const version = root.attrs.some(({ name }) => name === "version") ? "" : ' version="1"';
    const { to } = root.nameSpan;
    return { source: `${source.slice(0, to)}${version}${source.slice(to).trimEnd()}\n` };
  } catch (error) {
    if (error instanceof ExpandError) return { error: error.message };
    throw error;
  }
}
