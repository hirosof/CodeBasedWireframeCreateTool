import type { ComponentContent } from "./model";
import { COMPONENT_PROBLEMS, parseComponent, parseScreen } from "./parse";
import type { EntrySource } from "./project";
import { normalize, nameOf } from "./project";
import { takeScreen } from "./projectEdit";
import { PROJECT_SPECS } from "./spec";
import { parseXml } from "./xml";
import type { XmlElement } from "./xml";

type Failure = { error: string };

const lineOf = (source: string, position: number) => source.slice(0, position).split("\n").length;

/** .wfdata の内容から、プロジェクトに加える画面を取り出す */
export function readScreenFile(source: string): { name: string; code: string } | Failure {
  const { root, errors } = parseXml(source);
  if (!root) {
    const [{ from, message }] = errors;
    return { error: `XML に誤りがあります（${lineOf(source, from)}行目：${message}）` };
  }
  if (root.name === "project") return { error: "取り込めるのは、1画面のファイル（.wfdata）だけです" };
  if (root.name !== "screen") return { error: "最上位の要素が <screen> ではありません" };
  return { name: nameOf(root), code: takeScreen(source) };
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

const LAYOUT_ATTRS = Object.keys(PROJECT_SPECS.component.attrs).filter((name) => name !== "name");
const SIZE_ATTRS = Object.keys(PROJECT_SPECS.use.attrs).filter((name) => name !== "component");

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

  function resolve(name: string, callers: readonly string[]): Component {
    if (callers.includes(name)) throw new ExpandError(`「${name}」${COMPONENT_PROBLEMS.cycle}`);
    const cached = cache.get(name);
    if (cached) return cached;
    const original = components.get(name);
    if (original === undefined) {
      throw new ExpandError(`「${name}」という共通部品がないか、XML に誤りがあります`);
    }
    const code = expand(original, "component", [...callers, name]);
    const component: Component = {
      code,
      root: parseXml(code, "component").root!,
      // 展開した後なので、ほかの共通部品は呼び出していない
      content: parseComponent(code, () => "unknown").content!,
    };
    cache.set(name, component);
    return component;
  }

  function replaceUse(source: string, use: XmlElement, callers: readonly string[]): string {
    const name = normalize(use.attrs.find((attr) => attr.name === "component")?.value ?? "");
    if (name === "") throw new ExpandError("「component」のない <use> があります");
    const { code, root, content } = resolve(name, callers);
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
