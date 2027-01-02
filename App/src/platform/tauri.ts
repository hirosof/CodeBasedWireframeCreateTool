import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { open, save } from "@tauri-apps/plugin-dialog";
import { BaseDirectory, exists, mkdir, readFile, rename, writeFile } from "@tauri-apps/plugin-fs";
import type { CloseGuard } from "./index";
import type { SettingsFile } from "./settingsStore";
import { openType, saveType, toBytes } from "./types";
import type { DropHandlers, FilePlatform, FileType, PickedFile } from "./types";

// Tauri では、拡張子の . を付けない
const filters = ({ description, extensions }: FileType) => [
  { name: description, extensions: extensions.map((extension) => extension.slice(1)) },
];
const fileName = (path: string) => path.split(/[\\/]/).pop() ?? path;

const toPicked = (path: string): PickedFile => ({
  name: fileName(path),
  read: async () => ({ name: fileName(path), ref: path, bytes: await readFile(path) }),
});

export const tauriPlatform: FilePlatform = {
  canOverwrite: true,
  receivesNewKey: true,
  async open(extensions, multiple) {
    const chosen = await open({ filters: filters(openType(extensions)), multiple, directory: false });
    return [chosen ?? []].flat().map(toPicked);
  },
  // Windows では、大文字と小文字を区別しない
  isSame: async (a, b) => (a as string).toLowerCase() === (b as string).toLowerCase(),
  pathOf: (ref) => ref as string,
  async read(ref) {
    const path = ref as string;
    return (await exists(path)) ? readFile(path) : null;
  },
  write: (ref, bytes) => writeFile(ref as string, bytes),
  async saveAs(name, content) {
    const path = await save({
      filters: filters(saveType(name)),
      defaultPath: name,
    });
    if (path === null) return null;
    await writeFile(path, await toBytes(content));
    return { name: fileName(path), ref: path };
  },
};

/** 場所は tauri.conf.json の appDirectoriesOverride で決める */
const SETTINGS_PATH = "settings.json";
const baseDir = BaseDirectory.AppConfig;

export const settingsFile: SettingsFile = {
  async read() {
    if (!(await exists(SETTINGS_PATH, { baseDir }))) return null;
    return new TextDecoder().decode(await readFile(SETTINGS_PATH, { baseDir }));
  },
  async write(text) {
    await mkdir("", { baseDir, recursive: true });
    // 書き込みの途中で終了しても壊れないよう、別のファイルに書いてから置き換える
    const temporary = `${SETTINGS_PATH}.tmp`;
    await writeFile(temporary, new TextEncoder().encode(text), { baseDir });
    await rename(temporary, SETTINGS_PATH, { oldPathBaseDir: baseDir, newPathBaseDir: baseDir });
  },
};

export function guardTauriClose(guard: CloseGuard) {
  let asking = false;
  void getCurrentWindow().onCloseRequested(async (event) => {
    if (asking) return event.preventDefault();
    asking = true;
    try {
      if (guard.needsConfirm() && !(await guard.confirm())) event.preventDefault();
      else await guard.beforeClose();
    } finally {
      asking = false;
    }
  });
}

/** ブラウザのイベントは届かないため、Tauri から受け取る。落とされたファイルには、読み書きの許可が付く */
export async function watchTauriDrop({ accepts, hover, drop }: DropHandlers) {
  /** 重なっているのがファイルか。文字を引きずったときは、場所が空になる */
  let hasFiles = false;
  await getCurrentWebview().onDragDropEvent(({ payload }) => {
    if (payload.type === "enter") hasFiles = payload.paths.length > 0;
    hover((payload.type === "enter" || payload.type === "over") && hasFiles && accepts());
    if (payload.type !== "drop" || payload.paths.length === 0 || !accepts()) return;
    drop(payload.paths.map(toPicked));
  });
}

/** ダブルクリックなどで渡されたファイルを受け取る。起動する前に渡されたものも、ここで届く */
export async function watchTauriPassed(receive: (files: PickedFile[]) => void) {
  const take = async () => {
    const paths = await invoke<string[]>("take_passed_files");
    if (paths.length > 0) receive(paths.map(toPicked));
  };
  await listen("files-passed", () => void take());
  await take();
}

export const setTauriTheme = (theme: "light" | "dark" | null) => getCurrentWindow().setTheme(theme);
