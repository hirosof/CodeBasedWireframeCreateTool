import { isTauri } from "@tauri-apps/api/core";
import type { StorageLike } from "@vueuse/core";

/** 設定を保存するファイル。Tauri 版だけが使う */
export interface SettingsFile {
  /** なければ null */
  read(): Promise<string | null>;
  write(text: string): Promise<void>;
}

/** 保存する項目。localStorage での名前と、ファイルの中での名前 */
const FILE_KEYS: Record<string, string> = {
  "wireframe-settings": "settings",
  "wireframe-split": "splitRatio",
};

/** 壊れているか、想定外の形なら空とみなす */
function parseFile(text: string): Record<string, unknown> {
  try {
    const data: unknown = JSON.parse(text);
    if (typeof data !== "object" || data === null) return {};
    const { settings, splitRatio } = data as Record<string, unknown>;
    return {
      ...(typeof settings === "object" && settings !== null && !Array.isArray(settings) && { settings }),
      ...(typeof splitRatio === "number" && { splitRatio }),
    };
  } catch {
    return {};
  }
}

/** ファイルに保存する、localStorage の代わり */
export async function openSettingsFile(file: SettingsFile) {
  const text = await file.read();
  const data = text === null ? {} : parseFile(text);

  let changed = false;
  let writing: Promise<void> | null = null;
  /** 書き込みの途中で変わったら、終わった後に最新の内容をもう一度書く */
  async function writeChanges() {
    while (changed) {
      changed = false;
      await file.write(`${JSON.stringify(data, null, 2)}\n`);
    }
  }
  function save() {
    changed = true;
    writing ??= writeChanges()
      .catch((error: unknown) => console.error("設定を保存できませんでした", error))
      .finally(() => (writing = null));
  }

  const storage: StorageLike = {
    getItem: (key) => {
      const value = data[FILE_KEYS[key]];
      return value === undefined ? null : JSON.stringify(value);
    },
    setItem: (key, value) => {
      data[FILE_KEYS[key]] = JSON.parse(value);
      save();
    },
    removeItem: (key) => {
      delete data[FILE_KEYS[key]];
      save();
    },
  };
  return { storage, flush: async () => void (await writing) };
}

/** 設定の保存先。ブラウザ版では undefined のままで、localStorage を使う */
export let settingsStorage: StorageLike | undefined;
/** 保存の途中なら、終わるまで待つ */
export let flushSettings = async () => {};

/** 設定を使う前に、保存先を用意する */
export async function prepareSettings() {
  if (!isTauri()) return;
  const { settingsFile } = await import("./tauri");
  try {
    const opened = await openSettingsFile(settingsFile);
    settingsStorage = opened.storage;
    flushSettings = opened.flush;
  } catch (error) {
    // 読めないときは、WebView2 の中に保存して動かす
    console.error("設定を読めませんでした", error);
  }
}
