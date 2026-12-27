import { RangeSetBuilder, countColumn } from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import { Decoration, EditorView, ViewPlugin } from "@codemirror/view";
import type { DecorationSet, ViewUpdate } from "@codemirror/view";

/** 行頭の字下げの幅。タブは次の区切りまで進める */
export function indentWidth(line: string, tabSize: number): number {
  return countColumn(line, tabSize, line.search(/\S|$/));
}

function markIndents(view: EditorView): DecorationSet {
  const { doc, tabSize } = view.state;
  const builder = new RangeSetBuilder<Decoration>();
  let last = -1;
  for (const { from, to } of view.visibleRanges) {
    for (let position = from; position <= to; ) {
      const line = doc.lineAt(position);
      position = line.to + 1;
      // 折りたたみがあると、同じ行が2つの範囲に分かれることがある
      if (line.from <= last) continue;
      last = line.from;
      const width = indentWidth(line.text, tabSize);
      if (width === 0) continue;
      builder.add(line.from, line.from, Decoration.line({ attributes: { style: `--indent: ${width}ch` } }));
    }
  }
  return builder.finish();
}

const indents = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = markIndents(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) this.decorations = markIndents(update.view);
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

/**
 * 長い行を折り返し、続きの行を元の字下げにそろえる。
 * 深い階層でも文字の幅が残るよう、字下げは欄の幅の4割までにする（欄を container にしておく）
 */
export const lineWrap: Extension = [
  EditorView.lineWrapping,
  indents,
  EditorView.theme({
    ".cm-line[style*='--indent']": {
      paddingLeft: "calc(6px + min(var(--indent), 40cqi))",
      textIndent: "calc(-1 * min(var(--indent), 40cqi))",
    },
  }),
];
