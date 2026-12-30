import { groupByFolder } from "../core/folders";

/** まとめて選ぶチェックの状態 */
export function checkState(count: number, total: number): boolean | "indeterminate" {
  if (count === 0) return false;
  return count === total || "indeterminate";
}

/** 選択画面に出すまとまり。一覧と同じく、フォルダーを上、入れていない項目を下に並べる。後者の name は空文字 */
export function listBlocks<T extends { folder: string }>(items: readonly T[]): { name: string; items: T[] }[] {
  const { folders, loose } = groupByFolder(items);
  return loose.length > 0 ? [...folders, { name: "", items: loose }] : folders;
}
