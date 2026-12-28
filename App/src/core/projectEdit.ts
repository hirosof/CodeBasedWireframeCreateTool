import type { SyntaxNode } from "@lezer/common";
import { parser } from "@lezer/xml";
import { escapeAttr } from "./newFile";
import type { EntryKind, Project, ProjectEntry } from "./project";

/*
 * 一覧での操作。どれも元の Project は変えず、新しいものを返す。
 * 書きかけで壊れた画面にも使えるよう、XML は木に変換せず、該当する文字だけを書き換える。
 */

const DEFAULT_INDENT = " ".repeat(4);
const normalize = (text: string) => text.replace(/[ \t\r\n]+/g, " ").trim();
const ENTITIES: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'", "&amp;": "&" };
const unescapeAttr = (raw: string) => raw.replace(/&(?:lt|gt|quot|apos|amp);/g, (e) => ENTITIES[e]);

interface Tag {
  name: string;
  node: SyntaxNode;
}

/** 開始タグを、書いた順に並べる */
function listTags(source: string): Tag[] {
  const tags: Tag[] = [];
  parser.parse(source).iterate({
    enter({ name, node }) {
      if (name !== "OpenTag" && name !== "SelfClosingTag") return;
      const tagName = node.getChild("TagName");
      if (tagName) tags.push({ name: source.slice(tagName.from, tagName.to), node });
    },
  });
  return tags;
}

function findAttr(source: string, tag: SyntaxNode, name: string) {
  for (const attr of tag.getChildren("Attribute")) {
    const attrName = attr.getChild("AttributeName");
    const value = attr.getChild("AttributeValue");
    if (attrName && value && source.slice(attrName.from, attrName.to) === name) return { attr, value };
  }
  return null;
}

/** 最初の要素の name を書き換える。なければ足す */
export function setName(source: string, name: string): string {
  const tag = listTags(source)[0]?.node;
  if (!tag) return source;
  const value = `"${escapeAttr(name)}"`;
  const found = findAttr(source, tag, "name");
  if (found) return source.slice(0, found.value.from) + value + source.slice(found.value.to);
  const { to } = tag.getChild("TagName")!;
  return `${source.slice(0, to)} name=${value}${source.slice(to)}`;
}

/** 共通部品を呼び出している場所（component の値）を、書いた順に並べる */
const findUses = (source: string) =>
  listTags(source)
    .filter((tag) => tag.name === "use")
    .map(({ node }) => findAttr(source, node, "component")?.value)
    .filter((value) => value !== undefined)
    .map(({ from, to }) => ({ from, to, name: normalize(unescapeAttr(source.slice(from + 1, to - 1))) }));

/** 呼び出している共通部品の名前。書いた順で、重なりを含む */
export const listUseNames = (source: string): string[] => findUses(source).map(({ name }) => name);

/** 呼び出している共通部品の名前を、まとめて書き換える */
export function renameUses(source: string, names: ReadonlyMap<string, string>): string {
  let code = source;
  // 前の位置がずれないよう、後ろから書き換える
  for (const { from, to, name } of findUses(source).reverse()) {
    const next = names.get(name);
    if (next !== undefined) code = `${code.slice(0, from)}"${escapeAttr(next)}"${code.slice(to)}`;
  }
  return code;
}

/** 共通部品を呼び出している場所の数 */
export const countUses = (project: Project, name: string): number =>
  project.entries.reduce((sum, { code }) => sum + listUseNames(code).filter((use) => use === name).length, 0);

/** name が base と同じか、uniqueName で base に番号を付けた名前か */
export const isNumbered = (name: string, base: string): boolean =>
  name === base ||
  (/ \(\d+\)$/.test(name) && name.replace(/ \(\d+\)$/, "") === base.replace(/ \(\d+\)$/, ""));

/** 重ならない名前にする。「ログイン」があれば「ログイン (2)」 */
export function uniqueName(name: string, used: readonly string[]): string {
  if (!used.includes(name)) return name;
  const base = name.replace(/ \(\d+\)$/, "");
  let number = 2;
  while (used.includes(`${base} (${number})`)) number++;
  return `${base} (${number})`;
}

/** 前の項目との間の、改行までの空白 */
const LEAD = /^[ \t\n]*\n/;

/** 先頭の項目だけ前の空行がないことが多いため、空白は場所のほうに残す */
function withLead(entry: ProjectEntry, place: ProjectEntry): ProjectEntry {
  const lead = LEAD.exec(place.before)?.[0];
  return lead !== undefined && LEAD.test(entry.before)
    ? { ...entry, before: entry.before.replace(LEAD, () => lead) }
    : entry;
}

/** 中身のない <project /> を、項目を入れられる形にする */
function open(project: Project): Project {
  if (project.head !== "") return project;
  const { node } = listTags(project.tail)[0];
  return {
    ...project,
    head: `${project.tail.slice(0, node.to - 2).trimEnd()}>`,
    tail: `\n</project>${project.tail.slice(node.to)}`,
  };
}

/** 項目に付けるコメント */
interface Notes {
  /** 直前に、1つずつ行を分けて書く */
  comments: readonly string[];
  /** 同じ行の後ろに書く */
  after: string;
}

function insert(project: Project, index: number, kind: EntryKind, code: string, notes?: Notes) {
  const { head, entries, tail, nextId } = open(project);
  const indent = entries.find((entry) => entry.indent !== "")?.indent ?? DEFAULT_INDENT;
  const comments = (notes?.comments ?? []).map((comment) => `${comment.replace(/\n(?=[^\n])/g, `\n${indent}`)}\n${indent}`);
  const entry: ProjectEntry = {
    id: nextId,
    kind,
    code,
    indent,
    before: `${index === 0 ? "\n" : "\n\n"}${indent}${comments.join("")}`,
    after: notes?.after ?? "",
    original: null,
  };
  const following = entries.slice(index);
  // 先頭に入れたときは、次の項目との間に空行を置く
  if (index === 0 && following.length > 0 && !/^[ \t]*\n[ \t]*\n/.test(following[0].before)) {
    following[0] = { ...following[0], before: `\n${following[0].before}` };
  }
  return {
    project: {
      head,
      entries: [...entries.slice(0, index), entry, ...following],
      tail: /^[^<]*\n|\n[ \t]*<\/project/.test(tail) ? tail : `\n${tail}`,
      nextId: nextId + 1,
    },
    id: nextId,
  };
}

/** 同じ種類の最後に加える。最初の共通部品は、画面より前に置く */
export function addEntry(project: Project, kind: EntryKind, code: string, notes?: Notes) {
  const last = project.entries.map((entry) => entry.kind).lastIndexOf(kind);
  const index = last >= 0 ? last + 1 : kind === "component" ? 0 : project.entries.length;
  return insert(project, index, kind, code, notes);
}

/** すぐ下に、別の名前で加える */
export function duplicateEntry(project: Project, id: number, name: string) {
  const index = project.entries.findIndex((entry) => entry.id === id);
  const { kind, code } = project.entries[index];
  return insert(project, index + 1, kind, setName(code, name));
}

/** 名前を変える。共通部品なら、呼び出している use も書き換える */
export function renameEntry(project: Project, id: number, oldName: string, name: string): Project {
  const target = project.entries.find((entry) => entry.id === id)!;
  // 同じ名前の共通部品が複数あるとき、呼び出されているのは最初のもの
  const first = project.entries.find(
    ({ kind, code }) => kind === "component" && readName(code) === oldName,
  );
  const renamesUses = target.kind === "component" && oldName !== "" && first?.id === id;
  const entries = project.entries.map((entry) => {
    let { code } = entry;
    if (entry.id === id) code = setName(code, name);
    if (renamesUses) code = renameUses(code, new Map([[oldName, name]]));
    return code === entry.code ? entry : { ...entry, code };
  });
  return { ...project, entries };
}

/** 最初の要素の name。書かれていなければ空文字 */
export function readName(source: string): string {
  const tag = listTags(source)[0]?.node;
  const value = tag && findAttr(source, tag, "name")?.value;
  return value ? normalize(unescapeAttr(source.slice(value.from + 1, value.to - 1))) : "";
}

export function renameProject(project: Project, name: string): Project {
  return project.head === ""
    ? { ...project, tail: setName(project.tail, name) }
    : { ...project, head: setName(project.head, name) };
}

/** 同じ種類の中で、前後に動かせる相手の位置。なければ -1 */
function findNeighbor({ entries }: Project, id: number, direction: -1 | 1): number {
  const index = entries.findIndex((entry) => entry.id === id);
  const { kind } = entries[index];
  for (let i = index + direction; i >= 0 && i < entries.length; i += direction) {
    if (entries[i].kind === kind) return i;
  }
  return -1;
}

/** 同じ種類の中で、1つ前か後と入れ替える */
export function moveEntry(project: Project, id: number, direction: -1 | 1): Project {
  const from = project.entries.findIndex((entry) => entry.id === id);
  const to = findNeighbor(project, id, direction);
  if (to < 0) return project;
  const entries = [...project.entries];
  entries[to] = withLead(project.entries[from], project.entries[to]);
  entries[from] = withLead(project.entries[to], project.entries[from]);
  return { ...project, entries };
}

/** 消す。付いているコメントも一緒に消える。next は、代わりに選ぶ項目 */
export function removeEntry(project: Project, id: number): { project: Project; next: number | null } {
  const index = project.entries.findIndex((entry) => entry.id === id);
  const neighbor = Math.max(findNeighbor(project, id, 1), findNeighbor(project, id, -1));
  const entries = project.entries.filter((entry) => entry.id !== id);
  if (index === 0 && entries.length > 0) entries[0] = withLead(entries[0], project.entries[0]);
  return {
    project: { ...project, entries },
    next: project.entries[neighbor]?.id ?? entries[0]?.id ?? null,
  };
}

/** 項目に付いているコメントがあるか */
export const hasComment = ({ before, after }: ProjectEntry) => `${before}${after}`.includes("<!--");

/** .wfdata の内容を、プロジェクトの中に置く形にする。画面の外のコメントは、画面と一緒に残す */
export function takeScreen(source: string): string {
  let code = source.replace(/^\s*<\?xml[^]*?\?>/, "").trim();
  // version は最上位の要素に書く決まりのため、<project> に移す
  const tag = listTags(code)[0];
  const version = tag?.name === "screen" && findAttr(code, tag.node, "version")?.attr;
  if (version) code = code.slice(0, version.from).trimEnd() + code.slice(version.to);
  return code;
}

/** 貼り付けた画面を、プロジェクトの中に置く形にする。全体が字下げされていれば除く */
export function takePasted(source: string): string {
  const indent = /^[ \t]*/.exec(source)![0];
  return takeScreen(source.split("\n").map((line) => (line.startsWith(indent) ? line.slice(indent.length) : line)).join("\n"));
}

/** .wfdata の内容を入れたプロジェクトを作る */
export function wrapScreen(source: string): Project {
  const empty = { head: '<project version="1" name="無題">', entries: [], tail: "\n</project>\n", nextId: 0 };
  return addEntry(empty, "screen", takeScreen(source)).project;
}
