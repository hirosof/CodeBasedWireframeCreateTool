import { getCurrentWindow } from "@tauri-apps/api/window";
import { open, save } from "@tauri-apps/plugin-dialog";
import { exists, readFile, writeFile } from "@tauri-apps/plugin-fs";
import type { CloseGuard } from "./index";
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
