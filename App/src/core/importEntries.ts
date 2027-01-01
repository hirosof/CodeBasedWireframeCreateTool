import type { EntryKind, Project, ProjectEntry } from "./project";
import { appendVars, listVarCodes, listVarUses, readVars } from "./vars";
import {
  addEntry,
  isNumbered,
  listUseNames,
  readFolder,
  readName,
  renameUses,
  setFolder,
  setName,
  uniqueName,
} from "./projectEdit";

/*
 * ほかのプロジェクトの画面と共通部品を、今のプロジェクトに写す。
 * 元のファイルは参照しないため、呼び出している共通部品も一緒に写す。
 */

/** 取り込む候補の1つ */
export interface ImportItem {
  id: number;
  kind: EntryKind;
  /** 書かれていなければ空文字 */
  name: string;
  /** 元のプロジェクトで入れているフォルダー。入れていなければ空文字 */
  folder: string;
  /** 選んだか、選んだものに使われているか */
  included: boolean;
  /** 選んだほかの項目に使われていて外せないとき、使っている項目の名前。それ以外は null */
  usedBy: string | null;
  /** 名前が重なるために付け直す名前。変えないときは null */
  newName: string | null;
  /** 同じ共通部品がすでにあるため、追加せずに使うときの、その名前。なければ null */
  existing: string | null;
}

type NamedEntry = ProjectEntry & { kind: EntryKind };
/** 全体の値を除いた、画面と共通部品 */
const listNamed = (entries: readonly ProjectEntry[]) =>
  entries.filter((entry): entry is NamedEntry => entry.kind !== "vars");

/** 一緒に取り込む、全体の値 */
export interface ImportVar {
  name: string;
  /** 今のプロジェクトにある、違う値。あれば、そちらを使う。同じ名前がなければ null */
  current: string | null;
}

interface Source {
  entry: NamedEntry;
  name: string;
  uses: string[];
}

const readSources = (entries: readonly ProjectEntry[]): Source[] =>
  listNamed(entries).map((entry) => ({ entry, name: readName(entry.code), uses: listUseNames(entry.code) }));

/** 名前で呼び出される共通部品。同じ名前が複数あれば、最初のもの */
function callable(sources: readonly Source[]): Map<string, Source> {
  const found = new Map<string, Source>();
  for (const source of sources) {
    if (source.entry.kind === "component" && source.name !== "" && !found.has(source.name)) {
      found.set(source.name, source);
    }
  }
  return found;
}

/** source が、直接または間接に呼び出している共通部品 */
function reach(source: Source, components: ReadonlyMap<string, Source>): Set<Source> {
  const found = new Set<Source>();
  const rest = [...source.uses];
  for (let name = rest.pop(); name !== undefined; name = rest.pop()) {
    const component = components.get(name);
    if (!component || found.has(component)) continue;
    found.add(component);
    rest.push(...component.uses);
  }
  return found;
}

/** 自分の名前、フォルダー、呼び出している名前、字下げを除いたコード */
function shapeOf({ entry, uses }: Source): string {
  const code = renameUses(setFolder(setName(entry.code, ""), ""), new Map(uses.map((use) => [use, ""])));
  return code
    .split("\n")
    .map((line) => line.trim())
    .join("\n");
}

/**
 * 取り込む共通部品と同じ、今ある共通部品の名前。前に取り込んだときに番号を付けたものも探す。
 * 呼び出している共通部品まで同じものだけを、同じとみなす。
 */
function findSame(incoming: ReadonlyMap<string, Source>, current: ReadonlyMap<string, Source>): Map<string, string> {
  const shapes = new Map([...current].map(([name, source]) => [name, shapeOf(source)]));
  /** 取り込むものごとの、同じかもしれない今ある共通部品 */
  const candidates = new Map(
    [...incoming].map(([name, source]) => {
      const shape = shapeOf(source);
      const found = [...current.keys()].filter((other) => isNumbered(other, name) && shapes.get(other) === shape);
      // 同じ名前のものがあれば、番号の付いたものより先に使う
      return [name, new Set(found.sort((a, b) => Number(b === name) - Number(a === name)))];
    }),
  );
  const matches = (use: string, other: string) => candidates.get(use)?.has(other) ?? use === other;
  // 違うものを呼び出していれば、同じ書き方でも別のものとして除く
  for (let changed = true; changed; ) {
    changed = false;
    for (const [name, others] of candidates) {
      const { uses } = incoming.get(name)!;
      for (const other of others) {
        const otherUses = current.get(other)!.uses;
        if (uses.every((use, n) => matches(use, otherUses[n]))) continue;
        others.delete(other);
        changed = true;
      }
    }
  }
  return new Map([...candidates].flatMap(([name, [first]]) => (first === undefined ? [] : [[name, first]])));
}

/** 選んだものから、取り込むときの動きを決める。entries は、元のファイルでの順 */
export function planImport(
  project: Project,
  entries: readonly ProjectEntry[],
  selected: ReadonlySet<number>,
): ImportItem[] {
  const sources = readSources(entries);
  const components = callable(sources);
  const currentSources = readSources(project.entries);
  const same = findSame(components, callable(currentSources));

  const chosen = sources.filter(({ entry }) => selected.has(entry.id));
  /** 選んだほかの項目に使われているもの */
  const needed = new Set<Source>();
  for (const source of chosen) {
    for (const component of reach(source, components)) {
      if (component !== source) needed.add(component);
    }
  }
  const included = new Set([...chosen, ...needed]);

  const names = { screen: [] as string[], component: [] as string[] };
  for (const { entry, name } of currentSources) names[entry.kind].push(name);
  // 番号を付けた名前が、後から加えるものと重ならないよう、変えずに済む名前を先に決める
  const keeps = new Set<Source>();
  for (const source of included) {
    const { entry, name } = source;
    if (name === "" || names[entry.kind].includes(name)) continue;
    names[entry.kind].push(name);
    keeps.add(source);
  }

  return sources.map((source) => {
    const { entry, name } = source;
    const folder = readFolder(entry.code);
    const item = { id: entry.id, kind: entry.kind, name, folder, included: included.has(source) };
    const existing = components.get(name) === source ? (same.get(name) ?? null) : null;
    let newName: string | null = null;
    if (item.included && existing === null && name !== "" && !keeps.has(source)) {
      newName = uniqueName(name, names[entry.kind]);
      names[entry.kind].push(newName);
    }
    const user = needed.has(source)
      ? sources.find((other) => other !== source && included.has(other) && other.uses.includes(name))
      : undefined;
    return { ...item, usedBy: user ? user.name || "名前なし" : null, newName, existing };
  });
}

/**
 * 加える画面と共通部品が使っている、全体の値。今のプロジェクトに同じ値があるものは除く。
 * 全体でそろえるための値なので、違う値があっても、別の名前では加えない。
 */
export function planVars(project: Project, entries: readonly ProjectEntry[], items: readonly ImportItem[]): ImportVar[] {
  const incoming = readVars(entries);
  const own = readVars(project.entries);
  // 今の値が壊れていると、同じ名前があるか確かめられない
  if (incoming === null || incoming === "broken" || own === "broken") return [];
  const added = new Set(items.filter(({ included, existing }) => included && existing === null).map(({ id }) => id));
  const used = new Set(entries.filter(({ id }) => added.has(id)).flatMap(({ code }) => listVarUses(code, incoming)));
  return [...incoming].flatMap(([name, { value }]) => {
    const current = own?.get(name)?.value ?? null;
    return used.has(name) && current !== value ? [{ name, current }] : [];
  });
}

/** 新しく加える数。すでにあるものは数えない */
export const countAdded = (items: readonly ImportItem[]): number =>
  items.filter(({ included, existing }) => included && existing === null).length;

/** 元のファイルの <var> を、書き方のまま加える。<vars> がなければ作る */
function addVars(project: Project, entries: readonly ProjectEntry[], names: readonly string[]): Project {
  const codes = listVarCodes(entries.find(({ kind }) => kind === "vars")!.code);
  const wanted = names.map((name) => codes.get(name)!);
  const own = project.entries.find(({ kind }) => kind === "vars");
  if (!own) return addEntry(project, "vars", appendVars("<vars />", wanted)).project;
  const changed = { ...own, code: appendVars(own.code, wanted) };
  return { ...project, entries: project.entries.map((entry) => (entry === own ? changed : entry)) };
}

/** 選んだものを加える。id は、加えた最初の画面。画面がなければ最初の共通部品、何も加えなければ null */
export function importEntries(
  project: Project,
  entries: readonly ProjectEntry[],
  selected: ReadonlySet<number>,
): { project: Project; id: number | null } {
  const items = planImport(project, entries, selected);
  /** 呼び出される共通部品の、名前の変わり方 */
  const renamed = new Map<string, string>();
  const seen = new Set<string>();
  for (const { kind, name, newName, existing } of items) {
    if (kind !== "component" || seen.has(name)) continue;
    seen.add(name);
    renamed.set(name, newName ?? existing ?? name);
  }

  const wanted = planVars(project, entries, items).filter(({ current }) => current === null);
  let result = wanted.length > 0 ? addVars(project, entries, wanted.map(({ name }) => name)) : project;
  const named = listNamed(entries);
  const added: { kind: EntryKind; id: number }[] = [];
  items.forEach(({ kind, folder, included, existing, newName }, i) => {
    if (!included || existing !== null) return;
    // 前後のコメントは、コード欄に出ず気づけないため、入れない
    const code = renameUses(named[i].code, renamed);
    // 今あるフォルダーに入るなら、その最後に置く
    const inside = folder === "" ? [] : result.entries.filter((entry) => entry.kind === kind && readFolder(entry.code) === folder);
    const place = { name: folder, ids: inside.map(({ id }) => id) };
    const next = addEntry(result, kind, newName === null ? code : setName(code, newName), place);
    result = next.project;
    added.push({ kind, id: next.id });
  });
  const first = added.find(({ kind }) => kind === "screen") ?? added[0];
  return { project: result, id: first?.id ?? null };
}

