import { newComponentCode, newScreenCode } from "../core/newFile";
import type { EntryKind, Project } from "../core/project";
import { projectName } from "../core/project";
import {
  addEntry,
  countUses,
  duplicateEntry,
  hasComment,
  moveEntry,
  removeEntry,
  renameEntry,
  renameProject,
  setName,
  uniqueName,
  wrapScreen,
} from "../core/projectEdit";
import type { useDocument } from "../document/useDocument";
import { ask } from "./useConfirm";
import type { EntryView, useEntries } from "./useEntries";
import { askName } from "./useNamePrompt";
import { askNewScreen } from "./useNewPrompt";

export const KIND_LABELS = { screen: "画面", component: "共通部品" } as const;

type Doc = Pick<
  ReturnType<typeof useDocument>,
  "code" | "project" | "selected" | "updateProject" | "convert" | "pickScreen" | "saveScreen"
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
    const { name, code } = picked;
    const unique = name === "" ? name : uniqueName(name, namesOf("screen"));
    return unique === name ? code : setName(code, unique);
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
  const exportScreen = (item: EntryView) => doc.saveScreen(item.id, item.name);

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

  return { add, importScreen, exportScreen, rename, renameTitle, duplicate, move, remove };
}
