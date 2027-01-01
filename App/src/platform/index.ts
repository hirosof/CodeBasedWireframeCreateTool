import { isTauri } from "@tauri-apps/api/core";
import { downloadPlatform, overwritePlatform, watchBrowserDrop } from "./browser";
import type { DropHandlers, FilePlatform, PickedFile } from "./types";

export async function selectPlatform(): Promise<FilePlatform> {
  if (isTauri()) return (await import("./tauri")).tauriPlatform;
  return window.showOpenFilePicker ? overwritePlatform : downloadPlatform;
}

export interface CloseGuard {
  /** 閉じる前に確認が必要か */
  needsConfirm(): boolean;
  /** 閉じてよいか尋ねる（Tauri 版のみ） */
  confirm(): Promise<boolean>;
  /** 閉じる直前の処理（Tauri 版のみ） */
  beforeClose(): Promise<void>;
}

/** 閉じる操作を見張る。ブラウザでは標準の確認だけを使える */
export async function guardClose(guard: CloseGuard) {
  if (isTauri()) {
    (await import("./tauri")).guardTauriClose(guard);
    return;
  }
  window.addEventListener("beforeunload", (event) => {
    if (guard.needsConfirm()) event.preventDefault();
  });
}

/** ウィンドウに落とされたファイルを受け取る */
export async function watchFileDrop(handlers: DropHandlers) {
  if (isTauri()) await (await import("./tauri")).watchTauriDrop(handlers);
  else watchBrowserDrop(handlers);
}

/** ダブルクリックや、アイコンに落とす操作で、アプリに渡されたファイルを受け取る（Tauri 版のみ） */
export async function watchPassedFiles(receive: (files: PickedFile[]) => void) {
  if (isTauri()) await (await import("./tauri")).watchTauriPassed(receive);
}

/** ウィンドウの枠の配色を合わせる。null はシステムの配色 */
export async function setWindowTheme(theme: "light" | "dark" | null) {
  if (isTauri()) await (await import("./tauri")).setTauriTheme(theme);
}
