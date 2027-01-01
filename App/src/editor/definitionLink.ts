import { StateEffect, StateField } from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import { Decoration, EditorView, ViewPlugin } from "@codemirror/view";
import { findReference } from "../core/definition";
import type { Reference } from "../core/definition";
import type { Span } from "../core/model";
import type { Vars } from "../core/vars";

interface Options {
  /** 今のファイルで、<use> から共通部品を開けるか */
  enabled: () => boolean;
  /** その名前の共通部品を開けるか */
  canOpen: (component: string) => boolean;
  /** 全体で使える値 */
  vars: () => Vars | null;
  /** タグを押したとき。カーソルは、押した所に移してある */
  open: () => void;
}

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
const isHeld = (event: MouseEvent | KeyboardEvent) =>
  (isMac ? event.metaKey : event.ctrlKey) && !event.shiftKey && !event.altKey;

type Point = Pick<MouseEvent, "clientX" | "clientY">;

/** 画面のその場所にある、<use> か <set> のタグか、%名前% */
function findTag(view: EditorView, { clientX, clientY }: Point, vars: Vars | null): (Reference & { position: number }) | null {
  const position = view.posAtCoords({ x: clientX, y: clientY });
  if (position === null) return null;
  // 行の右の空いた所は、タグの上とみなさない
  const rect = view.coordsAtPos(position);
  if (!rect || Math.abs(clientX - rect.left) > view.defaultCharacterWidth * 2) return null;
  const found = findReference(view.state.doc.toString(), position, vars, true);
  return found && { ...found, position };
}

const setLink = StateEffect.define<Span | null>();
const underline = Decoration.mark({ class: "cm-definition-link" });

/** 押すと移れることを示しているタグ */
const linkField = StateField.define<Span | null>({
  create: () => null,
  update(link, transaction) {
    if (transaction.docChanged) link = null;
    for (const effect of transaction.effects) if (effect.is(setLink)) link = effect.value;
    return link;
  },
  provide: (field) => [
    EditorView.decorations.from(field, (link) =>
      link ? Decoration.set(underline.range(link.from, link.to)) : Decoration.none,
    ),
    EditorView.contentAttributes.from(field, (link): Record<string, string> =>
      link ? { class: "cm-definition-linked" } : {},
    ),
  ],
});

const linkTheme = EditorView.baseTheme({
  ".cm-definition-link": { textDecoration: "underline", textUnderlineOffset: "3px" },
  ".cm-definition-linked": { cursor: "pointer" },
});

/** <use> と <set> のタグを Ctrl+クリックすると、カーソルを増やす代わりに、共通部品を開く */
export function definitionLink({ enabled, canOpen, vars, open }: Options): Extension {
  const hover = ViewPlugin.fromClass(
    class {
      private readonly view: EditorView;
      private pointer: Point | null = null;

      constructor(view: EditorView) {
        this.view = view;
        window.addEventListener("keydown", this.onKey);
        window.addEventListener("keyup", this.onKey);
        window.addEventListener("blur", this.onBlur);
      }

      destroy() {
        window.removeEventListener("keydown", this.onKey);
        window.removeEventListener("keyup", this.onKey);
        window.removeEventListener("blur", this.onBlur);
      }

      // マウスを動かさなくても、キーを押した時点で変える
      private readonly onKey = (event: KeyboardEvent) => this.show(isHeld(event));
      private readonly onBlur = () => this.show(false);

      point(event: MouseEvent | null) {
        this.pointer = event && { clientX: event.clientX, clientY: event.clientY };
        this.show(event !== null && isHeld(event));
      }

      private show(held: boolean) {
        const found = held && this.pointer && enabled() ? findTag(this.view, this.pointer, vars()) : null;
        const next = found && (found.variable !== null || canOpen(found.component)) ? found.tag : null;
        const current = this.view.state.field(linkField);
        if (next?.from === current?.from && next?.to === current?.to) return;
        this.view.dispatch({ effects: setLink.of(next) });
      }
    },
    {
      eventHandlers: {
        mousemove(event) {
          this.point(event);
        },
        mouseleave() {
          this.point(null);
        },
      },
    },
  );

  const press = EditorView.domEventHandlers({
    mousedown(event, view) {
      if (!enabled() || event.button !== 0 || !isHeld(event)) return false;
      const found = findTag(view, event, vars());
      if (!found) return false;
      view.dispatch({ selection: { anchor: found.position }, effects: setLink.of(null) });
      view.focus();
      open();
      return true;
    },
  });
  return [linkField, linkTheme, hover, press];
}
