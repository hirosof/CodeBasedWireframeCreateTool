import type { Dialog, Span, WfNode } from "../core/model";

/*
 * 描いた要素と、元の部品の対応。部品を調べるモードで使う。
 * 部品の大きさは、外枠の .wf-cell か、dialog の .wf-dialog が受け持つ。
 * 破線が出るカレンダーの日と時間割の予定も、部品と同じように調べられる。
 */

/** カレンダーの、`<day>` を書いた日 */
export interface DrawnDay {
  type: "day";
  span: Span;
  /** `<day>` を書いていないが、span の日から続く予定が通っているか */
  passing: boolean;
  /** マスの高さ（px）。数値で指定していなければ null */
  cellHeight: number | null;
}

/** 時間割の、時刻のある予定 */
export interface DrawnEvent {
  type: "event";
  span: Span;
  /** 表示している長さ（分） */
  minutes: number;
}

export type DrawnPart = WfNode | Dialog | DrawnDay | DrawnEvent;

const drawn = new WeakMap<Element, DrawnPart>();

/** 描くたびに呼び、要素に部品を結び付ける。取り除かれるときは要素が null になる。部品でなくなれば null を渡す */
export function bindPart(element: unknown, part: DrawnPart | null) {
  if (!(element instanceof Element)) return;
  if (part) drawn.set(element, part);
  else drawn.delete(element);
}
export const drawnPart = (element: Element): DrawnPart | undefined => drawn.get(element);

const isWritten = (part: DrawnPart | undefined): part is DrawnPart =>
  part !== undefined && !("generated" in part && part.generated);

/** イベントの起きた場所の、一番内側の部品。path は内側から並ぶ */
export function findPart(path: readonly EventTarget[]): Element | null {
  const found = path.find((target) => target instanceof Element && isWritten(drawn.get(target)));
  return (found as Element | undefined) ?? null;
}

/** 押した場所が、切り替えられるタブの見出しなら、tabs の目印と項目の位置 */
export function findTab(path: readonly EventTarget[]): { key: string; index: number } | null {
  const at = path.findIndex((target) => target instanceof Element && target.matches(".wf-tabs-switch > .wf-choice"));
  if (at < 0) return null;
  const heading = path[at] as Element;
  const part = path.slice(at).flatMap((target) => (target instanceof Element && drawn.get(target)) || [])[0];
  if (!part || !("type" in part) || part.type !== "tabs" || part.viewKey === undefined) return null;
  return { key: part.viewKey, index: [...heading.parentElement!.children].indexOf(heading) };
}

/** コードで、部品を書いた場所 */
export interface PartSource {
  span: Span;
  /** 表のセルに直接書いた文字か。要素なら false */
  isText: boolean;
}

/**
 * イベントの起きた場所の部品を、今の画面のコードで書いた場所。部品がなければ null。
 * 共通部品の中なら、一番外側の use の場所にする。
 */
export function findSource(path: readonly EventTarget[], layers: readonly Dialog[]): PartSource | null {
  const parts = path.flatMap((target) => (target instanceof Element && drawn.get(target)) || []);
  if (parts.length === 0) return null;
  // 触れられるのは、一番手前の dialog だけ
  const called = layers.find(({ use }) => use)?.use;
  if (called) return { span: called, isText: false };
  const use = [...parts].reverse().find((part) => "component" in part);
  if (use) return { span: use.span, isText: false };
  const [inner] = parts;
  if ("type" in inner && inner.type === "text" && inner.generated) return { span: inner.span, isText: true };
  const written = parts.find(isWritten);
  return written ? { span: written.span, isText: false } : null;
}

/**
 * コードの position を囲む、一番内側の部品。くり返しでは、同じ場所から描いたものをすべて返す。
 * layers は表示している dialog で、あれば一番手前の中だけを探す。
 */
export function findPartsAt(root: ParentNode, layers: readonly Dialog[], position: number): Element[] {
  const inside = ({ from, to }: Span) => from <= position && position <= to;
  const top = layers.at(-1);
  const area = top ? [...root.querySelectorAll(".wf-dialog")].at(-1) : root.querySelector(".wf-screen-body");
  if (!area) return [];
  // 共通部品から来た dialog の中の位置は、共通部品のコードのもの
  const called = layers.findIndex(({ use }) => use);
  if (called >= 0) return called === layers.length - 1 && inside(layers[called].use!) ? [area] : [];
  // 表示していない dialog の中
  if (top?.dialogs.some(({ use, span }) => inside(use ?? span))) return [];

  /** 共通部品の中に描いたもの */
  const foreign = new Set<Element>();
  let best = -1;
  let found: Element[] = [];
  for (const element of [...(top ? [area] : []), ...area.querySelectorAll(".wf-cell, .wf-day, .wf-event-timed")]) {
    const outer = element.parentElement?.closest(".wf-cell");
    const caller = outer && drawn.get(outer);
    if (outer && (foreign.has(outer) || (caller && "component" in caller))) {
      foreign.add(element);
      continue;
    }
    const part = drawn.get(element);
    if (!isWritten(part) || !inside(part.span) || ("passing" in part && part.passing)) continue;
    // 内側の部品ほど、後から始まる
    if (part.span.from > best) {
      best = part.span.from;
      found = [];
    }
    if (part.span.from === best) found.push(element);
  }
  return found;
}
