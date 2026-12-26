import { openType, saveType, toBytes } from "./types";
import type { FilePlatform, FileRef, FileType } from "./types";

// TypeScript の標準の型に含まれない、Chrome・Edge 系のファイル操作
interface PermissionHandle extends FileSystemFileHandle {
  requestPermission(options: { mode: "readwrite" }): Promise<PermissionState>;
}
interface PickerOptions {
  id: string;
  types: { description: string; accept: Record<string, string[]> }[];
}
declare global {
  interface Window {
    showOpenFilePicker?(options: PickerOptions): Promise<FileSystemFileHandle[]>;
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
  async open(extensions) {
    const handles = await orNull(window.showOpenFilePicker!(picker(openType(extensions))));
    if (!handles) return null;
    const file = await handles[0].getFile();
    return { name: file.name, ref: handles[0], bytes: await readFile(file) };
  },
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
  open: () =>
    new Promise((resolve, reject) => {
      const input = document.createElement("input");
      input.type = "file";
      input.addEventListener("cancel", () => resolve(null));
      input.addEventListener("change", () => {
        const file = input.files?.[0];
        if (!file) return resolve(null);
        readFile(file).then((bytes) => resolve({ name: file.name, ref: null, bytes }), reject);
      });
      input.click();
    }),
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
