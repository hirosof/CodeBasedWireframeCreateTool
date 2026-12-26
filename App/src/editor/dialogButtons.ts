import { snippet } from "@codemirror/autocomplete";
import type { Completion, CompletionContext, CompletionResult } from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

const BUTTON_SETS = [
  ["OK"],
  ["OK", "キャンセル"],
  ["はい", "いいえ"],
  ["はい", "いいえ", "キャンセル"],
  ["保存する", "保存しない", "キャンセル"],
];

/** 改行後の字下げは、snippet が挿入先の行に合わせる。末尾の ${} は挿入後のカーソル位置 */
const toTemplate = (labels: string[]) =>
  [
    '<row gap="8" justify="end">',
    ...labels.map((label, i) => `\t<button${i === 0 ? ' variant="primary"' : ""}>${label}</button>`),
    "</row>${}",
  ].join("\n");

const OPTIONS: Completion[] = BUTTON_SETS.map((labels) => ({
  // 「<b」と書き進めても候補に残るようにする
  label: `<button ${labels.join(" ")}`,
  displayLabel: labels.join("／"),
  detail: "ボタン",
  type: "text",
  apply: snippet(toTemplate(labels)),
}));

/** 位置が dialog の直下にあるか。タグの中と、dialog の中の部品の中は除く */
function isDirectlyInDialog(state: EditorState, position: number): boolean {
  let node: SyntaxNode | null = syntaxTree(state).resolveInner(position, -1);
  for (; node; node = node.parent) {
    // 位置の直前で終わった要素やタグは、位置を囲んでいない
    if (node.to <= position && node.name !== "Element") continue;
    if (/Tag$/.test(node.name) || node.name === "Comment" || node.name === "Cdata") return false;
    if (node.name !== "Element") continue;
    const close = node.getChild("CloseTag") ?? node.getChild("SelfClosingTag");
    if (close && close.to <= position) continue;
    const name = node.getChild("OpenTag")?.getChild("TagName");
    return name != null && state.sliceDoc(name.from, name.to) === "dialog";
  }
  return false;
}

/** dialog の直下で、よく使うボタンの組み合わせを候補に出す */
export function completeDialogButtons(context: CompletionContext): CompletionResult | null {
  // 閉じタグの書きかけ
  if (context.matchBefore(/<\/[^<>]*/)) return null;
  const typed = context.matchBefore(/<[a-z]*/);
  if (!typed && !context.explicit) return null;
  const from = typed?.from ?? context.pos;
  if (!isDirectlyInDialog(context.state, from)) return null;
  // 要素名を書き始めたら、要素の候補を優先する。並び順を変えるため、1文字ごとに作り直す
  const boost = typed && typed.text !== "<" ? -1 : 1;
  return { from, options: OPTIONS.map((option) => ({ ...option, boost })) };
}
