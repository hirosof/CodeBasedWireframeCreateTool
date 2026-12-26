/**
 * ファイルを指すもの。ブラウザではファイルハンドル、Tauri ではパス。
 * 中身は各 platform だけが扱い、自動保存のために複製できる値に限る。
 */
export type FileRef = unknown;

export interface FileType {
  description: string;
  mime: string;
  extensions: readonly string[];
}

const wireframeType = (extensions: readonly string[]): FileType => ({
  description: "ワイヤーフレーム",
  mime: "application/xml",
  extensions,
});

/** 保存先の選択画面で選べる種類。画面とプロジェクトなどを取り違えないよう、1つに絞る */
export function saveType(name: string): FileType {
  if (/\.png$/i.test(name)) return { description: "PNG 画像", mime: "image/png", extensions: [".png"] };
  return wireframeType([/\.wfproj$/i.test(name) ? ".wfproj" : ".wfdata"]);
}
export const openType = wireframeType;

export const SCREEN_EXTENSIONS = [".wfdata"];
export const ALL_EXTENSIONS = [".wfdata", ".wfproj"];

export interface FileTarget {
  name: string;
  /** 上書きできない環境では null */
  ref: FileRef | null;
}

export interface FilePlatform {
  /** 開いたファイルに上書きできるか。できなければ保存はダウンロードになる */
  canOverwrite: boolean;
  /** ファイルを選んで読む。取り消されたら null */
  open(extensions: readonly string[]): Promise<(FileTarget & { bytes: Uint8Array }) | null>;
  /** 選択済みのファイルを読む。なくなっていれば null */
  read(ref: FileRef): Promise<Uint8Array | null>;
  /** 選択済みのファイルに上書きする */
  write(ref: FileRef, bytes: Uint8Array<ArrayBuffer>): Promise<void>;
  /** 保存先を選んで書く。取り消されたら null */
  saveAs(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<FileTarget | null>;
}
