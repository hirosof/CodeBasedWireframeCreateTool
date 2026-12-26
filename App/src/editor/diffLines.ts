import type { Edit } from "../core/format";

/** 前後の一致する部分を除いた変更。offset は before の位置 */
function trimCommon(before: string, after: string, offset: number): Edit | null {
  if (before === after) return null;
  const limit = Math.min(before.length, after.length);
  let start = 0;
  while (start < limit && before[start] === after[start]) start++;
  let end = 0;
  while (end < limit - start && before.at(-1 - end) === after.at(-1 - end)) end++;
  return {
    from: offset + start,
    to: offset + before.length - end,
    insert: after.slice(start, after.length - end),
  };
}

/** 違いを行ごとの小さな変更に分ける。カーソルや「元に戻す」の履歴がずれないようにするため */
export function diffLines(before: string, after: string): Edit[] {
  const oldLines = before.split("\n");
  const newLines = after.split("\n");
  // 行数が違うときは対応が取れないため、1つの変更にまとめる
  if (oldLines.length !== newLines.length) {
    const edit = trimCommon(before, after, 0);
    return edit ? [edit] : [];
  }
  let offset = 0;
  return oldLines.flatMap((line, i) => {
    const edit = trimCommon(line, newLines[i], offset);
    offset += line.length + 1;
    return edit ?? [];
  });
}
