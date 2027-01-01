import { checkAttrs } from "./attrs";
import type { Diagnostic, Span } from "./model";
import { PROJECT_SPECS } from "./spec";
import { parseXml } from "./xml";
import type { XmlElement } from "./xml";

/*
 * プロジェクト全体で使える値。<vars> の中の <var> で決め、%名前% と書いた所に入れる。
 * % は普通の文字としても使うため、宣言した名前と一致したときだけ置き換える。
 */

export interface Var {
  value: string;
  /** 補完と一覧の表に出す説明。省略時は空文字 */
  description: string;
}
/** 名前ごとの値。書いた順に並べる */
export type Vars = ReadonlyMap<string, Var>;

/** 一覧やエラー表示に出す、<vars> の名前 */
export const VARS_LABEL = "全体の値";

export const NEW_VARS = '<vars>\n    <var name="名前" value="値" />\n</vars>';

/** 文字、数字、_。数字では始められない。URL の「%E3%81」を名前と読まないよう、16進2桁も除く */
const NAME = String.raw`(?![0-9a-fA-F]{2}(?![\p{L}\p{M}\p{N}_]))[\p{L}\p{M}_][\p{L}\p{M}\p{N}_]*`;
const WHOLE_NAME = new RegExp(`^${NAME}$`, "u");
const USE = new RegExp(`%(${NAME})%`, "uy");

/** その位置の % から始まる %名前% の、名前。なければ null */
export function readVarUse(text: string, index: number): string | null {
  USE.lastIndex = index;
  return USE.exec(text)?.[1] ?? null;
}

/** 宣言のない %名前% が、URL の %E3%81%82 のような文字の一部に見えるか */
export const looksEncoded = (text: string, index: number, name: string): boolean =>
  /^[0-9a-f]{2}/i.test(name) && /^[0-9a-f]{2}/i.test(text.slice(index + name.length + 2));

/** 置き換わる %名前% の場所 */
export function findVarUses(text: string, vars: Vars): (Span & { name: string })[] {
  const found: (Span & { name: string })[] = [];
  for (let at = text.indexOf("%"); at >= 0; ) {
    const name = readVarUse(text, at);
    const known = name !== null && vars.has(name);
    // 宣言のない名前の終わりの % は、次の名前の始まりかもしれない
    const next = known ? at + name.length + 2 : at + 1;
    if (known) found.push({ from: at, to: next, name });
    at = text.indexOf("%", next);
  }
  return found;
}

/** コードで使っている値の名前。コメントの中は数えない。重なりを含む */
export const listVarUses = (source: string, vars: Vars): string[] =>
  findVarUses(source.replace(/<!--[^]*?-->/g, ""), vars).map(({ name }) => name);

/** <vars> のコードを読む。XML に誤りがあれば vars は null。使えない <var> は警告して除く */
export function parseVars(source: string): { vars: Vars | null; diagnostics: Diagnostic[] } {
  const { root, errors } = parseXml(source, "vars");
  if (!root) return { vars: null, diagnostics: errors };
  if (root.name !== "vars") {
    const message = `最上位の要素は <vars> にしてください（現在は <${root.name}>）`;
    return { vars: null, diagnostics: [{ ...root.nameSpan, severity: "error", message }] };
  }
  const diagnostics: Diagnostic[] = [];
  const warn = ({ from, to }: Span, message: string) => {
    diagnostics.push({ from, to, severity: "warning", message });
  };
  checkAttrs(root, PROJECT_SPECS.vars, warn);

  const vars = new Map<string, Var>();
  for (const child of root.children) {
    if (child.kind === "text") {
      if (child.text.trim() !== "") warn(child.span, "<vars> に直接書いた文字は使いません。<var> で値を書いてください");
    } else if (child.name !== "var") {
      warn(child.nameSpan, "<vars> の中に書けるのは <var> だけです");
    } else {
      readVar(child);
    }
  }

  function readVar(element: XmlElement) {
    checkAttrs(element, PROJECT_SPECS.var, warn);
    const find = (name: string) => element.attrs.find((attr) => attr.name === name);
    const attr = find("name");
    const name = attr?.value.trim() ?? "";
    const span = attr?.span ?? element.nameSpan;
    const value = find("value");
    if (element.children.some((child) => child.kind === "element" || child.text.trim() !== "")) {
      warn(element.nameSpan, "<var> の中に書いたものは使いません。値は「value」に書いてください");
    }
    if (name === "") warn(span, "「name」に、値の名前を書いてください");
    else if (!WHOLE_NAME.test(name)) {
      warn(span, "値の名前に使えるのは、文字、数字、「_」です。数字で始まる名前と、「E3」のような16進2桁は使えません");
    } else if (vars.has(name)) warn(span, `「${name}」という <var> が、ほかにもあります。最初のものを使います`);
    else if (!value) warn(element.nameSpan, "「value」に、値を書いてください。空の値にするには、value=\"\" と書きます");
    else vars.set(name, { value: value.value, description: find("description")?.value.trim() ?? "" });
  }
  return { vars, diagnostics };
}

/** プロジェクトの <vars>。なければ null、XML に誤りがあれば "broken"。複数あれば最初のもの */
export function readVars(entries: readonly { kind: string; code: string }[]): Vars | null | "broken" {
  const entry = entries.find(({ kind }) => kind === "vars");
  return entry ? (parseVars(entry.code).vars ?? "broken") : null;
}

/** <vars> のコードから、名前ごとの <var> の書き方を取り出す。同じ名前が複数あれば、最初のもの */
export function listVarCodes(source: string): Map<string, string> {
  const codes = new Map<string, string>();
  for (const child of parseXml(source, "vars").root?.children ?? []) {
    if (child.kind === "text" || child.name !== "var") continue;
    const name = child.attrs.find((attr) => attr.name === "name")?.value.trim() ?? "";
    if (!codes.has(name)) codes.set(name, source.slice(child.span.from, child.span.to));
  }
  return codes;
}

/** <vars> の最後に、<var> を書き足す */
export function appendVars(source: string, codes: readonly string[]): string {
  const lines = codes.map((code) => `    ${code}\n`).join("");
  const close = source.lastIndexOf("</vars");
  if (close < 0) return source.replace(/\s*\/>\s*$/, () => `>\n${lines}</vars>`);
  return `${source.slice(0, close).trimEnd()}\n${lines}${source.slice(close)}`;
}
