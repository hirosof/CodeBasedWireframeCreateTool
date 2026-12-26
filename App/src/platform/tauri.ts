import { getCurrentWindow } from "@tauri-apps/api/window";
import { open, save } from "@tauri-apps/plugin-dialog";
import { BaseDirectory, exists, mkdir, readFile, rename, writeFile } from "@tauri-apps/plugin-fs";
import type { CloseGuard } from "./index";
import type { SettingsFile } from "./settingsStore";
import { openType, saveType, toBytes } from "./types";
import type { FilePlatform, FileType } from "./types";

// Tauri では、拡張子の . を付けない
const filters = ({ description, extensions }: FileType) => [
  { name: description, extensions: extensions.map((extension) => extension.slice(1)) },
];
const fileName = (path: string) => path.split(/[\\/]/).pop() ?? path;

export const tauriPlatform: FilePlatform = {
  canOverwrite: true,
  async open(extensions) {
    const path = await open({
      filters: filters(openType(extensions)),
      multiple: false,
      directory: false,
    });
    if (path === null) return null;
    return { name: fileName(path), ref: path, bytes: await readFile(path) };
  },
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

export const setTauriTheme = (theme: "light" | "dark" | null) => getCurrentWindow().setTheme(theme);
