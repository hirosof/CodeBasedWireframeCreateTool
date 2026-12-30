/*
 * 一覧のフォルダー分け。ディスク上のフォルダーではなく、<screen> と <component> の folder に書いた分類。
 */

export interface Folder<T> {
  name: string;
  items: T[];
}

/** 同じ種類の項目を、フォルダーごとにまとめる。フォルダーは、最初の項目が出てくる順に並べる */
export function groupByFolder<T extends { folder: string }>(items: readonly T[]): { folders: Folder<T>[]; loose: T[] } {
  const folders = new Map<string, Folder<T>>();
  const loose: T[] = [];
  for (const item of items) {
    if (item.folder === "") {
      loose.push(item);
      continue;
    }
    const folder = folders.get(item.folder);
    if (folder) folder.items.push(item);
    else folders.set(item.folder, { name: item.folder, items: [item] });
  }
  return { folders: [...folders.values()], loose };
}
