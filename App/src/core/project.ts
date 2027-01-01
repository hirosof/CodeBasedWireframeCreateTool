import type { SyntaxNode } from "@lezer/common";
import { parser } from "@lezer/xml";
import type { Diagnostic, Screen, SlotKind } from "./model";
import { parseComponent, parseScreen } from "./parse";
import type { CallableComponent, FindComponent } from "./parse";
import { showSlots } from "./slots";
import { DEVICES } from "./spec";
import { readParams } from "./template";
import type { Params } from "./template";
import { VARS_LABEL, parseVars } from "./vars";
import type { Vars } from "./vars";
import { parseXml } from "./xml";
import type { XmlElement } from "./xml";

/** 名前を付けて並べるもの */
export type EntryKind = "screen" | "component";
/** コードを分けて編集するもの。vars は、全体で使える値 */
export type CodeKind = EntryKind | "vars";

/** 検査に必要な部分 */
export type EntrySource = Pick<ProjectEntry, "id" | "kind" | "code">;

/** プロジェクトの中の、1つの画面か共通部品。または、全体で使える値 */
export interface ProjectEntry {
  /** プロジェクトの中で変わらない番号 */
  id: number;
  kind: CodeKind;
  /** コード欄に表示する XML。ファイルでの字下げを除いたもの */
  code: string;
  /** ファイルでの字下げ */
  indent: string;
  /** 直前にある空白とコメント。並べ替えても一緒に動かす */
  before: string;
  /** 同じ行の後ろに書かれたコメント */
  after: string;
  /** 読み込んだときの code と、ファイルでの元の書き方。code が同じなら元の書き方で保存する */
  original: { code: string; raw: string } | null;
}

export interface Project {
  /** 最初の要素より前（<project> の開始タグまで） */
  head: string;
  entries: ProjectEntry[];
  /** 最後の要素より後（</project> から） */
  tail: string;
  /** 次に加える項目の番号。消した項目の番号は使い回さない */
  nextId: number;
}

/** 同じ行に続く空白とコメント。その行がコメント以外で終わらなければ一致しない */
const LINE_REST = /^(?:[ \t]|<!--[^]*?-->)*(?=\n)/;

/** 2行目以降から、ファイルでの字下げを除く */
function dedent(raw: string, indent: string): string {
  if (indent === "") return raw;
  return raw
    .split("\n")
    .map((line, i) => (i > 0 && line.startsWith(indent) ? line.slice(indent.length) : line))
    .join("\n");
}

function restoreIndent(code: string, indent: string): string {
  return code
    .split("\n")
    .map((line, i) => (i > 0 && line.trim() !== "" ? indent + line : line))
    .join("\n");
}

/**
 * .wfproj を画面と共通部品に分ける。joinProject で元に戻せる。
 * 壊れているなど、分けられないときは理由を返す。
 */
export function splitProject(source: string): { project: Project } | { errors: Diagnostic[] } {
  const { root, errors } = parseXml(source, "project");
  if (!root) return { errors };
  if (root.name !== "project") {
    const message = `最上位の要素は <project> にしてください（現在は <${root.name}>）`;
    return { errors: [{ ...root.nameSpan, severity: "error", message }] };
  }

  const elements: (XmlElement & { name: CodeKind })[] = [];
  const isEntry = (element: XmlElement): element is XmlElement & { name: CodeKind } =>
    ["screen", "component", "vars"].includes(element.name);
  for (const child of root.children) {
    if (child.kind === "element" && isEntry(child)) {
      elements.push(child);
    } else if (child.kind === "element" || child.text.trim() !== "") {
      const message = "<project> の直下に書けるのは <screen>、<component>、<vars> だけです";
      const { from, to } = child.kind === "element" ? child.nameSpan : child.span;
      errors.push({ from, to, severity: "error", message });
    }
  }
  if (errors.length > 0) return { errors };

  const open = parser.parse(source).topNode.getChild("Element")!.getChild("OpenTag");
  // 中身のない <project /> は、画面を追加できるよう、読み込んだ形のまま末尾に残す
  if (!open) return { project: { head: "", entries: [], tail: source, nextId: 0 } };

  /** 直前の要素と同じ行に書かれたものは、前の側に含める */
  const restOfLine = (from: number) => LINE_REST.exec(source.slice(from))?.[0] ?? "";
  let position = open.to + restOfLine(open.to).length;
  const head = source.slice(0, position);
  const entries = elements.map(({ name, span }, id): ProjectEntry => {
    const before = source.slice(position, span.from);
    const indent = /(?:^|\n)([ \t]*)$/.exec(before)?.[1] ?? "";
    const raw = source.slice(span.from, span.to);
    const code = dedent(raw, indent);
    const after = restOfLine(span.to);
    position = span.to + after.length;
    return { id, kind: name, code, indent, before, after, original: { code, raw } };
  });
  return { project: { head, entries, tail: source.slice(position), nextId: entries.length } };
}

/** ファイルに保存する内容を作る。変えていない部分は、読み込んだときと同じになる */
export function joinProject({ head, entries, tail }: Omit<Project, "nextId">): string {
  const body = entries.map(({ code, indent, before, after, original }) => {
    const raw = code === original?.code ? original.raw : restoreIndent(code, indent);
    return before + raw + after;
  });
  return head + body.join("") + tail;
}

export const normalize = (text: string) => text.replace(/[ \t\r\n]+/g, " ").trim();
const readAttr = (element: XmlElement | null, name: string) =>
  normalize(element?.attrs.find((attr) => attr.name === name)?.value ?? "");
export const nameOf = (element: XmlElement | null) => readAttr(element, "name");

const projectRoot = ({ head, tail }: Project) =>
  parseXml(head === "" ? tail : `${head}</project>`).root;

/** プロジェクトの名前。書かれていなければ空文字 */
export const projectName = (project: Project): string => nameOf(projectRoot(project));

/** ファイル名に使うプロジェクトの名前。exportName がなければ name */
export function projectFileTitle(project: Project): string {
  const root = projectRoot(project);
  return readAttr(root, "exportName") || nameOf(root);
}

export interface EntryResult {
  /** 一覧に出す名前。書かれていなければ空文字 */
  name: string;
  /** 一覧で入れるフォルダーの名前。入れなければ空文字 */
  folder: string;
  /** ファイル名に使う名前。exportName がなければ name */
  fileTitle: string;
  /** XML として壊れている場合は null。共通部品は、単独で表示するための画面にする */
  screen: Screen | null;
  /** XML として壊れているか */
  broken: boolean;
  /** <vars> の値。壊れている間は、直前の正常な内容。画面と共通部品では null */
  vars: Vars | null;
  /** 共通部品に渡せる値。壊れている間は、直前の正常な内容から読む */
  params: Params;
  /** 共通部品の差し込み口の名前と、入るもの。書いた順に並べ、params と同じく壊れている間も残す */
  slots: ReadonlyMap<string, SlotKind>;
  diagnostics: Diagnostic[];
}

/** 書きかけの XML から、最上位の要素の属性を読む */
function guessAttr(code: string, name: string): string | null {
  const element = parser.parse(code).topNode.getChild("Element");
  const tag = element?.getChild("OpenTag") ?? element?.getChild("SelfClosingTag");
  const slice = (node: SyntaxNode | null) => (node ? code.slice(node.from, node.to) : "");
  for (const attr of tag?.getChildren("Attribute") ?? []) {
    const value = attr.getChild("AttributeValue");
    if (slice(attr.getChild("AttributeName")) === name && value) {
      return normalize(slice(value).slice(1, -1));
    }
  }
  return null;
}

/** 画面ごとに分けられないプロジェクトの、ファイル名に使う名前 */
export const guessFileTitle = (code: string): string =>
  guessAttr(code, "exportName") || guessAttr(code, "name") || "";

/** 1画面のファイルの、ファイル名に使う名前。exportName がなければ name */
export function screenFileTitle(code: string): string {
  const { root } = parseXml(code);
  return root ? readAttr(root, "exportName") || nameOf(root) : guessFileTitle(code);
}

/** 呼び出している共通部品の名前 */
function listUses(element: XmlElement): string[] {
  const own = element.attrs.find((attr) => attr.name === "component")?.value;
  return [
    ...(element.name === "use" && own !== undefined ? [normalize(own)] : []),
    ...element.children.flatMap((child) => (child.kind === "element" ? listUses(child) : [])),
  ];
}

interface Parsed {
  code: string;
  root: XmlElement;
}

/**
 * プロジェクト全体を検査し、画面ごとの表示内容を作る関数を用意する。
 * 壊れた画面や共通部品の、直前の正常な内容を覚えておくため、ファイルごとに作り直す。
 */
export function createProjectParser() {
  const lastGood = new Map<number, Parsed>();
  const lastSlots = new Map<number, EntryResult["slots"]>();
  const lastNames = new Map<number, string>();
  const lastFolders = new Map<number, string>();
  const lastVars = new Map<number, Vars>();

  /** 1画面のファイルでは、フォルダーに分けないため、inProject を false にする */
  return function parseProject(entries: readonly EntrySource[], inProject = true): Map<number, EntryResult> {
    const names = new Map<number, string>();
    const folders = new Map<number, string>();
    const roots = new Map<number, XmlElement>();
    /** 全体で使える値。<vars> が複数あれば、最初のもの */
    let vars: Vars | null = null;
    const varsId = entries.find(({ kind }) => kind === "vars")?.id;
    const varsProblems = new Map<number, Diagnostic[]>();
    const brokenVars = new Map<number, boolean>();
    for (const { id, kind, code } of entries) {
      if (kind === "vars") {
        const parsed = parseVars(code);
        if (parsed.vars) lastVars.set(id, parsed.vars);
        if (id === varsId) vars = lastVars.get(id) ?? null;
        const extra = "<vars> が、ほかにもあります。最初のものを使います";
        const from = Math.max(code.indexOf("<vars"), 0) + 1;
        const warning: Diagnostic = { from, to: from + 4, severity: "warning", message: extra };
        varsProblems.set(id, id === varsId ? parsed.diagnostics : [warning, ...parsed.diagnostics]);
        brokenVars.set(id, parsed.vars === null);
        continue;
      }
      const { root } = parseXml(code, kind);
      if (root?.name === kind) {
        roots.set(id, root);
        lastGood.set(id, { code, root });
      }
      const name = root
        ? nameOf(root)
        : (guessAttr(code, "name") ?? lastNames.get(id) ?? "");
      names.set(id, name);
      lastNames.set(id, name);
      // 書きかけの間に項目が動かないよう、直前のフォルダーに置いておく
      const folder = root ? readAttr(root, "folder") : (lastFolders.get(id) ?? guessAttr(code, "folder") ?? "");
      folders.set(id, inProject ? folder : "");
      lastFolders.set(id, folder);
    }

    /** 名前で呼び出される共通部品。同じ名前が複数あれば、最初のもの */
    const components = new Map<string, Parsed | null>();
    for (const { id, kind } of entries) {
      const name = names.get(id)!;
      if (kind === "component" && name !== "" && !components.has(name)) {
        components.set(name, lastGood.get(id) ?? null);
      }
    }
    /** 直接または間接に呼び出している共通部品の名前 */
    function reach(starts: readonly string[]): Set<string> {
      const found = new Set<string>();
      const rest = [...starts];
      for (let name = rest.pop(); name !== undefined; name = rest.pop()) {
        if (found.has(name)) continue;
        found.add(name);
        const component = components.get(name);
        if (component) rest.push(...listUses(component.root));
      }
      return found;
    }

    /** 値を渡せる形にする。渡した値ごとに、中身を作り直す */
    function createCallable(code: string, find: FindComponent): CallableComponent | "broken" {
      const { content, params, slots, turns, diagnostics } = parseComponent(code, find, undefined, vars);
      if (!content) return "broken";
      const isKnown = (problem: Diagnostic) =>
        diagnostics.some(({ from, to, message }) => from === problem.from && to === problem.to && message === problem.message);
      const called = new Map<string, ReturnType<CallableComponent["call"]>>();
      return {
        params,
        slots,
        call(passed) {
          if (passed.size === 0) return { content, turns, problems: [] };
          const key = JSON.stringify([...passed]);
          let result = called.get(key);
          if (!result) {
            const parsed = parseComponent(code, find, passed, vars);
            // 既定の値でも出る誤りは、共通部品の側に出す
            const problems = parsed.diagnostics.filter((d) => !isKnown(d));
            result = { content: parsed.content!, turns: parsed.turns, problems };
            called.set(key, result);
          }
          return result;
        },
      };
    }

    const callables = new Map<string, ReturnType<FindComponent>>();
    /** from は、呼び出す側の共通部品の名前。画面から呼び出すときは null */
    const findFrom =
      (from: string | null): FindComponent =>
      (name) => {
        const component = components.get(name);
        if (component === undefined) return "unknown";
        if (component === null) return "broken";
        if (from !== null && from !== "" && reach([name]).has(from)) return "cycle";
        let callable = callables.get(name);
        if (callable === undefined) {
          callable = createCallable(component.code, findFrom(name));
          callables.set(name, callable);
        }
        return callable;
      };

    const screens = entries
      .filter(({ kind }) => kind === "screen")
      .map(({ id }) => lastGood.get(id))
      .filter((screen) => screen !== undefined)
      .map(({ code, root }) => ({ uses: reach(listUses(root)), code }));
    /** 幅の指定がない共通部品を、単独で表示する幅。使っている最初の画面に合わせる */
    function componentWidth(name: string): number {
      const user = screens.find(({ uses }) => uses.has(name));
      return (user && parseScreen(user.code, undefined, vars).screen?.width) ?? DEVICES.desktop.width;
    }

    const seen = new Set<string>();
    return new Map(
      entries.map(({ id, kind, code }): [number, EntryResult] => {
        if (kind === "vars") {
          const own = { name: VARS_LABEL, folder: "", fileTitle: VARS_LABEL, params: new Map(), slots: new Map(), screen: null };
          const broken = brokenVars.get(id)!;
          return [id, { ...own, broken, vars: lastVars.get(id) ?? null, diagnostics: varsProblems.get(id)! }];
        }
        const name = names.get(id)!;
        const root = roots.get(id);
        let result: Omit<EntryResult, "name" | "folder" | "fileTitle" | "params" | "slots" | "broken" | "vars">;
        if (kind === "screen") {
          result = parseScreen(code, findFrom(null), vars);
        } else {
          const { content, slots, preview, diagnostics } = parseComponent(code, findFrom(name), undefined, vars);
          if (content) lastSlots.set(id, slots);
          const screen = root &&
            content && {
              ...showSlots(content),
              span: root.span,
              name,
              frame: null,
              minHeight: null,
              maxHeight: null,
              width: preview.width ?? componentWidth(name),
              height: preview.height,
            };
          result = { screen: screen ?? null, diagnostics };
        }

        const add = (severity: Diagnostic["severity"], message: string, attrName = "name") => {
          if (!root) return;
          const { from, to } = root.attrs.find((attr) => attr.name === attrName)?.span ?? root.nameSpan;
          const added: Diagnostic = { from, to, severity, message };
          const diagnostics = [...result.diagnostics, added].sort((a, b) => a.from - b.from);
          result = { ...result, diagnostics };
        };
        const label = kind === "screen" ? "画面" : "共通部品";
        const key = `${kind} ${name}`;
        if (name !== "" && seen.has(key)) add("error", `「${name}」という名前の${label}が、ほかにもあります`);
        if (name === "" && kind === "component") {
          add("warning", "共通部品には「name」を付けてください。名前がないと呼び出せません");
        }
        seen.add(key);
        const folder = folders.get(id)!;
        if (folder.includes("/")) {
          add("warning", "「folder」の名前に「/」は使えません。フォルダーの中に、フォルダーは作れません", "folder");
        }
        const exportName = root ? readAttr(root, "exportName") : guessAttr(code, "exportName");
        const good = kind === "component" ? lastGood.get(id) : undefined;
        const params: Params = good ? readParams(good.root, vars) : new Map();
        const slots: EntryResult["slots"] = lastSlots.get(id) ?? new Map();
        return [id, { name, folder, fileTitle: exportName || name, params, slots, broken: result.screen === null, vars: null, ...result }];
      }),
    );
  };
}
