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
  /** 差し込んだ日なら、NodeBase の slotted と同じ */
  slotted?: number;
  /** `<day>` を書いていないが、span の日から続く予定が通っているか */
  passing: boolean;
  /** マスの高さ（px）。数値で指定していなければ null */
  cellHeight: number | null;
}

/** 時間割の、時刻のある予定 */
export interface DrawnEvent {
  type: "event";
  span: Span;
  slotted?: number;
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

const isUse = (part: DrawnPart) => "component" in part && part.component !== undefined;
/** 差し込んだ部品を書いたコードまで、何段さかのぼるか */
const levelsUp = (part: DrawnPart) => ("slotted" in part && part.slotted) || 0;
/** 一番手前の dialog を書いたコードまでの、use の段数。画面に直接書いていれば0 */
const depthOf = (layers: readonly Dialog[]) => layers.reduce((sum, { useDepth = 0 }) => sum + useDepth, 0);

/** コードで、部品を書いた場所 */
export interface PartSource {
  span: Span;
  /** 表のセルに直接書いた文字か。要素なら false */
  isText: boolean;
}

/**
 * イベントの起きた場所の部品を、今の画面のコードで書いた場所。部品がなければ null。
 * 共通部品の中なら、一番外側の use の場所にする。共通部品に差し込んだ部品なら、それ自身の場所になる。
 */
export function findSource(path: readonly EventTarget[], layers: readonly Dialog[]): PartSource | null {
  const parts = path.flatMap((target) => (target instanceof Element && drawn.get(target)) || []);
  if (parts.length === 0) return null;
  // 触れられるのは、一番手前の dialog だけ
  let depth = depthOf(layers);
  /** 画面に書いた、一番内側の部品 */
  let found: PartSource | null = null;
  for (const part of [...parts].reverse()) {
    depth -= levelsUp(part);
    if (depth === 0) {
      const isText = part === parts[0] && "type" in part && part.type === "text" && part.generated === true;
      if (isText || isWritten(part)) found = { span: part.span, isText };
    }
    if (isUse(part)) depth++;
  }
  const called = layers.find(({ use }) => use)?.use;
  return found ?? (called ? { span: called, isText: false } : null);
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
  // 共通部品から来た dialog は、画面のコードでは use の場所にある。差し込んだ部品だけは、画面のコードに書いてある
  const called = layers.findIndex(({ use }) => use);
  if (called >= 0 && !inside(layers[called].use!)) return [];
  // 表示していない dialog の中
  if (called < 0 && top?.dialogs.some(({ use, span }) => inside(use ?? span))) return [];

  const base = depthOf(layers);
  /** 中に描いたものの、use の段数 */
  const depths = new Map<Element, number>();
  let best = -1;
  let found: Element[] = [];
  for (const element of [...(top ? [area] : []), ...area.querySelectorAll(".wf-cell, .wf-day, .wf-event-timed")]) {
    const outer = element.parentElement?.closest(".wf-cell, .wf-day");
    const part = drawn.get(element);
    if (!part) continue;
    const depth = ((outer && depths.get(outer)) ?? base) - levelsUp(part);
    depths.set(element, depth + (isUse(part) ? 1 : 0));
    // 共通部品の中の位置は、共通部品のコードのもの
    if (depth !== 0) continue;
    if (!isWritten(part) || !inside(part.span) || ("passing" in part && part.passing)) continue;
    // 内側の部品ほど、後から始まる
    if (part.span.from > best) {
      best = part.span.from;
      found = [];
    }
    if (part.span.from === best) found.push(element);
  }
  return found.length === 0 && called >= 0 && called === layers.length - 1 ? [area] : found;
}
