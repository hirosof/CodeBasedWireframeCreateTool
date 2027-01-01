import { computed, readonly, ref, shallowRef } from "vue";
import { DEFAULT_FORMAT, decodeText, encodeText, suggestFileName } from "../core/textFile";
import type { TextFormat } from "../core/textFile";
import { guessFileTitle, joinProject, projectFileTitle, screenFileTitle, splitProject } from "../core/project";
import type { Project } from "../core/project";
import { firstElementName } from "../core/xml";
import { exportScreen, readImportFile } from "../core/exchange";
import type { ImportKind } from "../core/exchange";
import { ALL_EXTENSIONS, PROJECT_EXTENSIONS } from "../platform/types";
import type { FileContent, FilePlatform, FileRef, PickedFile } from "../platform/types";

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

/** 開いているファイルと、その番号。番号は、自動保存した内容と結び付けるため、次の起動でも保つ */
export interface SessionFile {
  id: number;
  state: DocumentState;
}

/** 開いているすべてのファイル。並び順のまま。「新規作成」のタブは含まず、それだけなら空になる */
export interface Session {
  files: readonly SessionFile[];
  /** 表示しているファイルの番号 */
  active: number;
}

/** 開いているファイルの見出し */
export interface FileTab {
  id: number;
  name: string;
  /** 保存されている場所。まだ保存していないときと、分からない環境では null */
  path: string | null;
  dirty: boolean;
  /** 表示しているファイルか */
  current: boolean;
  /** 始め方を選ぶ前の、「新規作成」のタブか */
  starting: boolean;
  /** 閉じられるか。「新規作成」だけが残っているときは閉じられない */
  closable: boolean;
}

/**
 * ファイルの内容を見分ける目印。別の内容に入れ替わるたびに、新しいものにする。
 * 画面側では、これごとにカーソルや選択を覚える。
 */
export type Revision = object;

/** 新しいファイルとして開くコード */
export interface StartingFile {
  code: string;
  /** 貼り付けたものか */
  pasted: boolean;
}

export interface DocumentDialogs {
  /** 未保存の変更をどうするか */
  confirmUnsaved(name: string): Promise<"save" | "discard" | "cancel">;
  /** 2つ以上のファイルの、未保存の変更をまとめてどうするか */
  confirmAllUnsaved(names: string[]): Promise<"save" | "discard" | "cancel">;
  /** ほかで変更されたファイルをどうするか */
  confirmOverwrite(name: string): Promise<"overwrite" | "saveAs" | "cancel">;
  /** details は、1行ずつ添える説明 */
  notify(kind: "success" | "error", message: string, details?: string[]): void;
}

export function createState(code: string): DocumentState {
  return { code, savedCode: code, name: null, fileRef: null, format: DEFAULT_FORMAT };
}

export const createSession = (state: DocumentState): Session => ({ files: [{ id: 0, state }], active: 0 });

export const isUnsaved = ({ code, savedCode }: DocumentState) => code !== savedCode;

/** 開いている1つのファイル */
function createOpenFile({ id, state: initial }: SessionFile) {
  /** プロジェクトに分けていないときの、ファイル全体の内容 */
  const whole = ref("");
  const project = shallowRef<Project | null>(null);
  /** 編集中の画面か共通部品の番号。1つもなければ null */
  const selected = ref<number | null>(null);
  /** 画面ごとに分けられず、全体を1つのコードとして開いた .wfproj か */
  const unsplit = ref(false);
  const file = shallowRef<Omit<DocumentState, "code" | "project">>(initial);
  const revision = shallowRef<Revision>({});
  /** 始め方を選ぶ前の、「新規作成」のタブか。中身を読み込むと、ファイルのタブになる */
  const starting = ref(false);

  /** ファイル全体の内容 */
  const text = computed(() => (project.value ? joinProject(project.value) : whole.value));
  const dirty = computed(() => text.value !== file.value.savedCode);
  const displayName = computed(() => (starting.value ? "新規作成" : (file.value.name ?? "新規ファイル")));
  /** 自動保存する内容。変わるまでは、同じものを返す */
  const state = computed((): DocumentState => {
    const { savedCode, name, fileRef, format } = file.value;
    const parts = project.value && { ...project.value, selected: selected.value };
    return { code: text.value, project: parts, savedCode, name, fileRef, format };
  });

  function show(parts: Project | null, id?: number | null) {
    project.value = parts;
    const first = parts?.entries.find(({ kind }) => kind === "screen") ?? parts?.entries[0];
    selected.value = id === undefined ? (first?.id ?? null) : id;
  }

  /** プロジェクトなら画面ごとに分け、分けられなければ全体を1つのコードとして開く */
  function load({ code: content, project: parts, ...rest }: DocumentState) {
    starting.value = false;
    file.value = rest;
    whole.value = content;
    unsplit.value = false;
    if (parts) {
      const { selected: id, ...own } = parts;
      // 番号を記録する前の自動保存には、nextId がない
      const nextId = own.nextId ?? Math.max(-1, ...own.entries.map((entry) => entry.id)) + 1;
      show({ ...own, nextId }, id);
    } else {
      const isProject = /\.wfproj$/i.test(rest.name ?? "") || firstElementName(content) === "project";
      const result = isProject ? splitProject(content) : null;
      show(result && "project" in result ? result.project : null);
      unsplit.value = isProject && project.value === null;
    }
    revision.value = {};
  }
  load(initial);

  return {
    id,
    whole,
    project,
    selected,
    unsplit,
    file,
    revision,
    text,
    dirty,
    displayName,
    starting,
    state,
    show,
    load,
  };
}
type OpenFile = ReturnType<typeof createOpenFile>;

/** 「新規作成」のタブ */
function createStart(id: number): OpenFile {
  const item = createOpenFile({ id, state: createState("") });
  item.starting.value = true;
  return item;
}

/** ファイルから読んだ文字 */
interface ReadText {
  name: string;
  fileRef: FileRef | null;
  text: string;
  format: TextFormat;
}

/** 開けなかった理由を、一度に並べる数。多いと、通知が画面を覆う */
const SHOWN_PROBLEMS = 5;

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
  initial: Session;
}) {
  const { platform, dialogs } = options;
  const files = shallowRef<readonly OpenFile[]>([]);
  /** 表示しているファイル。下の値は、どれもこのファイルのもの */
  const active = shallowRef<OpenFile>(restore(options.initial));

  const whole = computed({
    get: () => active.value.whole.value,
    set: (value) => (active.value.whole.value = value),
  });
  const project = computed({
    get: () => active.value.project.value,
    set: (value) => (active.value.project.value = value),
  });
  const selected = computed({
    get: () => active.value.selected.value,
    set: (value) => (active.value.selected.value = value),
  });
  const unsplit = computed(() => active.value.unsplit.value);
  const file = computed({
    get: () => active.value.file.value,
    set: (value) => (active.value.file.value = value),
  });
  const revision = computed(() => active.value.revision.value);
  const text = computed(() => active.value.text.value);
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
  const dirty = computed(() => active.value.dirty.value);
  const displayName = computed(() => active.value.displayName.value);
  const starting = computed(() => active.value.starting.value);

  /** 開いているファイルの見出し。並び順のまま */
  const tabs = computed((): FileTab[] =>
    files.value.map((item) => {
      const { fileRef } = item.file.value;
      return {
        id: item.id,
        name: item.displayName.value,
        path: fileRef === null ? null : platform.pathOf(fileRef),
        dirty: item.dirty.value,
        current: item === active.value,
        starting: item.starting.value,
        closable: !item.starting.value || files.value.length > 1,
      };
    }),
  );

  /** 自動保存する、すべてのファイルの内容 */
  const session = computed((): Session => {
    const kept = files.value.filter((item) => !item.starting.value);
    // 「新規作成」を表示しているときは、左隣、なければ右隣のファイルを、次に表示するものとする
    const index = files.value.indexOf(active.value);
    const next = active.value.starting.value ? (files.value[index - 1] ?? files.value[index + 1]) : active.value;
    return {
      files: kept.map(({ id, state }) => ({ id, state: state.value })),
      active: (next ?? active.value).id,
    };
  });

  /** 開いているファイルを、すべて入れ替える。表示するファイルを返す */
  function restore({ files: stored, active: id }: Session): OpenFile {
    files.value = stored.length > 0 ? stored.map(createOpenFile) : [createStart(0)];
    return files.value.find((item) => item.id === id) ?? files.value[0];
  }

  /** 右端に加えて、表示する */
  function append(create: (id: number) => OpenFile) {
    const added = create(Math.max(...files.value.map((item) => item.id)) + 1);
    files.value = [...files.value, added];
    active.value = added;
  }
  const add = (state: DocumentState) => append((id) => createOpenFile({ id, state }));

  /** 「新規作成」のタブを出す。すでにあれば、増やさずに切り替える */
  function createNew() {
    const existing = files.value.find((item) => item.starting.value);
    if (existing) active.value = existing;
    else append(createStart);
  }

  /** 表示するファイルを切り替える */
  function activate(id: number) {
    active.value = files.value.find((item) => item.id === id) ?? active.value;
  }

  /** 新しいタブで開く。「新規作成」を表示していれば、そのタブをファイルに変える */
  function openState(state: DocumentState) {
    if (active.value.starting.value) active.value.load(state);
    else add(state);
  }

  /** ファイルを閉じる。未保存の変更があれば、そのファイルを見せて確かめる。最後の1つなら、「新規作成」に戻る */
  async function close(id: number) {
    const closing = files.value.find((item) => item.id === id);
    if (!closing || (closing.starting.value && files.value.length === 1)) return;
    const shown = active.value;
    if (closing.dirty.value) active.value = closing;
    if (await canLeave(closing)) remove(closing, shown);
  }

  /** タブを取り除く。shown は、その前に見ていたファイル */
  function remove(closing: OpenFile, shown: OpenFile) {
    const index = files.value.indexOf(closing);
    const rest = files.value.filter((item) => item !== closing);
    if (rest.length === 0) rest.push(createStart(closing.id + 1));
    files.value = rest;
    if (active.value !== closing) return;
    // 見ていたファイルに戻る。見ていたものを閉じたら、右隣か左隣を見せる
    active.value = rest.includes(shown) ? shown : (rest[index] ?? rest[index - 1] ?? rest[0]);
  }

  /** 表示しているファイルの中身を、プロジェクトに入れ替える */
  function showProject(next: Project) {
    active.value.show(next);
    active.value.unsplit.value = false;
    active.value.revision.value = {};
  }

  /** 一覧での操作を反映する。id は、その後に編集する項目 */
  function updateProject(next: Project, id: number | null) {
    project.value = next;
    selected.value = id;
  }

  /** 1画面のファイルを、新しいプロジェクトに変える。元のファイルには上書きしない */
  function convert(next: Project) {
    file.value = { ...file.value, name: null, fileRef: null };
    showProject(next);
  }

  /** 誤りを直した .wfproj を、画面ごとに分ける。まだ分けられなければ何もしない */
  function split() {
    const result = splitProject(whole.value);
    if ("project" in result) showProject(result.project);
  }

  /** 未保存の変更を捨てる。一度も保存していなければ、タブごと取り除く */
  function discard(current: OpenFile) {
    if (current.file.value.name === null) remove(current, current);
    else current.load({ ...current.file.value, code: current.file.value.savedCode });
  }

  // 書き込みを待つ間に表示を切り替えても、別のファイルを保存済みにしないよう、始めたときのファイルを使う
  async function saveAs(current = active.value): Promise<boolean> {
    if (current.starting.value) return false;
    const content = current.text.value;
    const { format, name } = current.file.value;
    const suggestion = current.project.value
      ? suggestFileName(projectFileTitle(current.project.value), "wfproj")
      : current.unsplit.value
        ? suggestFileName(guessFileTitle(content), "wfproj")
        : suggestFileName(screenFileTitle(content), "wfdata");
    const target = await platform.saveAs(name ?? suggestion, encodeText(content, format));
    if (!target) return false;
    current.file.value = { savedCode: content, name: target.name, fileRef: target.ref, format };
    dialogs.notify("success", `「${target.name}」を保存しました`);
    return true;
  }

  async function save(current = active.value): Promise<boolean> {
    if (current.starting.value) return false;
    const { fileRef, format, name, savedCode } = current.file.value;
    if (!platform.canOverwrite || fileRef === null || name === null) return saveAs(current);

    const written = await platform.read(fileRef);
    if (written === null) {
      dialogs.notify("error", `「${name}」が見つからないため、保存先を選び直してください`);
      return saveAs(current);
    }
    if (decodeText(written)?.text !== savedCode) {
      const answer = await dialogs.confirmOverwrite(name);
      if (answer === "cancel") return false;
      if (answer === "saveAs") return saveAs(current);
    }
    // 書き込みを待つ間に入力された分は、未保存のまま残す
    const content = current.text.value;
    await platform.write(fileRef, encodeText(content, format));
    current.file.value = { ...current.file.value, savedCode: content };
    dialogs.notify("success", `「${name}」を保存しました`);
    return true;
  }

  /** 今の内容を手放してよいか確かめる */
  async function canLeave(current = active.value): Promise<boolean> {
    if (!current.dirty.value) return true;
    const answer = await dialogs.confirmUnsaved(current.displayName.value);
    // 保存する間に書き足したものがあれば、手放さない
    if (answer === "save") return (await save(current)) && !current.dirty.value;
    return answer === "discard";
  }

  /**
   * アプリを閉じてよいか確かめる。未保存のファイルが2つ以上あっても、確認は1回だけにする。
   * 「保存しない」を選んだ変更は、次の起動で戻らないように捨てる。
   */
  async function leaveAll(): Promise<boolean> {
    const shown = active.value;
    const unsaved = files.value.filter((item) => item.dirty.value);
    if (unsaved.length === 1) {
      const [only] = unsaved;
      active.value = only;
      if (!(await canLeave(only))) return false;
      if (only.dirty.value) discard(only);
    } else if (unsaved.length > 1) {
      const answer = await dialogs.confirmAllUnsaved(unsaved.map((item) => item.displayName.value));
      if (answer === "cancel") return false;
      for (const item of unsaved) {
        if (answer === "discard") {
          discard(item);
          continue;
        }
        // 保存先の選択や、ほかでの変更の確認が、どのファイルのことか分かるように見せる。やめたら、そのまま残す
        active.value = item;
        if (!(await save(item)) || item.dirty.value) return false;
      }
    }
    // 次の起動で、見ていたファイルを表示する
    if (files.value.includes(shown)) active.value = shown;
    return true;
  }

  /** 「新規作成」で選んだ始め方で、ファイルを開く */
  function start({ code: content, pasted }: StartingFile) {
    const state = createState(content);
    // 貼ったものは開き直せないため、未保存として扱う
    openState(pasted ? { ...state, savedCode: "" } : state);
  }

  /** 選ばれたファイルを、文字として読む。読めなければ、その理由を返す */
  async function readText(picked: PickedFile): Promise<ReadText | { problem: string }> {
    const content = await picked.read().catch(() => null);
    if (!content) return { problem: `「${picked.name}」を読み込めませんでした` };
    const { name, ref, bytes } = content;
    const decoded = decodeText(bytes);
    if (!decoded) return { problem: `「${name}」は UTF-8 のテキストではないため、開けません` };
    return { name, fileRef: ref, ...decoded };
  }

  async function open() {
    await openFiles(await platform.open(ALL_EXTENSIONS, true));
  }

  /** ウィンドウに落とされたファイルを開く。開けない拡張子のものは、中身を見ずに断る */
  async function openDropped(dropped: readonly PickedFile[]) {
    const usable = (name: string) => ALL_EXTENSIONS.some((extension) => name.toLowerCase().endsWith(extension));
    await openFiles(
      dropped.filter(({ name }) => usable(name)),
      dropped
        .filter(({ name }) => !usable(name))
        .map(({ name }) => `「${name}」は開けません。開けるのは ${ALL_EXTENSIONS.join("、")} のファイルです`),
    );
  }

  /** それぞれタブで開き、最後に開いたものを表示する。開けないものは、refused と合わせて1回で知らせる */
  async function openFiles(picked: readonly PickedFile[], refused: string[] = []) {
    // 途中のものを1つずつ描かないよう、すべて読み終えてから開く
    const results = await Promise.all(
      picked.map(async (file) => {
        const result = await readText(file);
        return "problem" in result ? result : { ...result, opened: await findOpened(result.fileRef) };
      }),
    );
    const problems = [...refused];
    const start = active.value.starting.value ? active.value : null;
    for (const result of results) {
      // すでに開いているものに切り替えた後でも、「新規作成」のタブを置き換える
      const problem = "problem" in result ? result.problem : openText(result, start);
      if (problem) problems.push(problem);
    }
    if (problems.length === 1) dialogs.notify("error", problems[0]);
    else if (problems.length > 1) {
      const rest = problems.length - SHOWN_PROBLEMS;
      const shown = problems.slice(0, SHOWN_PROBLEMS);
      dialogs.notify("error", `${problems.length}個のファイルを開けませんでした`, rest > 0 ? [...shown, `ほか${rest}個`] : shown);
    }
  }

  /** 同じファイルを開いているタブ */
  async function findOpened(ref: FileRef | null) {
    if (ref === null) return null;
    for (const item of files.value) {
      const { fileRef } = item.file.value;
      if (fileRef !== null && (await platform.isSame(fileRef, ref))) return item;
    }
    return null;
  }

  /** 読んだものを開く。開けなければ、その理由を返す。start は、置き換える「新規作成」のタブ */
  function openText(picked: ReadText & { opened: OpenFile | null }, start: OpenFile | null): string | null {
    const { name, fileRef, text: content, format, opened } = picked;
    const isXml = /\.xml$/i.test(name);
    const problem = isXml ? refuseXml(name, firstElementName(content)) : null;
    if (problem) return problem;
    const state = { code: content, savedCode: content, name, fileRef, format };
    if (opened && !isXml) {
      active.value = opened;
      // ほかのソフトで変えたものを開き直したときは、読み直す。書きかけの内容は消さない
      if (!opened.dirty.value && opened.text.value !== content) opened.load(state);
      return null;
    }
    if (start?.starting.value) active.value = start;
    // 元の .xml には上書きせず、貼り付けたものと同じく、未保存の新しいファイルとして扱う
    openState(isXml ? { ...createState(content), savedCode: "", format } : state);
    return null;
  }

  /** プロジェクトに加えるものを、ファイルから読む。取り消されたときや、読めなければ null */
  async function pickImport(kind: ImportKind) {
    const [file] = await platform.open(kind === "component" ? PROJECT_EXTENSIONS : ALL_EXTENSIONS, false);
    if (!file) return null;
    const picked = await readText(file);
    if ("problem" in picked) {
      dialogs.notify("error", picked.problem);
      return null;
    }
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

  /** 編集中のファイルとは別のものを保存する。取り消されたら false */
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
  const busy = ref(false);
  function exclusive<A extends unknown[], T>(action: (...args: A) => Promise<T>) {
    return async (...args: A): Promise<T | undefined> => {
      if (busy.value) return undefined;
      busy.value = true;
      try {
        return await action(...args);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        dialogs.notify("error", `操作を完了できませんでした。${reason}`);
        return undefined;
      } finally {
        busy.value = false;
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
    replaceProject: showProject,
    convert,
    dirty,
    displayName,
    starting,
    busy: readonly(busy),
    tabs,
    file,
    revision,
    session,
    restore: (next: Session) => void (active.value = restore(next)),
    add,
    activate,
    close: exclusive(close),
    createNew,
    start,
    open: exclusive(open),
    openDropped: exclusive(openDropped),
    pickImport: exclusive(pickImport),
    buildScreen,
    saveScreen: exclusive(saveScreen),
    saveImage: exclusive(saveImage),
    saveImages: exclusive(saveImages),
    saveExport: exclusive(saveExport),
    save: exclusive(() => save()),
    saveAs: exclusive(() => saveAs()),
    leaveAll: exclusive(leaveAll),
  };
}
