export interface TextFormat {
  eol: "\n" | "\r\n";
  bom: boolean;
}

export const DEFAULT_FORMAT: TextFormat = { eol: "\n", bom: false };

const BOM = "\uFEFF";

/** ファイルの内容を読む。改行は LF に揃える。UTF-8 でなければ null */
export function decodeText(bytes: Uint8Array): { text: string; format: TextFormat } | null {
  let raw: string;
  try {
    raw = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
  // UTF-16 などは、UTF-8 として読めても NUL 文字を含む
  if (raw.includes("\0")) return null;
  const bom = raw.startsWith(BOM);
  const crlf = raw.split("\r\n").length - 1;
  const lf = raw.split("\n").length - 1 - crlf;
  return {
    text: (bom ? raw.slice(1) : raw).replace(/\r\n?/g, "\n"),
    format: { eol: crlf > lf ? "\r\n" : "\n", bom },
  };
}

/** 元のファイルの改行と BOM に合わせて書き出す */
export function encodeText(text: string, { eol, bom }: TextFormat): Uint8Array<ArrayBuffer> {
  const body = text.replace(/\r\n?/g, "\n").replaceAll("\n", eol);
  return new TextEncoder().encode((bom ? BOM : "") + body);
}

/** 名前から、ファイルやフォルダーの名前に使えない文字を除く */
export function toFileTitle(title: string): string {
  const base = title
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
    .trim()
    .replace(/[. ]+$/, "");
  const reserved = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(base);
  return `${reserved ? "_" : ""}${base || "無題"}`;
}

/** 画面かプロジェクトの名前から、ファイル名を作る */
export const suggestFileName = (title: string, extension: "wfdata" | "wfproj" | "png" | "zip"): string =>
  `${toFileTitle(title)}.${extension}`;
