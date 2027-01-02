import type { ImportKind } from "../core/exchange";
import { groupByFolder } from "../core/folders";
import { importEntries } from "../core/importEntries";
import { newComponentCode, newScreenCode } from "../core/newFile";
import type { EntryKind, Project, ProjectEntry } from "../core/project";
import { projectName, splitProject } from "../core/project";
import {
  addEntry,
  countUses,
  countVarUses,
  duplicateEntry,
  hasComment,
  moveEntry,
  moveToFolder,
  raiseFolder,
  removeEntry,
  renameEntry,
  renameFolder as renameFolderOf,
  readFolder,
  readName,
  renameProject,
  setName,
  takePasted,
  uniqueName,
  wrapScreen,
} from "../core/projectEdit";
import type { Folder } from "../core/projectEdit";
import { NEW_VARS, VARS_LABEL } from "../core/vars";
import type { useDocument } from "../document/useDocument";
import { ask } from "./useConfirm";
import type { EntryView, useEntries } from "./useEntries";
import { askImport } from "./useImportPrompt";
import { askName } from "./useNamePrompt";
import { askNewScreen } from "./useNewPrompt";
import { askPasteInto } from "./usePastePrompt";

export const KIND_LABELS = { screen: "画面", component: "共通部品" } as const;

/** 名前を付けて並べるもの。全体の値を除く */
export type NamedView = EntryView & { kind: EntryKind };

type Doc = Pick<
  ReturnType<typeof useDocument>,
  "code" | "project" | "selected" | "updateProject" | "replaceProject" | "file" | "convert" | "pickImport"
>;

/** 一覧の「＋」と「…」から行う操作 */
export function useEntryActions(doc: Doc, { items, refresh }: ReturnType<typeof useEntries>) {
  const namesOf = (kind: EntryKind, except?: number) =>
    items.value.filter((item) => item.kind === kind && item.id !== except).map(({ name }) => name);

  const validateFor = (kind: EntryKind, except?: number) => (name: string) =>
    namesOf(kind, except).includes(name) ? `「${name}」という${KIND_LABELS[kind]}は、すでにあります` : null;

  /** 今あるフォルダーを、一覧の順に並べる */
  const foldersOf = (kind: EntryKind): Folder[] =>
    groupByFolder(items.value.filter((item) => item.kind === kind)).folders.map(({ name, items: inside }) => ({
      name,
      ids: inside.map(({ id }) => id),
    }));
  const findFolder = (kind: EntryKind, name: string): Folder =>
    foldersOf(kind).find((folder) => folder.name === name) ?? { name, ids: [] };
  const folderOf = (id: number) => items.value.find((item) => item.id === id)?.folder ?? "";

  function apply(project: Project, id = doc.selected.value) {
    doc.updateProject(project, id);
    refresh();
  }

  /** 加える画面か共通部品の、名前などを聞いて最初のコードを作る。取り消されたら null */
  async function askCode(kind: EntryKind): Promise<string | null> {
    const validate = validateFor(kind);
    if (kind === "screen") {
      const screen = await askNewScreen({
        initialName: uniqueName("無題", namesOf(kind)),
        validate,
      });
      return screen && newScreenCode(screen);
    }
    const name = await askName({
      title: "共通部品の追加",
      action: "追加",
      initial: uniqueName("部品", namesOf(kind)),
      validate,
    });
    return name === null ? null : newComponentCode(name);
  }

  /** ほかと名前が重なれば、番号を付けて変える */
  function withUniqueName(kind: EntryKind, code: string): string {
    const name = readName(code);
    const unique = name === "" ? name : uniqueName(name, namesOf(kind));
    return unique === name ? code : setName(code, unique);
  }

  /** 貼ったコードを、今のプロジェクトに入れる。プロジェクトなら、確認して全体を置き換えるか、選んで取り込む */
  async function paste() {
    if (!doc.project.value) return;
    const answered = await askPasteInto(doc.project.value);
    if (!answered) return;
    const { pasted, mode } = answered;
    if (pasted.kind === "screen") {
      addCode("screen", withUniqueName("screen", takePasted(pasted.code)));
      return;
    }
    if (pasted.kind === "component") {
      importInto(doc.project.value, pasted.entries, new Set(pasted.entries.map(({ id }) => id)));
      return;
    }
    if (mode === "import") {
      await chooseAndImport("both", null, pasted.entries);
      return;
    }
    const result = splitProject(pasted.code);
    if (!("project" in result)) return;
    const { name } = doc.file.value;
    const answer = await ask(
      "プロジェクト全体を置き換えますか？",
      `今の画面、共通部品、全体の値はすべて消え、貼ったコードの内容になります。この操作は、Ctrl+Z では戻せません。${name === null ? "" : `保存するまで、「${name}」は変わりません。`}`,
      [
        { label: "置き換える", value: "replace", primary: true },
        { label: "キャンセル", value: "cancel" },
      ],
    );
    if (answer === "replace") doc.replaceProject(result.project);
  }

  /** 1画面のファイルなら、プロジェクトに変えてよいか確かめる。変えるのは、加えるものが決まってから */
  async function confirmConvert(kind: ImportKind): Promise<boolean> {
    if (doc.project.value) return true;
    const answer = await ask(
      "プロジェクトに変えますか？",
      `${KIND_LABELS[kind === "both" ? "screen" : kind]}を追加するには、今の画面を入れた新しいプロジェクト（.wfproj）に変えます。元の .wfdata ファイルは残ります。`,
      [
        { label: "プロジェクトに変える", value: "convert", primary: true },
        { label: "キャンセル", value: "cancel" },
      ],
    );
    return answer === "convert";
  }

  function addCode(kind: EntryKind, code: string, folder = readFolder(code)) {
    // 名前の入力やファイルの選択を取り消したときは、.wfdata のまま残す
    if (!doc.project.value) doc.convert(wrapScreen(doc.code.value));
    const place = folder === "" ? undefined : findFolder(kind, folder);
    const { project, id } = addEntry(doc.project.value!, kind, code, place);
    apply(project, id);
  }

  function importInto(base: Project, entries: readonly ProjectEntry[], selected: ReadonlySet<number>) {
    if (!doc.project.value) doc.convert(base);
    const { project, id } = importEntries(base, entries, selected);
    if (id !== null) apply(project, id);
  }

  async function chooseAndImport(kind: ImportKind, fileName: string | null, entries: readonly ProjectEntry[]) {
    const base = doc.project.value ?? wrapScreen(doc.code.value);
    const selected = await askImport({ kind, fileName, entries, project: base });
    if (selected) importInto(base, entries, selected);
  }

  /** folder を渡すと、そのフォルダーの中に加える */
  async function add(kind: EntryKind, folder?: string) {
    if (!(await confirmConvert(kind))) return;
    const code = await askCode(kind);
    if (code !== null) addCode(kind, code, folder);
  }

  /** ファイルから取り込む。.wfdata なら、その画面をすぐに加える */
  async function importFile(kind: ImportKind) {
    if (!(await confirmConvert(kind))) return;
    const picked = await doc.pickImport(kind);
    if (!picked) return;
    if ("code" in picked) addCode("screen", withUniqueName("screen", picked.code));
    else await chooseAndImport(kind, picked.fileName, picked.entries);
  }

  /** 全体の値を加えて開く */
  function addVars() {
    const { project, id } = addEntry(doc.project.value!, "vars", NEW_VARS);
    apply(project, id);
  }

  async function removeVars(item: EntryView) {
    const project = doc.project.value!;
    const notes = ["この操作は、Ctrl+Z では戻せません。"];
    if (hasComment(project.entries.find(({ id }) => id === item.id)!)) notes.unshift("前後に書いたコメントも一緒に消えます。");
    const uses = item.vars ? countVarUses(project, item.vars) : 0;
    if (uses > 0) notes.unshift(`${uses}か所で使われていて、消すと、「%名前%」の文字のまま表示されます。`);
    const answer = await ask(`「${VARS_LABEL}」を削除しますか？`, notes.join(""), [
      { label: "削除する", value: "remove", primary: true },
      { label: "キャンセル", value: "cancel" },
    ]);
    if (answer !== "remove") return;
    const { project: removed, next } = removeEntry(doc.project.value!, item.id);
    const screen = removed.entries.find(({ kind }) => kind === "screen")?.id ?? next;
    apply(removed, doc.selected.value === item.id ? screen : doc.selected.value);
  }

  async function rename(item: NamedView) {
    const name = await askName({
      title: `${KIND_LABELS[item.kind]}の名前の変更`,
      action: "変更",
      initial: item.name,
      validate: validateFor(item.kind, item.id),
    });
    if (name === null || name === item.name) return;
    if (doc.project.value) {
      apply(renameEntry(doc.project.value, item.id, item.name, name));
    } else {
      // 1画面のファイルでは、コードの name だけを書き換える
      doc.code.value = setName(doc.code.value, name);
      refresh();
    }
  }

  async function renameTitle() {
    const { value: project } = doc.project;
    if (!project) return;
    const current = projectName(project);
    const name = await askName({
      title: "プロジェクトの名前の変更",
      action: "変更",
      initial: current,
      validate: () => null,
    });
    if (name !== null && name !== current) apply(renameProject(doc.project.value!, name));
  }

  function duplicate(item: NamedView) {
    const name = uniqueName(item.name || "無題", namesOf(item.kind));
    const { project, id } = duplicateEntry(doc.project.value!, item.id, name);
    apply(project, id);
  }

  const move = (item: EntryView, direction: -1 | 1) =>
    apply(moveEntry(doc.project.value!, item.id, direction, folderOf));

  /** 新しいフォルダーの名前を聞く。取り消されたら null */
  const askFolder = (kind: EntryKind, title: string, action: string, initial: string) => {
    const others = foldersOf(kind).map(({ name }) => name).filter((name) => name !== initial);
    return askName({
      title,
      action,
      initial: initial || uniqueName("フォルダー", others),
      validate: (name) => {
        if (name.includes("/")) return "「/」は使えません。フォルダーの中に、フォルダーは作れません";
        return others.includes(name) ? `「${name}」というフォルダーは、すでにあります` : null;
      },
    });
  };

  /** フォルダーに移す。空文字ならフォルダーから出し、null なら新しいフォルダーの名前を聞く */
  async function moveTo({ id, kind }: NamedView, folder: string | null) {
    const name = folder ?? (await askFolder(kind, "新しいフォルダー", "移動", ""));
    if (name !== null) apply(moveToFolder(doc.project.value!, [id], findFolder(kind, name)));
  }

  async function renameFolder(kind: EntryKind, folder: string) {
    const name = await askFolder(kind, "フォルダーの名前の変更", "変更", folder);
    if (name !== null && name !== folder) {
      apply(renameFolderOf(doc.project.value!, findFolder(kind, folder), name));
    }
  }

  function moveFolder(kind: EntryKind, name: string, direction: -1 | 1) {
    const folders = foldersOf(kind);
    const index = folders.findIndex((folder) => folder.name === name);
    const [above, below] = [folders[Math.min(index, index + direction)], folders[Math.max(index, index + direction)]];
    if (above && below) apply(raiseFolder(doc.project.value!, below, above));
  }

  /** フォルダーをなくし、中の項目を外に出す */
  const dissolveFolder = (kind: EntryKind, folder: string) =>
    apply(moveToFolder(doc.project.value!, findFolder(kind, folder).ids, { name: "", ids: [] }));

  async function remove(item: NamedView) {
    const project = doc.project.value!;
    const notes = ["この操作は、Ctrl+Z では戻せません。"];
    if (hasComment(project.entries.find(({ id }) => id === item.id)!)) {
      notes.unshift("前後に書いたコメントも一緒に消えます。");
    }
    const uses = item.kind === "component" && item.name !== "" ? countUses(project, item.name) : 0;
    if (uses > 0) notes.unshift(`${uses}か所で使われていて、消すと、呼び出している場所がエラーになります。`);
    const answer = await ask(
      `${KIND_LABELS[item.kind]}「${item.name || "名前なし"}」を削除しますか？`,
      notes.join(""),
      [
        { label: "削除する", value: "remove", primary: true },
        { label: "キャンセル", value: "cancel" },
      ],
    );
    if (answer !== "remove") return;
    const { project: removed, next } = removeEntry(doc.project.value!, item.id, folderOf);
    apply(removed, doc.selected.value === item.id ? next : doc.selected.value);
  }

  return {
    add,
    addVars,
    removeVars,
    importFile,
    paste,
    rename,
    renameTitle,
    duplicate,
    move,
    moveTo,
    renameFolder,
    moveFolder,
    dissolveFolder,
    remove,
  };
}
