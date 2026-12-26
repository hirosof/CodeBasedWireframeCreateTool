import type { DEVICES } from "./spec";

/** 画面のサイズ。height が null なら、中身に合わせる */
export type NewScreenSize =
  | { device: keyof typeof DEVICES }
  | { width: number; height: number | null };

export interface NewScreen {
  name: string;
  size: NewScreenSize;
}

/** 新規作成で決めた内容。project が null なら1画面のファイル */
export interface NewFile {
  project: string | null;
  screen: NewScreen;
}

export const escapeAttr = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function screenAttrs({ name, size }: NewScreen): string {
  const sizeAttrs =
    "device" in size
      ? `device="${size.device}"`
      : `width="${size.width}" height="${size.height ?? "auto"}"`;
  return `name="${escapeAttr(name)}" ${sizeAttrs}`;
}

/** プロジェクトの中に加える画面 */
export const newScreenCode = (screen: NewScreen) => `<screen ${screenAttrs(screen)}>\n\n</screen>`;

export const newComponentCode = (name: string) =>
  `<component name="${escapeAttr(name)}">\n\n</component>`;

/** 新しいファイル全体の内容 */
export function newFileCode({ project, screen }: NewFile): string {
  const attrs = screenAttrs(screen);
  return project === null
    ? `<screen version="1" ${attrs}>\n\n</screen>\n`
    : `<project version="1" name="${escapeAttr(project)}">\n    <screen ${attrs}>\n\n    </screen>\n</project>\n`;
}

/** 入力された画面の大きさ。全角の数字も受け付け、1以上の整数でなければ null */
export function parseLength(text: string): number | null {
  const value = text.normalize("NFKC").trim();
  return /^\d+$/.test(value) && Number(value) > 0 ? Number(value) : null;
}
