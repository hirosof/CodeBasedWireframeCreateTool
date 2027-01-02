import { openType, saveType, toBytes } from "./types";
import type { DropHandlers, FilePlatform, FileRef, FileType, PickedFile } from "./types";

// TypeScript の標準の型に含まれない、Chrome・Edge 系のファイル操作
interface PermissionHandle extends FileSystemFileHandle {
  requestPermission(options: { mode: "readwrite" }): Promise<PermissionState>;
}
interface PickerOptions {
  id: string;
  types: { description: string; accept: Record<string, string[]> }[];
}
declare global {
  interface DataTransferItem {
    getAsFileSystemHandle?(): Promise<FileSystemHandle | null>;
  }
  interface Window {
    showOpenFilePicker?(options: PickerOptions & { multiple: boolean }): Promise<FileSystemFileHandle[]>;
    showSaveFilePicker?(
      options: PickerOptions & { suggestedName: string },
    ): Promise<FileSystemFileHandle>;
  }
}

const picker = ({ description, mime, extensions }: FileType): PickerOptions => ({
  id: "wireframe",
  types: [{ description, accept: { [mime]: [...extensions] } }],
});

/** 選択の取り消しを null に置き換える */
async function orNull<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return null;
    throw error;
  }
}

const readFile = async (file: File) => new Uint8Array(await file.arrayBuffer());

async function writeHandle(handle: FileSystemFileHandle, bytes: Uint8Array<ArrayBuffer>) {
  const stream = await handle.createWritable();
  await stream.write(bytes);
  await stream.close();
}

/** Chrome・Edge 系：開いたファイルに上書きできる */
export const overwritePlatform: FilePlatform = {
  canOverwrite: true,
  receivesNewKey: false,
  async open(extensions, multiple) {
    const handles = await orNull(window.showOpenFilePicker!({ ...picker(openType(extensions)), multiple }));
    return (handles ?? []).map((handle) => ({
      name: handle.name,
      read: async () => ({ name: handle.name, ref: handle, bytes: await readFile(await handle.getFile()) }),
    }));
  },
  isSame: (a, b) => (a as FileSystemFileHandle).isSameEntry(b as FileSystemFileHandle),
  pathOf: () => null,
  async read(ref: FileRef) {
    const handle = ref as PermissionHandle;
    if ((await handle.requestPermission({ mode: "readwrite" })) !== "granted") {
      throw new Error("ファイルへの書き込みが許可されませんでした");
    }
    try {
      return await readFile(await handle.getFile());
    } catch (error) {
      if (error instanceof DOMException && error.name === "NotFoundError") return null;
      throw error;
    }
  },
  write: (ref, bytes) => writeHandle(ref as FileSystemFileHandle, bytes),
  async saveAs(name, content) {
    // 選択画面は操作の直後にしか開けないため、内容を作る前に開く
    const handle = await orNull(
      window.showSaveFilePicker!({ ...picker(saveType(name)), suggestedName: name }),
    );
    if (!handle) return null;
    await writeHandle(handle, await toBytes(content));
    return { name: handle.name, ref: handle };
  },
};

/** Firefox・Safari：保存のたびにダウンロードする */
export const downloadPlatform: FilePlatform = {
  canOverwrite: false,
  receivesNewKey: false,
  open: (_, multiple) =>
    new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.multiple = multiple;
      input.addEventListener("cancel", () => resolve([]));
      input.addEventListener("change", () =>
        resolve(
          [...(input.files ?? [])].map((file) => ({
            name: file.name,
            read: async () => ({ name: file.name, ref: null, bytes: await readFile(file) }),
          })),
        ),
      );
      input.click();
    }),
  isSame: async () => false,
  pathOf: () => null,
  read: async () => null,
  write: async () => {
    throw new Error("この環境では上書き保存できません");
  },
  async saveAs(name, content) {
    const bytes = await toBytes(content);
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return { name, ref: null };
  },
};

function toDropped(item: DataTransferItem): PickedFile | null {
  const file = item.getAsFile();
  if (!file) return null;
  // 上書きに使う参照は、落とされた瞬間にしか取り出せない。取れなければ、保存のときに保存先を選ぶ
  const handle = window.showOpenFilePicker ? item.getAsFileSystemHandle?.().catch(() => null) : undefined;
  return {
    name: file.name,
    read: async () => ({ name: file.name, ref: (await handle) ?? null, bytes: await readFile(file) }),
  };
}

export function watchBrowserDrop({ accepts, hover, drop }: DropHandlers) {
  /** ファイルなら、コード欄への差し込みや、ブラウザが開く動きを止める。文字を引きずる操作には触れない */
  const take = (event: DragEvent) => {
    if (!event.dataTransfer?.types.includes("Files")) return null;
    event.preventDefault();
    event.stopPropagation();
    return event.dataTransfer;
  };
  const over = (event: DragEvent) => {
    const data = take(event);
    if (!data) return;
    data.dropEffect = accepts() ? "copy" : "none";
    hover(accepts());
  };
  window.addEventListener("dragenter", over, true);
  window.addEventListener("dragover", over, true);
  window.addEventListener(
    "dragleave",
    (event) => {
      // 部品の間を移ったときは続ける。ウィンドウの外へ出ると、移った先がない
      if (take(event) && event.relatedTarget === null) hover(false);
    },
    true,
  );
  window.addEventListener(
    "drop",
    (event) => {
      const data = take(event);
      if (!data) return;
      hover(false);
      if (accepts()) drop([...data.items].filter(({ kind }) => kind === "file").flatMap((item) => toDropped(item) ?? []));
    },
    true,
  );
}
