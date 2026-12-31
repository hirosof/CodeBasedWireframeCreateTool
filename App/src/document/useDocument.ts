import { computed, ref, shallowRef } from "vue";
import { DEFAULT_FORMAT, decodeText, encodeText, suggestFileName } from "../core/textFile";
import type { TextFormat } from "../core/textFile";
import { newFileCode } from "../core/newFile";
import { guessFileTitle, joinProject, projectFileTitle, splitProject } from "../core/project";
import type { Project } from "../core/project";
import { firstElementName } from "../core/xml";
import { exportScreen, readImportFile } from "../core/exchange";
import type { ImportKind } from "../core/exchange";
import { ALL_EXTENSIONS, PROJECT_EXTENSIONS } from "../platform/types";
import type { DroppedFile, FileContent, FilePlatform, FileRef, FileTarget } from "../platform/types";

/** 自動保存と復元に使う、編集中のファイルの状態 */
export interface DocumentState {
  /** ファイル全体の内容 */
  code: string;
  /**
   * プロジェクトを分けた状態。書きかけで壊れた画面があると、code からは分け直せないため記録する。
   * undefined なら code から判断する。
   */
  project?: (Project & { selected: number | null }) | null;
  /** 最後に開いた、または保存したときの内容 */
  savedCode: string;
  /** まだファイルになっていなければ null */
  name: string | null;
  fileRef: FileRef | null;
  format: TextFormat;
}

/** 新しいファイルとして開くコード */
export interface StartingFile {
  code: string;
  /** 貼り付けたものか */
  pasted: boolean;
}

export interface DocumentDialogs {
  /** 未保存の変更をどうするか */
  confirmUnsaved(name: string): Promise<"save" | "discard" | "cancel">;
  /** ほかで変更されたファイルをどうするか */
  confirmOverwrite(name: string): Promise<"overwrite" | "saveAs" | "cancel">;
  /** 新しいファイルを、作る、サンプルから選ぶ、貼り付ける、のどれかで始める。取り消されたら null */
  askNewFile(tab: "form" | "sample"): Promise<StartingFile | null>;
  notify(kind: "success" | "error", message: string): void;
}

/** 起動したときに開く、最小の画面 */
export const NEW_SCREEN = newFileCode({
  project: null,
  screen: { name: "無題", size: { device: "desktop" }, frame: null },
});

export function createState(code: string): DocumentState {
  return { code, savedCode: code, name: null, fileRef: null, format: DEFAULT_FORMAT };
}

/** ほかのソフトの .xml などを、開けない理由。開けるなら null */
function refuseXml(fileName: string, root: string | null): string | null {
  if (root === "project" || root === "screen") return null;
  return root === "component"
    ? `「${fileName}」は共通部品だけのため、開けません。プロジェクトを開き、一覧の「コードを貼り付け」から入れてください`
    : `「${fileName}」は、このツールのコードではないため、開けません`;
}

export function useDocument(options: {
  platform: FilePlatform;
  dialogs: DocumentDialogs;
  initial: DocumentState;
  /** ファイル名の案に使う、画面の名前 */
  screenFileTitle: () => string;
}) {
  const { platform, dialogs } = options;
  /** プロジェクトに分けていないときの、ファイル全体の内容 */
  const whole = ref("");
  const project = shallowRef<Project | null>(null);
  /** 編集中の画面か共通部品の番号。1つもなければ null */
  const selected = ref<number | null>(null);
  /** 画面ごとに分けられず、全体を1つのコードとして開いた .wfproj か */
  const unsplit = ref(false);
  const file = shallowRef<Omit<DocumentState, "code" | "project">>(options.initial);

  /** ファイル全体の内容 */
  const text = computed(() => (project.value ? joinProject(project.value) : whole.value));
  /** コード欄の内容。プロジェクトでは、編集中の画面か共通部品だけ */
  const code = computed({
    get: () =>
      project.value
        ? (project.value.entries.find(({ id }) => id === selected.value)?.code ?? "")
        : whole.value,
    set: (value) => {
      if (!project.value) {
        whole.value = value;
        return;
      }
      const entries = project.value.entries.map((entry) =>
        entry.id === selected.value ? { ...entry, code: value } : entry,
      );
      project.value = { ...project.value, entries };
    },
  });
  /** 別の内容に入れ替わるたびに変わる番号 */
  const revision = ref(0);
  const dirty = computed(() => text.value !== file.value.savedCode);
  const displayName = computed(() => file.value.name ?? "新規ファイル");

  function getState(): DocumentState {
    const { savedCode, name, fileRef, format } = file.value;
    const parts = project.value && { ...project.value, selected: selected.value };
    return { code: text.value, project: parts, savedCode, name, fileRef, format };
  }

  function show(parts: Project | null, id?: number | null) {
    project.value = parts;
    const first = parts?.entries.find(({ kind }) => kind === "screen") ?? parts?.entries[0];
    selected.value = id === undefined ? (first?.id ?? null) : id;
  }

  /** プロジェクトなら画面ごとに分け、分けられなければ全体を1つのコードとして開く */
  function apply({ code: content, project: parts, ...rest }: DocumentState) {
    file.value = rest;
    whole.value = content;
    unsplit.value = false;
    if (parts) {
      const { selected: id, ...own } = parts;
      // 番号を記録する前の自動保存には、nextId がない
      const nextId = own.nextId ?? Math.max(-1, ...own.entries.map((entry) => entry.id)) + 1;
      show({ ...own, nextId }, id);
      return;
    }
    const isProject = /\.wfproj$/i.test(rest.name ?? "") || firstElementName(content) === "project";
    const result = isProject ? splitProject(content) : null;
    show(result && "project" in result ? result.project : null);
    unsplit.value = isProject && project.value === null;
  }
  apply(options.initial);

  function load(state: DocumentState) {
    apply(state);
    revision.value++;
  }

  /** 一覧での操作を反映する。id は、その後に編集する項目 */
  function updateProject(next: Project, id: number | null) {
    project.value = next;
    selected.value = id;
  }

  /** 1画面のファイルを、新しいプロジェクトに変える。元のファイルには上書きしない */
  function convert(next: Project) {
    file.value = { ...file.value, name: null, fileRef: null };
    show(next);
    revision.value++;
  }

  /** プロジェクト全体を入れ替える。保存先は変えない */
  function replaceProject(next: Project) {
    show(next);
    revision.value++;
  }

  /** 誤りを直した .wfproj を、画面ごとに分ける。まだ分けられなければ何もしない */
  function split() {
    const result = splitProject(whole.value);
    if (!("project" in result)) return;
    show(result.project);
    unsplit.value = false;
    revision.value++;
  }

  /** 未保存の変更を捨てる */
  function revert() {
    load({ ...file.value, code: file.value.savedCode });
  }

  async function saveAs(): Promise<boolean> {
    const content = text.value;
    const { format, name } = file.value;
    const suggestion = project.value
      ? suggestFileName(projectFileTitle(project.value), "wfproj")
      : unsplit.value
        ? suggestFileName(guessFileTitle(content), "wfproj")
        : suggestFileName(options.screenFileTitle(), "wfdata");
    const target = await platform.saveAs(name ?? suggestion, encodeText(content, format));
    if (!target) return false;
    file.value = { savedCode: content, name: target.name, fileRef: target.ref, format };
    dialogs.notify("success", `「${target.name}」を保存しました`);
    return true;
  }

  async function save(): Promise<boolean> {
    const { fileRef, format, name, savedCode } = file.value;
    if (!platform.canOverwrite || fileRef === null || name === null) return saveAs();

    const current = await platform.read(fileRef);
    if (current === null) {
      dialogs.notify("error", `「${name}」が見つからないため、保存先を選び直してください`);
      return saveAs();
    }
    if (decodeText(current)?.text !== savedCode) {
      const answer = await dialogs.confirmOverwrite(name);
      if (answer === "cancel") return false;
      if (answer === "saveAs") return saveAs();
    }
    // 書き込みを待つ間に入力された分は、未保存のまま残す
    const content = text.value;
    await platform.write(fileRef, encodeText(content, format));
    file.value = { ...file.value, savedCode: content };
    dialogs.notify("success", `「${name}」を保存しました`);
    return true;
  }

  /** 今の内容を手放してよいか確かめる */
  async function canLeave(): Promise<boolean> {
    if (!dirty.value) return true;
    const answer = await dialogs.confirmUnsaved(displayName.value);
    if (answer === "save") return save();
    return answer === "discard";
  }

  /** tab は、最初に見せる始め方 */
  async function createNew(tab: "form" | "sample" = "form") {
    if (!(await canLeave())) return;
    const start = await dialogs.askNewFile(tab);
    if (!start) return;
    const state = createState(start.code);
    // 貼ったものは開き直せないため、未保存として扱う。捨てたときは、最小の画面に戻る
    load(start.pasted ? { ...state, savedCode: NEW_SCREEN } : state);
  }

  /** ファイルを選んで、文字として読む。取り消されたときや、読めなければ null */
  async function pick(extensions: readonly string[]) {
    const opened = await platform.open(extensions);
    return opened && decode(opened);
  }

  function decode({ name, ref, bytes }: FileTarget & { bytes: Uint8Array }) {
    const decoded = decodeText(bytes);
    if (decoded) return { name, ref, ...decoded };
    dialogs.notify("error", `「${name}」は UTF-8 のテキストではないため、開けません`);
    return null;
  }

  async function open() {
    if (!(await canLeave())) return;
    openFile(await pick(ALL_EXTENSIONS));
  }

  /** ウィンドウに落とされたファイルを開く */
  async function openDropped(files: readonly DroppedFile[]) {
    if (files.length !== 1) {
      dialogs.notify("error", "一度に開けるファイルは1つです。1つだけ落としてください");
      return;
    }
    const [dropped] = files;
    if (!ALL_EXTENSIONS.some((extension) => dropped.name.toLowerCase().endsWith(extension))) {
      dialogs.notify("error", `「${dropped.name}」は開けません。開けるのは ${ALL_EXTENSIONS.join("、")} のファイルです`);
      return;
    }
    if (!(await canLeave())) return;
    const opened = await dropped.read().catch(() => null);
    if (opened) openFile(decode(opened));
    else dialogs.notify("error", `「${dropped.name}」を読み込めませんでした`);
  }

  function openFile(picked: ReturnType<typeof decode>) {
    if (!picked) return;
    const { name, ref: fileRef, text: content, format } = picked;
    if (/\.xml$/i.test(name)) {
      const problem = refuseXml(name, firstElementName(content));
      if (problem) dialogs.notify("error", problem);
      // 元の .xml には上書きせず、貼り付けたものと同じく、未保存の新しいファイルとして扱う
      else load({ ...createState(content), savedCode: NEW_SCREEN, format });
      return;
    }
    load({ code: content, savedCode: content, name, fileRef, format });
  }

  /** プロジェクトに加えるものを、ファイルから読む。取り消されたときや、読めなければ null */
  async function pickImport(kind: ImportKind) {
    const picked = await pick(kind === "component" ? PROJECT_EXTENSIONS : ALL_EXTENSIONS);
    if (!picked) return null;
    const result = readImportFile(picked.text, kind);
    if (!("error" in result)) return { ...result, fileName: picked.name };
    dialogs.notify("error", `「${picked.name}」を取り込めません。${result.error}`);
    return null;
  }

  /** プロジェクトの1画面を .wfdata にした内容。書き出せなければ、理由を知らせて null を返す */
  function buildScreen(id: number, title: string): string | null {
    const result = exportScreen(project.value?.entries ?? [], id);
    if ("source" in result) return result.source;
    dialogs.notify("error", `「${title || "名前なし"}」を書き出せません。${result.error}`);
    return null;
  }

  /** buildScreen の内容を保存する。編集中のファイルは変えない。取り消されたら false */
  const saveScreen = (title: string, source: string) =>
    saveExport(suggestFileName(title, "wfdata"), encodeText(source, file.value.format));

  async function saveExport(name: string, content: FileContent): Promise<boolean> {
    const target = await platform.saveAs(name, content);
    if (!target) return false;
    dialogs.notify("success", `「${target.name}」に書き出しました`);
    return true;
  }

  /** 画像を作って保存する。編集中のファイルは変えない。取り消されたら false */
  async function saveImage(title: string, createImage: () => Promise<Blob>): Promise<boolean> {
    const bytes = new Uint8Array(await (await createImage()).arrayBuffer());
    return saveExport(suggestFileName(title, "png"), bytes);
  }

  /** 複数の画像をまとめた ZIP を保存する。createZip は、保存先を選んだ後に呼ぶ */
  const saveImages = (title: string, createZip: () => Promise<Uint8Array<ArrayBuffer>>) =>
    saveExport(suggestFileName(title, "zip"), createZip);

  // 選択画面や確認の表示中に、別の操作を重ねて始めない
  let busy = false;
  function exclusive<A extends unknown[], T>(action: (...args: A) => Promise<T>) {
    return async (...args: A): Promise<T | undefined> => {
      if (busy) return undefined;
      busy = true;
      try {
        return await action(...args);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        dialogs.notify("error", `操作を完了できませんでした。${reason}`);
        return undefined;
      } finally {
        busy = false;
      }
    };
  }

  return {
    code,
    text,
    project,
    selected,
    unsplit,
    split,
    updateProject,
    replaceProject,
    convert,
    dirty,
    displayName,
    file,
    revision,
    getState,
    load,
    revert,
    createNew: exclusive(createNew),
    open: exclusive(open),
    openDropped: exclusive(openDropped),
    pickImport: exclusive(pickImport),
    buildScreen,
    saveScreen: exclusive(saveScreen),
    saveImage: exclusive(saveImage),
    saveImages: exclusive(saveImages),
    save: exclusive(save),
    saveAs: exclusive(saveAs),
    canLeave: exclusive(canLeave),
  };
}
