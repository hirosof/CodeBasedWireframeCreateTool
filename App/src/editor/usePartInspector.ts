import { useEventListener } from "@vueuse/core";
import { ref, shallowRef, watch } from "vue";
import type { Ref } from "vue";
import type { Dialog } from "../core/model";
import { drawnPart, findPart, findPartsAt } from "../renderer/parts";
import { describePart } from "./partSize";

/** 縮小した後の、画面の左上からの位置（px） */
export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Inspection {
  frames: Rect[];
  /** 最初の枠に添える文 */
  text: string;
  /** スクロールで見えている範囲 */
  visible: Rect;
}

interface Options {
  /** 部品を描いている場所 */
  root: () => ParentNode | undefined;
  /** 画面の左上に合わせた要素。縮めて表示する */
  origin: () => HTMLElement | null;
  /** スクロールする領域 */
  body: Readonly<Ref<HTMLElement | null>>;
  layers: Readonly<Ref<readonly Dialog[]>>;
  scale: Readonly<Ref<number>>;
  /** コードのカーソルの位置 */
  cursor: () => number | undefined;
  /** 表示中の内容が、今のコードを検査したものか。書いた直後と、XML が壊れている間は違う */
  state: () => "latest" | "stale" | "broken";
  /** 描き直しや大きさの変化など、測り直すきっかけ */
  triggers: () => unknown;
  /** 別の画面に移ったか */
  entry: () => unknown;
}

/** 部品を調べるモード。マウスか指で選んだ部品か、コードのカーソルがある部品の大きさを出す */
export function usePartInspector(options: Options) {
  // 開いていたかは保存しない
  const active = ref(false);
  const inspection = shallowRef<Inspection | null>(null);

  let pointed: Element | null = null;
  /** 最後の操作が指か。JavaScript の click() は、押す位置を動かさないため、指と同じに扱う */
  let byMouse = false;
  let atCursor: Element[] = [];

  function findAtCursor() {
    const state = options.state();
    // 書いた直後は位置がずれているため、検査が済むまで前のものを使う
    if (state === "stale") return;
    const root = options.root();
    const position = options.cursor();
    atCursor =
      state === "latest" && root && position !== undefined ? findPartsAt(root, options.layers.value, position) : [];
  }

  function measure() {
    const origin = options.origin();
    const body = options.body.value;
    if (pointed && !pointed.isConnected) pointed = null;
    const elements = (pointed ? [pointed] : atCursor).filter((element) => element.isConnected);
    const part = elements.length > 0 ? drawnPart(elements[0]) : undefined;
    if (!active.value || !origin || !body || !part) {
      inspection.value = null;
      return;
    }
    const base = origin.getBoundingClientRect();
    const place = ({ left, top, right, bottom }: Rect): Rect => ({
      left: left - base.left,
      top: top - base.top,
      right: right - base.left,
      bottom: bottom - base.top,
    });
    const frames = elements.map((element) => place(element.getBoundingClientRect()));
    const [{ left, top, right, bottom }] = frames;
    const scale = options.scale.value;
    const view = body.getBoundingClientRect();
    inspection.value = {
      frames,
      text: describePart(part, (right - left) / scale, (bottom - top) / scale, elements.length),
      // スクロールバーの分を除く
      visible: place({
        left: view.left,
        top: view.top,
        right: view.left + body.clientWidth,
        bottom: view.top + body.clientHeight,
      }),
    };
  }

  function point(element: Element | null) {
    if (element === pointed) return;
    pointed = element;
    measure();
  }

  watch(options.entry, () => (pointed = null), { flush: "sync" });
  watch(
    [active, options.cursor],
    () => {
      if (!active.value) pointed = null;
      // 指で選んだものは離しても残るため、カーソルを動かしたら譲る
      else if (!byMouse) pointed = null;
    },
    { flush: "sync" },
  );
  watch(
    [active, options.cursor, options.state, options.triggers, options.layers, options.scale],
    () => {
      if (active.value) findAtCursor();
      measure();
    },
    { flush: "post" },
  );

  useEventListener(options.body, "scroll", () => active.value && measure(), { passive: true });
  useEventListener(options.body, "pointerdown", ({ pointerType }) => (byMouse = pointerType !== "touch"));
  useEventListener(options.body, ["pointermove", "pointerover"], (event) => {
    if (!active.value || event.pointerType === "touch") return;
    byMouse = true;
    point(findPart(event.composedPath()));
  });
  useEventListener(options.body, "pointerleave", ({ pointerType }) => {
    if (pointerType !== "touch") point(null);
  });

  /** 押した部品を選ぶ。マウスでは、重ねるだけで選んでいる */
  function press(event: MouseEvent) {
    if (!byMouse || event.detail === 0) {
      byMouse = false;
      point(findPart(event.composedPath()));
    }
  }

  return { active, inspection, press };
}
