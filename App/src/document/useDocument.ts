import { computed, ref, shallowRef } from "vue";
import { DEFAULT_FORMAT, decodeText, encodeText, suggestFileName } from "../core/textFile";
import type { TextFormat } from "../core/textFile";
import type { FilePlatform, FileRef } from "../platform/types";

/** 自動保存と復元に使う、編集中のファイルの状態 */
export interface DocumentState {
  code: string;
  /** 最後に開いた、または保存したときの内容 */
  savedCode: string;
  /** まだファイルになっていなければ null */
  name: string | null;
  fileRef: FileRef | null;
  format: TextFormat;
}

export interface DocumentDialogs {
  /** 未保存の変更をどうするか */
  confirmUnsaved(name: string): Promise<"save" | "discard" | "cancel">;
  /** ほかで変更されたファイルをどうするか */
  confirmOverwrite(name: string): Promise<"overwrite" | "saveAs" | "cancel">;
  notify(kind: "success" | "error", message: string): void;
}

export const NEW_SCREEN = `<screen version="1" name="無題" device="desktop">

</screen>
`;

export function createState(code: string): DocumentState {
  return { code, savedCode: code, name: null, fileRef: null, format: DEFAULT_FORMAT };
}

export function useDocument(options: {
  platform: FilePlatform;
  dialogs: DocumentDialogs;
  initial: DocumentState;
  /** ファイル名の案に使う、画面の名前 */
  screenName: () => string;
}) {
  const { platform, dialogs } = options;
  const code = ref(options.initial.code);
  const file = shallowRef<Omit<DocumentState, "code">>(options.initial);
  /** 別の内容に入れ替わるたびに変わる番号 */
  const revision = ref(0);
  const dirty = computed(() => code.value !== file.value.savedCode);
  const displayName = computed(() => file.value.name ?? "新規ファイル");

  function getState(): DocumentState {
    const { savedCode, name, fileRef, format } = file.value;
    return { code: code.value, savedCode, name, fileRef, format };
  }

  function load(state: DocumentState) {
    file.value = state;
    code.value = state.code;
    revision.value++;
  }

  /** 未保存の変更を捨てる */
  function revert() {
    code.value = file.value.savedCode;
  }

  async function saveAs(): Promise<boolean> {
    const text = code.value;
    const { format, name } = file.value;
    const target = await platform.saveAs(
      name ?? suggestFileName(options.screenName()),
      encodeText(text, format),
    );
    if (!target) return false;
    file.value = { savedCode: text, name: target.name, fileRef: target.ref, format };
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
    const text = code.value;
    await platform.write(fileRef, encodeText(text, format));
    file.value = { ...file.value, savedCode: text };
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

  async function createNew() {
    if (await canLeave()) load(createState(NEW_SCREEN));
  }

  async function open() {
    if (!(await canLeave())) return;
    const opened = await platform.open();
    if (!opened) return;
    if (/\.wfproj$/i.test(opened.name)) {
      dialogs.notify("error", "プロジェクト（.wfproj）は、まだ開けません");
      return;
    }
    const decoded = decodeText(opened.bytes);
    if (!decoded) {
      dialogs.notify("error", `「${opened.name}」は UTF-8 のテキストではないため、開けません`);
      return;
    }
    load({
      code: decoded.text,
      savedCode: decoded.text,
      name: opened.name,
      fileRef: opened.ref,
      format: decoded.format,
    });
  }

  // 選択画面や確認の表示中に、別の操作を重ねて始めない
  let busy = false;
  function exclusive<T>(action: () => Promise<T>) {
    return async (): Promise<T | undefined> => {
      if (busy) return undefined;
      busy = true;
      try {
        return await action();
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
    dirty,
    displayName,
    file,
    revision,
    getState,
    load,
    revert,
    createNew: exclusive(createNew),
    open: exclusive(open),
    save: exclusive(save),
    saveAs: exclusive(saveAs),
    canLeave: exclusive(canLeave),
  };
}
