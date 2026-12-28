import { newComponentCode, newScreenCode } from "../core/newFile";
import type { EntryKind, Project } from "../core/project";
import { projectName, splitProject } from "../core/project";
import {
  addEntry,
  countUses,
  duplicateEntry,
  hasComment,
  moveEntry,
  removeEntry,
  renameEntry,
  readName,
  renameProject,
  setName,
  takePasted,
  uniqueName,
  wrapScreen,
} from "../core/projectEdit";
import type { useDocument } from "../document/useDocument";
import { ask } from "./useConfirm";
import type { EntryView, useEntries } from "./useEntries";
import { askName } from "./useNamePrompt";
import { askNewScreen } from "./useNewPrompt";
import { askPasteInto } from "./usePastePrompt";

export const KIND_LABELS = { screen: "画面", component: "共通部品" } as const;

type Doc = Pick<
  ReturnType<typeof useDocument>,
  "code" | "project" | "selected" | "updateProject" | "replaceProject" | "file" | "convert" | "pickScreen"
>;

/** 一覧の「＋」と「…」から行う操作 */
export function useEntryActions(doc: Doc, { items, refresh }: ReturnType<typeof useEntries>) {
  const namesOf = (kind: EntryKind, except?: number) =>
    items.value.filter((item) => item.kind === kind && item.id !== except).map(({ name }) => name);

  const validateFor = (kind: EntryKind, except?: number) => (name: string) =>
    namesOf(kind, except).includes(name) ? `「${name}」という${KIND_LABELS[kind]}は、すでにあります` : null;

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

  /** 取り込む画面を .wfdata から選ぶ。名前が重なれば変える */
  async function pickCode(): Promise<string | null> {
    const picked = await doc.pickScreen();
    if (!picked) return null;
    return withUniqueName("screen", picked.code);
  }

  /** ほかと名前が重なれば、番号を付けて変える */
  function withUniqueName(kind: EntryKind, code: string): string {
    const name = readName(code);
    const unique = name === "" ? name : uniqueName(name, namesOf(kind));
    return unique === name ? code : setName(code, unique);
  }

  /** 貼ったコードを、今のプロジェクトに入れる。プロジェクトなら、確認して全体を置き換える */
  async function paste() {
    if (!doc.project.value) return;
    const pasted = await askPasteInto();
    if (!pasted) return;
    if (pasted.kind !== "project") {
      const code = withUniqueName(pasted.kind, takePasted(pasted.code));
      const { project, id } = addEntry(doc.project.value, pasted.kind, code);
      apply(project, id);
      return;
    }
    const result = splitProject(pasted.code);
    if (!("project" in result)) return;
    const { name } = doc.file.value;
    const answer = await ask(
      "プロジェクト全体を置き換えますか？",
      `今の画面と共通部品はすべて消え、貼ったコードの内容になります。この操作は、Ctrl+Z では戻せません。${name === null ? "" : `保存するまで、「${name}」は変わりません。`}`,
      [
        { label: "キャンセル", value: "cancel" },
        { label: "置き換える", value: "replace", primary: true },
      ],
    );
    if (answer === "replace") doc.replaceProject(result.project);
  }

  async function insert(kind: EntryKind, readCode: () => Promise<string | null>) {
    if (!doc.project.value) {
      const answer = await ask(
        "プロジェクトに変えますか？",
        `${KIND_LABELS[kind]}を追加するには、今の画面を入れた新しいプロジェクト（.wfproj）に変えます。元の .wfdata ファイルは残ります。`,
        [
          { label: "キャンセル", value: "cancel" },
          { label: "プロジェクトに変える", value: "convert", primary: true },
        ],
      );
      if (answer !== "convert") return;
    }
    const code = await readCode();
    if (code === null) return;
    // 名前の入力やファイルの選択を取り消したときは、.wfdata のまま残す
    if (!doc.project.value) doc.convert(wrapScreen(doc.code.value));
    const { project, id } = addEntry(doc.project.value!, kind, code);
    apply(project, id);
  }

  const add = (kind: EntryKind) => insert(kind, () => askCode(kind));
  const importScreen = () => insert("screen", pickCode);

  async function rename(item: EntryView) {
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

  function duplicate(item: EntryView) {
    const name = uniqueName(item.name || "無題", namesOf(item.kind));
    const { project, id } = duplicateEntry(doc.project.value!, item.id, name);
    apply(project, id);
  }

  const move = (item: EntryView, direction: -1 | 1) =>
    apply(moveEntry(doc.project.value!, item.id, direction));

  async function remove(item: EntryView) {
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
        { label: "キャンセル", value: "cancel" },
        { label: "削除する", value: "remove", primary: true },
      ],
    );
    if (answer !== "remove") return;
    const { project: removed, next } = removeEntry(doc.project.value!, item.id);
    apply(removed, doc.selected.value === item.id ? next : doc.selected.value);
  }

  return { add, importScreen, paste, rename, renameTitle, duplicate, move, remove };
}
