import type { Diagnostic } from "./model";
import { splitProject } from "./project";
import type { ProjectEntry } from "./project";
import { ALL_ELEMENTS } from "./spec";
import { countRoots, firstElementName, parseXml } from "./xml";

/** 最初の誤り。line は、取り出したコードの中での行 */
interface Problem {
  line: number;
  message: string;
}

/** 取り出したコード。problem は、XML に誤りがなければ null */
export type PastedCode =
  /** mixed は、画面を含めて2つ以上並べたものか */
  | { kind: "screen"; code: string; problem: Problem | null; mixed: boolean }
  /** 並べて書いた共通部品。誤りがあって分けられないときは空にする */
  | { kind: "component"; code: string; problem: Problem | null; mixed: boolean; entries: ProjectEntry[] }
  /** 誤りがあって分けられないときは、entries を空にする */
  | { kind: "project"; code: string; problem: Problem | null; entries: ProjectEntry[] };

export type Pasted =
  /** 何も貼っていない */
  | { kind: "empty" }
  | { kind: "blocks" | "none" }
  | PastedCode
  /** 画面の中に書く部品など。known は、このツールにある要素か */
  | { kind: "other"; name: string; known: boolean };

const FENCE = /^([ \t]*)(`{3,}|~{3,})[^`]*$/;
const trimBlankLines = (text: string) => text.replace(/^(?:[ \t]*\n)+/, "").trimEnd();

/** コードブロックの中身を取り出す。囲みがなければ null */
function readBlocks(text: string): string[] | null {
  const blocks: string[] = [];
  const outside: string[] = [];
  let open: { indent: number; mark: string; lines: string[] } | null = null;
  for (const line of text.split("\n")) {
    const fence = FENCE.exec(line);
    if (open) {
      const closes = fence && fence[2].startsWith(open.mark) && line.trim() === fence[2];
      if (closes) {
        blocks.push(open.lines.join("\n"));
        open = null;
      } else {
        // 箇条書きの中のコードブロックは、囲みと同じだけ字下げされている
        open.lines.push(line.replace(new RegExp(`^[ \\t]{0,${open.indent}}`), ""));
      }
    } else if (fence) {
      open = { indent: fence[1].length, mark: fence[2], lines: [] };
    } else {
      outside.push(line);
    }
  }
  if (!open) return blocks.length > 0 ? blocks : null;
  // 囲みの片方だけが混ざったときは、コードのある側を使う
  const rest = open.lines.join("\n");
  if (blocks.length === 0 && !/^\s*</m.test(rest)) return [cutProse(outside.join("\n"))];
  return [...blocks, rest];
}

/** 前後の説明文を除く */
function cutProse(text: string): string {
  // 文の途中に書かれた要素名より、行の先頭にあるものを優先する。
  // ただし、説明文と同じ行から始まるコードは、中の部品から読み始めないようにする
  const line = /^[ \t]*<[a-z!?]/im.exec(text);
  const inline = /(?<![`「])<(screen|project|component)[\s>](?=[^]*<\/\1\s*>)/.exec(text);
  const start = line && inline ? (inline.index < line.index ? inline : line) : (line ?? inline ?? /<[a-z!?]/i.exec(text));
  if (!start) return "";
  const code = text.slice(start.index);
  const name = firstElementName(code);
  if (name === null) return code;
  const closes = [...code.matchAll(new RegExp(`</${name}\\s*>`, "g"))].map((match) => match.index + match[0].length);
  const ends = closes.filter((end) => /^[ \t]*(?:\n|$)/.test(code.slice(end)));
  const end = ends.at(-1) ?? closes.at(-1);
  // 閉じタグがなければ、書きかけの部分を失わないよう、すべて残す
  if (end === undefined || code.slice(end).trimStart().startsWith("<")) return code;
  return code.slice(0, end);
}

function describeProblem(code: string, errors: readonly Diagnostic[]): Problem | null {
  if (errors.length === 0) return null;
  const [{ from, message }] = errors;
  return { line: code.slice(0, from).split("\n").length, message };
}

/** 貼られた文字からコードの部分だけを取り出し、種類を調べる */
export function readPasted(source: string): Pasted {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (text.trim() === "") return { kind: "empty" };
  const blocks = readBlocks(text);
  if (blocks && blocks.length > 1) return { kind: "blocks" };
  const code = `${trimBlankLines(blocks ? blocks[0] : cutProse(text))}\n`;

  const name = firstElementName(code);
  if (name === null) return { kind: "none" };
  if (name === "project") {
    const result = splitProject(code);
    const entries = "project" in result ? result.project.entries : [];
    const problem = "errors" in result ? describeProblem(code, result.errors) : null;
    return { kind: name, code, problem, entries };
  }
  if (name === "screen" || name === "component") {
    const head = "<project>";
    const result = splitProject(`${head}${code}</project>`);
    const entries = "project" in result ? result.project.entries : [];
    const mixed = countRoots(code) > 1 && entries.some(({ kind }) => kind === "screen");
    if (name === "screen") return { kind: name, code, problem: describeProblem(code, parseXml(code, name).errors), mixed };
    // 囲んだ形の誤りはわかりにくいため、貼られたままの形で先に調べる
    const { errors } = parseXml(code, name, true);
    if (errors.length === 0 && "errors" in result) {
      errors.push(...result.errors.map((error) => ({ ...error, from: error.from - head.length })));
    }
    return { kind: name, code, problem: describeProblem(code, errors), mixed, entries };
  }
  return { kind: "other", name, known: Object.hasOwn(ALL_ELEMENTS, name) };
}
