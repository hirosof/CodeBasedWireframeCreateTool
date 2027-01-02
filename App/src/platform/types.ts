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
  if (/\.zip$/i.test(name)) return { description: "ZIP ファイル", mime: "application/zip", extensions: [".zip"] };
  if (/\.md$/i.test(name)) return { description: "Markdown", mime: "text/markdown", extensions: [".md"] };
  return wireframeType([/\.wfproj$/i.test(name) ? ".wfproj" : ".wfdata"]);
}
export const openType = wireframeType;

// AI が返したコードを保存すると、.xml になることがある。開けるだけで、保存先には選べない
export const PROJECT_EXTENSIONS = [".wfproj", ".xml"];
export const ALL_EXTENSIONS = [".wfdata", ".wfproj", ".xml"];

export interface FileTarget {
  name: string;
  /** 上書きできない環境では null */
  ref: FileRef | null;
}

/** 選ばれたか、ウィンドウに落とされたファイル。落とされたものは、フォルダーのこともある */
export interface PickedFile {
  name: string;
  read(): Promise<FileTarget & { bytes: Uint8Array }>;
}

export interface DropHandlers {
  /** 今、受け付けられるか */
  accepts(): boolean;
  /** 受け付けられるファイルが、重なっているか */
  hover(over: boolean): void;
  drop(files: PickedFile[]): void;
}

export type FileContent = Uint8Array<ArrayBuffer> | (() => Promise<Uint8Array<ArrayBuffer>>);

export const toBytes = async (content: FileContent) =>
  typeof content === "function" ? content() : content;

export interface FilePlatform {
  /** 開いたファイルに上書きできるか。できなければ保存はダウンロードになる */
  canOverwrite: boolean;
  /** Ctrl+N を受け取れるか。ブラウザでは、新しいウィンドウを開くのに使われる */
  receivesNewKey: boolean;
  /** ファイルを選ぶ。取り消されたら空になる */
  open(extensions: readonly string[], multiple: boolean): Promise<PickedFile[]>;
  /** 同じファイルを指しているか */
  isSame(a: FileRef, b: FileRef): Promise<boolean>;
  /** 利用者に見せる、ファイルの場所。分からない環境では null */
  pathOf(ref: FileRef): string | null;
  /** 選択済みのファイルを読む。なくなっていれば null */
  read(ref: FileRef): Promise<Uint8Array | null>;
  /** 選択済みのファイルに上書きする */
  write(ref: FileRef, bytes: Uint8Array<ArrayBuffer>): Promise<void>;
  /** 保存先を選んで書く。取り消されたら null。用意に時間がかかる内容は、選んだ後に作る関数で渡す */
  saveAs(name: string, content: FileContent): Promise<FileTarget | null>;
}
